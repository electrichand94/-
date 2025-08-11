import ApiService from './api';
import { clearCache } from '../utils/cache';
import { Product, PaginationParams, PaginatedResponse } from '../types';

// 请求去重缓存
const requestCache = new Map<string, Promise<any>>();

// 生成请求缓存键
const generateCacheKey = (url: string, params: any) => {
  return `${url}?${JSON.stringify(params)}`;
};

// 带去重的请求方法
const requestWithDeduplication = async <T>(
  url: string,
  params: any,
  requestFn: () => Promise<T>,
  cacheDuration = 1000 // 1秒内的重复请求会被去重
): Promise<T> => {
  const cacheKey = generateCacheKey(url, params);

  // 如果有正在进行的相同请求，直接返回
  if (requestCache.has(cacheKey)) {
    console.log(`🔄 请求去重: ${cacheKey}`);
    return requestCache.get(cacheKey);
  }

  // 创建新请求
  const requestPromise = requestFn().finally(() => {
    // 请求完成后，延迟清除缓存
    setTimeout(() => {
      requestCache.delete(cacheKey);
    }, cacheDuration);
  });

  // 缓存请求
  requestCache.set(cacheKey, requestPromise);

  return requestPromise;
};

// 商品查询参数
export interface ProductQueryParams extends PaginationParams {
  keyword?: string;
  category?: string;
  shopId?: string;
  status?: 'active' | 'inactive' | 'out_of_stock';
  isFeatured?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

// 商品创建/更新数据
export interface ProductFormData {
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category: string;
  shopId: string;
  stock: number;
  specifications: Record<string, string[]>;
  tags: string[];
  isFeatured: boolean;
  status: 'active' | 'inactive';
}

export interface ProductFilter {
  name?: string;
  category?: string;
  status?: 'active' | 'inactive';
  shopId?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface Category {
  id: string;
  _id: string;
  name: string;
  description?: string;
  parent?: string | Category;
  level: number;
  sort: number;
  status: 'active' | 'inactive';
  productCount: number;
  children?: Category[];
}

export interface CategoryFormData {
  name: string;
  description?: string;
  parent?: string;
  status: 'active' | 'inactive';
  sort: number;
}

// 商品服务
export class ProductService {
  // 获取商品列表
  static async getProducts(params: ProductQueryParams): Promise<PaginatedResponse<Product>> {
    return requestWithDeduplication(
      '/admin/products',
      params,
      async () => {
        console.log('请求商品列表，参数:', params);
        const response = await ApiService.get<any>('/admin/products', params);
        console.log('商品列表API原始响应:', response);

        // 响应拦截器已经处理了success检查和数据提取
        // 直接使用response，它应该包含完整的后端响应
        const products = (response.data || []).map((item: any) => {
          console.log('处理商品数据:', item.name, '状态:', item.status);
          return {
            id: item.id || item._id,
            _id: item._id || item.id,
            name: item.name,
            description: item.description,
            price: item.price,
            originalPrice: item.originalPrice,
            images: item.images || [],
            category: item.category,
            brand: item.brand,
            shopId: item.shopId || item.shop?._id || '',
            shopName: item.shopName || item.shop?.name || '',
            stock: item.stock || item.countInStock || 0,
            salesCount: item.salesCount || 0,
            status: item.status || 'active',
            specifications: item.specifications || {},
            tags: item.tags || [],
            isFeatured: item.isFeatured || false,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          };
        });

        console.log('转换后的商品数据:', products);

        return {
          data: products,
          total: response.total || response.pagination?.total || 0,
          page: response.pagination?.current || params.page || 1,
          limit: response.pagination?.pageSize || params.limit || 10,
          totalPages: response.pagination?.pages || Math.ceil((response.total || response.pagination?.total || 0) / (params.limit || 10)),
        };
      }
    );
  }

