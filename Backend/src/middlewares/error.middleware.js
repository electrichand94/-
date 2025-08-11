/**
 * 全局错误处理中间件
 * 统一处理应用中的错误，提供结构化的错误响应
 */

const AppError = require('../utils/appError');

// 开发环境错误处理
const sendErrorDev = (err, res) => {
  console.error('ERROR (DEV):', err);

  res.status(err.statusCode || 500).json({
    success: false,
    error: {
      message: err.message,
      code: err.code,
      stack: err.stack,
      details: err.details || null
    },
    timestamp: new Date().toISOString()
  });
};

// 生产环境错误处理
const sendErrorProd = (err, res) => {
  // 操作性错误: 可以安全地向客户端展示详情
  if (err.isOperational) {
    console.error(`ERROR (PROD): ${err.message}`);

    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
      code: err.code || 'ERROR',
      timestamp: new Date().toISOString()
    });
  } else {
    // 编程或其他未知错误: 不泄露错误详情
    console.error('ERROR (PROD):', err);

    res.status(500).json({
      success: false,
      message: '服务器内部错误',
      code: 'INTERNAL_SERVER_ERROR',
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * 格式化MongoDB错误
 */
const handleMongoDBErrors = (err) => {
  // CastError 处理 (例如: 无效的ObjectId)
  if (err.name === 'CastError') {
    return new AppError(`无效的${err.path}: ${err.value}`, 400);
  }

  // 重复键错误 (例如: 重复的用户名/邮箱)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    return new AppError(`${field} '${value}' 已存在，请使用其他值`, 400);
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(el => el.message);
    return new AppError(`输入数据无效: ${errors.join('. ')}`, 400);
  }

  return err;
};

/**
 * 全局错误处理中间件
 */
module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;

  // 记录请求信息，便于调试
  const requestInfo = {
    method: req.method,
    path: req.path,
    body: req.method !== 'GET' ? req.body : undefined,
    query: req.query,
    params: req.params,
    user: req.user ? req.user._id : 'not authenticated'
  };

  console.log('Request info:', JSON.stringify(requestInfo));

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    // 格式化常见的数据库错误为友好的错误消息
    let error = handleMongoDBErrors({ ...err });
    error.message = err.message;

    sendErrorProd(error, res);
  }
};

