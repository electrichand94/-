import { Alert } from 'react-native';
import { AxiosError } from 'axios';
import NetInfo from '@react-native-community/netinfo';
import storage from './storage';
import { ENV_CONFIG } from './config';

// 错误类型枚举
export enum ErrorType {
  NETWORK = 'network',
  SERVER = 'server',
  AUTH = 'auth',
  VALIDATION = 'validation',
  NOT_FOUND = 'not_found',
  CLIENT = 'client',
  UNKNOWN = 'unknown',
}

// 错误响应接口
interface ErrorResponse {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
  status?: number;
  type?: ErrorType;
}

/**
 * 解析API错误
 * @param error Axios错误对象
 * @returns 格式化的错误响应
 */
export const parseApiError = async (error: any): Promise<ErrorResponse> => {
  // 默认错误响应
  const defaultError: ErrorResponse = {
    message: '请求失败，请稍后重试',
    status: 500,
    type: ErrorType.UNKNOWN,
  };

  // 如果不是Axios错误，直接返回默认错误
  if (!error.isAxiosError) {
    return {
      ...defaultError,
      message: error.message || defaultError.message,
    };
  }

  const axiosError = error as AxiosError;

  // 处理网络错误
  if (!axiosError.response) {
    // 检查网络连接
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      return {
        message: '网络连接已断开，请检查网络设置',
        status: 0,
        type: ErrorType.NETWORK,
      };
    }

    return {
      message: '无法连接到服务器，请稍后重试',
      status: 0,
      type: ErrorType.NETWORK,
    };
  }

  // 从响应中获取错误数据
  const responseData = axiosError.response.data as any;
  const status = axiosError.response.status;

  // 根据状态码处理不同类型的错误
  switch (status) {
    case 400: // 请求错误
      return {
        message: responseData.message || '请求参数错误',
        error: responseData.error,
        errors: responseData.errors,
        status,
        type: ErrorType.VALIDATION,
      };

    case 401: // 未授权
      // 清除用户令牌
      await storage.user.clearToken();
      return {
        message: responseData.message || '登录已过期，请重新登录',
        status,
        type: ErrorType.AUTH,
      };

    case 403: // 禁止访问
      return {
        message: responseData.message || '您没有权限执行此操作',
        status,
        type: ErrorType.AUTH,
      };

    case 404: // 资源不存在
      return {
        message: responseData.message || '请求的资源不存在',
        status,
        type: ErrorType.NOT_FOUND,
      };

    case 422: // 验证错误
      return {
        message: responseData.message || '提交的数据无效',
        errors: responseData.errors,
        status,
        type: ErrorType.VALIDATION,
      };

    default:
      // 服务器错误或其他错误
      if (status >= 500) {
        return {
          message: responseData.message || '服务器内部错误',
          status,
          type: ErrorType.SERVER,
        };
      }

      return {
        message: responseData.message || defaultError.message,
        status,
        type: ErrorType.CLIENT,
      };
  }
};

/**
 * 显示错误提示
 * @param error 错误响应对象
 * @param customTitle 自定义标题
 */
export const showErrorAlert = (error: ErrorResponse, customTitle?: string): void => {
  const title = customTitle || getErrorTitle(error.type || ErrorType.UNKNOWN);
  Alert.alert(title, error.message || '操作失败，请稍后重试');
};

/**
 * 获取错误类型对应的标题
 * @param type 错误类型
 */
const getErrorTitle = (type: ErrorType): string => {
  switch (type) {
    case ErrorType.NETWORK:
      return '网络错误';
    case ErrorType.SERVER:
      return '服务器错误';
    case ErrorType.AUTH:
      return '认证错误';
    case ErrorType.VALIDATION:
      return '验证错误';
    case ErrorType.NOT_FOUND:
      return '未找到';
    case ErrorType.CLIENT:
      return '请求错误';
    case ErrorType.UNKNOWN:
    default:
      return '错误';
  }
};

/**
 * 错误处理器
 * 封装了常见的错误处理逻辑
 */
const errorHandler = {
  parseApiError,
  showErrorAlert,

  /**
   * 处理API错误
   * @param error Axios错误对象
   * @param showAlert 是否显示错误提示
   * @param customTitle 自定义错误标题
   * @returns 格式化的错误响应
   */
  handleApiError: async (error: any, showAlert = true, customTitle?: string): Promise<ErrorResponse> => {
    const parsedError = await parseApiError(error);

    // 记录错误日志
    if (ENV_CONFIG.ENABLE_LOGS) {
      console.log('[API错误]', parsedError);
    }

    // 显示错误提示
    if (showAlert) {
      showErrorAlert(parsedError, customTitle);
    }

    return parsedError;
  },

  /**
   * 获取错误消息
   * @param error API错误
   * @param fallback 回退消息
   */
  getErrorMessage: (error: any, fallback = '操作失败，请稍后重试'): string => {
    if (error && typeof error === 'object') {
      return error.message || fallback;
    }
    return fallback;
  },
};

export default errorHandler; 