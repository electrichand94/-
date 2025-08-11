/**
 * 京东风格头部组件
 * 基于React Native Elements Header封装
 */

import React from 'react';
import { Header, HeaderProps } from 'react-native-elements';
import { StyleSheet, StatusBar } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface JDHeaderProps extends Omit<HeaderProps, 'backgroundColor'> {
  title?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightIcon?: string;
  onRightPress?: () => void;
  backgroundColor?: string;
}

const JDHeader: React.FC<JDHeaderProps> = ({
  title,
  showBack = false,
  onBackPress,
  rightIcon,
  onRightPress,
  backgroundColor = '#e02f2f',
  ...props
}) => {
  const leftComponent = showBack
    ? {
        icon: 'arrow-back',
        color: '#ffffff',
        onPress: onBackPress,
        size: 24,
      }
    : undefined;

  const centerComponent = title
    ? {
        text: title,
        style: {
          color: '#ffffff',
          fontSize: 18,
          fontWeight: 'bold' as const,
        },
      }
    : undefined;

  const rightComponent = rightIcon
    ? {
        icon: rightIcon,
        color: '#ffffff',
        onPress: onRightPress,
        size: 24,
      }
    : undefined;

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={backgroundColor} />
      <Header
        {...props}
        backgroundColor={backgroundColor}
        leftComponent={leftComponent}
        centerComponent={centerComponent}
        rightComponent={rightComponent}
        statusBarProps={{
          barStyle: 'light-content',
          backgroundColor: backgroundColor,
        }}
      />
    </>
  );
};

export default JDHeader;
