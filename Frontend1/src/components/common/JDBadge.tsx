/**
 * 京东风格徽章组件
 * 基于React Native Elements Badge封装
 */

import React from 'react';
import { Badge, BadgeProps } from 'react-native-elements';
import { StyleSheet, ViewStyle, TextStyle } from 'react-native';

interface JDBadgeProps extends Omit<BadgeProps, 'badgeStyle' | 'textStyle'> {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'custom';
  size?: 'small' | 'medium' | 'large';
  customBadgeStyle?: ViewStyle;
  customTextStyle?: TextStyle;
}

const JDBadge: React.FC<JDBadgeProps> = ({
  variant = 'primary',
  size = 'medium',
  customBadgeStyle,
  customTextStyle,
  ...props
}) => {
  // 排除可能的key属性
  const { key, ...safeProps } = props as any;
  const getBadgeStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: size === 'small' ? 8 : size === 'large' ? 12 : 10,
      paddingHorizontal: size === 'small' ? 6 : size === 'large' ? 12 : 8,
      paddingVertical: size === 'small' ? 2 : size === 'large' ? 6 : 4,
    };

    switch (variant) {
      case 'primary':
        return {
          ...baseStyle,
          backgroundColor: '#e02f2f',
          ...customBadgeStyle,
        };
      case 'secondary':
        return {
          ...baseStyle,
          backgroundColor: '#f2270c',
          ...customBadgeStyle,
        };
      case 'success':
        return {
          ...baseStyle,
          backgroundColor: '#52c41a',
          ...customBadgeStyle,
        };
      case 'warning':
        return {
          ...baseStyle,
          backgroundColor: '#faad14',
          ...customBadgeStyle,
        };
      case 'error':
        return {
          ...baseStyle,
          backgroundColor: '#ff4d4f',
          ...customBadgeStyle,
        };
      case 'info':
        return {
          ...baseStyle,
          backgroundColor: '#1890ff',
          ...customBadgeStyle,
        };
      case 'custom':
        return {
          ...baseStyle,
          ...customBadgeStyle,
        };
      default:
        return { ...baseStyle, ...customBadgeStyle };
    }
  };

  const getTextStyle = (): TextStyle => {
    return {
      fontSize: size === 'small' ? 10 : size === 'large' ? 14 : 12,
      fontWeight: 'bold',
      color: '#ffffff',
      ...customTextStyle,
    };
  };

  return (
    <Badge
      {...safeProps}
      badgeStyle={getBadgeStyle()}
      textStyle={getTextStyle()}
    />
  );
};

export default JDBadge;
