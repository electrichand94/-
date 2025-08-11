/**
 * 带可视区域检测的懒加载图片组件
 * 只有当图片进入可视区域时才开始加载
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Image,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  ImageStyle,
  Text,
  LayoutChangeEvent,
  ScrollView,
} from 'react-native';
import { getApiServerUrl } from '../../utils/config';

interface LazyImageWithViewportProps {
  source: string | { uri: string };
  style?: ImageStyle;
  containerStyle?: ViewStyle;
  placeholder?: React.ReactNode;
  errorPlaceholder?: React.ReactNode;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
  onLoad?: () => void;
  onError?: (error: any) => void;
  showLoading?: boolean;
  loadingColor?: string;
  fallbackText?: string;
  width?: number;
  height?: number;
  threshold?: number; // 提前加载的阈值（像素）
  onInView?: () => void; // 进入可视区域的回调
}

// 图片URL处理函数
const getImageUrl = (imagePath: string | { uri: string }): string => {
  if (!imagePath) {
    return '';
  }

  // 如果是对象形式
  if (typeof imagePath === 'object' && imagePath.uri) {
    imagePath = imagePath.uri;
  }

  // 如果是字符串
  if (typeof imagePath === 'string') {
    // 如果已经是完整URL，直接返回
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }

    // 如果是相对路径，拼接服务器地址
    const serverUrl = getApiServerUrl();
    return `${serverUrl}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
  }

  return '';
};

const LazyImageWithViewport: React.FC<LazyImageWithViewportProps> = ({
  source,
  style,
  containerStyle,
  placeholder,
  errorPlaceholder,
  resizeMode = 'cover',
  onLoad,
  onError,
  showLoading = true,
  loadingColor = '#e02f2f',
  fallbackText = '暂无图片',
  width,
  height,
  threshold = 100,
  onInView,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);
  const [imageUri, setImageUri] = useState<string>('');
  const viewRef = useRef<View>(null);

  // 检查是否在可视区域内
  const checkInView = useCallback(() => {
    if (viewRef.current) {
      viewRef.current.measureInWindow((x, y, width, height) => {
        const screenHeight = require('react-native').Dimensions.get('window').height;
        const isVisible = y < screenHeight + threshold && y + height > -threshold;
        
        if (isVisible && !inView) {
          setInView(true);
          const uri = getImageUrl(source);
          if (uri) {
            setImageUri(uri);
            setLoading(true);
            setError(false);
            onInView?.();
          }
        }
      });
    }
  }, [source, inView, threshold, onInView]);

  // 处理布局变化
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    checkInView();
  }, [checkInView]);

  const handleLoad = () => {
    setLoading(false);
    setError(false);
    onLoad?.();
  };

  const handleError = (errorEvent: any) => {
    console.log('图片加载失败:', errorEvent.nativeEvent?.error || 'Unknown error');
    setLoading(false);
    setError(true);
    onError?.(errorEvent);
  };

  // 默认占位符
  const defaultPlaceholder = (
    <View style={[styles.placeholder, { width, height }]}>
      {showLoading && loading && (
        <>
          <ActivityIndicator size="small" color={loadingColor} />
          <Text style={styles.loadingText}>加载中...</Text>
        </>
      )}
      {!loading && !inView && (
        <Text style={styles.placeholderText}>📷</Text>
      )}
    </View>
  );

  // 默认错误占位符
  const defaultErrorPlaceholder = (
    <View style={[styles.errorPlaceholder, { width, height }]}>
      <Text style={styles.errorIcon}>❌</Text>
      <Text style={styles.errorText}>{fallbackText}</Text>
    </View>
  );

  return (
    <View 
      ref={viewRef}
      style={[styles.container, containerStyle, { width, height }]}
      onLayout={handleLayout}
    >
      {imageUri && inView && !error && (
        <Image
          source={{ uri: imageUri }}
          style={[styles.image, style, { width, height }]}
          resizeMode={resizeMode}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
      
      {(!inView || loading) && !error && (placeholder || defaultPlaceholder)}
      
      {error && (errorPlaceholder || defaultErrorPlaceholder)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  placeholderText: {
    fontSize: 24,
    color: '#ccc',
  },
  loadingText: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  errorPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  errorIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});

export default LazyImageWithViewport;
