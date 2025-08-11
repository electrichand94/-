import api from '../utils/api';
import { Order, OrderItem, ShippingAddress, PaymentResult, OrderStatus } from '../types';
import testOrders from '../utils/testOrders';
import storage from '../utils/storage';

// 后端订单商品接口
export interface BackendOrderItem {
  product: string;
  name: string;
  image: string;
  price: number;
  qty: number; // 后端使用qty而不是quantity
  specifications?: Record<string, string>;
}

// 后端订单接口（包含_id字段）
export interface BackendOrder extends Omit<Order, 'id' | 'orderItems' | 'orderNumber'> {
  _id: string;
  orderNo: string; // 后端使用orderNo而不是orderNumber
  orderStatus: string; // 后端使用orderStatus而不是status
  orderItems: BackendOrderItem[];
}

// 创建订单请求接口
export interface CreateOrderRequest {
  orderItems: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  itemsPrice: number;
  taxPrice: number;
  shippingPrice: number;
  totalPrice: number;
}

// 物流信息接口
export interface LogisticsInfo {
  trackingNumber: string;
  shippingCompany: string;
  shippingCompanyName: string;
  status: string;
  estimatedDeliveryTime?: string;
  lastUpdateTime?: string;
  trackingInfo: Array<{
    time: string;
    location?: string;
    description: string;
  }>;
}

