import { Platform } from 'react-native';

// API配置
export const API_CONFIG = {
  // API基础URL（生产环境）
  BASE_URL: 'https://api.jpshop.com/api',

  // 开发环境API基础URL - 使用localhost（通过adb端口转发）
  DEV_BASE_URL: 'http://localhost:3002/api',

  // Android开发环境URL (模拟器特定)
  ANDROID_DEV_URL: 'http://10.0.2.2:3002/api',

  // Android开发环境备用URL (使用主机IP，适用于真机)
  ANDROID_HOST_IP_URL: 'http://192.168.1.100:3002/api', // 需要替换为你的计算机在局域网中的实际IP

  // 测试环境API基础URL
  TEST_BASE_URL: 'https://test-api.jpshop.com/api',

  // API超时时间（毫秒）
  TIMEOUT: 30000, // 增加超时时间，以防网络不稳定

  // API版本
  VERSION: 'v1',
};

// 应用程序配置
export const APP_CONFIG = {
  // 应用名称
  APP_NAME: '京东商城',

  // 应用版本
  APP_VERSION: '1.0.0',

  // 应用主题
  THEME: 'light',
};

// 环境配置
export const ENV_CONFIG = {
  // 当前环境（development, test, production）
  ENV: __DEV__ ? 'development' : 'production',

  // 是否是开发环境
  IS_DEV: __DEV__,

  // 是否打印调试日志
  ENABLE_LOGS: __DEV__,
};

/**
 * 获取当前环境下的API基础URL
 * 
 * 注意：
 * 1. Android模拟器访问本机服务需使用10.0.2.2（模拟器中的localhost指向自己）
 * 2. Android真机需使用电脑的局域网IP（如192.168.1.100）
 * 3. iOS模拟器可以使用localhost
 * 4. 使用adb reverse tcp:3002 tcp:3002命令进行端口转发后可使用localhost
 */
export const getApiBaseUrl = (): string => {
  if (ENV_CONFIG.ENV === 'development') {
    // 根据平台选择正确的开发服务器地址
    if (Platform.OS === 'android') {
      // 直接使用端口转发方式（已执行 adb reverse tcp:3002 tcp:3002）
      console.log('🔌 使用端口转发方式连接API');
      return API_CONFIG.DEV_BASE_URL; // http://localhost:3002/api

      // 备选方案：如果端口转发不工作，可以尝试以下选项
      // return API_CONFIG.ANDROID_DEV_URL; // http://10.0.2.2:3002/api
      // return API_CONFIG.ANDROID_HOST_IP_URL; // http://192.168.1.100:3002/api
    } else if (Platform.OS === 'ios') {
      // iOS模拟器使用localhost
      return API_CONFIG.DEV_BASE_URL;
    }
    // 默认使用localhost
    return API_CONFIG.DEV_BASE_URL;
  } else if (ENV_CONFIG.ENV === 'test') {
    return API_CONFIG.TEST_BASE_URL;
  }
  return API_CONFIG.BASE_URL;
};

/**
 * 直接获取API服务器地址（不包含/api路径）
 * 用于WebSocket连接或直接服务器访问
 */
export const getApiServerUrl = (): string => {
  if (ENV_CONFIG.ENV === 'development') {
    if (Platform.OS === 'android') {
      // 直接使用端口转发方式（已执行 adb reverse tcp:3002 tcp:3002）
      return 'http://localhost:3002';

      // 备选方案：如果端口转发不工作，可以尝试以下选项
      // return 'http://10.0.2.2:3002';
      // return 'http://192.168.1.100:3002';
    } else if (Platform.OS === 'ios') {
      return 'http://localhost:3002';
    }
    return 'http://localhost:3002';
  } else if (ENV_CONFIG.ENV === 'test') {
    return 'https://test-api.jpshop.com';
  }
  return 'https://api.jpshop.com';
};

/**
 * 处理图片URL，支持base64和普通URL
 * @param imagePath 图片路径或base64数据
 * @returns 处理后的图片URL
 */
export const getImageUrl = (imagePath: string): string => {
  if (!imagePath) {
    return 'https://via.placeholder.com/300x300?text=No+Image';
  }

  // 如果是base64数据，直接返回
  if (imagePath.startsWith('data:image/')) {
    return imagePath;
  }

  // 如果已经是完整URL，需要处理localhost的情况
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    // 将localhost替换为实际的服务器地址（适用于React Native）
    if (imagePath.includes('localhost:3002')) {
      const serverUrl = getApiServerUrl();
      return imagePath.replace('http://localhost:3002', serverUrl);
    }
    return imagePath;
  }

  // 如果是相对路径，拼接服务器地址
  const serverUrl = getApiServerUrl();
  return `${serverUrl}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

// 默认导出所有配置
export default {
  API: API_CONFIG,
  APP: APP_CONFIG,
  ENV: ENV_CONFIG,
  getApiBaseUrl,
  getApiServerUrl
}; 