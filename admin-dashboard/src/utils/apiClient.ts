import axios from 'axios';

// API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api';

// 创建axios实例
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30秒超时
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  withCredentials: true // 允许跨域请求携带凭证
});

// 请求拦截器 - 添加认证令牌
apiClient.interceptors.request.use(
  async (config) => {
    // 从本地存储获取token
    const token = localStorage.getItem('token');

    if (token && config.headers) {
      // 添加认证头
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理常见错误
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // 处理401错误 - 未授权/token过期
    if (error.response && error.response.status === 401) {
      // 清除登录状态
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // 可以在这里添加重定向到登录页面的逻辑
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default apiClient; 