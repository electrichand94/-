const User = require('../models/user.model');
const mongoose = require('mongoose');

/**
 * 获取用户列表 (管理员)
 * GET /api/admin/users
 */
exports.getUsers = async (req, res, next) => {
  try {
    const {
      keyword = '',
      role = '',
      status = '',
      isAdmin = '',
      page = 1,
      limit = 10,
      sort = '-createdAt'
    } = req.query;

    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // 构建查询条件
    const query = {};

    // 关键词搜索
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } }
      ];
    }

    // 角色筛选
    if (role) {
      query.role = role;
    }

    // 状态筛选
    if (status) {
      query.status = status;
    }

    // 管理员筛选
    if (isAdmin !== '') {
      query.isAdmin = isAdmin === 'true';
    }

    // 获取总数
    const total = await User.countDocuments(query);

    // 获取用户列表
    const users = await User.find(query)
      .select('-password') // 不返回密码字段
      .sort(sort)
      .skip(skip)
      .limit(limitNumber);

    res.json({
      success: true,
      data: users,
      pagination: {
        current: pageNumber,
        pageSize: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber)
      },
      total
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取用户详情 (管理员)
 * GET /api/admin/users/:id
 */
exports.getUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    console.log(`获取用户详情请求 - 用户ID: ${userId}`);

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      console.log(`无效的用户ID: ${userId}`);
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    const user = await User.findById(userId).select('-password');

    if (!user) {
      console.log(`用户不存在: ${userId}`);
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    console.log(`成功获取用户详情: ${userId}`, JSON.stringify(user, null, 2));
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error(`获取用户详情错误: ${error.message}`, error.stack);
    next(error);
  }
};

/**
 * 创建用户 (管理员)
 * POST /api/admin/users
 */
