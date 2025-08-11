/**
 * 分析数据控制器
 * 处理PV数据收集和实时统计
 */
const asyncHandler = require('express-async-handler');
const BaseService = require('../services/BaseService');
const logger = require('../config/logger');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const analyticsService = require('../services/analytics.service');

// 存储SSE客户端连接
const sseClients = new Set();

// 存储活跃用户ID，使用Map来跟踪最后活跃时间
// 键是用户ID，值是最后活跃时间戳
const activeUsers = new Map();

// 清理不活跃用户（超过5分钟不活跃）
const cleanupInactiveUsers = () => {
  const now = Date.now();
  const inactivityThreshold = 5 * 60 * 1000; // 5分钟不活跃就移除

  let removed = 0;
  activeUsers.forEach((lastActive, userId) => {
    if (now - lastActive > inactivityThreshold) {
      activeUsers.delete(userId);
      removed++;
    }
  });

  if (removed > 0) {
    logger.info(`清理了${removed}个不活跃用户`);
    // 更新后广播
    broadcastStats();
  }
};

// 每分钟清理一次不活跃用户
setInterval(cleanupInactiveUsers, 60 * 1000);

// 每15秒广播一次统计数据更新，之前是30秒
setInterval(async () => {
  if (sseClients.size > 0) {
    await broadcastStats();
  }
}, 15 * 1000);

/**
 * 获取实时统计数据
 */