// 订单服务
const orderService = {
  /**
   * 创建新订单
   * @param orderData 订单数据
   */
  createOrder: async (orderData: CreateOrderRequest): Promise<Order> => {
    try {
      const backendOrder = await api.post<BackendOrder>('/orders', orderData);
      // 将后端返回的_id映射为前端期望的id
      return {
        ...backendOrder,
        id: backendOrder._id,
        orderNumber: backendOrder.orderNo,
        status: backendOrder.orderStatus,
      } as Order;
    } catch (error) {
      console.error('创建订单错误:', error);
      throw error;
    }
  },

  /**
   * 获取当前用户的所有订单
   */
  getMyOrders: async (params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    orders: Order[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> => {
    try {
      console.log('获取订单列表，参数:', params);

      // 检查用户认证状态
      const token = await storage.user.getToken();
      const user = await storage.user.getUserInfo();
      console.log('订单列表 - 用户认证状态:', {
        hasToken: !!token,
        hasUser: !!user,
        userId: user?.id || user?._id
      });

      if (!token) {
        throw new Error('用户未登录，无法获取订单列表');
      }

      // 构建查询参数
      const queryParams = new URLSearchParams();
      if (params?.status && params.status !== 'all') {
        queryParams.append('status', params.status);
      }
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const queryString = queryParams.toString();
      const url = queryString ? `/orders?${queryString}` : '/orders';

      console.log('调用订单API:', url);

      const response = await api.get<{
        orders: BackendOrder[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          pages: number;
        };
      }>(url);

      console.log('API响应:', response);

      // 转换后端订单格式为前端格式
      const orders: Order[] = response.orders.map(backendOrder => ({
        id: backendOrder._id,
        orderNumber: backendOrder.orderNo || backendOrder.orderNumber || backendOrder._id,
        userId: backendOrder.user,
        orderItems: backendOrder.orderItems.map(item => ({
          id: item.product || item.id,
          productId: item.product || item.productId,
          name: item.name,
          image: item.image,
          price: Number(item.price) || 0,
          quantity: Number(item.qty || item.quantity) || 0,
          specifications: item.specifications
        })),
        shippingAddress: backendOrder.shippingAddress,
        paymentMethod: backendOrder.paymentMethod || 'alipay',
        paymentResult: backendOrder.paymentResult,
        itemsPrice: backendOrder.itemsPrice || 0,
        shippingPrice: backendOrder.shippingPrice || 0,
        taxPrice: backendOrder.taxPrice || 0,
        discountPrice: backendOrder.discountPrice,
        totalPrice: backendOrder.totalPrice || backendOrder.totalAmount || 0,
        isPaid: backendOrder.isPaid || false,
        paidAt: backendOrder.paidAt,
        isDelivered: backendOrder.isDelivered || false,
        deliveredAt: backendOrder.deliveredAt,
        trackingNumber: backendOrder.trackingNumber,
        status: backendOrder.orderStatus as OrderStatus,
        note: backendOrder.note,
        couponCode: backendOrder.couponCode,
        createdAt: backendOrder.createdAt,
        updatedAt: backendOrder.updatedAt,
      }));

      console.log('转换后的订单数据:', orders);

      return {
        orders,
        pagination: response.pagination
      };
    } catch (error) {
      console.error('获取订单列表错误:', error);
      if (error.response) {
        console.error('错误响应:', error.response.status, error.response.data);
      }

      // 在开发环境中，如果API调用失败，返回测试数据
      if (__DEV__) {
        console.log('API调用失败，使用测试订单数据');
        const mockOrders = testOrders.createTestOrders();

        // 根据状态过滤测试数据
        let filteredOrders = mockOrders;
        if (params?.status && params.status !== 'all') {
          filteredOrders = mockOrders.filter(order => order.status === params.status);
        }

        // 模拟分页
        const page = params?.page || 1;
        const limit = params?.limit || 10;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedOrders = filteredOrders.slice(startIndex, endIndex);

        return {
          orders: paginatedOrders,
          pagination: {
            page,
            limit,
            total: filteredOrders.length,
            pages: Math.ceil(filteredOrders.length / limit)
          }
        };
      }

      throw error;
    }
  },

  /**
   * 获取订单详情
   * @param id 订单ID
   */
  getOrderById: async (id: string): Promise<Order> => {
    try {
      console.log('获取订单详情，订单ID:', id);

      // 检查用户认证状态
      const token = await storage.user.getToken();
      if (!token) {
        throw new Error('用户未登录，无法获取订单详情');
      }

      const response = await api.get<Order>(`/orders/${id}`);
      console.log('从API获取订单成功:', response);

      // 后端现在直接返回格式化的数据，无需转换
      return response;

    } catch (error) {
      console.error('获取订单详情错误:', error);
      if (error.response) {
        console.error('错误响应:', error.response.status, error.response.data);
      }
      throw error;
    }
  },

  /**
   * 更新订单为已支付
   * @param orderId 订单ID
   * @param paymentResult 支付结果
   */
  updateOrderToPaid: async (orderId: string, paymentResult: PaymentResult): Promise<Order> => {
    try {
      return await api.put<Order>(`/orders/${orderId}/pay`, { paymentResult });
    } catch (error) {
      console.error('更新订单支付状态错误:', error);
      throw error;
    }
  },

  /**
   * 取消订单
   */
  cancelOrder: async (orderId: string): Promise<Order> => {
    try {
      const response = await api.put<BackendOrder>(`/orders/${orderId}/cancel`);
      return {
        ...response,
        id: response._id,
        status: response.orderStatus,
      };
    } catch (error) {
      console.error('取消订单错误:', error);
      throw error;
    }
  },

  /**
   * 确认收货
   */
  confirmDelivery: async (orderId: string): Promise<Order> => {
    try {
      console.log('正在确认收货, 订单ID:', orderId);

      // 检查用户认证状态
      const token = await storage.user.getToken();
      if (!token) {
        console.error('确认收货失败: 用户未登录');
        throw new Error('用户未登录，请先登录');
      }

      // 使用正确的API路径 - 发送POST请求到确认收货端点
      const response = await api.post<any>(`/orders/${orderId}/confirm-delivery`);
      console.log('确认收货API响应:', response);

      // 处理后端返回的数据格式
      if (response && typeof response === 'object') {
        // 确保返回对象有正确的结构
        return {
          ...response,
          id: response._id || response.id,
          orderNumber: response.orderNumber || response.orderNo || response._id || response.id,
          status: response.status || response.orderStatus || '已完成',
          isDelivered: true,
          deliveredAt: response.deliveredAt || new Date().toISOString()
        };
      }

      throw new Error('服务器返回的数据格式不正确');
    } catch (error) {
      console.error('确认收货错误:', error);

      // 如果是开发环境，提供模拟成功响应
      if (__DEV__) {
        console.log('在开发环境中模拟确认收货成功');

        // 寻找测试订单并更新状态
        const mockOrders = testOrders.createTestOrders();
        const order = mockOrders.find(o => o.id === orderId);

        if (order) {
          const updatedOrder = {
            ...order,
            status: '已完成',
            isDelivered: true,
            deliveredAt: new Date().toISOString()
          };

          return updatedOrder;
        }
      }

      // 更详细的错误信息
      if (error.response) {
        const statusCode = error.response.status;
        const errorMessage = error.response.data?.message || '服务器错误';

        switch (statusCode) {
          case 401:
            throw new Error('登录已过期，请重新登录');
          case 403:
            throw new Error('没有权限执行此操作');
          case 404:
            throw new Error('订单不存在或已被删除');
          case 400:
            throw new Error(`操作失败: ${errorMessage}`);
          default:
            throw new Error(`确认收货失败(${statusCode}): ${errorMessage}`);
        }
      }

      throw error;
    }
  },

  /**
   * 申请退款
   */
  requestRefund: async (orderId: string, refundData: {
    reason: string;
    description: string;
  }): Promise<{ message: string; order: Order }> => {
    try {
      const response = await api.post<{ message: string; order: BackendOrder }>(`/orders/${orderId}/refund`, refundData);
      return {
        message: response.message,
        order: {
          ...response.order,
          id: response.order._id,
          orderNumber: response.order.orderNo || response.order.orderNumber || response.order._id,
          status: response.order.orderStatus,
        }
      };
    } catch (error) {
      console.error('申请退款失败:', error);
      throw error;
    }
  },

  /**
   * 申请退款
   */
  requestRefund: async (orderId: string, refundData: { reason: string; description?: string }): Promise<Order> => {
    try {
      const response = await api.post<BackendOrder>(`/orders/${orderId}/refund`, refundData);
      return {
        ...response,
        id: response._id,
        status: response.orderStatus,
      };
    } catch (error) {
      console.error('申请退款错误:', error);
      throw error;
    }
  },

  /**
   * 获取用户订单列表
   */
  getUserOrders: async (params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<Order[]> => {
    try {
      // 在开发环境中使用模拟数据
      if (__DEV__) {
        console.log('使用测试订单数据 - getUserOrders');
        await new Promise(resolve => setTimeout(resolve, 300));
        let orders = testOrders.createTestOrders();

        // 根据状态过滤
        if (params?.status && params.status !== 'all') {
          orders = orders.filter(order => order.status === params.status);
        }

        return orders;
      }

      const queryParams = new URLSearchParams();
      if (params?.status) queryParams.append('status', params.status);
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const response = await api.get<BackendOrder[]>(`/orders/my?${queryParams.toString()}`);

      return response.map(order => ({
        ...order,
        id: order._id,
        status: order.orderStatus,
      }));
    } catch (error) {
      console.error('获取订单列表错误:', error);
      // 如果API调用失败，在开发环境中返回测试数据
      if (__DEV__) {
        console.log('API调用失败，使用测试数据 - getUserOrders');
        let orders = testOrders.createTestOrders();
        if (params?.status && params.status !== 'all') {
          orders = orders.filter(order => order.status === params.status);
        }
        return orders;
      }
      throw error;
    }
  },

  /**
   * 更新订单状态
   */
  updateOrderStatus: async (orderId: string, status: string): Promise<void> => {
    try {
      console.log(`更新订单状态: ${orderId} -> ${status}`);

      // 检查用户认证状态
      const token = await storage.user.getToken();
      console.log('当前用户token:', token ? '存在' : '不存在');

      const response = await api.put(`/orders/${orderId}/status`, { status });
      console.log('订单状态更新成功:', response.data);
    } catch (error) {
      console.error('更新订单状态错误:', error);
      if (error.response) {
        console.error('错误响应:', error.response.status, error.response.data);
      }
      throw error;
    }
  },

  /**
   * 获取订单统计信息
   */
  getOrderStats: async (): Promise<{
    待付款: number;
    待发货: number;
    已发货: number;
    已完成: number;
    已取消: number;
    已退款: number;
    退款中: number;
  }> => {
    try {
      console.log('获取订单统计信息');

      // 检查用户认证状态
      const token = await storage.user.getToken();
      if (!token) {
        console.log('用户未登录，返回默认统计');
        return {
          待付款: 0,
          待发货: 0,
          已发货: 0,
          已完成: 0,
          已取消: 0,
          已退款: 0,
          退款中: 0,
        };
      }

      const response = await api.get<{
        待付款: { count: number; totalAmount: number };
        待发货: { count: number; totalAmount: number };
        已发货: { count: number; totalAmount: number };
        已完成: { count: number; totalAmount: number };
        已取消: { count: number; totalAmount: number };
        已退款: { count: number; totalAmount: number };
        退款中: { count: number; totalAmount: number };
      }>('/orders/stats');

      console.log('订单统计API响应:', response);

      // 提取计数信息
      return {
        待付款: response.待付款?.count || 0,
        待发货: response.待发货?.count || 0,
        已发货: response.已发货?.count || 0,
        已完成: response.已完成?.count || 0,
        已取消: response.已取消?.count || 0,
        已退款: response.已退款?.count || 0,
        退款中: response.退款中?.count || 0,
      };
    } catch (error) {
      console.error('获取订单统计错误:', error);

      // 如果API调用失败，在开发环境中返回模拟数据
      if (__DEV__) {
        console.log('API调用失败，使用模拟统计数据');
        const mockOrders = testOrders.createTestOrders();
        const stats = {
          待付款: 0,
          待发货: 0,
          已发货: 0,
          已完成: 0,
          已取消: 0,
          已退款: 0,
          退款中: 0,
        };

        mockOrders.forEach(order => {
          if (stats.hasOwnProperty(order.status)) {
            stats[order.status as keyof typeof stats]++;
          }
        });

        return stats;
      }

      // 生产环境返回默认值
      return {
        待付款: 0,
        待发货: 0,
        已发货: 0,
        已完成: 0,
        已取消: 0,
        已退款: 0,
        退款中: 0,
      };
    }
  },

  /**
   * 获取订单物流信息
   * @param orderId 订单ID
   */
  getOrderTracking: async (orderId: string): Promise<LogisticsInfo | null> => {
    try {
      console.log('获取订单物流信息，订单ID:', orderId);

      const response = await api.get<LogisticsInfo>(`/orders/${orderId}/tracking`);
      console.log('物流信息获取成功:', response);
      return response;
    } catch (error) {
      console.error('获取物流信息失败:', error);

      // 如果API调用失败，在开发环境中返回模拟数据
      if (__DEV__) {
        console.log('API调用失败，返回模拟物流数据');
        // 根据orderId从测试订单中找到对应的订单
        const mockOrders = testOrders.createTestOrders();
        const order = mockOrders.find(o => o.id === orderId);

        if (order?.trackingNumber) {
          const currentDate = new Date();
          const deliveryDate = new Date(currentDate);
          deliveryDate.setDate(deliveryDate.getDate() + 3); // 预计三天后送达

          // 创建模拟物流数据
          return {
            trackingNumber: order.trackingNumber,
            shippingCompany: order.shippingCompany || 'SF',
            shippingCompanyName: order.shippingCompany === 'SF' ? '顺丰速运' :
              order.shippingCompany === 'EMS' ? '中国邮政EMS' : '京东物流',
            status: '运输中',
            estimatedDeliveryTime: deliveryDate.toLocaleDateString(),
            lastUpdateTime: currentDate.toLocaleString(),
            trackingInfo: [
              {
                time: currentDate.toLocaleString(),
                location: '配送中心',
                description: '快件已从配送中心发出，正在配送途中'
              },
              {
                time: new Date(currentDate.setHours(currentDate.getHours() - 6)).toLocaleString(),
                location: '转运中心',
                description: '快件已到达转运中心，即将开始派送'
              },
              {
                time: new Date(currentDate.setHours(currentDate.getHours() - 12)).toLocaleString(),
                location: '发货仓库',
                description: '商家已发货'
              }
            ]
          };
        }
      }

      return null;
    }
  },
};

export default orderService;

