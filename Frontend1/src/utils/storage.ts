import AsyncStorage from '@react-native-async-storage/async-storage';

// 存储键名常量
export const STORAGE_KEYS = {
  USER_TOKEN: 'userToken',
  USER_INFO: 'userInfo',
  CART_ITEMS: 'cartItems',
  SEARCH_HISTORY: 'searchHistory',
  FAVORITES: 'favorites',
  SETTINGS: 'settings',
  THEME: 'theme',
};

// 存储工具类
const storage = {
  /**
   * 存储数据
   * @param key 存储键名
   * @param value 要存储的值
   */
  setItem: async <T>(key: string, value: T): Promise<void> => {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error('存储数据失败:', error);
      throw error;
    }
  },

  /**
   * 获取数据
   * @param key 存储键名
   * @param defaultValue 默认值（如果不存在）
   */
  getItem: async <T>(key: string, defaultValue?: T): Promise<T | null> => {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      if (jsonValue === null) {
        return defaultValue || null;
      }
      return JSON.parse(jsonValue) as T;
    } catch (error) {
      console.error('获取数据失败:', error);
      return defaultValue || null;
    }
  },

  /**
   * 移除数据
   * @param key 存储键名
   */
  removeItem: async (key: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('移除数据失败:', error);
      throw error;
    }
  },

  /**
   * 清除所有数据
   */
  clear: async (): Promise<void> => {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('清除所有数据失败:', error);
      throw error;
    }
  },

  /**
   * 获取所有存储键
   */
  getAllKeys: async (): Promise<string[]> => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return keys || [];
    } catch (error) {
      console.error('获取所有键失败:', error);
      return [];
    }
  },

  // 用户相关方法
  user: {
    /**
     * 保存用户令牌
     */
    setToken: async (token: string): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.USER_TOKEN, token);
    },

    /**
     * 获取用户令牌
     */
    getToken: async (): Promise<string | null> => {
      return await storage.getItem(STORAGE_KEYS.USER_TOKEN, null);
    },

    /**
     * 保存用户信息
     */
    setUserInfo: async <T>(userInfo: T): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.USER_INFO, userInfo);
    },

    /**
     * 获取用户信息
     */
    getUserInfo: async <T>(): Promise<T | null> => {
      return await storage.getItem<T | null>(STORAGE_KEYS.USER_INFO, null);
    },

    /**
     * 获取存储的用户列表（用于模拟注册时检查重复邮箱）
     */
    getStoredUsers: async (): Promise<any[]> => {
      return await storage.getItem('stored_users', []);
    },

    /**
     * 保存用户列表（用于模拟注册时检查重复邮箱）
     */
    setStoredUsers: async (users: any[]): Promise<void> => {
      await storage.setItem('stored_users', users);
    },

    /**
     * 清除用户数据（登出）
     */
    clearUserData: async (): Promise<void> => {
      await Promise.all([
        storage.removeItem(STORAGE_KEYS.USER_TOKEN),
        storage.removeItem(STORAGE_KEYS.USER_INFO),
      ]);
    }
  },

  // 购物车相关方法
  cart: {
    /**
     * 获取购物车商品
     */
    getItems: async <T>(): Promise<T[]> => {
      const items = await storage.getItem<T[] | null>(STORAGE_KEYS.CART_ITEMS, []);
      return items || [];
    },

    /**
     * 获取购物车商品（别名）
     */
    getCartItems: async <T>(): Promise<T[]> => {
      const items = await storage.getItem<T[] | null>(STORAGE_KEYS.CART_ITEMS, []);
      return items || [];
    },

    /**
     * 保存购物车商品
     */
    saveItems: async <T>(items: T[]): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.CART_ITEMS, items);
    },

    /**
     * 保存购物车商品（别名）
     */
    setCartItems: async <T>(items: T[]): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.CART_ITEMS, items);
    },

    /**
     * 清空购物车
     */
    clear: async (): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.CART_ITEMS, []);
    }
  },

  // 搜索历史相关方法
  searchHistory: {
    /**
     * 获取搜索历史
     */
    get: async (): Promise<string[]> => {
      const history = await storage.getItem<string[] | null>(STORAGE_KEYS.SEARCH_HISTORY, []);
      return history || [];
    },

    /**
     * 添加搜索历史（避免重复）
     */
    add: async (keyword: string): Promise<void> => {
      const history = await storage.searchHistory.get();
      // 移除已存在的相同关键词
      const filteredHistory = history.filter(item => item !== keyword);
      // 添加到最前面
      filteredHistory.unshift(keyword);
      // 只保留最近的10条
      const limitedHistory = filteredHistory.slice(0, 10);
      await storage.setItem(STORAGE_KEYS.SEARCH_HISTORY, limitedHistory);
    },

    /**
     * 清空搜索历史
     */
    clear: async (): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.SEARCH_HISTORY, []);
    }
  },

  // 收藏相关方法
  favorites: {
    /**
     * 获取收藏列表
     */
    getFavorites: async (): Promise<any[]> => {
      const favorites = await storage.getItem<any[] | null>(STORAGE_KEYS.FAVORITES, []);
      return favorites || [];
    },

    /**
     * 设置收藏列表
     */
    setFavorites: async (favorites: any[]): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.FAVORITES, favorites);
    },

    /**
     * 添加收藏
     */
    addFavorite: async (favorite: any): Promise<void> => {
      const favorites = await storage.favorites.getFavorites();
      // 检查是否已存在
      const existingIndex = favorites.findIndex(
        item => item.type === favorite.type && item.targetId === favorite.targetId
      );

      if (existingIndex === -1) {
        favorites.push(favorite);
        await storage.favorites.setFavorites(favorites);
      }
    },

    /**
     * 删除收藏
     */
    removeFavorite: async (type: string, targetId: string): Promise<void> => {
      const favorites = await storage.favorites.getFavorites();
      const updatedFavorites = favorites.filter(
        item => !(item.type === type && item.targetId === targetId)
      );
      await storage.favorites.setFavorites(updatedFavorites);
    },

    /**
     * 清空收藏
     */
    clear: async (): Promise<void> => {
      await storage.setItem(STORAGE_KEYS.FAVORITES, []);
    }
  }
};

export default storage;

