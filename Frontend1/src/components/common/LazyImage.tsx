/**
 * 懒加载图片组件
 * 支持占位符、错误处理、缓存等功能
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  ImageStyle,
  Text,
  Dimensions,
} from 'react-native';
import { getApiServerUrl } from '../../utils/config';

interface LazyImageProps {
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
}

// 图片URL处理函数
const getImageUrl = (imagePath: string | { uri: string }): string => {
  if (!imagePath) {
    return 'https://via.placeholder.com/300x300/f5f5f5/999999?text=暂无图片';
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

  return 'https://via.placeholder.com/300x300/f5f5f5/999999?text=暂无图片';
};

const LazyImage: React.FC<LazyImageProps> = ({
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
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [imageUri, setImageUri] = useState<string>('');

  useEffect(() => {
    const uri = getImageUrl(source);
    setImageUri(uri);
    setLoading(true);
    setError(false);
  }, [source]);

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
        <ActivityIndicator size="small" color={loadingColor} />
      )}
      {!loading && !showLoading && (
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
    <View style={[styles.container, containerStyle, { width, height }]}>
      {imageUri && !error && (
        <Image
          source={{ uri: imageUri }}
          style={[styles.image, style, { width, height }]}
          resizeMode={resizeMode}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
      
      {loading && !error && (placeholder || defaultPlaceholder)}
      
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

export default LazyImage;
