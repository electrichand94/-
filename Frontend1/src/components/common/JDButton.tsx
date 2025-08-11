/**
 * 京东风格按钮组件
 * 基于React Native Elements Button封装
 */

import React from 'react';
import { Button, ButtonProps } from 'react-native-elements';
import { StyleSheet, ViewStyle, TextStyle } from 'react-native';

interface JDButtonProps extends Omit<ButtonProps, 'buttonStyle' | 'titleStyle'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'text' | 'solid';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  customStyle?: ViewStyle;
  customButtonStyle?: ViewStyle;
  customTitleStyle?: TextStyle;
  loading?: boolean;
  disabled?: boolean;
}

const JDButton: React.FC<JDButtonProps> = ({
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  customButtonStyle,
  customTitleStyle,
  customStyle,
  loading = false,
  disabled = false,
  ...props
}) => {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: 12,
      paddingVertical: size === 'small' ? 8 : size === 'large' ? 16 : 12,
      paddingHorizontal: size === 'small' ? 16 : size === 'large' ? 32 : 24,
    };

    if (fullWidth) {
      baseStyle.width = '100%';
    }

    // 处理禁用状态
    if (disabled) {
      return {
        ...baseStyle,
        backgroundColor: '#CCCCCC',
        borderColor: '#BBBBBB',
        ...customButtonStyle,
      };
    }

    switch (variant) {
      case 'primary':
      case 'solid': // 支持'solid'作为别名
        return {
          ...baseStyle,
          backgroundColor: '#e02f2f',
          ...customButtonStyle,
        };
      case 'secondary':
        return {
          ...baseStyle,
          backgroundColor: '#f2270c',
          ...customButtonStyle,
        };
      case 'outline':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: '#e02f2f',
          ...customButtonStyle,
        };
      case 'text':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
          elevation: 0,
          shadowOpacity: 0,
          ...customButtonStyle,
        };
      default:
        return { ...baseStyle, ...customButtonStyle };
    }
  };

  const getTitleStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      fontWeight: 'bold',
      fontSize: size === 'small' ? 14 : size === 'large' ? 18 : 16,
    };

    // 处理禁用状态
    if (disabled) {
      return {
        ...baseStyle,
        color: '#888888',
        ...customTitleStyle,
      };
    }

    switch (variant) {
      case 'primary':
      case 'solid': // 支持'solid'作为别名
      case 'secondary':
        return {
          ...baseStyle,
          color: '#ffffff',
          ...customTitleStyle,
        };
      case 'outline':
        return {
          ...baseStyle,
          color: '#e02f2f',
          ...customTitleStyle,
        };
      case 'text':
        return {
          ...baseStyle,
          color: '#e02f2f',
          fontWeight: '500',
          ...customTitleStyle,
        };
      default:
        return { ...baseStyle, ...customTitleStyle };
    }
  };

  return (
    <Button
      {...props}
      buttonStyle={getButtonStyle()}
      titleStyle={getTitleStyle()}
      raised={variant !== 'text'}
      loading={loading}
      disabled={disabled || loading}
      containerStyle={customStyle}
      loadingProps={{
        color: (variant === 'outline' || variant === 'text') ? '#e02f2f' : '#FFFFFF',
        size: 'small'
      }}
    />
  );
};

export default JDButton;
