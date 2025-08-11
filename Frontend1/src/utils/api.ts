import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { getApiBaseUrl, API_CONFIG, ENV_CONFIG, getApiServerUrl } from './config';
import storage from './storage';

// 网络状态检测
let isConnected = true;

// 订阅网络状态变化
NetInfo.addEventListener(state => {
  isConnected = state.isConnected || false;
  if (ENV_CONFIG.ENABLE_LOGS) {
    console.log('网络状态变化:', state.isConnected ? '已连接' : '未连接');
  }
});

// 创建axios实例
const axiosInstance: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// 调试模式标志，便于查看API请求和响应
const DEBUG_API = __DEV__ && true; // 设置为true启用API调试日志

// 测试与API服务器的连接
const testServerConnection = async () => {
  try {
    console.log('👋 测试API服务器连接...');
    console.log(`🔗 当前API基础URL: ${getApiBaseUrl()}`);
    console.log(`🔗 当前服务器URL: ${getApiServerUrl()}`);

    // 尝试不同的方式连接
    try {
      // 方式1: 使用axios配置的baseURL
      const response1 = await fetch(getApiBaseUrl() + '/health');
      console.log(`✅ API健康检查1结果: ${response1.status}`);
      return true;
    } catch (error: any) {
      console.log('❌ API连接方式1失败:', error.message);

      try {
        // 方式2: 尝试10.0.2.2
        const response2 = await fetch('http://10.0.2.2:3002/api/health');
        console.log(`✅ API健康检查2结果: ${response2.status}`);
        console.log('建议使用10.0.2.2连接');
        return true;
      } catch (error: any) {
        console.log('❌ API连接方式2失败:', error.message);

        try {
          // 方式3: 尝试localhost (仅在使用adb reverse后有效)
          const response3 = await fetch('http://localhost:3002/api/health');
          console.log(`✅ API健康检查3结果: ${response3.status}`);
          console.log('建议使用localhost连接 (记得运行adb reverse tcp:3002 tcp:3002)');
          return true;
        } catch (error: any) {
          console.log('❌ API连接方式3失败:', error.message);
          console.log('请检查后端服务器是否启动，或尝试设置global.__USE_PORT_FORWARD__为true');
          return false;
        }
      }
    }
  } catch (error: any) {
    console.log('❌ API服务器连接测试失败:', error.message);
    return false;
  }
};

// 程序启动时测试连接
if (__DEV__) {
  setTimeout(() => {
    testServerConnection();
  }, 2000);
}

// 请求拦截器
axiosInstance.interceptors.request.use(
  async (config) => {
    const requestId = Math.random().toString(36).substring(2, 8);

    if (DEBUG_API) {
      console.log(`[${requestId}] 发送请求: ${config.method?.toUpperCase()} ${config.url}`, {
        baseURL: config.baseURL,
        headers: config.headers,
        data: config.data,
        params: config.params
      });
    }

    // 检查网络连接状态
    try {
      const networkState = await NetInfo.fetch();
      isConnected = !!networkState.isConnected;

      if (!isConnected) {
        throw new Error('网络未连接');
      }
    } catch (error) {
      console.log('网络检查错误:', error);
      return Promise.reject(new Error('网络未连接，请检查您的网络设置'));
    }

    // 获取token并添加到请求头
    const token = await storage.user.getToken();
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    // 添加请求时间戳，防止缓存
    if (config.method === 'get') {
      config.params = { ...config.params, _t: new Date().getTime() };
    }

    return config;
  },
  (error: any) => {
    console.log('请求拦截器错误:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
axiosInstance.interceptors.response.use(
  (response) => {
    if (DEBUG_API) {
      console.log(`请求成功: ${response.config.url}`, {
        status: response.status,
        data: response.data
      });
    }
    return response.data;
  },
  (error: any) => {
    // 详细记录错误信息
    if (DEBUG_API) {
      console.log('API请求失败:', {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });

      if (error.response?.status === 500) {
        console.log('服务器500错误详情:', {
          headers: error.response?.headers,
          data: error.response?.data,
          error: error.toString()
        });
      }
    }

    if (!error.response) {
      // 网络错误
      console.log('网络错误或服务器未响应');
      // 检查网络状态并给出更详细的反馈
      NetInfo.fetch().then(state => {
        if (!state.isConnected) {
          console.log('网络连接已断开');
        } else {
          console.log('网络已连接，但服务器未响应');
        }
      });
    } else if (error.response.status === 401) {
      // 登录过期
      console.log('登录已过期，清除用户数据');
      storage.user.clearUserData();
    } else if (error.response.status === 404) {
      // 资源不存在
      console.log('请求的API资源不存在:', error.config?.url);
    }

    return Promise.reject(error);
  }
);

// API方法
const api = {
  /**
   * GET请求
   * @param url 请求地址
   * @param params 请求参数
   */
  get: async <T = any>(url: string, params?: any): Promise<T> => {
    try {
      return await axiosInstance.get<any, T>(url, { params });
    } catch (error: any) {
      console.log(`GET请求异常 ${url}:`, {
        status: error.response?.status,
        message: error.message
      });
      throw error;
    }
  },

  /**
   * POST请求
   * @param url 请求地址
   * @param data 请求数据
   * @param config 额外配置
   */
  post: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    try {
      return await axiosInstance.post<any, T>(url, data, config);
    } catch (error: any) {
      console.log(`POST请求异常 ${url}:`, {
        status: error.response?.status,
        message: error.message
      });
      throw error;
    }
  },

  /**
   * PUT请求
   * @param url 请求地址
   * @param data 请求数据
   */
  put: async <T = any>(url: string, data?: any): Promise<T> => {
    try {
      return await axiosInstance.put<any, T>(url, data);
    } catch (error: any) {
      console.log(`PUT请求异常 ${url}:`, {
        status: error.response?.status,
        message: error.message
      });
      throw error;
    }
  },

  /**
   * DELETE请求
   * @param url 请求地址
   * @param params 请求参数
   */
  delete: async <T = any>(url: string, params?: any): Promise<T> => {
    try {
      return await axiosInstance.delete<any, T>(url, { params });
    } catch (error: any) {
      console.log(`DELETE请求异常 ${url}:`, {
        status: error.response?.status,
        message: error.message
      });
      throw error;
    }
  },

  /**
   * 测试API连接
   */
  testConnection: async (): Promise<boolean> => {
    try {
      await axiosInstance.get('/health');
      return true;
    } catch (error: any) {
      console.log('API连接测试未成功:', {
        message: error.message,
        status: error.response?.status
      });
      return false;
    }
  }
};

export default api; 