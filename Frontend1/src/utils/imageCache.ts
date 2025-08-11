/**
 * 图片缓存工具
 * 提供内存缓存管理和图片预加载功能
 */

import { Image } from 'react-native';

interface CacheItem {
  uri: string;
  timestamp: number;
  size?: number;
}

class ImageCacheManager {
  private cache: Map<string, CacheItem> = new Map();
  private maxCacheSize: number = 50; // 最大缓存数量
  private maxAge: number = 24 * 60 * 60 * 1000; // 24小时过期
  private cacheHits = 0;
  private cacheMisses = 0;
  private totalRequests = 0;

  constructor(maxCacheSize?: number, maxAge?: number) {
    if (maxCacheSize) this.maxCacheSize = maxCacheSize;
    if (maxAge) this.maxAge = maxAge;
  }

  /**
   * 预加载图片
   */
  async preloadImage(uri: string): Promise<boolean> {
    this.totalRequests++;
    return new Promise((resolve) => {
      if (this.isImageCached(uri)) {
        this.cacheHits++;
        resolve(true);
        return;
      }

      this.cacheMisses++;
      Image.prefetch(uri)
        .then(() => {
          this.addToCache(uri);
          resolve(true);
        })
        .catch((error) => {
          console.warn('图片预加载失败:', uri, error);
          resolve(false);
        });
    });
  }

  /**
   * 批量预加载图片
   */
  async preloadImages(uris: string[]): Promise<boolean[]> {
    const promises = uris.map(uri => this.preloadImage(uri));
    return Promise.all(promises);
  }

  /**
   * 检查图片是否已缓存
   */
  isImageCached(uri: string): boolean {
    const item = this.cache.get(uri);
    if (!item) return false;

    // 检查是否过期
    if (Date.now() - item.timestamp > this.maxAge) {
      this.cache.delete(uri);
      return false;
    }

    return true;
  }

  /**
   * 添加到缓存
   */
  private addToCache(uri: string): void {
    // 如果缓存已满，删除最旧的项
    if (this.cache.size >= this.maxCacheSize) {
      this.removeOldestItem();
    }

    this.cache.set(uri, {
      uri,
      timestamp: Date.now(),
    });
  }

  /**
   * 删除最旧的缓存项
   */
  private removeOldestItem(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    for (const [key, item] of this.cache.entries()) {
      if (item.timestamp < oldestTime) {
        oldestTime = item.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * 清理过期缓存
   */
  cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > this.maxAge) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * 清空所有缓存
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * 获取缓存信息
   */
  getCacheInfo(): {
    size: number;
    maxSize: number;
    items: string[];
    hitRate: number;
  } {
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      items: Array.from(this.cache.keys()),
      hitRate: this.totalRequests > 0 ? this.cacheHits / this.totalRequests : 0,
    };
  }

  /**
   * 设置缓存大小限制
   */
  setMaxCacheSize(size: number): void {
    this.maxCacheSize = size;
    
    // 如果当前缓存超过新的限制，删除多余的项
    while (this.cache.size > this.maxCacheSize) {
      this.removeOldestItem();
    }
  }

  /**
   * 设置缓存过期时间
   */
  setMaxAge(age: number): void {
    this.maxAge = age;
    this.cleanExpiredCache();
  }
}

// 创建全局实例
const imageCache = new ImageCacheManager();
export default imageCache;
