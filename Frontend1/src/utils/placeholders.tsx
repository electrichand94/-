import React from 'react';
import { View, Text, StyleSheet, DimensionValue } from 'react-native';

// 生成占位图颜色
export const getPlaceholderColor = (id: string): string => {
  // 根据ID生成一致的颜色
  const hash = Array.from(id).reduce((acc, char) => {
    return char.charCodeAt(0) + ((acc << 5) - acc);
  }, 0);

  // 生成柔和的颜色
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 85%)`;
};

interface ImagePlaceholderProps {
  width?: DimensionValue;
  height: number;
  text?: string;
  color?: string;
  borderRadius?: number;
  fontSize?: number;
  type?: 'banner' | 'product' | 'avatar' | 'category';
}

export const ImagePlaceholder: React.FC<ImagePlaceholderProps> = ({
  width = '100%',
  height,
  text,
  color = '#f0f0f0',
  borderRadius = 8,
  fontSize = 14,
  type = 'product'
}) => {
  // 根据类型设置不同的样式
  let icon = '🖼️';
  let bgColor = color;
  let textColor = '#555';

  switch (type) {
    case 'banner':
      icon = '🏞️';
      break;
    case 'product':
      icon = '📦';
      break;
    case 'avatar':
      icon = '👤';
      borderRadius = height / 2; // 圆形
      break;
    case 'category':
      icon = '📁';
      break;
  }

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          backgroundColor: bgColor,
          borderRadius
        }
      ]}
    >
      <Text style={styles.icon}>{icon}</Text>
      {text && <Text style={[styles.text, { fontSize, color: textColor }]}>{text}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  icon: {
    fontSize: 24,
    marginBottom: 8
  },
  text: {
    textAlign: 'center',
    paddingHorizontal: 8
  }
});
