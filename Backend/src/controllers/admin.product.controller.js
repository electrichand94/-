const Product = require('../models/product.model');
const Category = require('../models/category.model');
const AppError = require('../utils/appError');
const { ObjectId } = require('mongodb');
const Shop = require('../models/shop.model');
const mongoose = require('mongoose');

// 解析排序字符串为MongoDB排序对象
function parseSortString(sortStr) {
  const sortObj = {};
  if (sortStr.startsWith('-')) {
    sortObj[sortStr.substring(1)] = -1;
  } else {
    sortObj[sortStr] = 1;
  }
  return sortObj;
}

/**
 * 获取商品列表 (管理员)
 * GET /api/admin/products
 */
exports.getProducts = async (req, res, next) => {
  try {
    const {
      keyword = '',
      category = '',
      status = '',
      shopId = '',
      page = 1,
      limit = 10,
      sort = '-createdAt',
      minPrice,
      maxPrice,
      isFeatured
    } = req.query;

    // 构建查询条件
    const query = {};

    // 关键词搜索
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
        { brand: { $regex: keyword, $options: 'i' } },
        { category: { $regex: keyword, $options: 'i' } },
        { tags: { $in: [new RegExp(keyword, 'i')] } }
      ];
    }

    // 分类过滤
    if (category) {
      query.category = category;
    }

    // 状态过滤
    if (status) {
      if (status === 'out_of_stock') {
        query.stock = 0;
      } else {
        query.status = status;
      }
    }

    // 店铺过滤
    if (shopId) {
      query.shop = shopId;
    }

    // 价格过滤
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined) query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) query.price.$lte = Number(maxPrice);
    }

    // 推荐商品过滤
    if (isFeatured !== undefined) {
      query.isFeatured = isFeatured === 'true';
    }

    // 分页
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // 简化查询，避免复杂聚合导致的性能问题
    console.log('查询条件:', query);

    // 获取总数
    const total = await Product.countDocuments(query);
    console.log('商品总数:', total);

    // 获取商品数据
    const products = await Product.find(query)
      .populate('shop', 'name logo type rating.overall')
      .sort(parseSortString(sort))
      .skip(skip)
      .limit(limitNumber)
      .lean();

    console.log('查询到的商品数量:', products.length);

    // 格式化返回数据
    const formattedProducts = products.map(product => ({
      id: product._id,
      _id: product._id,
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      originalPrice: product.originalPrice || product.price || 0,
      images: product.images || [],
      category: product.category || '',
      brand: product.brand || '',
      stock: product.countInStock || 0,
      status: product.status || 'active',
      shopId: product.shop?._id || null,
      shopName: product.shop?.name || '',
      salesCount: product.salesCount || 0,
      isFeatured: product.isFeatured || false,
      tags: product.tags || [],
      specifications: product.specifications || {},
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    }));

    console.log('格式化后的商品数据样本:', formattedProducts.slice(0, 1));

    const response = {
      success: true,
      data: formattedProducts,
      pagination: {
        current: pageNumber,
        pageSize: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber)
      },
      total
    };

    console.log('API响应结构:', {
      success: response.success,
      dataLength: response.data.length,
      total: response.total,
      pagination: response.pagination
    });

    res.json(response);
  } catch (error) {
    console.error('获取商品列表错误:', error);
    next(error);
  }
};

/**
 * 获取商品详情 (管理员)
 * GET /api/admin/products/:id
 */
