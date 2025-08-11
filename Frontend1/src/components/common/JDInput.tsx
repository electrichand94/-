/**
 * 京东风格输入框组件
 * 基于React Native Elements Input封装
 */

import React from 'react';
import { Input, InputProps } from 'react-native-elements';
import { StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface JDInputProps extends Omit<InputProps, 'containerStyle' | 'inputContainerStyle'> {
  variant?: 'default' | 'filled' | 'outlined';
  size?: 'small' | 'medium' | 'large';
  customContainerStyle?: ViewStyle;
  customInputContainerStyle?: ViewStyle;
  customInputStyle?: TextStyle;
  leftIconName?: string;
  rightIconName?: string;
  onRightIconPress?: () => void;
}

const JDInput: React.FC<JDInputProps> = ({
  variant = 'default',
  size = 'medium',
  customContainerStyle,
  customInputContainerStyle,
  customInputStyle,
  leftIconName,
  rightIconName,
  onRightIconPress,
  ...props
}) => {
  const getContainerStyle = (): ViewStyle => {
    return {
      paddingHorizontal: 0,
      marginBottom: 16,
      ...customContainerStyle,
    };
  };

  const getInputContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: size === 'small' ? 8 : size === 'large' ? 16 : 12,
      borderBottomWidth: 0,
    };

    switch (variant) {
      case 'filled':
        return {
          ...baseStyle,
          backgroundColor: '#f5f5f5',
          borderWidth: 0,
          ...customInputContainerStyle,
        };
      case 'outlined':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: '#d9d9d9',
          ...customInputContainerStyle,
        };
      default:
        return {
          ...baseStyle,
          backgroundColor: '#f5f5f5',
          borderBottomWidth: 1,
          borderBottomColor: '#e0e0e0',
          ...customInputContainerStyle,
        };
    }
  };

  const getInputStyle = (): TextStyle => {
    return {
      fontSize: size === 'small' ? 14 : size === 'large' ? 18 : 16,
      color: '#333333',
      ...customInputStyle,
    };
  };

  const leftIcon = leftIconName ? (
    <Icon name={leftIconName} size={20} color="#666666" />
  ) : undefined;

  const rightIcon = rightIconName ? (
    <Icon 
      name={rightIconName} 
      size={20} 
      color="#666666" 
      onPress={onRightIconPress}
    />
  ) : undefined;

  return (
    <Input
      {...props}
      containerStyle={getContainerStyle()}
      inputContainerStyle={getInputContainerStyle()}
      inputStyle={getInputStyle()}
      leftIcon={leftIcon}
      rightIcon={rightIcon}
      placeholderTextColor="#8c8c8c"
    />
  );
};

export default JDInput;
