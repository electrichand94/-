import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// 颜色定义
const colors = {
  primary: '#e93b3d', // 京东红
  primaryLight: '#ff5b5d',
  primaryDark: '#cc2a2c',
  secondary: '#f2270c',
  accent: '#31c27c',
  success: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
  info: '#1890ff',
  white: '#ffffff',
  black: '#000000',
  gray1: '#f5f5f5',
  gray2: '#f0f0f0',
  gray3: '#e0e0e0',
  gray4: '#d9d9d9',
  gray5: '#bfbfbf',
  gray6: '#8c8c8c',
  gray7: '#666666',
  gray8: '#333333',
  transparent: 'transparent',
};

// 渐变色
const gradients = {
  primary: ['#ff5b5d', '#e93b3d'],
  orange: ['#ff9500', '#ff5e3a'],
  blue: ['#45cafc', '#303f9f'],
  purple: ['#7c4dff', '#9900ff'],
  green: ['#52c41a', '#31c27c'],
};

export const theme = {
  // 颜色
  colors,
  gradients,
  primaryColor: colors.primary,
  secondaryColor: colors.secondary,
  accentColor: colors.accent,
  whiteBackground: colors.white,
  grayBackground: colors.gray1,
  textColor: colors.gray8,
  secondaryTextColor: colors.gray7,
  placeholderColor: colors.gray6,
  borderColor: colors.gray3,

  // 间距
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  // 字体大小
  fontSizes: {
    h1: 24,
    h2: 20,
    h3: 18,
    h4: 16,
    body: 14,
    small: 12,
    xs: 10,
  },

  // 字体权重
  fontWeights: {
    thin: '100' as const,
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    bold: '700' as const,
    black: '900' as const,
  },

  // 行高
  lineHeights: {
    tight: 1.25,
    normal: 1.5,
    loose: 2,
  },

  // 圆角
  borderRadius: {
    xs: 2,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 20,
    round: 9999,
  },

  // 阴影
  shadow: {
    small: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    large: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    }
  },

  // 动画时间
  animation: {
    fast: 300,
    normal: 500,
    slow: 700,
  },

  // z-index 层级
  zIndex: {
    base: 1,
    dropdown: 10,
    modal: 20,
    toast: 30,
    tooltip: 40,
  },

  // 屏幕尺寸
  screen: {
    width,
    height,
    isSmallDevice: width < 375,
  },
};

export type Theme = typeof theme;

export default theme; 