exports.createUser = async (req, res, next) => {
  const startTime = Date.now();
  try {
    // 记录请求数据以便调试
    console.log('创建用户请求数据:', JSON.stringify(req.body));

    const {
      name,
      email,
      password,
      avatar,
      phone,
      role = 'customer', // 设置默认角色为customer
      isAdmin,
      status = 'active'  // 设置默认状态为active
    } = req.body;

    // 进行必要的字段验证
    if (!name || !email || !password) {
      console.log('创建用户失败: 缺少必要字段', { name, email, password: !!password });
      return res.status(400).json({
        success: false,
        message: '请提供用户名、邮箱和密码',
        fields: {
          name: !name ? '用户名不能为空' : null,
          email: !email ? '邮箱不能为空' : null,
          password: !password ? '密码不能为空' : null
        }
      });
    }

    // 检查角色是否有效
    const validRoles = ['customer', 'admin', 'seller', 'customer_service'];
    if (role && !validRoles.includes(role)) {
      console.log(`创建用户失败: 无效的角色 "${role}"`);
      return res.status(400).json({
        success: false,
        message: `无效的角色: ${role}`,
        validRoles
      });
    }

    // 检查邮箱是否已存在 - 使用索引优化查询
    const existingUser = await User.findOne({ email }).select('_id').lean();
    if (existingUser) {
      console.log(`创建用户失败: 邮箱 ${email} 已存在`);
      return res.status(400).json({
        success: false,
        message: '邮箱已存在',
        field: 'email'
      });
    }

    // 创建用户对象
    const userData = {
      name,
      email,
      password,
      role,
      status
    };

    // 添加可选字段，减少文档大小
    if (avatar) userData.avatar = avatar;
    if (phone) userData.phone = phone;
    if (isAdmin !== undefined) userData.isAdmin = isAdmin;

    console.log('即将创建用户:', JSON.stringify(userData, null, 2));

    // 创建用户
    const user = await User.create(userData);
    console.log('用户创建成功:', user._id);

    // 返回用户信息（不包含密码，只返回必要字段）
    const userResponse = await User.findById(user._id)
      .select('_id name email avatar role status createdAt')
      .lean();

    // 记录操作性能
    const duration = Date.now() - startTime;
    console.log(`创建用户操作完成，耗时: ${duration}ms`);

    res.status(201).json({
      success: true,
      data: userResponse,
      message: '用户创建成功'
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`创建用户错误，耗时: ${duration}ms`);
    console.error('创建用户错误:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是验证错误
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      console.log('验证错误详情:', messages);
      return res.status(400).json({
        success: false,
        message: '验证错误',
        errors: messages
      });
    }

    // 检查是否是MongoDB错误
    if (error.name === 'MongoServerError' && error.code === 11000) {
      console.log('MongoDB唯一索引错误:', error.keyValue);
      const field = Object.keys(error.keyValue)[0];
      const message = field === 'email' ? '邮箱已存在' : `${field}已存在`;
      return res.status(400).json({
        success: false,
        message,
        field
      });
    }

    next(error);
  }
};

/**
 * 更新用户 (管理员)
 * PUT /api/admin/users/:id
 */
exports.updateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    const updateData = { ...req.body };

    // 如果更新密码，需要加密
    if (updateData.password) {
      // 这里应该使用bcrypt加密密码，但为了简化示例，我们直接存储
      // 在实际项目中，应该在User模型的pre('save')中间件中处理密码加密
    }

    const user = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: user,
      message: '用户更新成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 删除用户 (管理员)
 * DELETE /api/admin/users/:id
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const userId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    // 不能删除自己
    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: '不能删除自己的账户'
      });
    }

    const user = await User.findByIdAndDelete(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      message: '用户删除成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 批量删除用户 (管理员)
 * POST /api/admin/users/batch-delete
 */
exports.batchDeleteUsers = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请提供有效的用户ID列表'
      });
    }

    // 不能删除自己
    if (ids.includes(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: '不能删除自己的账户'
      });
    }

    const result = await User.deleteMany({ _id: { $in: ids } });

    res.json({
      success: true,
      message: `成功删除 ${result.deletedCount} 个用户`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 更新用户状态 (管理员)
 * PATCH /api/admin/users/:id/status
 */
exports.updateUserStatus = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    if (!['active', 'inactive', 'banned'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: user,
      message: '用户状态更新成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取用户统计信息 (管理员)
 * GET /api/admin/users/stats
 */
exports.getUserStats = async (req, res, next) => {
  try {
    // 统计真实数据
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const bannedUsers = await User.countDocuments({ status: 'banned' });

    // 获取今天新注册的用户数
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const newUsersToday = await User.countDocuments({
      createdAt: { $gte: today }
    });

    // 添加测试数据 - 如果没有真实数据，返回模拟数据用于界面测试
    // 在实际生产环境可以删除这段代码
    const useMockData = totalUsers === 0;
    const responseData = useMockData ?
      {
        totalUsers: 125,
        activeUsers: 98,
        newUsersToday: 5,
        bannedUsers: 3
      } :
      {
        totalUsers,
        activeUsers,
        newUsersToday,
        bannedUsers
      };

    console.log('用户统计数据:', responseData);

    res.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('获取用户统计错误:', error);
    next(error);
  }
};

/**
 * 检查邮箱是否已存在
 * GET /api/admin/users/check-email
 */
exports.checkEmailExists = async (req, res, next) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱地址'
      });
    }

    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email });

    res.json({
      success: true,
      exists: !!existingUser
    });
  } catch (error) {
    console.error('检查邮箱错误:', error);
    next(error);
  }
};

/**
 * 搜索用户 (管理员)
 * GET /api/admin/users/search
 */
exports.searchUsers = async (req, res, next) => {
  try {
    const { keyword, limit = 10 } = req.query;

    if (!keyword) {
      return res.json({
        success: true,
        data: []
      });
    }

    const users = await User.find({
      $or: [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } }
      ]
    })
      .select('name email avatar phone')
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取用户订单列表 (管理员)
 * GET /api/admin/users/:id/orders
 */
