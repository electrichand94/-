import ApiService from './api';

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalProfit: number;
  newUsers: number;
  trends: {
    orders: number;
    revenue: number;
    profit: number;
    users: number;
  };
}

export interface SalesTrendData {
  months: string[];
  sales: number[];
}

export interface RegionData {
  name: string;
  value: number;
  color: string;
}

export interface OrderStatsData {
  dates: string[];
  totalOrders: number[];
  abnormalOrders: number[];
}

export interface SalesTrendParams {
  period?: 'day' | 'month' | 'year';
  shopId?: string;
}

class DashboardService {
  // 获取仪表板统计数据
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      const response = await ApiService.get<{ success: boolean; data: DashboardStats }>('/admin/dashboard/stats');
      if (!response || !response.success) {
        throw new Error('获取仪表板统计数据失败');
      }
      return response.data;
    } catch (error) {
      console.error('获取仪表板统计数据失败:', error);
      throw error;
    }
  }

  // 获取销售趋势数据
  static async getSalesTrend(params: SalesTrendParams = {}): Promise<SalesTrendData> {
    try {
      console.log('调用销售趋势API，参数:', params);
      const response = await ApiService.get<{ success: boolean; data: SalesTrendData }>('/admin/dashboard/sales-trend', params);
      console.log('销售趋势API响应:', response);

      if (!response || !response.success) {
        throw new Error('获取销售趋势数据失败');
      }
      return response.data;
    } catch (error) {
      console.error('获取销售趋势数据失败:', error);
      throw error;
    }
  }

  // 获取地区统计数据
  static async getRegionStats(): Promise<RegionData[]> {
    try {
      const response = await ApiService.get<{ success: boolean; data: RegionData[] }>('/admin/dashboard/region-stats');
      if (!response || !response.success) {
        throw new Error('获取地区统计数据失败');
      }
      return response.data;
    } catch (error) {
      console.error('获取地区统计数据失败:', error);
      throw error;
    }
  }

  // 获取订单统计数据
  static async getOrderStats(): Promise<OrderStatsData> {
    try {
      const response = await ApiService.get<{ success: boolean; data: OrderStatsData }>('/admin/dashboard/order-stats');
      if (!response || !response.success) {
        throw new Error('获取订单统计数据失败');
      }
      return response.data;
    } catch (error) {
      console.error('获取订单统计数据失败:', error);
      throw error;
    }
  }
}

export default DashboardService;
