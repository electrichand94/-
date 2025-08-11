import api from '../utils/api';
import NetInfo from '@react-native-community/netinfo';
import apiClient from '../utils/apiClient';

// 支付方式枚举
export enum PaymentMethod {
  ALIPAY = 'alipay',
  WECHAT = 'wechat',
  UNIONPAY = 'unionpay',
  BALANCE = 'balance',
}

// 支付状态枚举
export enum PaymentStatus {
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

// 支付请求参数
export interface PaymentRequest {
  orderId: string;
  paymentMethod: PaymentMethod;
}

// 支付响应
export interface PaymentResponse {
  paymentId: string;
  orderId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paymentUrl?: string; // 支付页面URL（用于跳转）
  qrCode?: string; // 二维码数据（用于扫码支付）
  deepLink?: string; // 深度链接（用于唤起APP）
  expiresAt: string;
  createdAt: string;
}

// 支付结果确认请求
export interface PaymentConfirmRequest {
  success: boolean;
  timestamp: string;
  paymentMethod: string;
  transactionId?: string;
}

// 支付结果
export interface PaymentResult {
  paymentId: string;
  orderId: string;
  status: PaymentStatus;
  transactionId?: string; // 第三方交易号
  paidAt?: string;
  failureReason?: string;
}

// 退款请求参数
export interface RefundRequest {
  paymentId: string;
  amount: number;
  reason: string;
}

// 退款响应
export interface RefundResponse {
  refundId: string;
  paymentId: string;
  amount: number;
  status: 'pending' | 'success' | 'failed';
  refundedAt?: string;
}

// 支付服务
const paymentService = {
  /**
   * 创建支付订单
   */
  createPayment: async (params: PaymentRequest): Promise<PaymentResponse> => {
    try {
      const response = await api.post<PaymentResponse>('/payment/create', params);
      return response;
    } catch (error) {
      console.error('创建支付订单失败:', error);
      throw error;
    }
  },

  /**
   * 查询支付状态
   */
  getPaymentStatus: async (paymentId: string): Promise<PaymentResult> => {
    try {
      const response = await api.get<PaymentResult>(`/payment/${paymentId}/status`);
      return response;
    } catch (error) {
      console.error('查询支付状态失败:', error);
      throw error;
    }
  },

  /**
   * 取消支付
   */
  cancelPayment: async (paymentId: string): Promise<{ message: string }> => {
    try {
      const response = await api.put<{ message: string }>(`/payment/${paymentId}/cancel`);
      return response;
    } catch (error) {
      console.error('取消支付失败:', error);
      throw error;
    }
  },

  /**
   * 申请退款
   */
  requestRefund: async (params: RefundRequest): Promise<RefundResponse> => {
    try {
      const response = await api.post<RefundResponse>('/payment/refund', params);
      return response;
    } catch (error) {
      console.error('申请退款失败:', error);
      throw error;
    }
  },

  /**
   * 模拟支付（用于测试）
   */
  simulatePayment: async (paymentId: string, success: boolean = true): Promise<PaymentResult> => {
    try {
      const response = await api.post<PaymentResult>(`/payments/${paymentId}/simulate`, {
        success,
      });
      return response;
    } catch (error) {
      console.error('模拟支付失败:', error);
      throw error;
    }
  },

  /**
   * 获取支付方式列表
   */
  getPaymentMethods: async (): Promise<{
    method: PaymentMethod;
    name: string;
    icon: string;
    enabled: boolean;
    description?: string;
  }[]> => {
    try {
      // 模拟数据，实际应该从服务器获取
      return [
        {
          method: PaymentMethod.ALIPAY,
          name: '支付宝',
          icon: 'alipay',
          enabled: true,
          description: '推荐有支付宝账户的用户使用',
        },
        {
          method: PaymentMethod.WECHAT,
          name: '微信支付',
          icon: 'wechat',
          enabled: true,
          description: '推荐有微信账户的用户使用',
        },
        {
          method: PaymentMethod.UNIONPAY,
          name: '银联支付',
          icon: 'unionpay',
          enabled: false,
          description: '支持各大银行卡',
        },
        {
          method: PaymentMethod.BALANCE,
          name: '余额支付',
          icon: 'wallet',
          enabled: true,
          description: '使用账户余额支付',
        },
      ];
    } catch (error) {
      console.error('获取支付方式失败:', error);
      throw error;
    }
  },

  /**
   * 检查支付环境
   */
  checkPaymentEnvironment: async (): Promise<{
    alipayInstalled: boolean;
    wechatInstalled: boolean;
    supportedMethods: PaymentMethod[];
  }> => {
    try {
      // 在实际应用中，这里应该检查设备上是否安装了相应的APP
      // 这里返回模拟数据
      return {
        alipayInstalled: true,
        wechatInstalled: true,
        supportedMethods: [
          PaymentMethod.ALIPAY,
          PaymentMethod.WECHAT,
          PaymentMethod.BALANCE,
        ],
      };
    } catch (error) {
      console.error('检查支付环境失败:', error);
      throw error;
    }
  },

  /**
   * 处理支付回调
   */
  handlePaymentCallback: async (callbackData: any): Promise<PaymentResult> => {
    try {
      const response = await api.post<PaymentResult>('/payment/callback', callbackData);
      return response;
    } catch (error) {
      console.error('处理支付回调失败:', error);
      throw error;
    }
  },

  /**
   * 模拟支付处理（仅用于开发测试）
   */
  simulatePayment: async (orderId: string, success: boolean): Promise<{
    success: boolean;
    message: string;
    payment?: any;
    order?: any;
  }> => {
    try {
      console.log(`开始模拟支付处理: 订单ID=${orderId}, 成功=${success}`);

      // 最多尝试3次
      const maxRetries = 3;
      let attempt = 0;
      let lastError: any = null;

      // 检查网络连接
      const networkState = await NetInfo.fetch();
      if (!networkState.isConnected) {
        throw new Error('网络连接已断开，请检查网络设置');
      }

      while (attempt < maxRetries) {
        try {
          attempt++;
          console.log(`支付处理尝试 ${attempt}/${maxRetries}`);

          // 设置超时时间，避免长时间等待
          const timeout = 10000 + (attempt * 3000); // 10秒, 13秒, 16秒

          // 修正API路径，确保使用正确的API路径
          // 从后端的index.js可以看出支付路由注册在 /api/payment 而非 /api/payments
          const response = await api.post('/payment/simulate', {
            orderId,
            success
          }, {
            timeout,
            headers: {
              'X-Payment-Request-ID': `payment-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`
            }
          });

          console.log('支付处理成功:', response);
          return response;
        } catch (error: any) {
          lastError = error;

          // 改进错误日志，提供更详细的信息
          if (__DEV__) {
            console.warn(`支付处理尝试 ${attempt} 失败:`, {
              message: error.message,
              status: error.response?.status,
              data: error.response?.data,
              url: error.config?.url
            });
          } else {
            console.warn(`支付处理尝试 ${attempt} 失败:`, error.message);
          }

          // 认证错误不需要重试
          if (error.response && error.response.status === 401) {
            console.error('认证失败，不再重试');
            break;
          }

          // 400错误也不需要重试（通常是参数错误或业务逻辑错误）
          if (error.response && error.response.status === 400) {
            console.error('参数错误，不再重试');
            break;
          }

          // 如果还有重试次数，等待后重试
          if (attempt < maxRetries) {
            const waitTime = 1000 * attempt; // 1秒, 2秒, 3秒
            console.log(`等待 ${waitTime}ms 后重试支付处理...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
        }
      }

      // 所有重试均失败
      if (lastError) {
        console.error('模拟支付失败，所有重试均失败:', lastError.message || '未知错误');

        // 更清晰地区分错误类型
        if (lastError.response) {
          // HTTP错误
          const status = lastError.response.status;

          if (status === 404) {
            throw new Error('支付接口不存在，请检查API路径配置');
          } else if (status === 401) {
            throw new Error('支付失败：用户未登录或登录已过期');
          } else if (status === 400) {
            const message = lastError.response.data?.message || '支付参数错误';
            throw new Error(`支付失败：${message}`);
          } else {
            throw new Error(`支付处理失败 (${status}): ${lastError.response.data?.message || '服务器错误'}`);
          }
        } else if (lastError.message) {
          if (lastError.message.includes('timeout')) {
            throw new Error('支付处理超时，请稍后重试');
          } else if (lastError.message.includes('Network Error')) {
            throw new Error('网络连接错误，请检查网络设置');
          } else {
            throw new Error(`支付失败：${lastError.message}`);
          }
        }

        throw lastError;
      }

      throw new Error('支付处理失败，请稍后再试');
    } catch (error: any) {
      console.error('模拟支付最终失败:', error);
      throw error;
    }
  },

  /**
   * 确认支付结果（在支付完成后调用，确保后端处理支付结果）
   * @param orderId 订单ID
   * @param confirmData 支付结果确认数据
   */
  confirmPaymentResult: async (orderId: string, confirmData: PaymentConfirmRequest): Promise<{
    success: boolean;
    message: string;
    order?: any;
  }> => {
    try {
      console.log(`确认支付结果: 订单ID=${orderId}, 成功=${confirmData.success}`);

      // 检查网络连接
      const networkState = await NetInfo.fetch();
      if (!networkState.isConnected) {
        throw new Error('网络连接已断开，请检查网络设置');
      }

      // 最多尝试3次
      const maxRetries = 3;
      let attempt = 0;
      let lastError: any = null;

      while (attempt < maxRetries) {
        try {
          attempt++;
          console.log(`确认支付结果尝试 ${attempt}/${maxRetries}`);

          const response = await apiClient.post<{
            success: boolean;
            message: string;
            order: any;
          }>(`/payment/${orderId}/confirm`, confirmData, {
            timeout: 10000 + (attempt * 2000),
            headers: {
              'X-Payment-Confirmation-ID': `confirm-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`
            }
          });

          console.log('支付结果确认成功:', response);
          return response;
        } catch (error: any) {
          lastError = error;
          console.warn(`确认支付结果尝试 ${attempt} 失败:`, error.message);

          // 如果是认证错误或参数错误，不再重试
          if (error.response?.status === 401 || error.response?.status === 400) {
            console.error('不可重试的错误，中断重试:', error);
            break;
          }

          // 等待后重试
          if (attempt < maxRetries) {
            const waitTime = 1000 * attempt;
            console.log(`等待 ${waitTime}ms 后重试...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
        }
      }

      // 所有重试均失败
      if (lastError) {
        console.error('确认支付结果失败，所有重试均失败:', lastError);
        throw lastError;
      }

      throw new Error('确认支付结果失败，请稍后再试');
    } catch (error: any) {
      console.error('确认支付结果最终失败:', error);
      throw error;
    }
  },

  /**
   * 获取用户支付历史
   */
  getPaymentHistory: async (params?: {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
  }): Promise<{
    payments: PaymentResult[];
    total: number;
    page: number;
    pages: number;
  }> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.status) queryParams.append('status', params.status);

      const response = await api.get<{
        payments: PaymentResult[];
        total: number;
        page: number;
        pages: number;
      }>(`/payment/history?${queryParams.toString()}`);

      return response;
    } catch (error) {
      console.error('获取支付历史失败:', error);
      throw error;
    }
  },
};

export { paymentService };
export default paymentService;