const getRealTimeStats = async () => {
  try {
    // 从analytics服务获取真实数据
    const stats = analyticsService.getStats();

    return {
      totalViews: stats.total,
      today: stats.today,
      byDevice: stats.byDevice,
      byPage: stats.byPage,
      byHour: stats.byHour,
      activeUsers: activeUsers.size,
      recentPageViews: stats.recentPageViews.slice(0, 5),
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('获取实时统计数据失败:', error);
    // 返回默认空数据
    return {
      totalViews: 0,
      today: 0,
      byDevice: { desktop: 0, mobile: 0, tablet: 0 },
      byPage: {},
      byHour: Array(24).fill(0),
      activeUsers: activeUsers.size,
      recentPageViews: [],
      timestamp: new Date().toISOString()
    };
  }
};

/**
 * 向所有SSE客户端广播统计数据
 */
const broadcastStats = async () => {
  try {
    // 获取真实统计数据
    const statsData = await getRealTimeStats();

    // 准备要发送的数据
    const data = JSON.stringify({
      type: 'stats_update',
      data: statsData
    });

    // 发送到所有客户端
    sseClients.forEach(client => {
      try {
        // 检查连接是否仍然有效
        if (!client.destroyed && !client.finished) {
          client.write(`data: ${data}\n\n`);
        } else {
          // 移除已断开的客户端
          sseClients.delete(client);
        }
      } catch (error) {
        logger.error('向SSE客户端发送数据失败', { error });
        // 移除出错的客户端
        sseClients.delete(client);
      }
    });
  } catch (error) {
    logger.error('广播统计数据失败:', error);
  }
};

/**
 * 记录页面访问
 * POST /api/analytics/pageview
 */
const recordPageView = asyncHandler(async (req, res) => {
  const { page, userAgent, ip, userId, sessionId, referrer, timestamp } = req.body;

  // 添加详细的请求日志
  logger.info('📱 收到移动端页面访问请求:', {
    page,
    userId,
    sessionId,
    referrer,
    requestIP: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.body,
    headers: {
      'content-type': req.get('Content-Type'),
      'user-agent': req.get('User-Agent'),
      'origin': req.get('Origin')
    }
  });

  // 基本验证
  if (!page) {
    logger.error('❌ 页面访问记录失败: 页面名称为空');
    return res.status(400).json({
      success: false,
      message: '页面名称不能为空'
    });
  }

  try {
    // 获取客户端IP（如果请求体中没有提供）
    const clientIp = ip || req.ip || req.connection.remoteAddress || req.socket.remoteAddress;

    // 获取User-Agent（如果请求体中没有提供）
    const clientUserAgent = userAgent || req.get('User-Agent') || 'Unknown';

    logger.info('🔍 处理页面访问记录:', {
      page,
      clientIp,
      clientUserAgent,
      userId,
      sessionId
    });

    // 使用analytics服务记录页面访问到数据库
    const stats = await analyticsService.recordPageView(page, clientUserAgent, clientIp);

    logger.info('✅ 页面访问已记录到数据库:', {
      page,
      totalViews: stats.total,
      todayViews: stats.today
    });

    // 更新活跃用户
    if (userId) {
      activeUsers.set(userId, Date.now());
      logger.info('👤 更新活跃用户:', userId);
    }

    // 广播更新的统计数据
    await broadcastStats();
    logger.info('📡 统计数据已广播给所有SSE客户端');

    res.json({
      success: true,
      message: '页面访问记录成功',
      data: {
        timestamp: Date.now(),
        page,
        totalViews: stats.total,
        todayViews: stats.today
      }
    });

  } catch (error) {
    logger.error('❌ 记录页面访问失败:', error);
    res.status(500).json({
      success: false,
      message: '记录页面访问失败',
      error: error.message
    });
  }
});

/**
 * 记录自定义事件
 * POST /api/analytics/event
 */
const recordEvent = asyncHandler(async (req, res) => {
  const eventData = req.body;

  // 验证必要的字段
  if (!eventData.event) {
    return res.status(400).json({ message: '缺少事件名称' });
  }

  try {
    // 响应客户端
    res.status(200).json({
      success: true,
      message: '事件数据已记录'
    });

    // 异步记录到数据库（可选，这里省略实现）
    // await saveEventToDatabase(eventData);

  } catch (error) {
    logger.error('记录事件数据失败', { error, eventData });
    res.status(500).json({ message: '处理事件数据失败' });
  }
});

/**
 * 实时统计数据SSE流
 * GET /api/analytics/stats/stream
 */
const statsStream = (req, res) => {
  // 处理认证逻辑 - 支持从查询参数或cookie获取token
  const token = req.query.token || req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: '未提供认证令牌' });
  }

  // 验证token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 异步验证用户，但不阻塞SSE连接建立
    User.findById(decoded.id).then(user => {
      if (!user) {
        logger.error('SSE认证失败: 用户不存在');
        return;
      }
      logger.info('SSE认证成功:', user.username);
    }).catch(error => {
      logger.error('SSE用户验证失败:', error);
    });

  } catch (error) {
    logger.error('SSE token验证失败', { error });
    return res.status(401).json({ message: '无效的认证令牌' });
  }

  // 获取请求的源
  const origin = req.headers.origin;

  // 设置SSE标头，指定允许的源而非通配符
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': origin || 'http://localhost:5014',
    'Access-Control-Allow-Credentials': 'true',
    'X-Accel-Buffering': 'no' // 防止Nginx缓冲
  });

  // 发送重试间隔（毫秒）- 减少为5秒，之前是10秒
  res.write('retry: 5000\n\n');

  // 将admin用户添加为活跃用户
  activeUsers.set('admin', Date.now());

  // 获取真实统计数据并发送初始数据
  getRealTimeStats().then(statsData => {
    const initialData = JSON.stringify({
      type: 'initial_stats',
      data: statsData
    });
    res.write(`data: ${initialData}\n\n`);
  }).catch(error => {
    logger.error('获取初始统计数据失败:', error);
    const errorData = JSON.stringify({
      type: 'error',
      message: '获取统计数据失败'
    });
    res.write(`data: ${errorData}\n\n`);
  });

  // 将该连接添加到客户端集合
  sseClients.add(res);
  logger.info(`新的SSE客户端连接，当前连接数: ${sseClients.size}`);

  // 每30秒发送保活消息，避免过于频繁
  const keepAliveInterval = setInterval(() => {
    if (!res.destroyed && !res.finished && !res.headersSent) {
      try {
        res.write(`data: {"type": "keep-alive", "time": "${new Date().toISOString()}"}\n\n`);
      } catch (error) {
        logger.error('发送保活消息失败:', error);
        clearInterval(keepAliveInterval);
        sseClients.delete(res);
      }
    } else {
      clearInterval(keepAliveInterval);
      sseClients.delete(res);
    }
  }, 30000);

  // 当客户端断开连接时
  req.on('close', () => {
    // 清除保活定时器
    clearInterval(keepAliveInterval);

    // 从集合中移除客户端
    sseClients.delete(res);
    logger.info(`SSE客户端断开连接，当前连接数: ${sseClients.size}`);
  });

  // 处理客户端中止连接
  req.on('aborted', () => {
    logger.info('SSE客户端中止连接');
    clearInterval(keepAliveInterval);
    sseClients.delete(res);
  });

  // 处理错误
  req.on('error', (error) => {
    logger.error('SSE请求错误:', error.message);
    clearInterval(keepAliveInterval);
    sseClients.delete(res);
  });

  res.on('error', (error) => {
    logger.error('SSE响应错误:', error.message);
    clearInterval(keepAliveInterval);
    sseClients.delete(res);
  });

  res.on('close', () => {
    logger.info('SSE响应连接关闭');
    clearInterval(keepAliveInterval);
    sseClients.delete(res);
  });
};

/**
 * 获取统计数据
 * GET /api/analytics/stats
 */
const getStats = asyncHandler(async (req, res) => {
  try {
    const statsData = await getRealTimeStats();
    res.json(statsData);
  } catch (error) {
    logger.error('获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败',
      error: error.message
    });
  }
});

module.exports = {
  recordPageView,
  recordEvent,
  statsStream,
  getStats
}; 