exports.getProduct = async (req, res, next) => {
  try {
    const productId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: '无效的商品ID'
      });
    }

    const product = await Product.findById(productId)
      .populate('shop', 'name logo type rating certification');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      });
    }

    res.json({
      success: true,
      data: {
        id: product._id,
        name: product.name,
        description: product.description,
        price: product.price,
        originalPrice: product.originalPrice,
        images: product.images,
        category: product.category,
        brand: product.brand,
        stock: product.stock || product.countInStock || 0,
        status: product.stock === 0 ? 'out_of_stock' : (product.status || 'active'),
        shopId: product.shop?._id,
        shopName: product.shop?.name,
        salesCount: product.salesCount || 0,
        isFeatured: product.isFeatured || false,
        tags: product.tags || [],
        specifications: product.specifications || {},
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 创建商品 (管理员)
 * POST /api/admin/products
 */
exports.createProduct = async (req, res, next) => {
  try {
    const productData = {
      ...req.body,
      countInStock: req.body.stock || 0
    };

    // 自动设置mainImage为images数组的第一个图片
    if (productData.images && productData.images.length > 0 && !productData.mainImage) {
      productData.mainImage = productData.images[0];
    }

    const product = new Product(productData);
    await product.save();

    res.status(201).json({
      success: true,
      data: product,
      message: '商品创建成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 更新商品 (管理员)
 * PUT /api/admin/products/:id
 */
exports.updateProduct = async (req, res, next) => {
  try {
    const productId = req.params.id;
    console.log(`[商品更新] 收到更新请求，ID=${productId}, 数据=`, JSON.stringify(req.body, null, 2));

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: '无效的商品ID'
      });
    }

    const updateData = { ...req.body };

    // 特别检查status字段
    if (updateData.status !== undefined) {
      console.log(`[商品更新] 包含状态更新: ${updateData.status}`);
      // 验证状态值
      if (!['active', 'inactive'].includes(updateData.status)) {
        return res.status(400).json({
          success: false,
          message: '无效的状态值，只能是 active 或 inactive'
        });
      }
    }

    if (updateData.stock !== undefined) {
      updateData.countInStock = updateData.stock;
    }

    // 如果更新了images数组，自动更新mainImage
    if (updateData.images && updateData.images.length > 0) {
      // 如果没有明确设置mainImage，或者当前mainImage不在新的images数组中
      if (!updateData.mainImage || !updateData.images.includes(updateData.mainImage)) {
        updateData.mainImage = updateData.images[0];
      }
    }

    // 使用lean()获取纯JavaScript对象
    const product = await Product.findByIdAndUpdate(
      productId,
      updateData,
      { new: true, runValidators: true }
    ).populate('shop', 'name logo type rating').lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      });
    }

    // 确保返回的数据包含shopId和id字段
    const responseData = {
      ...product,
      id: product._id,
      shopId: product.shop?._id || product.shopId
    };

    if (product.shop && typeof product.shop === 'object') {
      responseData.shopName = product.shop.name;
    }

    console.log(`[商品更新] 商品更新成功，ID=${productId}, 状态=${product.status}`);

    res.json({
      success: true,
      data: responseData,
      message: '商品更新成功'
    });
  } catch (error) {
    console.error(`[商品更新] 更新失败:`, error);
    next(error);
  }
};

/**
 * 删除商品 (管理员)
 * DELETE /api/admin/products/:id
 */
exports.deleteProduct = async (req, res, next) => {
  try {
    const productId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: '无效的商品ID'
      });
    }

    const product = await Product.findByIdAndDelete(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      });
    }

    res.json({
      success: true,
      message: '商品删除成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 批量删除商品 (管理员)
 * POST /api/admin/products/batch-delete
 */
exports.batchDeleteProducts = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请提供有效的商品ID列表'
      });
    }

    const result = await Product.deleteMany({
      _id: { $in: ids }
    });

    res.json({
      success: true,
      message: `成功删除 ${result.deletedCount} 个商品`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 批量更新商品 (管理员)
 * POST /api/admin/products/batch-update
 */
exports.batchUpdateProducts = async (req, res, next) => {
  try {
    const { ids, data } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请提供有效的商品ID列表'
      });
    }

    const updateData = { ...data };
    if (updateData.stock !== undefined) {
      updateData.countInStock = updateData.stock;
    }

    const result = await Product.updateMany(
      { _id: { $in: ids } },
      updateData
    );

    res.json({
      success: true,
      message: `成功更新 ${result.modifiedCount} 个商品`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 更新商品状态 (管理员)
 * PATCH /api/admin/products/:id/status
 */
exports.updateProductStatus = async (req, res, next) => {
  try {
    const productId = req.params.id;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: '无效的商品ID'
      });
    }

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值，只能是 active 或 inactive'
      });
    }

    console.log(`[商品状态更新] 开始更新商品状态: ID=${productId}, 状态=${status}`);

    // 确保只更新状态字段，并使用lean()获取纯JavaScript对象
    const product = await Product.findByIdAndUpdate(
      productId,
      { status },
      { new: true, runValidators: true }
    ).populate('shop', 'name logo type rating').lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      });
    }

    // 确认更新是否成功
    console.log(`[商品状态更新] 商品状态更新后:`, product.status);

    // 转换shop字段，确保前端能正确处理
    if (product.shop && typeof product.shop === 'object') {
      product.shopId = product.shop._id;
      product.shopName = product.shop.name;
    }

    // 确保返回的数据包含所有必要字段
    res.json({
      success: true,
      data: {
        ...product,
        id: product._id,  // 确保同时返回id和_id
        _id: product._id,
        status: status    // 明确返回更新后的状态
      },
      message: `商品已${status === 'active' ? '上架' : '下架'}`
    });
  } catch (error) {
    console.error('[商品状态更新] 错误:', error);
    next(error);
  }
};

