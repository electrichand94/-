import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { getApiBaseUrl } from './config';
import storage from './storage';
import NetInfo from '@react-native-community/netinfo';
import { Alert } from 'react-native';

/**
 * 增强型API客户端
 * 提供更好的错误处理、重试机制、请求去重和离线支持
 */
class ApiClient {
  private instance: AxiosInstance;
  private isRefreshing = false;
  private requestQueue: Array<{
    resolve: Function;
    reject: Function;
    config: AxiosRequestConfig;
  }> = [];
  private pendingRequests: Map<string, Promise<any>> = new Map();
  private offlineQueue: Array<{
    method: string;
    url: string;
    data?: any;
    config?: AxiosRequestConfig;
  }> = [];
  private networkStatus: boolean = true;

  constructor() {
    // 创建axios实例
    this.instance = axios.create({
      baseURL: getApiBaseUrl(),
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // 设置请求拦截器
    this.setupRequestInterceptor();

    // 设置响应拦截器
    this.setupResponseInterceptor();

    // 监听网络状态变化
    this.setupNetworkMonitoring();

    // 加载离线队列
    this.loadOfflineQueue();
  }

  /**
   * 监听网络状态变化
   */
  private setupNetworkMonitoring() {
    NetInfo.addEventListener(state => {
      const isConnected = !!state.isConnected;

      // 网络状态从离线变为在线
      if (!this.networkStatus && isConnected) {
        this.processOfflineQueue();
      }

      this.networkStatus = isConnected;
    });
  }

  /**
   * 设置请求拦截器
   * 添加认证令牌和网络检查
   */
  private setupRequestInterceptor() {
    this.instance.interceptors.request.use(
      async (config) => {
        // 生成请求键，用于去重和缓存
        const requestKey = this.getRequestKey(config);
        config.headers = config.headers || {};
        config.headers['X-Request-ID'] = requestKey;

        // 检查网络连接
        const networkState = await NetInfo.fetch();
        if (!networkState.isConnected) {
          throw new Error('网络未连接，请检查网络设置');
        }

        // 获取认证令牌
        const token = await storage.user.getToken();
        if (token && config.headers) {
          config.headers['Authorization'] = `Bearer ${token}`;
        }

        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  /**
   * 设置响应拦截器
   * 处理认证错误和其他常见错误
   */
  private setupResponseInterceptor() {
    this.instance.interceptors.response.use(
      (response) => {
        // 请求成功后，从pendingRequests中移除
        const requestKey = response.config?.headers?.['X-Request-ID'];
        if (requestKey) {
          this.pendingRequests.delete(requestKey);
        }

        return response.data;
      },
      async (error) => {
        // 请求失败后，从pendingRequests中移除
        const requestKey = error.config?.headers?.['X-Request-ID'];
        if (requestKey) {
          this.pendingRequests.delete(requestKey);
        }

        const originalRequest = error.config;

        // 处理401错误（未授权）
        if (error.response?.status === 401 && !originalRequest._retry) {
          // 标记请求已重试，避免无限循环
          originalRequest._retry = true;

          // 清除无效的认证信息
          await storage.user.clearUserData();

          // 重新登录提示
          Alert.alert(
            '登录已过期',
            '请重新登录后再试',
            [
              { text: '确定', style: 'default' }
            ]
          );

          return Promise.reject(error);
        }

        // 网络错误处理
        if (!error.response) {
          const offlineError = {
            message: '网络连接失败，请检查网络设置',
            isNetworkError: true
          };

          // 检查是否可以添加到离线队列
          if (originalRequest && this.canAddToOfflineQueue(originalRequest)) {
            this.addToOfflineQueue(originalRequest);
            return Promise.reject({
              ...offlineError,
              isQueued: true,
              message: '请求已加入离线队列，将在恢复网络后自动重试'
            });
          }

          return Promise.reject(offlineError);
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * 判断请求是否可以添加到离线队列
   */
  private canAddToOfflineQueue(config: AxiosRequestConfig): boolean {
    // 只有GET、POST、PUT请求可以加入队列
    const method = config.method?.toLowerCase() || '';
    const allowedMethods = ['get', 'post', 'put'];

    // 不允许添加到队列的URL前缀（如认证相关）
    const blockedUrlPrefixes = ['/auth/login', '/auth/register'];

    // 检查是否在不允许的URL列表中
    const url = config.url || '';
    const isBlockedUrl = blockedUrlPrefixes.some(prefix => url.startsWith(prefix));

    return allowedMethods.includes(method) && !isBlockedUrl;
  }

  /**
   * 添加请求到离线队列
   */
  private addToOfflineQueue(config: AxiosRequestConfig): void {
    const queueItem = {
      method: config.method?.toLowerCase() || 'get',
      url: config.url || '',
      data: config.data,
      config
    };

    // 添加到队列
    this.offlineQueue.push(queueItem);

    // 保存队列到本地存储
    this.saveOfflineQueue();

    console.log(`请求已加入离线队列: ${config.method} ${config.url}`);
  }

  /**
   * 保存离线队列到本地存储
   */
  private async saveOfflineQueue(): Promise<void> {
    try {
      await storage.setItem('offline_queue', JSON.stringify(this.offlineQueue) as string);
    } catch (error: any) {
      console.error('保存离线队列失败:', error);
    }
  }

  /**
   * 从本地存储加载离线队列
   */
  private async loadOfflineQueue(): Promise<void> {
    try {
      const savedQueue = await storage.getItem('offline_queue');
      if (savedQueue) {
        this.offlineQueue = JSON.parse(savedQueue);
        console.log(`已从存储加载 ${this.offlineQueue.length} 个离线请求`);
      }
    } catch (error) {
      console.error('加载离线队列失败:', error);
    }
  }

  /**
   * 处理离线队列
   */
  private async processOfflineQueue(): Promise<void> {
    if (this.offlineQueue.length === 0) {
      return;
    }

    console.log(`开始处理离线队列，共 ${this.offlineQueue.length} 个请求`);

    // 创建队列的副本并清空当前队列
    const queueToProcess = [...this.offlineQueue];
    this.offlineQueue = [];
    this.saveOfflineQueue();

    // 逐一处理离线请求
    for (const request of queueToProcess) {
      try {
        console.log(`处理离线请求: ${request.method} ${request.url}`);

        // 根据请求方法调用相应的API方法
        switch (request.method) {
          case 'get':
            await this.get(request.url, request.data, request.config);
            break;
          case 'post':
            await this.post(request.url, request.data, request.config);
            break;
          case 'put':
            await this.put(request.url, request.data, request.config);
            break;
          default:
            console.warn(`不支持的离线请求方法: ${request.method}`);
        }

        console.log(`离线请求处理成功: ${request.method} ${request.url}`);
      } catch (error) {
        console.error(`离线请求处理失败: ${request.method} ${request.url}`, error);

        // 如果还是网络错误，重新加入队列
        if (error.isNetworkError) {
          this.offlineQueue.push(request);
        }
      }
    }

    // 如果处理后还有失败的请求，保存回存储
    if (this.offlineQueue.length > 0) {
      this.saveOfflineQueue();
    }
  }

  /**
   * 生成请求唯一键
   */
  private getRequestKey(config: AxiosRequestConfig): string {
    const { method, url, params, data } = config;
    return `${method || 'get'}_${url}_${JSON.stringify(params || {})}_${JSON.stringify(data || {})}`;
  }

  /**
   * 去重复请求处理
   * 如果相同的请求正在进行中，返回已有的Promise
   */
  private deduplicateRequest<T>(
    config: AxiosRequestConfig,
    makeRequest: () => Promise<T>
  ): Promise<T> {
    // 生成请求键
    const requestKey = this.getRequestKey(config);

    // 如果请求配置指定了不进行去重，直接发起请求
    if (config.headers?.['X-No-Deduplicate']) {
      return makeRequest();
    }

    // 检查是否有相同的请求正在进行中
    const existingRequest = this.pendingRequests.get(requestKey);
    if (existingRequest) {
      return existingRequest;
    }

    // 创建新请求并存储
    const promise = makeRequest()
      .finally(() => {
        // 请求完成后从映射中移除
        this.pendingRequests.delete(requestKey);
      });

    this.pendingRequests.set(requestKey, promise);
    return promise;
  }

  /**
   * GET请求
   */
  async get<T>(url: string, params?: any, config?: AxiosRequestConfig): Promise<T> {
    const requestConfig = { ...config, params, method: 'get', url };

    return this.deduplicateRequest<T>(requestConfig, async () => {
      try {
        return await this.instance.get(url, { ...config, params });
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * POST请求
   */
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const requestConfig = { ...config, data, method: 'post', url };

    return this.deduplicateRequest<T>(requestConfig, async () => {
      try {
        return await this.instance.post(url, data, config);
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * PUT请求
   */
  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const requestConfig = { ...config, data, method: 'put', url };

    return this.deduplicateRequest<T>(requestConfig, async () => {
      try {
        return await this.instance.put(url, data, config);
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * DELETE请求
   */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const requestConfig = { ...config, method: 'delete', url };

    return this.deduplicateRequest<T>(requestConfig, async () => {
      try {
        return await this.instance.delete(url, config);
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * 处理和规范化错误
   */
  private handleError(error: any): any {
    // 如果已经是规范化的错误，直接返回
    if (error.isHandled) {
      return error;
    }

    // 网络错误
    if (!error.response) {
      return {
        message: '网络连接失败，请检查网络设置',
        isNetworkError: true,
        isHandled: true,
        status: 0
      };
    }

    // 服务器错误
    if (error.response.status >= 500) {
      return {
        message: '服务器暂时不可用，请稍后再试',
        isServerError: true,
        isHandled: true,
        status: error.response.status,
        data: error.response.data
      };
    }

    // 认证错误
    if (error.response.status === 401) {
      return {
        message: '登录已过期，请重新登录',
        isAuthError: true,
        isHandled: true,
        status: 401
      };
    }

    // 参数错误
    if (error.response.status === 400) {
      const message = error.response.data?.message || '请求参数有误';
      return {
        message,
        isParamError: true,
        isHandled: true,
        status: 400,
        data: error.response.data
      };
    }

    // 其他错误
    return {
      message: error.response?.data?.message || error.message || '请求失败',
      status: error.response?.status || 0,
      data: error.response?.data,
      isHandled: true
    };
  }

  /**
   * 获取网络状态
   */
  isOnline(): boolean {
    return this.networkStatus;
  }

  /**
   * 获取离线队列长度
   */
  getOfflineQueueLength(): number {
    return this.offlineQueue.length;
  }

  /**
   * 手动清空离线队列
   */
  clearOfflineQueue(): void {
    this.offlineQueue = [];
    this.saveOfflineQueue();
  }
}

// 导出单例实例
export const apiClient = new ApiClient();
export default apiClient; 