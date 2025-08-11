const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const AppError = require('../utils/appError');
const { getRolePermissions } = require('../utils/permissions');

// 创建简单的内存缓存
const permissionCache = {
  cache: {},
  get: function (key) {
    const item = this.cache[key];
    if (!item) return null;
    // 如果缓存项已过期，则删除并返回null
    if (item.expiry < Date.now()) {
      delete this.cache[key];
      return null;
    }
    return item.value;
  },
  set: function (key, value, ttl = 1800000) { // 默认30分钟
    this.cache[key] = {
      value: value,
      expiry: Date.now() + ttl
    };
  },
  flushAll: function () {
    this.cache = {};
  }
};

/**
 * 管理员认证中间件
 */
exports.adminAuth = async (req, res, next) => {
  try {
    let token;

    // 从请求头获取token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('未提供访问令牌', 401));
    }

    // 验证token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return next(new AppError('访问令牌无效', 403));
      } else if (error.name === 'TokenExpiredError') {
        return next(new AppError('访问令牌已过期', 403));
      } else {
        return next(error);
      }
    }

    // 查找用户
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('用户不存在', 401));
    }

    // 检查用户是否有管理权限
    if (!['admin', 'seller', 'customer_service'].includes(user.role)) {
      return next(new AppError('权限不足', 403));
    }

    // 检查账户是否激活
    if (!user.isActive) {
      return next(new AppError('账户已被禁用', 403));
    }

    // 将用户信息添加到请求对象
    req.user = {
      id: user._id,
      username: user.name,
      email: user.email,
      role: user.role,
      shopId: user.shopId,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * 从缓存获取角色权限，如果缓存中不存在则重新计算并缓存
 * @param {string} role 用户角色
 * @returns {Array} 权限列表
 */
const getCachedRolePermissions = (role) => {
  const cacheKey = `permissions_${role}`;
  let permissions = permissionCache.get(cacheKey);

  if (!permissions) {
    permissions = getRolePermissions(role);
    permissionCache.set(cacheKey, permissions);
  }

  return permissions;
};

/**
 * 权限检查中间件
 * @param {Array} permissions 需要的权限列表
 * @param {Boolean} requireAll 是否需要所有权限（默认false，只需要其中一个）
 */
exports.checkPermission = (permissions = [], requireAll = false) => {
  return (req, res, next) => {
    try {
      const user = req.user;

      if (!user) {
        return next(new AppError('用户未认证', 401));
      }

      // 获取用户权限
      const userPermissions = getCachedRolePermissions(user.role);

      // 检查权限
      let hasPermission = false;

      if (requireAll) {
        hasPermission = permissions.every(permission => userPermissions.includes(permission));
      } else {
        hasPermission = permissions.some(permission => userPermissions.includes(permission));
      }

      if (!hasPermission) {
        return next(new AppError('权限不足', 403));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * 店铺权限检查中间件
 * 确保用户只能访问自己的店铺资源
 */
exports.checkShopPermission = (req, res, next) => {
  try {
    const user = req.user;
    const shopId = req.params.shopId || req.body.shopId || req.query.shopId;

    if (!shopId) {
      return next();
    }

    // 超级管理员可以访问所有店铺
    if (user.role === 'admin') {
      return next();
    }

    // 商家和客服只能访问自己店铺的资源
    if (user.role === 'seller' || user.role === 'customer_service') {
      if (!user.shopId || user.shopId.toString() !== shopId) {
        return next(new AppError('无权访问此店铺资源', 403));
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * 角色检查中间件
 * @param {Array} roles 允许的角色列表
 */
exports.checkRole = (roles = []) => {
  return (req, res, next) => {
    try {
      const user = req.user;

      if (!user) {
        return next(new AppError('用户未认证', 401));
      }

      if (!roles.includes(user.role)) {
        return next(new AppError('角色权限不足', 403));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * 清除权限缓存
 */
exports.clearPermissionCache = () => {
  permissionCache.flushAll();
  console.log('权限缓存已清除');
};

module.exports = exports;
