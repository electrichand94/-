/**
 * React Native Elements 主题配置
 * 京东风格设计系统
 */

import { Theme } from 'react-native-elements';

export const jdElementsTheme: Partial<Theme> = {
  colors: {
    primary: '#e02f2f',      // 京东红
    secondary: '#f2270c',    // 辅助红色
    success: '#52c41a',      // 成功绿色
    warning: '#faad14',      // 警告黄色
    error: '#ff4d4f',        // 错误红色
    text: '#333333',         // 主文本色
    grey0: '#ffffff',        // 白色
    grey1: '#f5f5f5',        // 浅灰
    grey2: '#f0f0f0',        // 灰色2
    grey3: '#e0e0e0',        // 灰色3
    grey4: '#d9d9d9',        // 灰色4
    grey5: '#bfbfbf',        // 灰色5
    searchBg: '#f5f5f5',     // 搜索背景
    platform: {
      ios: {
        primary: '#e02f2f',
        secondary: '#f2270c',
        success: '#52c41a',
        warning: '#faad14',
        error: '#ff4d4f',
      },
      android: {
        primary: '#e02f2f',
        secondary: '#f2270c',
        success: '#52c41a',
        warning: '#faad14',
        error: '#ff4d4f',
      },
    },
  },
  Button: {
    titleStyle: {
      fontWeight: 'bold',
    },
    buttonStyle: {
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 24,
    },
    raised: true,
  },
  Card: {
    containerStyle: {
      borderRadius: 12,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
      marginBottom: 16,
    },
  },
  Input: {
    containerStyle: {
      paddingHorizontal: 0,
    },
    inputContainerStyle: {
      borderBottomWidth: 1,
      borderBottomColor: '#e0e0e0',
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: '#f5f5f5',
    },
    inputStyle: {
      fontSize: 16,
      color: '#333333',
    },
    placeholderTextColor: '#8c8c8c',
  },
  SearchBar: {
    platform: 'default',
    containerStyle: {
      backgroundColor: 'transparent',
      borderTopWidth: 0,
      borderBottomWidth: 0,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    inputContainerStyle: {
      backgroundColor: '#f5f5f5',
      borderRadius: 20,
      height: 40,
    },
    inputStyle: {
      fontSize: 16,
      color: '#333333',
    },
    placeholderTextColor: '#8c8c8c',
  },
  Header: {
    backgroundColor: '#e02f2f',
    centerComponent: {
      style: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 'bold',
      },
    },
    leftComponent: {
      style: {
        color: '#ffffff',
      },
    },
    rightComponent: {
      style: {
        color: '#ffffff',
      },
    },
  },
  Badge: {
    badgeStyle: {
      backgroundColor: '#e02f2f',
      borderRadius: 10,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    textStyle: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: 'bold',
    },
  },
  ListItem: {
    containerStyle: {
      backgroundColor: '#ffffff',
      borderBottomWidth: 1,
      borderBottomColor: '#f0f0f0',
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    titleStyle: {
      fontSize: 16,
      color: '#333333',
      fontWeight: '500',
    },
    subtitleStyle: {
      fontSize: 14,
      color: '#666666',
      marginTop: 4,
    },
  },
  Text: {
    style: {
      color: '#333333',
      fontSize: 16,
    },
    h1Style: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#333333',
    },
    h2Style: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#333333',
    },
    h3Style: {
      fontSize: 18,
      fontWeight: '600',
      color: '#333333',
    },
    h4Style: {
      fontSize: 16,
      fontWeight: '600',
      color: '#333333',
    },
  },
  Avatar: {
    rounded: true,
    size: 'medium',
    overlayContainerStyle: {
      backgroundColor: '#e02f2f',
    },
  },
  Divider: {
    style: {
      backgroundColor: '#f0f0f0',
      height: 1,
    },
  },
  CheckBox: {
    checkedColor: '#e02f2f',
    uncheckedColor: '#d9d9d9',
    containerStyle: {
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      margin: 0,
    },
    textStyle: {
      fontSize: 16,
      color: '#333333',
      fontWeight: 'normal',
      marginLeft: 8,
    },
  },
  Slider: {
    thumbStyle: {
      backgroundColor: '#e02f2f',
      width: 20,
      height: 20,
    },
    trackStyle: {
      backgroundColor: '#f0f0f0',
      height: 4,
      borderRadius: 2,
    },
    minimumTrackTintColor: '#e02f2f',
    maximumTrackTintColor: '#f0f0f0',
  },
  Switch: {
    color: '#e02f2f',
  },
  Tab: {
    indicatorStyle: {
      backgroundColor: '#e02f2f',
      height: 3,
    },
    labelStyle: {
      fontSize: 16,
      fontWeight: '600',
    },
    style: {
      backgroundColor: '#ffffff',
    },
  },
  Tooltip: {
    backgroundColor: '#333333',
    borderRadius: 8,
    height: 40,
  },
};

export default jdElementsTheme;
