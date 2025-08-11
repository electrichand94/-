/**
 * 收藏服务
 * 处理商品收藏和店铺收藏功能
 */

import { api } from '../utils/api';
import storage from '../utils/storage';
import {
  FavoriteItem,
  FavoriteListResponse,
  FavoriteParams,
  FavoriteStatusResponse,
  Product,
  Shop
} from '../types';

class FavoriteService {
  /**
   * 添加收藏
   */
  addFavorite = async (params: FavoriteParams & { target?: Product | Shop }): Promise<FavoriteItem> => {
    try {
      console.log('收藏服务：添加收藏', params);

      // 先尝试服务器API
      try {
        const response = await api.post<FavoriteItem>('/favorites', params);

        // 同时更新本地存储
        await this.updateLocalFavorites(response, 'add');

        return response;
      } catch (apiError) {
        console.log('服务器API失败，使用本地存储:', apiError);

        // 如果API失败，使用本地存储
        const localFavorite: FavoriteItem = {
          id: `fav_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId: 'local_user', // 本地用户ID
          type: params.type,
          targetId: params.targetId,
          target: params.target, // 保存商品或店铺的详细信息
          createdAt: new Date().toISOString(),
        };

        await this.updateLocalFavorites(localFavorite, 'add');
        return localFavorite;
      }
    } catch (error) {
      console.error('收藏服务：添加收藏失败', error);
      throw error;
    }
  };

  /**
   * 取消收藏
   */
  removeFavorite = async (params: FavoriteParams): Promise<void> => {
    try {
      console.log('收藏服务：取消收藏', params);

      // 先尝试服务器API
      try {
        await api.delete(`/favorites/${params.type}/${params.targetId}`);
      } catch (apiError) {
        console.log('服务器API失败，使用本地存储:', apiError);
      }

      // 更新本地存储
      await this.updateLocalFavorites(params, 'remove');
    } catch (error) {
      console.error('收藏服务：取消收藏失败', error);
      throw error;
    }
  };

  /**
   * 切换收藏状态
   */
  toggleFavorite = async (params: FavoriteParams & { target?: Product | Shop }): Promise<FavoriteStatusResponse> => {
    try {
      const isFavorited = await this.checkFavoriteStatus(params);

      if (isFavorited.isFavorited) {
        await this.removeFavorite(params);
        return { isFavorited: false };
      } else {
        const favorite = await this.addFavorite(params);
        return { isFavorited: true, favoriteId: favorite.id };
      }
    } catch (error) {
      console.error('收藏服务：切换收藏状态失败', error);
      throw error;
    }
  };

  /**
   * 检查收藏状态
   */
  checkFavoriteStatus = async (params: FavoriteParams): Promise<FavoriteStatusResponse> => {
    try {
      // 先尝试服务器API
      try {
        const response = await api.get<FavoriteStatusResponse>(
          `/favorites/status/${params.type}/${params.targetId}`
        );
        return response;
      } catch (apiError) {
        console.log('服务器API失败，使用本地存储:', apiError);

        // 如果API失败，检查本地存储
        const localFavorites = await this.getLocalFavorites();
        const favorite = localFavorites.find(
          item => item.type === params.type && item.targetId === params.targetId
        );

        return {
          isFavorited: !!favorite,
          favoriteId: favorite?.id
        };
      }
    } catch (error) {
      console.error('收藏服务：检查收藏状态失败', error);
      return { isFavorited: false };
    }
  };

  /**
   * 获取收藏列表
   */
  getFavoriteList = async (
    type?: 'product' | 'shop',
    page: number = 1,
    limit: number = 20
  ): Promise<FavoriteListResponse> => {
    try {
      console.log('收藏服务：获取收藏列表', { type, page, limit });

      // 先尝试服务器API
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
          ...(type && { type })
        });

        const response = await api.get<FavoriteListResponse>(`/favorites?${params}`);
        return response;
      } catch (apiError) {
        console.log('服务器API失败，使用本地存储:', apiError);

        // 如果API失败，使用本地存储
        const localFavorites = await this.getLocalFavorites();
        const filteredFavorites = type
          ? localFavorites.filter(item => item.type === type)
          : localFavorites;

        // 简单分页
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedFavorites = filteredFavorites.slice(startIndex, endIndex);

        return {
          favorites: paginatedFavorites,
          total: filteredFavorites.length,
          page,
          limit
        };
      }
    } catch (error) {
      console.error('收藏服务：获取收藏列表失败', error);
      return {
        favorites: [],
        total: 0,
        page,
        limit
      };
    }
  };

  /**
   * 批量删除收藏
   */
  removeFavorites = async (favoriteIds: string[]): Promise<void> => {
    try {
      console.log('收藏服务：批量删除收藏', favoriteIds);

      // 先尝试服务器API
      try {
        await api.post('/favorites/batch-delete', { favoriteIds });
      } catch (apiError) {
        console.log('服务器API失败，使用本地存储:', apiError);
      }

      // 更新本地存储
      const localFavorites = await this.getLocalFavorites();
      const updatedFavorites = localFavorites.filter(
        item => !favoriteIds.includes(item.id)
      );
      await storage.favorites.setFavorites(updatedFavorites);
    } catch (error) {
      console.error('收藏服务：批量删除收藏失败', error);
      throw error;
    }
  };

  /**
   * 获取本地收藏列表
   */
  private getLocalFavorites = async (): Promise<FavoriteItem[]> => {
    try {
      const favorites = await storage.favorites.getFavorites();
      return favorites || [];
    } catch (error) {
      console.error('获取本地收藏列表失败:', error);
      return [];
    }
  };

  /**
   * 更新本地收藏存储
   */
  private updateLocalFavorites = async (
    data: FavoriteItem | FavoriteParams,
    action: 'add' | 'remove'
  ): Promise<void> => {
    try {
      const currentFavorites = await this.getLocalFavorites();

      if (action === 'add' && 'id' in data) {
        // 添加收藏
        const existingIndex = currentFavorites.findIndex(
          item => item.type === data.type && item.targetId === data.targetId
        );

        if (existingIndex === -1) {
          currentFavorites.push(data as FavoriteItem);
        }
      } else if (action === 'remove') {
        // 删除收藏
        const updatedFavorites = currentFavorites.filter(
          item => !(item.type === data.type && item.targetId === data.targetId)
        );
        await storage.favorites.setFavorites(updatedFavorites);
        return;
      }

      await storage.favorites.setFavorites(currentFavorites);
    } catch (error) {
      console.error('更新本地收藏存储失败:', error);
    }
  };
}

export default new FavoriteService();
