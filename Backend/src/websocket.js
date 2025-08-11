const { Server } = require('socket.io');

// 存储在线用户
const onlineUsers = new Map();

// Redis连接配置（可选）
let redis = null;
let sub = null;
let redisAvailable = false;

// 尝试连接Redis（如果可用）
try {
  const Redis = require('ioredis');
  const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  };

  redis = new Redis(redisConfig);
  sub = new Redis(redisConfig);
  
  redis.on('connect', () => {
    console.log('✅ WebSocket Redis主客户端连接成功');
    redisAvailable = true;
  });
  
  redis.on('error', (err) => {
    console.warn('⚠️ WebSocket Redis连接失败，使用内存模式:', err.message);
    redisAvailable = false;
  });
  
  sub.on('connect', () => {
    console.log('✅ WebSocket Redis订阅客户端连接成功');
  });
  
  sub.on('error', (err) => {
    console.warn('⚠️ WebSocket Redis订阅失败:', err.message);
  });
} catch (error) {
  console.warn('⚠️ WebSocket Redis初始化失败，使用内存模式:', error.message);
  redisAvailable = false;
}

const setupWebSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // 连接处理
  io.on('connection', (socket) => {
    console.log('用户连接:', socket.id);

    // 用户加入房间
    socket.on('join_room', (data) => {
      const { room, userId } = data;
      socket.join(room);
      
      if (userId) {
        onlineUsers.set(socket.id, { userId, room });
      }
      
      console.log(`用户 ${userId || socket.id} 加入房间: ${room}`);
    });

    // 管理员加入仪表板房间
    socket.on('join_dashboard', (adminData) => {
      socket.join('dashboard');
      console.log('管理员加入仪表板:', adminData);
    });

    // 断开连接处理
    socket.on('disconnect', () => {
      const userInfo = onlineUsers.get(socket.id);
      if (userInfo) {
        console.log(`用户 ${userInfo.userId} 断开连接`);
        onlineUsers.delete(socket.id);
      }
    });
  });

  // 订阅Redis频道（如果Redis可用）
  if (redisAvailable && sub) {
    sub.subscribe('pv_update').then(() => {
      console.log('✅ 已订阅Redis PV更新频道');
      
      sub.on('message', (channel, message) => {
        if (channel === 'pv_update') {
          try {
            const data = JSON.parse(message);
            io.emit('pv_update', data);
          } catch (error) {
            console.error('解析PV更新消息错误:', error);
          }
        }
      });
    }).catch(error => {
      console.warn('⚠️ Redis订阅失败，PV实时更新将不可用:', error.message);
    });
  } else {
    console.warn('⚠️ Redis不可用，PV实时更新将不可用');
  }

  // 定期发送统计数据到仪表板
  const sendStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
      let onlineCount = 0;
      let hourlyTotal = 0;
      let totalPv = 0;

      if (redisAvailable && redis) {
        try {
          onlineCount = await redis.scard(`online:${today}`);
          
          const now = new Date();
          const hour = now.getHours();
          const hourlyKeys = await redis.keys(`pv:${today}:hour:${hour}:page:*`);

          if (hourlyKeys.length > 0) {
            const pipeline = redis.pipeline();
            hourlyKeys.forEach(key => pipeline.get(key));
            const results = await pipeline.exec();
            hourlyTotal = results.reduce((sum, result) => {
              return sum + (result[1] ? parseInt(result[1], 10) : 0);
            }, 0);
          }
          
          const pvKeys = await redis.keys(`pv:${today}:page:*`);
          if (pvKeys.length > 0) {
            const pipeline = redis.pipeline();
            pvKeys.forEach(key => pipeline.get(key));
            const results = await pipeline.exec();
            totalPv = results.reduce((sum, result) => {
              return sum + (result[1] ? parseInt(result[1], 10) : 0);
            }, 0);
          }
        } catch (redisError) {
          console.warn('⚠️ Redis统计数据获取失败:', redisError.message);
        }
      } else {
        onlineCount = onlineUsers.size;
      }
      
      io.to('dashboard').emit('stats_update', {
        timestamp: Date.now(),
        onlineCount,
        hourlyTotal,
        totalPv,
        hour: new Date().getHours(),
        redisAvailable
      });
    } catch (error) {
      console.error('发送统计数据错误:', error);
    }
  };

  // 每30秒发送一次统计数据
  setInterval(sendStats, 30000);

  return io;
};

module.exports = { setupWebSocket };
