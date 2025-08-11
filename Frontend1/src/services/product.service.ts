import api from '../utils/api';
import { getApiBaseUrl } from '../utils/config';
import { Product, Review } from '../types';

// 后端产品接口（包含_id字段）
export interface BackendProduct extends Omit<Product, 'id'> {
  _id: string;
  // 后端返回的shop字段可能是对象（populate后）或字符串（ObjectId）
  shop?: {
    _id: string;
    name: string;
    logo?: string;
    type?: string;
    rating?: any;
    certification?: any;
  } | string;
  // 后端字段映射
  countInStock?: number;
  numReviews?: number;
}

// 后端评论接口（包含_id字段）
export interface BackendReview extends Omit<Review, 'id'> {
  _id: string;
}

// 产品过滤接口定义
export interface ProductFilter {
  keyword?: string;
  category?: string;
  page?: number;
  limit?: number;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  inStock?: boolean;
  featured?: boolean;
}

// 产品列表响应接口
export interface ProductListResponse {
  products: BackendProduct[];
  page: number;
  pages: number;
  total: number;
}

// Banner接口定义
export interface Banner {
  id: string;
  title: string;
  image: string;
}

/**
 * 将后端数据模型映射为前端数据模型
 * 主要是添加id字段映射_id，并处理shop对象到shopName的转换
 */
const mapProduct = (product: BackendProduct): Product => {
  return {
    ...product,
    id: product._id,
    // 处理shop对象，提取shopName
    shopName: product.shop?.name || product.shopName,
    // 确保mainImage字段存在
    mainImage: product.mainImage || (product.images && product.images[0]) || '',
    // 处理其他可能缺失的字段
    stock: product.stock || product.countInStock || 0,
    salesCount: product.salesCount || 0,
    rating: product.rating || 0,
    reviewCount: product.reviewCount || product.numReviews || 0,
  };
};

/**
 * 映射产品列表
 */
const mapProducts = (products: BackendProduct[]): Product[] => {
  return products.map(mapProduct);
};

// 产品服务
const productService = {
  /**
   * 获取产品列表
   * @param filter 产品过滤条件
   */
  getProducts: async (filter: ProductFilter = {}): Promise<ProductListResponse> => {
    try {
      console.log(`正在请求产品列表数据，API基础URL: ${getApiBaseUrl()}`);
      console.log('过滤条件:', filter);

      const response = await api.get<ProductListResponse>('/products', filter);

      // 映射产品列表，添加id字段
      return {
        ...response,
        products: mapProducts(response.products)
      };
    } catch (error) {
      console.error('获取产品列表错误:', error);

      // 添加更详细的错误日志
      if (error instanceof Error) {
        console.error(`错误详情: ${error.message}`);
        console.error(`错误堆栈: ${error.stack}`);
      }

      // 检查网络连接
      try {
        console.log('正在测试API连接...');
        const response = await fetch(`${getApiBaseUrl()}/health`);
        console.log(`API健康检查响应: ${response.status}`);
      } catch (networkError) {
        console.error('API连接测试失败:', networkError);
      }

      throw error;
    }
  },

  /**
   * 获取产品详情
   * @param id 产品ID
   */
  getProductById: async (id: string): Promise<Product> => {
    try {
      console.log(`正在请求产品详情，ID: ${id}`);
      const product = await api.get<Product>(`/products/${id}`);
      return mapProduct(product);
    } catch (error) {
      console.error(`获取产品详情错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 获取推荐产品
   * @param id 当前产品ID
   * @param limit 限制数量
   */
  getRecommendedProducts: async (id: string, limit: number = 6): Promise<Product[]> => {
    try {
      const products = await api.get<Product[]>(`/products/${id}/recommended`, { limit });
      return mapProducts(products);
    } catch (error) {
      console.error(`获取推荐产品错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 添加产品评论
   * @param productId 产品ID
   * @param data 评论数据
   */
  addReview: async (productId: string, data: { rating: number; comment: string }): Promise<{ message: string; review: Review }> => {
    try {
      const response = await api.post<{ message: string; review: Review }>(`/products/${productId}/reviews`, data);
      return {
        ...response,
        review: {
          ...response.review,
          id: response.review._id
        }
      };
    } catch (error) {
      console.error(`添加评论错误 (产品ID: ${productId}):`, error);
      throw error;
    }
  },

  /**
   * 获取热门分类
   */
  getTopCategories: async (): Promise<{ _id: string; id?: string; count: number }[]> => {
    try {
      const categories = await api.get<{ _id: string; count: number }[]>('/products/categories/top');
      return categories.map(category => ({
        ...category,
        id: category._id
      }));
    } catch (error) {
      console.error('获取热门分类错误:', error);
      throw error;
    }
  },

  /**
   * 获取特色产品
   * @param limit 限制数量
   */
  getFeaturedProducts: async (limit: number = 6): Promise<Product[]> => {
    try {
      console.log(`正在请求特色产品数据，限制: ${limit}`);
      const response = await api.get<ProductListResponse>('/products', {
        featured: true,
        limit
      });
      return mapProducts(response.products);
    } catch (error) {
      console.error('获取特色产品错误:', error);

      // 添加更详细的错误日志
      if (error instanceof Error) {
        console.error(`错误详情: ${error.message}`);
      }

      throw error;
    }
  },

  /**
   * 获取畅销产品
   * @param limit 限制数量
   */
  getBestSellingProducts: async (limit: number = 6): Promise<Product[]> => {
    try {
      const response = await api.get<ProductListResponse>('/products', {
        sort: '-salesCount',
        limit
      });
      return mapProducts(response.products);
    } catch (error) {
      console.error('获取畅销产品错误:', error);
      throw error;
    }
  },

  /**
   * 获取打折产品
   * @param limit 限制数量
   */
  getDiscountedProducts: async (limit: number = 6): Promise<Product[]> => {
    try {
      const response = await api.get<ProductListResponse>('/products', {
        isOnSale: true,
        limit
      });
      return mapProducts(response.products);
    } catch (error) {
      console.error('获取打折产品错误:', error);
      throw error;
    }
  },

  /**
   * 按分类获取产品
   * @param category 分类名称
   * @param limit 限制数量
   */
  getProductsByCategory: async (category: string, limit: number = 10): Promise<Product[]> => {
    try {
      const response = await api.get<ProductListResponse>('/products', {
        category,
        limit
      });
      return mapProducts(response.products);
    } catch (error) {
      console.error(`按分类获取产品错误 (分类: ${category}):`, error);
      throw error;
    }
  },

  /**
   * 获取轮播图
   */
  getBanners: async (): Promise<Banner[]> => {
    try {
      console.log('正在请求轮播图数据');
      return await api.get<Banner[]>('/products/banners');
    } catch (error) {
      console.error('获取轮播图错误:', error);
      throw error;
    }
  },

  /**
   * 搜索产品
   * @param filter 搜索过滤条件
   */
  searchProducts: async (filter: ProductFilter = {}): Promise<ProductListResponse> => {
    try {
      console.log('正在搜索产品:', filter);
      const response = await api.get<ProductListResponse>('/products', filter);

      // 映射产品列表，添加id字段
      return {
        ...response,
        products: mapProducts(response.products)
      };
    } catch (error) {
      console.error('搜索产品错误:', error);
      throw error;
    }
  }
};

export default productService;
