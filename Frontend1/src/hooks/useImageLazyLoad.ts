/**
 * 图片懒加载Hook
 * 提供图片懒加载的状态管理和逻辑
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Dimensions, Image } from 'react-native';
import imageCache from '../utils/imageCache';
import { getImageUrl } from '../utils/config';

interface UseImageLazyLoadOptions {
  threshold?: number; // 提前加载的阈值（像素）
  enableCache?: boolean; // 是否启用缓存
}

interface UseImageLazyLoadReturn {
  loading: boolean;
  error: boolean;
  checkInView: () => void;
  viewRef: React.RefObject<any>;
}

/**
 * 图片懒加载Hook
 * 简化版本，不依赖外部库
 */
export const useImageLazyLoad = (
  source: string | { uri: string },
  options: UseImageLazyLoadOptions = {}
): UseImageLazyLoadReturn => {
  const {
    threshold = 100,
    enableCache = true,
  } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);

  const viewRef = useRef<any>(null);

  // 解析图片URI
  const uri = typeof source === 'string' ? source : source.uri || '';
  const imageUri = uri ? getImageUrl(uri) : '';

  // 检查是否在可视区域内
  const checkInView = useCallback(() => {
    if (inView || !viewRef.current) return;

    try {
      viewRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
        const screenHeight = Dimensions.get('window').height;
        const isVisible = y < screenHeight + threshold && y + height > -threshold;

        if (isVisible) {
          setInView(true);
        }
      });
    } catch (error) {
      console.warn('检查图片可视状态失败:', error);
    }
  }, [inView, threshold]);

  // 加载图片
  const loadImage = useCallback(async () => {
    if (!imageUri || loading) return;

    setLoading(true);
    setError(false);

    try {
      if (enableCache) {
        // 检查缓存
        const isCached = imageCache.isImageCached(imageUri);
        if (isCached) {
          setLoading(false);
          return;
        }
      }

      // 预加载
      const success = await imageCache.preloadImage(imageUri);
      if (!success) {
        throw new Error('Image preload failed');
      }

      setLoading(false);
    } catch (err) {
      console.warn('图片懒加载失败:', err);
      setLoading(false);
      setError(true);
    }
  }, [imageUri, loading, enableCache]);

  // 当进入可视区域时开始加载
  useEffect(() => {
    if (inView && imageUri && !loading && !error) {
      loadImage();
    }
  }, [inView, imageUri, loading, error, loadImage]);

  return {
    loading,
    error,
    checkInView,
    viewRef,
  };
};

/**
 * 批量图片预加载Hook - 简化版本
 * 不依赖外部库
 */
export const useBatchImagePreload = (
  sources: (string | { uri: string })[],
  options: { enableCache?: boolean } = {}
) => {
  const { enableCache = true } = options;
  const [loadedCount, setLoadedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const preloadImages = useCallback(async () => {
    if (sources.length === 0) return;

    setLoading(true);
    setError(false);
    setLoadedCount(0);

    try {
      const imageUrls = sources
        .map(source => {
          const uri = typeof source === 'string' ? source : source.uri || '';
          return uri ? getImageUrl(uri) : '';
        })
        .filter(url => url);

      let successCount = 0;

      // 一个一个加载图片，避免并发过多
      for (const url of imageUrls) {
        try {
          const success = await imageCache.preloadImage(url);
          if (success) {
            successCount++;
            setLoadedCount(successCount);
          }
        } catch (err) {
          console.warn('图片预加载失败:', url);
        }
      }

      setLoading(false);
    } catch (err) {
      console.warn('批量预加载失败:', err);
      setError(true);
      setLoading(false);
    }
  }, [sources, enableCache]);

  useEffect(() => {
    preloadImages();
  }, [preloadImages]);

  return {
    loadedCount,
    totalCount: sources.length,
    loading,
    error,
    progress: sources.length > 0 ? loadedCount / sources.length : 0,
    reload: preloadImages,
  };
};

export default useImageLazyLoad;
