/**
 * 智能图片组件
 * 提供图片懒加载、缓存、加载状态、加载失败处理等功能
 */

import React, { useState, useEffect, memo, useRef } from 'react';
import {
  Image,
  ImageProps,
  View,
  StyleSheet,
  ActivityIndicator,
  Animated,
  TouchableOpacity,
  Text,
} from 'react-native';
import imageCache from '../../utils/imageCache';
import { getImageUrl } from '../../utils/config';

interface SmartImageProps extends Omit<ImageProps, 'source'> {
  source: any;
  placeholder?: string;
  fallback?: string;
  showLoadingIndicator?: boolean;
  loadingIndicatorColor?: string;
  fadeIn?: boolean;
  fadeInDuration?: number;
  onPress?: () => void;
  roundedCorners?: boolean;
  cornerRadius?: number;
}

/**
 * 智能图片组件
 * 提供图片懒加载、缓存、加载状态、加载失败处理等功能
 */
const SmartImage: React.FC<SmartImageProps> = ({
  source,
  placeholder = 'https://via.placeholder.com/200x200?text=Loading...',
  fallback = 'https://via.placeholder.com/200x200?text=Error',
  showLoadingIndicator = true,
  loadingIndicatorColor = '#e02f2f',
  style,
  resizeMode = 'cover',
  fadeIn = true,
  fadeInDuration = 300,
  onPress,
  roundedCorners = false,
  cornerRadius = 8,
  onLoad,
  onError,
  ...restProps
}) => {
  // 获取图片URI
  const uri = typeof source === 'string' ? source : source.uri || '';
  const formattedUri = uri ? getImageUrl(uri) : '';

  // 状态
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const opacity = useRef(new Animated.Value(0)).current;

  // 预加载图片
  useEffect(() => {
    if (!formattedUri) {
      setIsLoading(false);
      return;
    }

    const loadImage = async () => {
      try {
        // 检查是否已缓存
        if (imageCache.isImageCached(formattedUri)) {
          setIsLoading(false);
          setHasError(false);

          if (fadeIn) {
            Animated.timing(opacity, {
              toValue: 1,
              duration: fadeInDuration,
              useNativeDriver: true,
            }).start();
          }
          return;
        }

        // 预加载图片
        const success = await imageCache.preloadImage(formattedUri);
        setIsLoading(false);
        setHasError(!success);

        if (success && fadeIn) {
          Animated.timing(opacity, {
            toValue: 1,
            duration: fadeInDuration,
            useNativeDriver: true,
          }).start();
        }
      } catch (error) {
        console.warn('SmartImage加载失败:', error);
        setIsLoading(false);
        setHasError(true);
      }
    };

    loadImage();
  }, [formattedUri, fadeIn, fadeInDuration]);

  // 处理图片加载完成
  const handleLoad = (event: any) => {
    setIsLoading(false);
    setHasError(false);

    if (fadeIn) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: fadeInDuration,
        useNativeDriver: true,
      }).start();
    }

    if (onLoad) {
      onLoad(event);
    }
  };

  // 处理图片加载错误
  const handleError = (event: any) => {
    console.warn('SmartImage错误:', formattedUri);
    setIsLoading(false);
    setHasError(true);

    if (onError) {
      onError(event);
    }
  };

  // 重试加载图片
  const handleRetry = () => {
    setIsLoading(true);
    setHasError(false);

    // 强制重新加载图片
    const timestamp = new Date().getTime();
    const refreshedUri = formattedUri.includes('?')
      ? `${formattedUri}&_t=${timestamp}`
      : `${formattedUri}?_t=${timestamp}`;

    Image.prefetch(refreshedUri)
      .then(() => {
        setIsLoading(false);
        if (fadeIn) {
          Animated.timing(opacity, {
            toValue: 1,
            duration: fadeInDuration,
            useNativeDriver: true,
          }).start();
        }
      })
      .catch(() => {
        setIsLoading(false);
        setHasError(true);
      });
  };

  // 构建图片样式
  const imageStyle = [
    styles.image,
    typeof style === 'object' ? style : {},
    fadeIn && { opacity: opacity },
    roundedCorners && { borderRadius: cornerRadius },
  ];

  // 使用Animated.Image来实现淡入效果
  const AnimatedImage = Animated.createAnimatedComponent(Image);

  // 渲染内容
  const renderContent = () => (
    <View style={[styles.container, roundedCorners && { borderRadius: cornerRadius }]}>
      {isLoading && showLoadingIndicator && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={loadingIndicatorColor} size="small" />
        </View>
      )}

      {hasError ? (
        <TouchableOpacity style={styles.errorContainer} onPress={handleRetry}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>加载失败，点击重试</Text>
        </TouchableOpacity>
      ) : (
        <AnimatedImage
          source={{ uri: hasError ? fallback : formattedUri }}
          defaultSource={placeholder ? { uri: placeholder } : undefined}
          style={imageStyle}
          resizeMode={resizeMode}
          onLoad={handleLoad}
          onError={handleError}
          {...restProps}
        />
      )}
    </View>
  );

  // 如果有点击事件，包装在TouchableOpacity中
  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        style={roundedCorners && { borderRadius: cornerRadius, overflow: 'hidden' }}
      >
        {renderContent()}
      </TouchableOpacity>
    );
  }

  return renderContent();
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
  },
  errorIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

// 使用memo避免不必要的重新渲染
export default memo(SmartImage);
