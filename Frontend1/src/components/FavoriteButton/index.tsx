/**
 * 收藏按钮组件
 * 支持商品收藏和店铺收藏
 */

import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Alert,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import favoriteService from '../../services/favorite.service';
import { theme } from '../../theme';
import { Product, Shop } from '../../types';

interface FavoriteButtonProps {
  type: 'product' | 'shop';
  targetId: string;
  target?: Product | Shop; // 商品或店铺的详细信息
  size?: number;
  color?: string;
  activeColor?: string;
  style?: ViewStyle;
  onToggle?: (isFavorited: boolean) => void;
  showAnimation?: boolean;
}

export const FavoriteButton: React.FC<FavoriteButtonProps> = ({
  type,
  targetId,
  target,
  size = 24,
  color = theme.colors.gray5,
  activeColor = theme.colors.error,
  style,
  onToggle,
  showAnimation = true,
}) => {
  const [isFavorited, setIsFavorited] = useState(false);
  const [loading, setLoading] = useState(false);
  const scaleAnim = useState(new Animated.Value(1))[0];

  useEffect(() => {
    checkFavoriteStatus();
  }, [targetId, type]);

  const checkFavoriteStatus = async () => {
    try {
      const status = await favoriteService.checkFavoriteStatus({ type, targetId });
      setIsFavorited(status.isFavorited);
    } catch (error) {
      console.error('检查收藏状态失败:', error);
    }
  };

  const handleToggle = async () => {
    if (loading) return;

    try {
      setLoading(true);

      // 动画效果
      if (showAnimation) {
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.2,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
          }),
        ]).start();
      }

      const result = await favoriteService.toggleFavorite({ type, targetId, target });
      setIsFavorited(result.isFavorited);

      // 回调通知父组件
      onToggle?.(result.isFavorited);

      // 显示提示
      const message = result.isFavorited
        ? (type === 'product' ? '已添加到收藏' : '已关注店铺')
        : (type === 'product' ? '已取消收藏' : '已取消关注');

      // 简单的成功提示，不使用Alert避免打断用户操作
      console.log(message);

    } catch (error) {
      console.error('切换收藏状态失败:', error);
      Alert.alert('操作失败', '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const iconName = isFavorited
    ? (type === 'product' ? 'heart' : 'star')
    : (type === 'product' ? 'heart-outline' : 'star-outline');

  const iconColor = isFavorited ? activeColor : color;

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={handleToggle}
      disabled={loading}
      activeOpacity={0.7}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Icon
          name={iconName}
          size={size}
          color={iconColor}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default FavoriteButton;
