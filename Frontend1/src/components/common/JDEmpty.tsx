/**
 * 京东风格空状态组件
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { JDButton } from '../';

interface JDEmptyProps {
  icon?: string;
  title?: string;
  description?: string;
  buttonText?: string;
  onButtonPress?: () => void;
  style?: ViewStyle;
}

const JDEmpty: React.FC<JDEmptyProps> = ({
  icon = 'cube-outline',
  title = '暂无数据',
  description = '当前没有相关内容',
  buttonText,
  onButtonPress,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        <Icon name={icon} size={64} color="#d9d9d9" />
      </View>
      
      <Text style={styles.title}>{title}</Text>
      
      {description && (
        <Text style={styles.description}>{description}</Text>
      )}
      
      {buttonText && onButtonPress && (
        <JDButton
          title={buttonText}
          onPress={onButtonPress}
          variant="outline"
          size="medium"
          customButtonStyle={styles.button}
        />
      )}
    </View>
  );
};

// 预设的空状态组件
export const JDEmptyCart: React.FC<{ onShopNow?: () => void }> = ({ onShopNow }) => (
  <JDEmpty
    icon="cart-outline"
    title="购物车是空的"
    description="快去挑选心仪的商品吧"
    buttonText="去购物"
    onButtonPress={onShopNow}
  />
);

export const JDEmptySearch: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <JDEmpty
    icon="search-outline"
    title="没有找到相关商品"
    description="试试其他关键词或浏览推荐商品"
    buttonText="重新搜索"
    onButtonPress={onRetry}
  />
);

export const JDEmptyOrder: React.FC<{ onShopNow?: () => void }> = ({ onShopNow }) => (
  <JDEmpty
    icon="receipt-outline"
    title="暂无订单"
    description="您还没有任何订单记录"
    buttonText="去购物"
    onButtonPress={onShopNow}
  />
);

export const JDEmptyMessage: React.FC = () => (
  <JDEmpty
    icon="chatbubble-outline"
    title="暂无消息"
    description="您的消息列表是空的"
  />
);

export const JDEmptyNetwork: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <JDEmpty
    icon="wifi-outline"
    title="网络连接失败"
    description="请检查网络连接后重试"
    buttonText="重试"
    onButtonPress={onRetry}
  />
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  button: {
    minWidth: 120,
  },
});

export default JDEmpty;
