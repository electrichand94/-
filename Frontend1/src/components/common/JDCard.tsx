/**
 * 京东风格卡片组件
 * 基于React Native Elements Card封装
 */

import React from 'react';
import { Card, CardProps } from 'react-native-elements';
import { StyleSheet, ViewStyle } from 'react-native';

interface JDCardProps extends Omit<CardProps, 'containerStyle'> {
  padding?: number;
  margin?: number;
  shadow?: boolean;
  customStyle?: ViewStyle;
}

const JDCard: React.FC<JDCardProps> = ({
  padding = 16,
  margin = 16,
  shadow = true,
  customStyle,
  children,
  ...props
}) => {
  // 排除可能的key属性
  const { key, ...safeProps } = props as any;
  const cardStyle: ViewStyle = {
    borderRadius: 12,
    padding,
    margin,
    backgroundColor: '#ffffff',
    ...(shadow && {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    }),
    ...customStyle,
  };

  return (
    <Card {...safeProps} containerStyle={cardStyle}>
      {children}
    </Card>
  );
};

export default JDCard;
