import api from '../utils/api';
import storage from '../utils/storage';

// 消息类型枚举
export enum NotificationType {
  ORDER = 'order',           // 订单相关
  PROMOTION = 'promotion',   // 促销活动
  SYSTEM = 'system',         // 系统通知
  DELIVERY = 'delivery',     // 物流配送
  PAYMENT = 'payment',       // 支付相关
  REVIEW = 'review',         // 评价提醒
}

// 消息状态枚举
export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  DELETED = 'deleted',
}

// 消息优先级枚举
export enum NotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
}

// 消息接口
export interface Notification {
  id: string;
  title: string;
  content: string;
  type: NotificationType;
  status: NotificationStatus;
  priority: NotificationPriority;
  imageUrl?: string;
  actionUrl?: string;
  actionText?: string;
  data?: any; // 额外数据
  createdAt: string;
  readAt?: string;
  expiresAt?: string;
}

// 推送设置接口
export interface PushSettings {
  enabled: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  systemNotifications: boolean;
  deliveryUpdates: boolean;
  paymentReminders: boolean;
  reviewReminders: boolean;
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:mm 格式
    endTime: string;   // HH:mm 格式
  };
}

// 推送令牌接口
export interface PushToken {
  token: string;
  platform: 'ios' | 'android';
  deviceId: string;
  appVersion: string;
  createdAt: string;
}

// 消息统计接口
export interface NotificationStats {
  total: number;
  unread: number;
  byType: {
    [key in NotificationType]: number;
  };
}

// 消息服务
const notificationService = {
  /**
   * 获取消息列表
   */
  getNotifications: async (params?: {
    type?: NotificationType;
    status?: NotificationStatus;
    page?: number;
    limit?: number;
  }): Promise<{
    notifications: Notification[];
    total: number;
    page: number;
    pages: number;
  }> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.type) queryParams.append('type', params.type);
      if (params?.status) queryParams.append('status', params.status);
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const response = await api.get<{
        notifications: Notification[];
        total: number;
        page: number;
        pages: number;
      }>(`/notifications?${queryParams.toString()}`);
      
      return response;
    } catch (error) {
      console.error('获取消息列表失败:', error);
      throw error;
    }
  },

  /**
   * 标记消息为已读
   */
  markAsRead: async (notificationId: string): Promise<void> => {
    try {
      await api.put(`/notifications/${notificationId}/read`);
    } catch (error) {
      console.error('标记消息已读失败:', error);
      throw error;
    }
  },

  /**
   * 批量标记消息为已读
   */
  markMultipleAsRead: async (notificationIds: string[]): Promise<void> => {
    try {
      await api.put('/notifications/read-multiple', { notificationIds });
    } catch (error) {
      console.error('批量标记消息已读失败:', error);
      throw error;
    }
  },

  /**
   * 标记所有消息为已读
   */
  markAllAsRead: async (): Promise<void> => {
    try {
      await api.put('/notifications/read-all');
    } catch (error) {
      console.error('标记所有消息已读失败:', error);
      throw error;
    }
  },

  /**
   * 删除消息
   */
  deleteNotification: async (notificationId: string): Promise<void> => {
    try {
      await api.delete(`/notifications/${notificationId}`);
    } catch (error) {
      console.error('删除消息失败:', error);
      throw error;
    }
  },

  /**
   * 批量删除消息
   */
  deleteMultipleNotifications: async (notificationIds: string[]): Promise<void> => {
    try {
      await api.delete('/notifications/delete-multiple', { data: { notificationIds } });
    } catch (error) {
      console.error('批量删除消息失败:', error);
      throw error;
    }
  },

  /**
   * 获取消息统计
   */
  getNotificationStats: async (): Promise<NotificationStats> => {
    try {
      const response = await api.get<NotificationStats>('/notifications/stats');
      return response;
    } catch (error) {
      console.error('获取消息统计失败:', error);
      throw error;
    }
  },

  /**
   * 注册推送令牌
   */
  registerPushToken: async (tokenData: Omit<PushToken, 'createdAt'>): Promise<void> => {
    try {
      await api.post('/notifications/register-token', tokenData);
      
      // 保存到本地存储
      await storage.setItem('push_token', tokenData.token);
    } catch (error) {
      console.error('注册推送令牌失败:', error);
      throw error;
    }
  },

  /**
   * 注销推送令牌
   */
  unregisterPushToken: async (): Promise<void> => {
    try {
      const token = await storage.getItem('push_token');
      if (token) {
        await api.delete('/notifications/unregister-token', { data: { token } });
        await storage.removeItem('push_token');
      }
    } catch (error) {
      console.error('注销推送令牌失败:', error);
      throw error;
    }
  },

  /**
   * 获取推送设置
   */
  getPushSettings: async (): Promise<PushSettings> => {
    try {
      const response = await api.get<PushSettings>('/notifications/settings');
      return response;
    } catch (error) {
      console.error('获取推送设置失败:', error);
      // 返回默认设置
      return {
        enabled: true,
        orderUpdates: true,
        promotions: true,
        systemNotifications: true,
        deliveryUpdates: true,
        paymentReminders: true,
        reviewReminders: true,
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00',
        },
      };
    }
  },

  /**
   * 更新推送设置
   */
  updatePushSettings: async (settings: PushSettings): Promise<void> => {
    try {
      await api.put('/notifications/settings', settings);
    } catch (error) {
      console.error('更新推送设置失败:', error);
      throw error;
    }
  },

  /**
   * 发送测试推送
   */
  sendTestPush: async (): Promise<void> => {
    try {
      await api.post('/notifications/test-push');
    } catch (error) {
      console.error('发送测试推送失败:', error);
      throw error;
    }
  },

  /**
   * 处理推送消息点击
   */
  handlePushClick: async (notificationData: any): Promise<void> => {
    try {
      // 记录点击事件
      await api.post('/notifications/click', {
        notificationId: notificationData.id,
        clickedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('处理推送点击失败:', error);
    }
  },

  /**
   * 获取本地未读消息数量
   */
  getLocalUnreadCount: async (): Promise<number> => {
    try {
      const count = await storage.getItem('unread_notification_count');
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      console.error('获取本地未读消息数量失败:', error);
      return 0;
    }
  },

  /**
   * 设置本地未读消息数量
   */
  setLocalUnreadCount: async (count: number): Promise<void> => {
    try {
      await storage.setItem('unread_notification_count', count.toString());
    } catch (error) {
      console.error('设置本地未读消息数量失败:', error);
    }
  },

  /**
   * 清除本地未读消息数量
   */
  clearLocalUnreadCount: async (): Promise<void> => {
    try {
      await storage.removeItem('unread_notification_count');
    } catch (error) {
      console.error('清除本地未读消息数量失败:', error);
    }
  },
};

export default notificationService;