/**
 * 批量更新商品状态 (管理员)
 * POST /api/admin/products/batch-status
 */
exports.batchUpdateStatus = async (req, res, next) => {
  try {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请提供有效的商品ID列表'
      });
    }

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值，只能是 active 或 inactive'
      });
    }

    console.log(`批量更新商品状态 IDs:${ids.join(',')} 状态:${status}`);

    const result = await Product.updateMany(
      { _id: { $in: ids } },
      { status }
    );

    res.json({
      success: true,
      message: `成功${status === 'active' ? '上架' : '下架'} ${result.modifiedCount} 个商品`
    });
  } catch (error) {
    console.error('批量更新商品状态错误:', error);
    next(error);
  }
};

// 获取所有分类
exports.getAllCategories = async (req, res, next) => {
  try {
    console.log('[管理员] 获取所有分类');
    const categories = await Category.find()
      .sort({ order: 1, name: 1 });

    // 查询每个分类的产品数量
    const categoriesWithCount = await Promise.all(categories.map(async (category) => {
      const productCount = await Product.countDocuments({ category: category._id });
      const doc = category.toObject();
      doc.productCount = productCount;
      return doc;
    }));

    res.json({
      success: true,
      data: categoriesWithCount
    });
  } catch (error) {
    console.error('[管理员] 获取分类列表失败:', error);
    next(error);
  }
};

// 获取分类树结构
exports.getCategoryTree = async (req, res, next) => {
  try {
    console.log('[管理员] 获取分类树结构');
    // 获取所有顶级分类
    const topLevelCategories = await Category.find({ parent: null })
      .sort({ order: 1, name: 1 });

    // 为每个顶级分类获取子分类和产品数量
    const categoryTree = await Promise.all(
      topLevelCategories.map(async (category) => {
        const children = await Category.find({ parent: category._id })
          .sort({ order: 1, name: 1 });

        // 获取当前分类的产品数量
        const productCount = await Product.countDocuments({
          $or: [
            { category: category._id },
            { category: { $in: children.map(c => c._id) } }
          ]
        });

        // 递归获取子分类信息
        const childrenWithDetails = await Promise.all(
          children.map(async (child) => {
            const grandchildren = await Category.find({ parent: child._id });
            const childProductCount = await Product.countDocuments({
              $or: [
                { category: child._id },
                { category: { $in: grandchildren.map(c => c._id) } }
              ]
            });

            const childObj = child.toObject();
            childObj.productCount = childProductCount;
            return childObj;
          })
        );

        const categoryObj = category.toObject();
        categoryObj.children = childrenWithDetails;
        categoryObj.productCount = productCount;
        return categoryObj;
      })
    );

    res.json({
      success: true,
      data: categoryTree
    });
  } catch (error) {
    console.error('[管理员] 获取分类树失败:', error);
    next(error);
  }
};