  // 获取商品详情
  static async getProduct(id: string): Promise<Product> {
    const response = await ApiService.get<any>(`/admin/products/${id}`);

    const item = response.data;
    return {
      id: item.id || item._id,
      _id: item._id || item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      originalPrice: item.originalPrice,
      images: item.images || [],
      category: item.category,
      brand: item.brand,
      shopId: item.shopId || '',
      shopName: item.shopName || '',
      stock: item.stock || 0,
      salesCount: item.salesCount || 0,
      status: item.status || 'active',
      specifications: item.specifications || {},
      tags: item.tags || [],
      isFeatured: item.isFeatured || false,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  // 创建商品
  static async createProduct(data: ProductFormData): Promise<Product> {
    // 转换前端数据格式到后端格式
    const backendData = {
      name: data.name,
      description: data.description,
      price: data.price,
      originalPrice: data.originalPrice,
      images: data.images,
      mainImage: data.images && data.images.length > 0 ? data.images[0] : undefined, // 设置主图为第一张图片
      category: data.category,
      brand: data.brand,
      shop: data.shopId,
      stock: data.stock,
      specifications: data.specifications,
      tags: data.tags,
      isFeatured: data.isFeatured,
    };

    const response = await ApiService.post<any>('/admin/products', backendData);

    const item = response.data;
    return {
      id: item.id || item._id,
      _id: item._id || item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      originalPrice: item.originalPrice,
      images: item.images || [],
      category: item.category,
      brand: item.brand,
      shopId: item.shopId || '',
      shopName: item.shopName || '',
      stock: item.stock || 0,
      salesCount: item.salesCount || 0,
      status: item.status || 'active',
      specifications: item.specifications || {},
      tags: item.tags || [],
      isFeatured: item.isFeatured || false,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  // 更新商品
  static async updateProduct(id: string, data: Partial<ProductFormData>): Promise<Product> {
    // 转换前端数据格式到后端格式
    const backendData: any = {};
    if (data.name) backendData.name = data.name;
    if (data.description) backendData.description = data.description;
    if (data.price !== undefined) backendData.price = data.price;
    if (data.originalPrice !== undefined) backendData.originalPrice = data.originalPrice;
    if (data.images) {
      backendData.images = data.images;
      // 自动设置mainImage为第一张图片
      if (data.images.length > 0) {
        backendData.mainImage = data.images[0];
      }
    }
    if (data.category) backendData.category = data.category;
    if (data.brand) backendData.brand = data.brand;
    if (data.shopId) backendData.shop = data.shopId;
    if (data.stock !== undefined) backendData.stock = data.stock;
    if (data.specifications) backendData.specifications = data.specifications;
    if (data.tags) backendData.tags = data.tags;
    if (data.isFeatured !== undefined) backendData.isFeatured = data.isFeatured;
    // 确保状态字段被传递
    if (data.status !== undefined) backendData.status = data.status;

    console.log(`更新商品(ID=${id})，状态=${data.status}`, backendData);

    const response = await ApiService.put<any>(`/admin/products/${id}`, backendData);
    console.log('商品更新API响应:', response);

    // 强制清除商品列表缓存
    clearCache('/admin/products');

    const item = response.data;
    return {
      id: item.id || item._id,
      _id: item._id || item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      originalPrice: item.originalPrice,
      images: item.images || [],
      category: item.category,
      brand: item.brand,
      shopId: item.shopId || item.shop?._id || '',
      shopName: item.shopName || item.shop?.name || '',
      stock: item.stock || item.countInStock || 0,
      salesCount: item.salesCount || 0,
      status: item.status || 'active',
      specifications: item.specifications || {},
      tags: item.tags || [],
      isFeatured: item.isFeatured || false,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  // 删除商品
  static async deleteProduct(id: string): Promise<void> {
    await ApiService.delete<any>(`/admin/products/${id}`);
  }

  // 批量删除商品
  static async batchDeleteProducts(ids: string[]): Promise<void> {
    await ApiService.post<any>('/admin/products/batch-delete', { ids });
  }

  // 批量更新商品
  static async batchUpdateProducts(ids: string[], data: any): Promise<void> {
    await ApiService.post<any>('/admin/products/batch-update', { ids, data });
  }

  // 更新商品状态
  static async updateProductStatus(id: string, status: 'active' | 'inactive'): Promise<Product> {
    console.log(`正在向API发送商品状态更新请求: ID=${id}, status=${status}`);

    try {
      const response = await ApiService.patch<any>(`/admin/products/${id}/status`, { status });
      console.log('收到状态更新响应:', response);

      // 确保返回的数据包含正确的状态
      let updatedProduct: Product;

      if (response.data) {
        updatedProduct = {
          ...response.data,
          id: response.data._id || response.data.id,
          status: status // 确保状态被正确设置
        };
      } else {
        // 如果响应没有包含完整数据，则获取最新商品数据
        updatedProduct = await ProductService.getProduct(id);
      }

      // 清除可能包含此商品的缓存
      clearCache('/admin/products');

      console.log('处理后的商品数据:', updatedProduct);
      return updatedProduct;
    } catch (error) {
      console.error('商品状态更新请求失败:', error);
      throw error;
    }
  }

  // 批量更新商品状态
  static async updateProductsStatus(ids: string[], status: 'active' | 'inactive'): Promise<void> {
    await ApiService.post('/admin/products/batch-status', { ids, status });
    // 清除商品列表缓存
    clearCache('/admin/products');
  }

  // 设置商品为推荐
  static async setProductFeatured(id: string, isFeatured: boolean): Promise<Product> {
    return await ApiService.patch<Product>(`/admin/products/${id}/featured`, { isFeatured });
  }

  // 更新商品库存
  static async updateProductStock(id: string, stock: number): Promise<Product> {
    return await ApiService.patch<Product>(`/admin/products/${id}/stock`, { stock });
  }

  // 获取商品分类列表
  static async getCategories(): Promise<string[]> {
    return await ApiService.get<string[]>('/admin/products/categories');
  }

  // 获取商品标签列表
  static async getTags(): Promise<string[]> {
    return await ApiService.get<string[]>('/admin/products/tags');
  }

  // 获取热门商品
  static async getPopularProducts(limit: number = 10): Promise<Product[]> {
    return await ApiService.get<Product[]>('/admin/products/popular', { limit });
  }

  // 获取推荐商品
  static async getFeaturedProducts(limit: number = 10): Promise<Product[]> {
    return await ApiService.get<Product[]>('/admin/products/featured', { limit });
  }

  // 获取低库存商品
  static async getLowStockProducts(threshold: number = 10): Promise<Product[]> {
    return await ApiService.get<Product[]>('/admin/products/low-stock', { threshold });
  }

  // 商品搜索建议
  static async getSearchSuggestions(keyword: string): Promise<string[]> {
    return await ApiService.get<string[]>('/admin/products/search-suggestions', { keyword });
  }

  // 导出商品数据
  static async exportProducts(params: ProductQueryParams): Promise<void> {
    await ApiService.download('/admin/products/export', 'products.xlsx');
  }

  // 导入商品数据
  static async importProducts(file: File): Promise<{
    success: number;
    failed: number;
    errors: string[];
  }> {
    return await ApiService.upload('/admin/products/import', file);
  }

  // 获取商品销售统计
  static async getProductSalesStats(id: string, period: 'day' | 'week' | 'month' = 'month'): Promise<{
    totalSales: number;
    totalRevenue: number;
    salesData: Array<{
      date: string;
      sales: number;
      revenue: number;
    }>;
  }> {
    return await ApiService.get(`/admin/products/${id}/sales-stats`, { period });
  }

  // 复制商品
  static async duplicateProduct(id: string): Promise<Product> {
    return await ApiService.post<Product>(`/admin/products/${id}/duplicate`);
  }

  // 获取商品评价统计
  static async getProductReviews(id: string, params: PaginationParams): Promise<PaginatedResponse<any>> {
    return await ApiService.get<PaginatedResponse<any>>(`/admin/products/${id}/reviews`, params);
  }

  // 获取商品访问统计
  static async getProductViewStats(id: string, period: 'day' | 'week' | 'month' = 'month'): Promise<{
    totalViews: number;
    uniqueViews: number;
    viewsData: Array<{
      date: string;
      views: number;
      uniqueViews: number;
    }>;
  }> {
    return await ApiService.get(`/admin/products/${id}/view-stats`, { period });
  }

  // 批量更新商品状态
  static async batchUpdateStatus(ids: string[], status: string): Promise<void> {
    return await ApiService.post('/admin/products/batch-status', { ids, status });
  }

  // 分类管理相关方法
  static async getCategories(): Promise<Category[]> {
    const response = await ApiService.get<any>('/admin/categories');
    console.log('获取分类列表响应:', response);

    // 将后端数据转换为前端所需格式
    return this.transformCategories(response.data || []);
  }

  static async getCategoryTree(): Promise<Category[]> {
    const response = await ApiService.get<any>('/admin/categories/tree');
    console.log('获取分类树响应:', response);

    // 将后端数据转换为前端所需格式
    return this.transformCategories(response.data || []);
  }

  static async getCategory(id: string): Promise<Category> {
    const response = await ApiService.get<any>(`/admin/categories/${id}`);
    return this.transformCategory(response.data);
  }

  static async createCategory(data: CategoryFormData): Promise<Category> {
    const response = await ApiService.post<any>('/admin/categories', data);
    return this.transformCategory(response.data);
  }

  static async updateCategory(id: string, data: CategoryFormData): Promise<Category> {
    const response = await ApiService.put<any>(`/admin/categories/${id}`, data);
    return this.transformCategory(response.data);
  }

  static async deleteCategory(id: string): Promise<void> {
    await ApiService.delete<any>(`/admin/categories/${id}`);
  }

  // 辅助方法：转换分类数据格式
  private static transformCategory(item: any): Category {
    return {
      id: item._id || item.id,
      _id: item._id || item.id,
      name: item.name,
      description: item.description,
      parent: item.parent,
      level: item.level || (item.parent ? 2 : 1),
      sort: item.order || item.sort || 0,
      status: item.isActive ? 'active' : 'inactive',
      productCount: item.productCount || 0,
      children: item.children ? this.transformCategories(item.children) : undefined
    };
  }

  private static transformCategories(items: any[]): Category[] {
    return items.map(item => this.transformCategory(item));
  }
}

export default ProductService;
