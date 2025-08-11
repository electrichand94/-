/**
 * 订单列表页面 - 重构版本
 * 使用React Native Elements和新的组件库
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import orderService from '../../services/order.service';
import { Order } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDBadge,
  JDLoading,
  JDEmpty,
  JDSkeleton,
} from '../../components';

type OrderStackParamList = {
  OrderList: { initialTab?: string } | undefined;
  OrderDetail: { orderId: string };
  Payment: { orderId: string; amount: number };
};

type OrderStatus = 'all' | '待付款' | '待发货' | '已发货' | '已完成' | '已取消';

// 订单状态配置
const getStatusConfig = (status: string) => {
  const configs = {
    '待付款': { label: '待付款', bgColor: '#E02F2F', color: '#FFFFFF' },
    '待发货': { label: '待发货', bgColor: '#E8F4FD', color: '#1890FF' },
    '已发货': { label: '已发货', bgColor: '#F6FFED', color: '#52C41A' },
    '已完成': { label: '已完成', bgColor: '#F0F0F0', color: '#666666' },
    '已取消': { label: '已取消', bgColor: '#FFF1F0', color: '#FF4D4F' },
    '已退款': { label: '已退款', bgColor: '#FFF1F0', color: '#FF4D4F' },
    '退款中': { label: '退款中', bgColor: '#FFF7E6', color: '#FA8C16' },
    '退款中': { label: '退款中', bgColor: '#FFF7E6', color: '#FA8C16' },
  };
  return configs[status as keyof typeof configs] || configs['已完成'];
};

// 订单卡片组件
const OrderCard = ({
  order,
  onPress,
  onActionPress
}: {
  order: Order;
  onPress: () => void;
  onActionPress: (action: string) => void;
}) => {
  const statusConfig = getStatusConfig(order.status);

  const getActionButtons = () => {
    const buttons = [];

    switch (order.status) {
      case '待付款':
        buttons.push(
          { label: '取消订单', action: 'cancel', variant: 'outline' },
          { label: '立即付款', action: 'pay', variant: 'solid' }
        );
        break;
      case '待发货':
        buttons.push(
          { label: '申请退款', action: 'refund', variant: 'outline' }
        );
        break;
      case '已发货':
        buttons.push(
          { label: '确认收货', action: 'confirm', variant: 'solid' }
        );
        break;
      case '已完成':
        buttons.push(
          { label: '再次购买', action: 'rebuy', variant: 'outline' },
          { label: '评价', action: 'review', variant: 'solid' }
        );
        break;
      case '退款中':
        // 退款中状态不显示任何操作按钮
        break;
      case '已退款':
        buttons.push(
          { label: '再次购买', action: 'rebuy', variant: 'outline' }
        );
        break;
    }

    return buttons;
  };

  return (
    <TouchableOpacity onPress={onPress} style={styles.orderCard}>
      <JDCard customStyle={styles.orderCardInner}>
        {/* 订单头部 */}
        <View style={styles.orderHeader}>
          <Text style={styles.orderNumber}>订单号: {order.orderNumber}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: statusConfig.bgColor }
          ]}>
            <Text style={[
              styles.statusBadgeText,
              { color: statusConfig.color }
            ]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>

        {/* 商品列表 */}
        <View style={styles.orderItems}>
          {order.orderItems.slice(0, 2).map((item, index) => (
            <View key={index} style={styles.orderItem}>
              <Image
                source={{
                  uri: item.image || 'https://via.placeholder.com/60x60/f0f0f0/999999?text=商品'
                }}
                style={styles.itemImage}
                resizeMode="cover"
              />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.itemPriceRow}>
                  <Text style={styles.itemPrice}>¥{(item.price || 0).toFixed(2)}</Text>
                  <Text style={styles.itemQuantity}>x{item.quantity}</Text>
                </View>
              </View>
            </View>
          ))}

          {order.orderItems.length > 2 && (
            <Text style={styles.moreItems}>
              还有{order.orderItems.length - 2}件商品...
            </Text>
          )}
        </View>

        {/* 订单信息 */}
        <View style={styles.orderInfo}>
          <View style={styles.orderInfoLeft}>
            <Text style={styles.orderDate}>
              下单时间: {new Date(order.createdAt).toLocaleDateString()}
            </Text>
            <Text style={styles.orderItemCount}>
              共{order.orderItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)}件商品
            </Text>
          </View>
          <View style={styles.orderInfoRight}>
            <Text style={styles.totalLabel}>实付金额</Text>
            <Text style={styles.totalPrice}>
              ¥{(order.totalPrice || order.finalAmount || order.totalAmount || 0).toFixed(2)}
            </Text>
          </View>
        </View>

        {/* 操作按钮 */}
        {getActionButtons().length > 0 && (
          <View style={styles.actionButtons}>
            {getActionButtons().map((button, index) => (
              <JDButton
                key={index}
                title={button.label}
                onPress={() => onActionPress(button.action)}
                variant={button.variant as any}
                size="small"
                customStyle={styles.actionButton}
              />
            ))}
          </View>
        )}
      </JDCard>
    </TouchableOpacity>
  );
};

