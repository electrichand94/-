/**
 * 角标上下文
 * 管理应用中各种角标的数量显示
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import cartService from '../services/cart.service';
import orderService from '../services/order.service';
import { useAuth } from './AuthContext';

interface BadgeContextType {
  cartCount: number;
  messageCount: number;
  orderCounts: {
    待付款: number;
    待发货: number;
    已发货: number;
    已完成: number;
    已取消: number;
    已退款: number;
    退款中: number;
  };
  refreshBadges: () => Promise<void>;
  refreshCartCount: () => Promise<void>;
  refreshOrderCounts: () => Promise<void>;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

interface BadgeProviderProps {
  children: ReactNode;
}

export const BadgeProvider: React.FC<BadgeProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const [messageCount, setMessageCount] = useState(3); // 暂时硬编码消息数量
  const [orderCounts, setOrderCounts] = useState({
    待付款: 0,
    待发货: 0,
    已发货: 0,
    已完成: 0,
    已取消: 0,
    已退款: 0,
    退款中: 0,
  });

  // 刷新购物车数量
  const refreshCartCount = async () => {
    try {
      if (user) {
        const cartItems = await cartService.getCartItems();
        const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        setCartCount(totalCount);
        console.log('购物车角标更新:', totalCount);
      } else {
        setCartCount(0);
      }
    } catch (error) {
      console.error('获取购物车数量失败:', error);
      setCartCount(0);
    }
  };

  // 刷新订单统计
  const refreshOrderCounts = async () => {
    try {
      if (user) {
        const stats = await orderService.getOrderStats();
        setOrderCounts(stats);
        console.log('订单统计更新:', stats);
      } else {
        setOrderCounts({
          待付款: 0,
          待发货: 0,
          已发货: 0,
          已完成: 0,
          已取消: 0,
          已退款: 0,
          退款中: 0,
        });
      }
    } catch (error) {
      console.error('获取订单统计失败:', error);
    }
  };

  // 刷新所有角标
  const refreshBadges = async () => {
    await Promise.all([
      refreshCartCount(),
      refreshOrderCounts(),
    ]);
  };

  // 用户状态变化时刷新数据
  useEffect(() => {
    if (user) {
      refreshBadges();
    } else {
      // 用户登出时清空角标
      setCartCount(0);
      setOrderCounts({
        待付款: 0,
        待发货: 0,
        已发货: 0,
        已完成: 0,
        已取消: 0,
        已退款: 0,
        退款中: 0,
      });
    }
  }, [user]);

  const value: BadgeContextType = {
    cartCount,
    messageCount,
    orderCounts,
    refreshBadges,
    refreshCartCount,
    refreshOrderCounts,
  };

  return (
    <BadgeContext.Provider value={value}>
      {children}
    </BadgeContext.Provider>
  );
};

export const useBadge = (): BadgeContextType => {
  const context = useContext(BadgeContext);
  if (!context) {
    throw new Error('useBadge must be used within a BadgeProvider');
  }
  return context;
};
