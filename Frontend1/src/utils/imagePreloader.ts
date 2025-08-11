/**
 * 图片预加载工具
 * 用于批量预加载商品图片，提升用户体验
 */

import { Product, Banner } from '../types';
import imageCache from './imageCache';
import { getApiServerUrl, getImageUrl } from './config';

/**
 * 预加载商品图片
 */
export const preloadProductImages = async (products: Product[]): Promise<void> => {
  const imageUrls: string[] = [];

  products.forEach(product => {
    // 主图片
    if (product.mainImage) {
      imageUrls.push(getImageUrl(product.mainImage));
    }

    // 其他图片（只预加载前2张）
    if (product.images && product.images.length > 0) {
      product.images.slice(0, 2).forEach(image => {
        if (image && image !== product.mainImage) {
          imageUrls.push(getImageUrl(image));
        }
      });
    }
  });

  // 去重
  const uniqueUrls = [...new Set(imageUrls)];

  // 批量预加载
  try {
    await imageCache.preloadImages(uniqueUrls);
    console.log(`成功预加载 ${uniqueUrls.length} 张商品图片`);
  } catch (error) {
    console.warn('预加载商品图片失败:', error);
  }
};

/**
 * 预加载轮播图
 */
export const preloadBannerImages = async (banners: Banner[]): Promise<void> => {
  const imageUrls = banners
    .map(banner => getImageUrl(banner.image))
    .filter(url => url);

  try {
    await imageCache.preloadImages(imageUrls);
    console.log(`成功预加载 ${imageUrls.length} 张轮播图`);
  } catch (error) {
    console.warn('预加载轮播图失败:', error);
  }
};

/**
 * 预加载分类图标
 */
export const preloadCategoryImages = async (categories: any[]): Promise<void> => {
  const imageUrls = categories
    .map(category => getImageUrl(category.icon || category.image || ''))
    .filter(url => url);

  try {
    await imageCache.preloadImages(imageUrls);
    console.log(`成功预加载 ${imageUrls.length} 张分类图片`);
  } catch (error) {
    console.warn('预加载分类图片失败:', error);
  }
};

/**
 * 智能预加载策略
 * 根据用户行为和网络状况调整预加载策略
 */
export class SmartPreloader {
  private static instance: SmartPreloader;
  private preloadQueue: string[] = [];
  private isPreloading = false;
  private maxConcurrent = 3; // 最大并发数
  private networkType: 'wifi' | 'cellular' | 'unknown' = 'unknown';

  static getInstance(): SmartPreloader {
    if (!SmartPreloader.instance) {
      SmartPreloader.instance = new SmartPreloader();
    }
    return SmartPreloader.instance;
  }

  /**
   * 设置网络类型
   */
  setNetworkType(type: 'wifi' | 'cellular' | 'unknown'): void {
    this.networkType = type;

    // 根据网络类型调整策略
    switch (type) {
      case 'wifi':
        this.maxConcurrent = 5;
        break;
      case 'cellular':
        this.maxConcurrent = 2;
        break;
      default:
        this.maxConcurrent = 3;
    }
  }

  /**
   * 添加到预加载队列
   */
  addToQueue(urls: string[]): void {
    const newUrls = urls.filter(url =>
      url &&
      !this.preloadQueue.includes(url) &&
      !imageCache.isImageCached(url)
    );

    this.preloadQueue.push(...newUrls);
    this.processQueue();
  }

  /**
   * 处理预加载队列
   */
  private async processQueue(): Promise<void> {
    if (this.isPreloading || this.preloadQueue.length === 0) {
      return;
    }

    this.isPreloading = true;

    try {
      // 根据网络类型和并发数处理队列
      while (this.preloadQueue.length > 0) {
        const batch = this.preloadQueue.splice(0, this.maxConcurrent);

        // 并发预加载
        const promises = batch.map(url =>
          imageCache.preloadImage(url).catch(error => {
            console.warn(`预加载失败: ${url}`, error);
            return false;
          })
        );

        await Promise.all(promises);

        // 在移动网络下添加延迟，避免占用过多带宽
        if (this.networkType === 'cellular') {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
    } finally {
      this.isPreloading = false;
    }
  }

  /**
   * 清空队列
   */
  clearQueue(): void {
    this.preloadQueue = [];
  }

  /**
   * 获取队列状态
   */
  getQueueStatus(): {
    queueLength: number;
    isPreloading: boolean;
    networkType: string;
  } {
    return {
      queueLength: this.preloadQueue.length,
      isPreloading: this.isPreloading,
      networkType: this.networkType,
    };
  }
}

// 导出单例实例
export const smartPreloader = SmartPreloader.getInstance();

/**
 * 预加载首页关键图片
 */
export const preloadHomePageImages = async (data: {
  banners?: Banner[];
  products?: Product[];
  categories?: any[];
}): Promise<void> => {
  const { banners = [], products = [], categories = [] } = data;

  // 优先预加载轮播图（用户最先看到）
  if (banners.length > 0) {
    await preloadBannerImages(banners);
  }

  // 预加载分类图标
  if (categories.length > 0) {
    preloadCategoryImages(categories);
  }

  // 预加载商品图片（使用智能预加载器）
  if (products.length > 0) {
    const productImageUrls: string[] = [];

    products.forEach(product => {
      if (product.mainImage) {
        productImageUrls.push(getImageUrl(product.mainImage));
      }
    });

    smartPreloader.addToQueue(productImageUrls);
  }
};

export default {
  preloadProductImages,
  preloadBannerImages,
  preloadCategoryImages,
  preloadHomePageImages,
  smartPreloader,
};
