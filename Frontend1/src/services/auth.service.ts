import api from '../utils/api';
import storage from '../utils/storage';
import { User } from '../types';

// 后端用户接口（包含_id字段）
export interface BackendUser extends Omit<User, 'id'> {
  _id: string;
  token?: string;
}

// 注册请求参数
export interface RegisterParams {
  name: string;
  email: string;
  password: string;
}

// 登录请求参数
export interface LoginParams {
  email: string;
  password: string;
}

// 认证响应接口
export interface AuthResponse extends BackendUser {
  token: string;
}

// 认证服务
const authService = {
  /**
   * 用户注册
   * @param params 注册信息
   */
  register: async (params: RegisterParams): Promise<User> => {
    try {
      console.log('开始注册用户:', params);

      const response = await api.post<AuthResponse>('/users/register', params);

      // 保存用户令牌和信息
      if (response.token) {
        await storage.user.setToken(response.token);
        const user: User = {
          id: response._id,
          name: response.name,
          email: response.email,
          phone: response.phone,
          avatar: response.avatar,
          isAdmin: response.isAdmin || false,
          addresses: response.addresses || [],
          wishlist: response.wishlist || [],
          points: response.points || 0,
          level: response.level || 1,
        };
        await storage.user.setUserInfo(user);
        console.log('注册成功:', user);
        return user;
      }

      throw new Error('注册失败: 未收到有效的认证信息');
    } catch (error) {
      console.error('注册错误:', error);
      throw error;
    }
  },

  /**
   * 用户登录
   * @param params 登录凭据
   */
  login: async (params: LoginParams): Promise<User> => {
    try {
      const response = await api.post<AuthResponse>('/users/login', params);

      // 保存用户令牌和信息
      if (response.token) {
        await storage.user.setToken(response.token);
        const user: User = {
          id: response._id,
          name: response.name,
          email: response.email,
          phone: response.phone,
          avatar: response.avatar,
          isAdmin: response.isAdmin || false,
          addresses: response.addresses || [],
          wishlist: response.wishlist || [],
          points: response.points || 0,
          level: response.level || 1,
        };
        await storage.user.setUserInfo(user);
        return user;
      }

      throw new Error('登录失败: 未收到有效的认证信息');
    } catch (error) {
      console.error('登录错误:', error);
      throw error;
    }
  },

  /**
   * 用户登出
   */
  logout: async (): Promise<void> => {
    try {
      await storage.user.clearUserData();
    } catch (error) {
      console.error('登出错误:', error);
      throw error;
    }
  },

  /**
   * 获取当前用户信息
   */
  getCurrentUser: async (): Promise<User | null> => {
    try {
      // 尝试从本地存储获取
      const localUser = await storage.user.getUserInfo<User>();
      if (localUser) {
        return localUser;
      }

      // 如果本地没有数据，尝试从API获取
      const token = await storage.user.getToken();
      if (!token) {
        // 如果没有token，说明用户未登录
        return null;
      }

      try {
        // 尝试从API获取
        const response = await api.get<BackendUser>('/users/profile');
        if (!response || !response._id) {
          return null;
        }

        const user: User = {
          id: response._id,
          name: response.name || '',
          email: response.email || '',
          phone: response.phone || '',
          avatar: response.avatar || '',
          isAdmin: response.isAdmin || false,
          addresses: response.addresses || [],
          wishlist: response.wishlist || [],
          points: response.points || 0,
          level: response.level || 1,
        };

        // 更新本地存储
        await storage.user.setUserInfo(user);
        return user;
      } catch (apiError) {
        console.error('从API获取用户信息失败:', apiError);
        return null;
      }
    } catch (error) {
      console.error('获取用户信息错误:', error);
      return null;
    }
  },

  /**
   * 检查用户是否已登录
   */
  isLoggedIn: async (): Promise<boolean> => {
    try {
      const token = await storage.user.getToken();
      return !!token;
    } catch (error) {
      console.error('检查登录状态错误:', error);
      return false;
    }
  },

  /**
   * 更新用户个人资料
   * @param data 要更新的用户数据
   */
  updateProfile: async (data: Partial<User>): Promise<User> => {
    try {
      const response = await api.put<AuthResponse>('/users/profile', data);

      // 更新存储的用户信息
      const updatedUser: User = {
        id: response._id,
        name: response.name,
        email: response.email,
        phone: response.phone,
        avatar: response.avatar,
        isAdmin: response.isAdmin || false,
        addresses: response.addresses || [],
        wishlist: response.wishlist || [],
        points: response.points || 0,
        level: response.level || 1,
      };

      await storage.user.setUserInfo(updatedUser);
      if (response.token) {
        await storage.user.setToken(response.token);
      }

      return updatedUser;
    } catch (error) {
      console.error('更新个人资料错误:', error);
      throw error;
    }
  }
};

export default authService;

