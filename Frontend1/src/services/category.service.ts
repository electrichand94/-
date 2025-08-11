import api from '../utils/api';
import { getApiBaseUrl } from '../utils/config';

// 分类接口定义
export interface Category {
  _id: string;
  id?: string; // 添加前端id字段
  name: string;
  slug: string;
  description?: string;
  image?: string;
  icon?: string;
  parent?: string | Category;
  isTopLevel?: boolean;
  isActive?: boolean;
  order?: number;
  children?: Category[];
}

// 包含子分类的分类接口
export interface CategoryWithChildren extends Category {
  children: Category[];
}

/**
 * 将后端数据模型映射为前端数据模型
 * 主要是添加id字段映射_id
 */
const mapCategory = (category: Category): Category => {
  return {
    ...category,
    id: category._id,
    // 递归映射子分类
    children: category.children ? mapCategories(category.children) : undefined
  };
};

/**
 * 映射分类列表
 */
const mapCategories = (categories: Category[]): Category[] => {
  return categories.map(mapCategory);
};

// 分类服务
const categoryService = {
  /**
   * 获取所有分类
   * @param isTopLevel 是否只获取顶级分类
   * @param parentId 父分类ID
   * @param includeInactive 是否包含未激活的分类
   */
  getAllCategories: async (isTopLevel?: boolean, parentId?: string, includeInactive?: boolean): Promise<Category[]> => {
    try {
      console.log(`正在请求分类数据，API基础URL: ${getApiBaseUrl()}`);
      const params = {
        isTopLevel,
        parentId,
        includeInactive
      };

      const categories = await api.get<Category[]>('/categories', params);
      return mapCategories(categories);
    } catch (error) {
      console.error('获取分类列表错误:', error);
      // 添加更详细的错误日志
      if (error instanceof Error) {
        console.error(`错误详情: ${error.message}`);
        console.error(`错误堆栈: ${error.stack}`);
      }

      // 检查网络连接
      try {
        console.log('正在测试API连接...');
        const response = await fetch(`${getApiBaseUrl()}/health`);
        console.log(`API健康检查响应: ${response.status}`);
      } catch (networkError) {
        console.error('API连接测试失败:', networkError);
      }

      throw error;
    }
  },

  /**
   * 获取分类详情
   * @param id 分类ID
   */
  getCategoryById: async (id: string): Promise<Category> => {
    try {
      const category = await api.get<Category>(`/categories/${id}`);
      return mapCategory(category);
    } catch (error) {
      console.error(`获取分类详情错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 获取子分类
   * @param parentId 父分类ID
   */
  getChildCategories: async (parentId: string): Promise<Category[]> => {
    try {
      const categories = await api.get<Category[]>('/categories', { parentId });
      return mapCategories(categories);
    } catch (error) {
      console.error(`获取子分类错误 (父ID: ${parentId}):`, error);
      throw error;
    }
  },

  /**
   * 获取分类路径（面包屑）
   * @param id 分类ID
   */
  getCategoryPath: async (id: string): Promise<Category[]> => {
    try {
      const categories = await api.get<Category[]>(`/categories/${id}/path`);
      return mapCategories(categories);
    } catch (error) {
      console.error(`获取分类路径错误 (ID: ${id}):`, error);
      throw error;
    }
  },

  /**
   * 根据slug获取分类
   * @param slug 分类slug
   */
  getCategoryBySlug: async (slug: string): Promise<CategoryWithChildren> => {
    try {
      const category = await api.get<CategoryWithChildren>(`/categories/slug/${slug}`);
      return mapCategory(category) as CategoryWithChildren;
    } catch (error) {
      console.error('根据slug获取分类错误:', error);
      throw error;
    }
  },

  /**
   * 获取分类树结构
   */
  getCategoryTree: async (): Promise<CategoryWithChildren[]> => {
    try {
      const categories = await api.get<CategoryWithChildren[]>('/categories/tree');
      return mapCategories(categories) as CategoryWithChildren[];
    } catch (error) {
      console.error('获取分类树错误:', error);
      throw error;
    }
  },

  /**
   * 获取顶级分类及其子分类
   */
  getTopCategoriesWithChildren: async (): Promise<CategoryWithChildren[]> => {
    try {
      // 这个API端点可能需要在后端实现，或者使用树结构API
      const categories = await api.get<CategoryWithChildren[]>('/categories/tree');
      return mapCategories(categories) as CategoryWithChildren[];
    } catch (error) {
      console.error('获取顶级分类及子分类错误:', error);
      throw error;
    }
  }
};

export default categoryService;