exports.getUserOrders = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { page = 1, limit = 10 } = req.query;
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    // 检查用户是否存在
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 获取订单模型
    const Order = require('../models/order.model');

    // 获取用户订单总数
    const total = await Order.countDocuments({ user: userId });

    // 获取用户订单列表
    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // 格式化返回数据
    const formattedOrders = orders.map(order => ({
      _id: order._id,
      orderNo: order.orderNo || order._id,
      total: order.totalPrice || 0,
      status: order.status,
      createdAt: order.createdAt,
      items: order.orderItems || []
    }));

    res.json({
      success: true,
      data: formattedOrders,
      total,
      pagination: {
        current: pageNumber,
        pageSize: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取用户收藏列表 (管理员)
 * GET /api/admin/users/:id/favorites
 */
exports.getUserFavorites = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { page = 1, limit = 10 } = req.query;
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    // 检查用户是否存在
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 获取产品模型
    const Product = require('../models/product.model');

    // 获取用户收藏的商品ID列表
    const userWithFavorites = await User.findById(userId).select('wishlist');
    const favoriteIds = userWithFavorites?.wishlist || [];

    // 获取收藏总数
    const total = favoriteIds.length;

    // 分页获取收藏商品详情
    const paginatedFavoriteIds = favoriteIds.slice(skip, skip + limitNumber);

    // 获取商品详情
    const favoriteProducts = await Product.find({
      _id: { $in: paginatedFavoriteIds }
    }).lean();

    // 格式化返回数据
    const favorites = paginatedFavoriteIds.map(id => {
      const product = favoriteProducts.find(p => p._id.toString() === id.toString());
      return {
        _id: id,
        targetId: id,
        type: 'product',
        userId,
        createdAt: product?.createdAt || new Date(),
        target: product ? {
          _id: product._id,
          name: product.name,
          image: product.mainImage,
          price: product.price
        } : null
      };
    }).filter(item => item.target);

    res.json({
      success: true,
      data: favorites,
      total,
      pagination: {
        current: pageNumber,
        pageSize: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取用户资料 (管理员)
 * GET /api/admin/users/:id/profile
 */
exports.getUserProfile = async (req, res, next) => {
  try {
    const userId = req.params.id;
    console.log(`获取用户资料请求 - 用户ID: ${userId}`);

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      console.log(`无效的用户ID: ${userId}`);
      return res.status(400).json({
        success: false,
        message: '无效的用户ID'
      });
    }

    // 获取用户基本信息
    const user = await User.findById(userId).select('-password');
    if (!user) {
      console.log(`用户不存在: ${userId}`);
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 获取订单模型和用户订单统计
    const Order = require('../models/order.model');
    const orderCount = await Order.countDocuments({ user: userId });

    // 获取用户消费总额
    const orders = await Order.find({
      user: userId,
      status: { $in: ['completed', 'delivered'] } // 只计算已完成的订单
    }).lean();

    const totalSpent = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);
    const averageSpent = orderCount > 0 ? totalSpent / orderCount : 0;

    // 构建用户资料数据
    const profile = {
      nickname: user.nickname || user.name || "",
      gender: user.gender || "",
      birthday: user.birthday || "",
      level: user.level || 0,
      points: user.points || 0,
      balance: user.balance || 0,
      addresses: user.addresses || [],
      verification: {
        email: !!user.emailVerified,
        phone: !!user.phoneVerified,
        identity: !!user.identityVerified
      },
      stats: {
        totalOrders: orderCount,
        totalSpent: totalSpent,
        averageSpent: averageSpent,
        favoriteCount: user.wishlist ? user.wishlist.length : 0
      },
      lastLoginAt: user.lastLoginAt
    };

    console.log(`成功获取用户资料: ${userId}`, JSON.stringify(profile, null, 2));
    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error(`获取用户资料错误: ${error.message}`, error.stack);
    next(error);
  }
};

module.exports = exports;
