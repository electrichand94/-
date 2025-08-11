/**
 * 京东风格搜索栏组件
 * 基于React Native Elements SearchBar封装
 */

import React from 'react';
import { SearchBar, SearchBarProps } from 'react-native-elements';
import { StyleSheet, ViewStyle } from 'react-native';

interface JDSearchBarProps extends Omit<SearchBarProps, 'containerStyle' | 'inputContainerStyle'> {
  customContainerStyle?: ViewStyle;
  customInputStyle?: ViewStyle;
  onFocus?: () => void;
}

const JDSearchBar: React.FC<JDSearchBarProps> = ({
  placeholder = '搜索商品...',
  customContainerStyle,
  customInputStyle,
  onFocus,
  ...props
}) => {
  // 排除可能的key属性
  const { key, ...safeProps } = props as any;
  const containerStyle: ViewStyle = {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderBottomWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    ...customContainerStyle,
  };

  const inputContainerStyle: ViewStyle = {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    height: 40,
    borderBottomWidth: 0,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    ...customInputStyle,
  };

  const inputStyle = {
    fontSize: 16,
    color: '#333333',
  };

  return (
    <SearchBar
      {...safeProps}
      placeholder={placeholder}
      platform="default"
      containerStyle={containerStyle}
      inputContainerStyle={inputContainerStyle}
      inputStyle={inputStyle}
      placeholderTextColor="#8c8c8c"
      searchIcon={{ size: 20, color: '#8c8c8c' }}
      clearIcon={{ size: 20, color: '#8c8c8c' }}
      onFocus={onFocus}
    />
  );
};

export default JDSearchBar;