// 获取分类详情
exports.getCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    console.log(`[管理员] 获取分类详情: ${id}`);

    const category = await Category.findById(id);
    if (!category) {
      return next(new AppError('分类不存在', 404));
    }

    // 获取子分类
    const children = await Category.find({ parent: id });

    // 获取产品数量
    const productCount = await Product.countDocuments({
      $or: [
        { category: id },
        { category: { $in: children.map(c => c._id) } }
      ]
    });

    const result = category.toObject();
    result.children = children;
    result.productCount = productCount;

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error(`[管理员] 获取分类详情失败:`, error);
    next(error);
  }
};

// 创建分类
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, parent, status, sort } = req.body;
    console.log(`[管理员] 创建分类: ${name}`);

    // 检查分类名称是否已存在
    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      return next(new AppError('分类名称已存在', 400));
    }

    // 生成slug
    const slug = name.toLowerCase().replace(/\s+/g, '-');

    // 确定是否为顶级分类
    const isTopLevel = !parent;

    // 创建新分类
    const newCategory = new Category({
      name,
      slug,
      description,
      parent: parent || null,
      isTopLevel,
      isActive: status === 'active',
      order: sort || 0
    });

    await newCategory.save();

    res.status(201).json({
      success: true,
      data: newCategory
    });
  } catch (error) {
    console.error(`[管理员] 创建分类失败:`, error);
    next(error);
  }
};

// 更新分类
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, parent, status, sort } = req.body;
    console.log(`[管理员] 更新分类: ${id}`);

    const category = await Category.findById(id);
    if (!category) {
      return next(new AppError('分类不存在', 404));
    }

    // 如果更改了名称，检查是否与其他分类冲突
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({ name, _id: { $ne: id } });
      if (existingCategory) {
        return next(new AppError('分类名称已存在', 400));
      }

      // 更新slug
      category.slug = name.toLowerCase().replace(/\s+/g, '-');
    }

    // 更新字段
    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (parent !== undefined) {
      // 检查是否将分类设为自己的子分类，造成循环引用
      if (parent === id) {
        return next(new AppError('不能将分类设为自己的子分类', 400));
      }

      category.parent = parent || null;
      category.isTopLevel = !parent;
    }
    if (status !== undefined) category.isActive = status === 'active';
    if (sort !== undefined) category.order = sort;

    await category.save();

    res.json({
      success: true,
      data: category
    });
  } catch (error) {
    console.error(`[管理员] 更新分类失败:`, error);
    next(error);
  }
};

// 删除分类
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    console.log(`[管理员] 删除分类: ${id}`);

    // 检查分类是否存在
    const category = await Category.findById(id);
    if (!category) {
      return next(new AppError('分类不存在', 404));
    }

    // 检查是否有子分类
    const children = await Category.find({ parent: id });
    if (children.length > 0) {
      return next(new AppError('无法删除有子分类的分类，请先删除子分类', 400));
    }

    // 检查是否有产品使用此分类
    const productsCount = await Product.countDocuments({ category: id });
    if (productsCount > 0) {
      return next(new AppError(`无法删除分类，有 ${productsCount} 个产品属于该分类`, 400));
    }

    // 执行删除
    await Category.deleteOne({ _id: id });

    res.json({
      success: true,
      message: '分类已成功删除'
    });
  } catch (error) {
    console.error(`[管理员] 删除分类失败:`, error);
    next(error);
  }
};

module.exports = exports;
