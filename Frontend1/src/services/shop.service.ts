import api from '../utils/api';
import { Shop, Product } from '../types';

// 后端店铺接口（包含_id字段）
export interface BackendShop extends Omit<Shop, 'id'> {
  _id: string;
}

// 店铺过滤接口定义
export interface ShopFilter {
  keyword?: string;
  category?: string;
  type?: string;
  status?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

// 店铺列表响应接口
export interface ShopListResponse {
  shops: BackendShop[];
  page: number;
  pages: number;
  total: number;
}

// 店铺商品列表响应接口
export interface ShopProductsResponse {
  products: Product[];
  page: number;
  pages: number;
  total: number;
}

// 创建店铺请求接口
export interface CreateShopRequest {
  name: string;
  description: string;
  logo?: string;
  banner?: string;
  categories: string[];
  contact?: {
    phone?: string;
    email?: string;
    wechat?: string;
    qq?: string;
    address?: {
      province?: string;
      city?: string;
      district?: string;
      detail?: string;
    };
  };
  announcement?: string;
  tags?: string[];
  shipping?: {
    freeShippingThreshold?: number;
    shippingFee?: number;
    supportedRegions?: string[];
    averageDeliveryTime?: number;
  };
  afterSales?: {
    returnPolicy?: string;
    warrantyPeriod?: number;
    supportRefund?: boolean;
    supportExchange?: boolean;
  };
}

// 映射后端店铺数据到前端格式
const mapShop = (backendShop: BackendShop): Shop => ({
  ...backendShop,
  id: backendShop._id
});

// 映射店铺列表
const mapShops = (backendShops: BackendShop[]): Shop[] =>
  backendShops.map(mapShop);

// 店铺服务
const shopService = {
  /**
   * 获取店铺列表
   * @param filter 店铺过滤条件
   */
  getShops: async (filter: ShopFilter = {}): Promise<ShopListResponse> => {
    try {
      console.log('正在请求店铺列表数据');
      console.log('过滤条件:', filter);

      const response = await api.get<{ success: boolean, data: ShopListResponse }>('/shops', filter);
      // 后端返回的数据结构是 { success: true, data: { shops, page, pages, total } }
      const data = response.data || response;

      // 映射店铺列表，添加id字段
      return {
        ...data,
        shops: mapShops(data.shops || [])
      };
    } catch (error) {
      console.error('获取店铺列表错误:', error);
      throw error;
    }
  },

  /**
   * 获取店铺详情
   * @param id 店铺ID
   */
  getShopById: async (id: string): Promise<Shop> => {
    try {
      console.log(`正在请求店铺详情，ID: ${id}`);
      const response = await api.get<{ success: boolean, data: BackendShop }>(`/shops/${id}`);
      // 后端返回的数据结构是 { success: true, data: shop }
      const shop = response.data || response;
      return mapShop(shop);
    } catch (error) {
      console.error(`获取店铺详情错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 创建店铺
   * @param shopData 店铺数据
   */
  createShop: async (shopData: CreateShopRequest): Promise<Shop> => {
    try {
      console.log('正在创建店铺:', shopData);
      const shop = await api.post<BackendShop>('/shops', shopData);
      return mapShop(shop);
    } catch (error) {
      console.error('创建店铺错误:', error);
      throw error;
    }
  },

  /**
   * 更新店铺信息
   * @param id 店铺ID
   * @param shopData 更新的店铺数据
   */
  updateShop: async (id: string, shopData: Partial<CreateShopRequest>): Promise<Shop> => {
    try {
      console.log(`正在更新店铺，ID: ${id}`, shopData);
      const shop = await api.put<BackendShop>(`/shops/${id}`, shopData);
      return mapShop(shop);
    } catch (error) {
      console.error(`更新店铺错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 删除店铺
   * @param id 店铺ID
   */
  deleteShop: async (id: string): Promise<void> => {
    try {
      console.log(`正在删除店铺，ID: ${id}`);
      await api.delete(`/shops/${id}`);
    } catch (error) {
      console.error(`删除店铺错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 获取店铺商品
   * @param id 店铺ID
   * @param filter 商品过滤条件
   */
  getShopProducts: async (id: string, filter: { category?: string; page?: number; limit?: number; sort?: string } = {}): Promise<ShopProductsResponse> => {
    try {
      console.log(`正在请求店铺商品，店铺ID: ${id}`, filter);
      const response = await api.get<{ success: boolean, data: ShopProductsResponse }>(`/shops/${id}/products`, filter);
      // 后端返回的数据结构是 { success: true, data: { products, page, pages, total } }
      return response.data || response;
    } catch (error) {
      console.error(`获取店铺商品错误 (店铺ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 关注/取消关注店铺
   * @param id 店铺ID
   */
  toggleFollowShop: async (id: string): Promise<{ isFollowing: boolean; followersCount: number }> => {
    try {
      console.log(`正在切换店铺关注状态，店铺ID: ${id}`);
      const response = await api.post<{ isFollowing: boolean; followersCount: number }>(`/shops/${id}/follow`);
      return response;
    } catch (error) {
      console.error(`切换店铺关注状态错误 (店铺ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 获取店铺统计信息
   * @param id 店铺ID
   */
  getShopStats: async (id: string): Promise<Shop['stats']> => {
    try {
      console.log(`正在请求店铺统计信息，店铺ID: ${id}`);
      const stats = await api.get<Shop['stats']>(`/shops/${id}/stats`);
      return stats;
    } catch (error) {
      console.error(`获取店铺统计信息错误 (店铺ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 搜索店铺
   * @param filter 搜索过滤条件
   */
  searchShops: async (filter: ShopFilter = {}): Promise<ShopListResponse> => {
    try {
      console.log('正在搜索店铺:', filter);
      const response = await api.get<{ success: boolean, data: ShopListResponse }>('/shops', filter);
      // 后端返回的数据结构是 { success: true, data: { shops, page, pages, total } }
      const data = response.data || response;

      // 映射店铺列表，添加id字段
      return {
        ...data,
        shops: mapShops(data.shops || [])
      };
    } catch (error) {
      console.error('搜索店铺错误:', error);
      throw error;
    }
  }
};

export default shopService;
