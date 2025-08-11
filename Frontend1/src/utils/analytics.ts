import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { apiClient } from './apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 使用备选方案替代设备信息库
// 获取设备唯一标识符
const getUniqueId = async (): Promise<string> => {
  try {
    // 尝试获取已存储的设备ID
    const storedId = await AsyncStorage.getItem('device_unique_id');
    if (storedId) return storedId;

    // 生成新的随机ID
    const newId = `device_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    await AsyncStorage.setItem('device_unique_id', newId);
    return newId;
  } catch (err) {
    return `fallback_${Date.now()}`;
  }
};

// 获取应用版本
const getVersion = (): string => {
  // 返回固定版本号
  return '1.0.0';
};

// 定义唯一会话ID
let SESSION_ID = '';

// 定义队列存储离线事件
let offlineEvents: any[] = [];

// 初始化分析工具
export const initAnalytics = async () => {
  console.log('初始化分析工具');

  try {
    // 生成会话ID
    SESSION_ID = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // 获取设备ID (如果用户未登录)
    const deviceId = await getUniqueId().catch(() => `fallback_${Date.now()}`);

    // 保存会话信息
    await AsyncStorage.setItem('analytics_session', SESSION_ID);

    // 处理可能的离线事件
    await processOfflineEvents();

    console.log('分析工具初始化完成, 会话ID:', SESSION_ID);
  } catch (error) {
    console.error('初始化分析工具失败:', error);
  }
};

// 页面访问跟踪
export const trackPageView = async (pageName: string) => {
  console.log(`页面访问: ${pageName}`);

  // 准备数据
  const eventData = {
    page: pageName,
    timestamp: new Date().toISOString(),
    userId: await getAnalyticsUserId(),
    sessionId: SESSION_ID,
    appVersion: getVersion(),
    platform: Platform.OS
  };

  // 检查网络连接
  const netInfo = await NetInfo.fetch();
  if (netInfo.isConnected) {
    // 发送到实时API
    sendAnalyticsData('/analytics/pageview', eventData);
  } else {
    // 存储离线事件
    offlineEvents.push({
      type: 'pageview',
      data: eventData,
      timestamp: Date.now()
    });

    // 保存到本地存储
    saveOfflineEvents();
  }
};

// 事件跟踪
export const trackEvent = async (eventName: string, eventData: Record<string, any> = {}) => {
  console.log(`事件跟踪: ${eventName}`, eventData);

  // 准备数据
  const data = {
    event: eventName,
    properties: eventData,
    timestamp: new Date().toISOString(),
    userId: await getAnalyticsUserId(),
    sessionId: SESSION_ID,
    appVersion: getVersion(),
    platform: Platform.OS
  };

  // 检查网络连接
  const netInfo = await NetInfo.fetch();
  if (netInfo.isConnected) {
    // 发送到实时API
    sendAnalyticsData('/analytics/event', data);
  } else {
    // 存储离线事件
    offlineEvents.push({
      type: 'event',
      data,
      timestamp: Date.now()
    });

    // 保存到本地存储
    saveOfflineEvents();
  }
};

// 发送分析数据到API
const sendAnalyticsData = async (endpoint: string, data: any) => {
  try {
    // 添加详细日志
    console.log(`发送分析数据到 ${endpoint}:`, data);

    // 发送数据到API
    const response = await apiClient.post(endpoint, data);

    // 日志记录响应
    console.log(`分析数据发送成功 (${endpoint}):`, response.data);
    return response.data;
  } catch (error: any) {
    // 记录详细错误
    console.error(`发送分析数据失败 (${endpoint}):`, {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      endpoint,
      requestData: data
    });

    // 如果API请求失败，将事件添加到离线队列
    offlineEvents.push({
      type: endpoint.includes('pageview') ? 'pageview' : 'event',
      data,
      timestamp: Date.now()
    });

    // 保存到本地存储
    saveOfflineEvents();
  }
};

// 获取用户ID (已登录用户或设备ID)
const getAnalyticsUserId = async (): Promise<string> => {
  try {
    // 先尝试获取登录用户ID
    const userJson = await AsyncStorage.getItem('user');
    if (userJson) {
      const user = JSON.parse(userJson);
      if (user && user._id) {
        return user._id;
      }
    }

    // 如果没有登录用户，返回设备ID
    return await getUniqueId();
  } catch (error) {
    console.error('获取分析用户ID失败:', error);
    return 'anonymous';
  }
};

// 保存离线事件到本地存储
const saveOfflineEvents = async () => {
  try {
    // 只保留最新的100个事件，避免存储过多
    if (offlineEvents.length > 100) {
      offlineEvents = offlineEvents.slice(-100);
    }

    await AsyncStorage.setItem('analytics_offline_events', JSON.stringify(offlineEvents));
  } catch (error) {
    console.error('保存离线事件失败:', error);
  }
};

// 加载离线事件
const loadOfflineEvents = async () => {
  try {
    const events = await AsyncStorage.getItem('analytics_offline_events');
    if (events) {
      offlineEvents = JSON.parse(events);
      console.log(`加载了 ${offlineEvents.length} 条离线事件`);
    }
  } catch (error) {
    console.error('加载离线事件失败:', error);
  }
};

// 处理离线事件
const processOfflineEvents = async () => {
  // 加载存储的离线事件
  await loadOfflineEvents();

  // 检查网络连接
  const netInfo = await NetInfo.fetch();
  if (netInfo.isConnected && offlineEvents.length > 0) {
    console.log(`处理 ${offlineEvents.length} 条离线事件`);

    // 创建离线事件的副本
    const events = [...offlineEvents];

    // 清空队列
    offlineEvents = [];
    await AsyncStorage.removeItem('analytics_offline_events');

    // 发送事件
    for (const event of events) {
      try {
        // 确定端点
        const endpoint = event.type === 'pageview' ? '/analytics/pageview' : '/analytics/event';

        // 发送数据
        await sendAnalyticsData(endpoint, event.data);
      } catch (error) {
        console.error('处理离线事件失败:', error);
      }
    }
  }
};

// 监听网络状态变化
NetInfo.addEventListener(state => {
  // 当网络恢复连接时，尝试发送离线事件
  if (state.isConnected) {
    processOfflineEvents();
  }
});

// 导出分析模块
export const Analytics = {
  init: initAnalytics,
  trackPageView,
  trackEvent
}; 