export const OrderListScreen = ({ route }: { route?: { params?: { initialTab?: string } } }) => {
  const navigation = useNavigation<StackNavigationProp<OrderStackParamList>>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  // 从路由参数获取初始标签，如果没有则默认为'all'
  const initialTab = route?.params?.initialTab || 'all';
  const [activeTab, setActiveTab] = useState<OrderStatus>(initialTab as OrderStatus);

  const tabs = [
    { key: 'all', label: '全部' },
    { key: '待付款', label: '待付款' },
    { key: '待发货', label: '待发货' },
    { key: '已发货', label: '已发货' },
    { key: '已完成', label: '已完成' },
  ];

  // 监听路由参数变化，更新活动标签
  React.useEffect(() => {
    if (route?.params?.initialTab) {
      setActiveTab(route.params.initialTab as OrderStatus);
    }
  }, [route?.params?.initialTab]);

  useFocusEffect(
    React.useCallback(() => {
      loadOrders(activeTab);
    }, [activeTab])
  );

  // 当标签切换时重新加载数据
  React.useEffect(() => {
    loadOrders(activeTab);
  }, [activeTab]);

  const loadOrders = async (status?: string, page: number = 1) => {
    try {
      setLoading(true);
      const result = await orderService.getMyOrders({
        status: status === 'all' ? undefined : status,
        page,
        limit: pagination.limit
      });

      if (page === 1) {
        setOrders(result.orders);
      } else {
        setOrders(prev => [...prev, ...result.orders]);
      }

      setPagination(result.pagination);
    } catch (error) {
      console.error('加载订单失败:', error);
      Alert.alert('加载失败', '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  // 不需要前端过滤，因为后端已经按状态过滤了
  const filteredOrders = orders;

  const handleOrderPress = (order: Order) => {
    navigation.navigate('OrderDetail', { orderId: order.id });
  };

  const handleActionPress = (order: Order, action: string) => {
    switch (action) {
      case 'pay':
        navigation.navigate('Payment', {
          orderId: order.id,
          amount: order.totalPrice || order.finalAmount || order.totalAmount || 0
        });
        break;
      case 'cancel':
        Alert.alert(
          '取消订单',
          '确定要取消这个订单吗？',
          [
            { text: '取消', style: 'cancel' },
            { text: '确定', onPress: () => cancelOrder(order.id) }
          ]
        );
        break;
      case 'confirm':
        Alert.alert(
          '确认收货',
          '确定已收到商品吗？',
          [
            { text: '取消', style: 'cancel' },
            { text: '确定', onPress: () => confirmOrder(order.id) }
          ]
        );
        break;
      case 'refund':
        navigation.navigate('RefundRequest', { order });
        break;
      default:
        Alert.alert('提示', `${action}功能开发中`);
    }
  };

  const cancelOrder = async (orderId: string) => {
    try {
      await orderService.cancelOrder(orderId);
      Alert.alert('成功', '订单已取消');
      loadOrders();
    } catch (error: any) {
      console.error('取消订单错误:', error);
      const errorMessage = error?.response?.data?.message || error?.message || '请稍后重试';
      Alert.alert('取消失败', errorMessage);
    }
  };

  const confirmOrder = async (orderId: string) => {
    try {
      // 调用确认收货API
      Alert.alert('成功', '已确认收货');
      loadOrders();
    } catch (error) {
      Alert.alert('确认失败', '请稍后重试');
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <OrderCard
      order={item}
      onPress={() => handleOrderPress(item)}
      onActionPress={(action) => handleActionPress(item, action)}
    />
  );

  return (
    <SafeContainer>
      <JDHeader
        title="我的订单"
        showBack
        onBackPress={() => navigation.goBack()}
        customStyle={styles.header}
      />

      {/* 标签页 */}
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.tabList}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key as OrderStatus)}
                style={styles.tabItem}
              >
                <Text style={[
                  styles.tabText,
                  activeTab === tab.key && styles.tabTextActive
                ]}>
                  {tab.label}
                </Text>
                {activeTab === tab.key && (
                  <View style={styles.tabIndicator} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* 订单列表 */}
      <View style={styles.listContainer}>
        {loading ? (
          <View style={styles.skeletonContainer}>
            {[1, 2, 3].map((item) => (
              <JDSkeleton key={item} width="100%" height={200} />
            ))}
          </View>
        ) : !filteredOrders || filteredOrders.length === 0 ? (
          <JDEmpty
            icon="receipt-outline"
            title="暂无订单"
            description="快去选购心仪的商品吧"
            customStyle={styles.emptyContainer}
          />
        ) : (
          <FlatList
            data={filteredOrders || []}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item._id || item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        )}
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FF6900',
  },
  tabContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tabList: {
    flexDirection: 'row',
    gap: 24,
  },
  tabItem: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    color: '#666666',
  },
  tabTextActive: {
    color: '#FF6900',
    fontWeight: 'bold',
  },
  tabIndicator: {
    width: 24,
    height: 2,
    backgroundColor: '#FF6900',
    borderRadius: 1,
    marginTop: 4,
  },
  listContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 16,
  },
  skeletonContainer: {
    paddingTop: 16,
    gap: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingTop: 16,
    paddingBottom: 20,
    gap: 16,
  },
  orderCard: {
    marginBottom: 0,
  },
  orderCardInner: {
    gap: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNumber: {
    fontSize: 14,
    color: '#666666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 16,
    textAlign: 'center',
  },
  orderItems: {
    gap: 8,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemImage: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: 14,
    color: '#333333',
  },
  itemPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemPrice: {
    fontSize: 14,
    color: '#999999',
  },
  itemQuantity: {
    fontSize: 14,
    color: '#999999',
  },
  moreItems: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    marginTop: 4,
  },
  orderInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderInfoLeft: {
    gap: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#666666',
  },
  orderItemCount: {
    fontSize: 14,
    color: '#666666',
  },
  orderInfoRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  totalLabel: {
    fontSize: 14,
    color: '#666666',
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6900',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    minWidth: 80,
    paddingHorizontal: 16,
  },
});
