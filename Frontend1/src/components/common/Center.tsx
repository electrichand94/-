/**
 * 临时Center组件 - 替代NativeBase Center
 */

import React from 'react';
import { View, ViewStyle } from 'react-native';

interface CenterProps {
  children: React.ReactNode;
  style?: ViewStyle;
  flex?: number;
}

const Center: React.FC<CenterProps> = ({ children, style, flex }) => {
  const centerStyle: ViewStyle = {
    justifyContent: 'center',
    alignItems: 'center',
    ...(flex && { flex }),
    ...style,
  };

  return <View style={centerStyle}>{children}</View>;
};

export default Center;
