/**
 * 结算页面 - 重构版本
 * 使用React Native Elements和新的组件库
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { CartItem } from '../../services/cart.service';
import orderService, { CreateOrderRequest } from '../../services/order.service';
import { Address } from '../../types';
import authService from '../../services/auth.service';
import storage from '../../utils/storage';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDBadge,
  JDLoading,
} from '../../components';
import SmartImage from '../../components/common/SmartImage';

type CheckoutStackParamList = {
  Checkout: { selectedItems: CartItem[] };
  AddressList: undefined;
  OrderSuccess: { orderId: string };
  Payment: { orderId: string; amount: number };
};

interface RouteParams {
  selectedItems: CartItem[];
}

// 地址卡片组件
const AddressCard = ({ address, onPress }: { address: Address; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.addressCard}>
    <JDCard customStyle={styles.addressCardInner}>
      <View style={styles.addressContent}>
        <View style={styles.addressInfo}>
          <View style={styles.addressHeader}>
            <Text style={styles.addressName}>{address.name}</Text>
            <Text style={styles.addressPhone}>{address.phone}</Text>
            {address.isDefault && (
              <JDBadge
                value="默认"
                variant="primary"
                size="small"
                customBadgeStyle={styles.defaultBadge}
              />
            )}
          </View>
          <Text style={styles.addressDetail}>
            {`${address.province} ${address.city} ${address.district} ${address.address}`}
          </Text>
        </View>
        <Icon name="chevron-forward" size={20} color="#CCCCCC" />
      </View>
    </JDCard>
  </TouchableOpacity>
);

// 商品卡片组件
const OrderItemCard = ({ item }: { item: CartItem }) => (
  <JDCard customStyle={styles.orderItemCard}>
    <View style={styles.orderItemContent}>
      <View style={styles.productImageContainer}>
        <SmartImage
          source={item.product.mainImage || item.product.images?.[0] || ''}
          style={styles.productImage}
          containerStyle={styles.productImageContainer}
          resizeMode="cover"
          enableLazyLoad={true}
          enableCache={true}
          fallbackText="商品图片"
          quality="medium"
          width={80}
          height={80}
        />
      </View>

      <View style={styles.productDetails}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.product.name}
        </Text>

        {/* 规格信息 */}
        {item.selectedSpecs && Object.keys(item.selectedSpecs).length > 0 && (
          <View style={styles.specsContainer}>
            {Object.entries(item.selectedSpecs).map(([key, value]) => (
              <JDBadge
                key={key}
                value={`${key}: ${value}`}
                variant="secondary"
                size="small"
                customBadgeStyle={styles.specBadge}
              />
            ))}
          </View>
        )}

        <View style={styles.priceQuantityContainer}>
          <View style={styles.priceContainer}>
            <Text style={styles.currentPrice}>
              ¥{item.price.toFixed(2)}
            </Text>
            {item.originalPrice > item.price && (
              <Text style={styles.originalPrice}>
                ¥{item.originalPrice.toFixed(2)}
              </Text>
            )}
          </View>
          <Text style={styles.quantity}>
            x{Number(item.quantity) || 0}
          </Text>
        </View>
      </View>
    </View>
  </JDCard>
);

export const CheckoutScreen = () => {
  const [selectedItems, setSelectedItems] = useState<CartItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'alipay' | 'wechat' | 'cod'>('alipay');
  const [loading, setLoading] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const navigation = useNavigation<StackNavigationProp<CheckoutStackParamList>>();
  const route = useRoute();
  const { selectedItems: routeItems } = route.params as RouteParams;

  useEffect(() => {
    setSelectedItems(routeItems);
    loadDefaultAddress();
  }, [routeItems]);

  const loadDefaultAddress = async () => {
    // 模拟获取默认地址
    const mockAddress: Address = {
      id: '1',
      name: '张三',
      phone: '138****8888',
      province: '北京市',
      city: '北京市',
      district: '朝阳区',
      address: '三里屯街道工体北路8号院',
      isDefault: true,
    };
    setSelectedAddress(mockAddress);
  };

  const calculateTotal = () => {
    const subtotal = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const originalTotal = selectedItems.reduce((sum, item) => sum + (item.originalPrice * item.quantity), 0);
    const discount = originalTotal - subtotal;
    const shipping = subtotal >= 99 ? 0 : 10; // 满99免运费
    const total = subtotal + shipping;

    return {
      subtotal,
      originalTotal,
      discount,
      shipping,
      total,
    };
  };

  const handleCreateOrder = async () => {
    if (!selectedAddress) {
      Alert.alert('提示', '请选择收货地址');
      return;
    }

    // 检查用户登录状态
    try {
      const token = await storage.user.getToken();
      const user = await storage.user.getUserInfo();
      const isLoggedIn = await authService.isLoggedIn();

      console.log('创建订单前检查登录状态:', {
        hasToken: !!token,
        hasUser: !!user,
        isLoggedIn,
        tokenLength: token?.length || 0
      });

      if (!token || !isLoggedIn) {
        Alert.alert(
          '需要登录',
          '请先登录后再创建订单',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '去登录',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
        return;
      }
    } catch (authError) {
      console.error('检查登录状态失败:', authError);
      Alert.alert('错误', '无法验证登录状态，请重新登录');
      return;
    }

    try {
      setLoading(true);
      setConfirmDialogOpen(false); // 先关闭确认对话框，显示全屏加载

      const { total } = calculateTotal();

      // 先检查网络连接
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('网络未连接，请检查您的网络连接后重试');
      }

      // 确保所有商品都有有效的图片URL
      const validOrderItems = selectedItems.map(item => ({
        product: item.productId,
        name: item.product.name,
        image: item.product.mainImage || item.product.images?.[0] || '',
        price: item.price,
        qty: item.quantity,
        specifications: item.selectedSpecs || {}
      }));

      const orderParams: CreateOrderRequest = {
        orderItems: validOrderItems,
        shippingAddress: {
          name: selectedAddress.name,
          phone: selectedAddress.phone,
          province: selectedAddress.province,
          city: selectedAddress.city,
          district: selectedAddress.district,
          address: selectedAddress.address,
          postalCode: selectedAddress.postalCode,
        },
        paymentMethod: paymentMethod === 'alipay' ? '支付宝' : paymentMethod === 'wechat' ? '微信支付' : '货到付款',
        itemsPrice: calculateTotal().subtotal,
        taxPrice: 0,
        shippingPrice: calculateTotal().shipping,
        totalPrice: total,
      };

      console.log('准备创建订单:', JSON.stringify(orderParams));

      try {
        const order = await orderService.createOrder(orderParams);

        console.log('订单创建成功:', order);

        // 订单创建成功后清空购物车
        try {
          await storage.cart.clear();
          console.log('购物车已清空');
        } catch (clearCartError) {
          console.error('清空购物车失败:', clearCartError);
        }

        // 显示成功提示
        Alert.alert(
          '下单成功',
          '您的订单已成功创建',
          [
            {
              text: '确定',
              onPress: () => {
                // 如果是货到付款，直接跳转到订单成功页
                if (paymentMethod === 'cod') {
                  navigation.navigate('OrderSuccess', { orderId: order.id });
                } else {
                  // 跳转到支付页面
                  navigation.navigate('Payment', { orderId: order.id, amount: total });
                }
              }
            }
          ]
        );
      } catch (orderError: any) {
        // 捕获订单创建服务层的错误
        throw orderError;
      }
    } catch (error: any) {
      console.error('创建订单失败:', error);

      // 处理不同类型的错误
      let errorMessage = '创建订单失败，请稍后重试';

      if (error.message) {
        // 使用API返回的明确错误消息
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        // 从响应中提取错误消息
        errorMessage = error.response.data.message;
      }

      // 处理特定错误类型
      if (error.message?.includes('网络') || error.message?.includes('连接')) {
        errorMessage = '网络错误，无法连接到服务器，请检查您的网络连接';
      } else if (error.message?.includes('超时')) {
        errorMessage = '请求超时，服务器响应时间过长，请稍后再试';
      } else if (error.message?.includes('库存不足')) {
        // 库存不足错误处理
        errorMessage = error.message;
        
        // 提取库存信息
        const match = error.message.match(/(.+)库存不足，当前库存(\d+)，您需要(\d+)/);
        if (match) {
          const [_, productName, available, requested] = match;
          errorMessage = `商品"${productName}"库存不足，当前库存${available}件，您需要${requested}件`;
          
          Alert.alert(
            '库存不足',
            errorMessage,
            [
              { text: '返回购物车', onPress: () => navigation.goBack() }
            ]
          );
          setLoading(false);
          return;
        }
        
        // 通用库存不足错误
        const productNameMatch = error.message.match(/(.+)库存不足/);
        if (productNameMatch) {
          const productName = productNameMatch[1];
          
          // 查找库存不足的商品
          const insufficientItem = selectedItems.find(item =>
            item.product.name === productName
          );
          
          if (insufficientItem) {
            Alert.alert(
              '库存不足',
              `商品"${insufficientItem.product.name}"库存不足，请减少数量或选择其他商品`,
              [
                { text: '返回购物车', onPress: () => navigation.goBack() }
              ]
            );
            setLoading(false);
            return;
          }
        }
        
        // 如果不能解析具体商品，显示通用错误
        Alert.alert(
          '库存不足',
          '部分商品库存不足，请减少数量或选择其他商品',
          [
            { text: '返回购物车', onPress: () => navigation.goBack() }
          ]
        );
        setLoading(false);
        return;
      } else if (error.response?.status === 500) {
        errorMessage = '服务器处理请求时出现问题，请稍后再试';
      } else if (error.response?.status === 401) {
        // 认证问题，尝试清除用户数据
        await storage.user.clearUserData();
        errorMessage = '登录已过期，请重新登录';

        Alert.alert(
          '登录已过期',
          '请重新登录后再试',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '重新登录',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
        setLoading(false);
        return;
      }

      Alert.alert('创建订单失败', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const { subtotal, originalTotal, discount, shipping, total } = calculateTotal();

  return (
    <SafeContainer>
      <JDHeader
        title="确认订单"
        showBack
        onBackPress={() => navigation.goBack()}
        customStyle={styles.header}
      />

      <ScrollView style={styles.scrollView}>
        <View style={styles.container}>
          {/* 收货地址 */}
          <JDCard customStyle={styles.addressSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>收货地址</Text>
              <TouchableOpacity onPress={() => navigation.navigate('AddressList')}>
                <Text style={styles.changeAddressText}>更换地址</Text>
              </TouchableOpacity>
            </View>

            {selectedAddress ? (
              <AddressCard
                address={selectedAddress}
                onPress={() => navigation.navigate('AddressList')}
              />
            ) : (
              <TouchableOpacity
                onPress={() => navigation.navigate('AddressList')}
                style={styles.addAddressButton}
              >
                <Icon name="add-circle-outline" size={32} color="#CCCCCC" />
                <Text style={styles.addAddressText}>添加收货地址</Text>
              </TouchableOpacity>
            )}
          </JDCard>

          {/* 商品列表 */}
          <JDCard customStyle={styles.orderItemsSection}>
            <Text style={styles.sectionTitle}>商品清单</Text>
            <View style={styles.orderItemsList}>
              {selectedItems.map((item) => (
                <OrderItemCard key={item.id} item={item} />
              ))}
            </View>
          </JDCard>

          {/* 支付方式 */}
          <JDCard customStyle={styles.paymentSection}>
            <Text style={styles.sectionTitle}>支付方式</Text>
            <View style={styles.paymentOptions}>
              {[
                { value: 'alipay', label: '支付宝', icon: 'card', color: '#1677FF' },
                { value: 'wechat', label: '微信支付', icon: 'logo-wechat', color: '#07C160' },
                { value: 'cod', label: '货到付款', icon: 'cash', color: '#FF6900' }
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.paymentOption,
                    paymentMethod === option.value && styles.paymentOptionSelected
                  ]}
                  onPress={() => setPaymentMethod(option.value as any)}
                >
                  <View style={styles.paymentOptionContent}>
                    <Icon name={option.icon} size={20} color={option.color} />
                    <Text style={styles.paymentOptionText}>{option.label}</Text>
                  </View>
                  <View style={[
                    styles.radioButton,
                    paymentMethod === option.value && styles.radioButtonSelected
                  ]} />
                </TouchableOpacity>
              ))}
            </View>
          </JDCard>

          {/* 费用明细 */}
          <JDCard customStyle={styles.costSection}>
            <Text style={styles.sectionTitle}>费用明细</Text>
            <View style={styles.costDetails}>
              <View style={styles.costRow}>
                <Text style={styles.costLabel}>商品金额</Text>
                <Text style={styles.costValue}>¥{subtotal.toFixed(2)}</Text>
              </View>
              {discount > 0 && (
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>优惠金额</Text>
                  <Text style={styles.discountValue}>-¥{discount.toFixed(2)}</Text>
                </View>
              )}
              <View style={styles.costRow}>
                <Text style={styles.costLabel}>运费</Text>
                <Text style={styles.costValue}>
                  {shipping === 0 ? '免运费' : `¥${shipping.toFixed(2)}`}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>实付金额</Text>
                <Text style={styles.totalValue}>
                  ¥{total.toFixed(2)}
                </Text>
              </View>
            </View>
          </JDCard>
        </View>
      </ScrollView>

      {/* 底部提交按钮 */}
      <View style={styles.bottomContainer}>
        <View style={styles.bottomContent}>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryText}>
              共{selectedItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)}件商品
            </Text>
            <View style={styles.totalSummary}>
              <Text style={styles.summaryLabel}>合计: </Text>
              <Text style={styles.summaryTotal}>
                ¥{total.toFixed(2)}
              </Text>
            </View>
          </View>
          <JDButton
            title={loading ? "提交中..." : "提交订单"}
            onPress={() => setConfirmDialogOpen(true)}
            disabled={loading}
            customStyle={styles.submitButton}
          />
        </View>
      </View>

      {/* 确认对话框 */}
      {confirmDialogOpen && (
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>确认提交订单</Text>
            <View style={styles.dialogContent}>
              <Text style={styles.dialogText}>订单金额: ¥{total.toFixed(2)}</Text>
              <Text style={styles.dialogText}>支付方式: {
                paymentMethod === 'alipay' ? '支付宝' :
                  paymentMethod === 'wechat' ? '微信支付' : '货到付款'
              }</Text>
              <Text style={styles.dialogText}>确认提交订单吗？</Text>
            </View>
            <View style={styles.dialogButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setConfirmDialogOpen(false)}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, loading && styles.confirmButtonDisabled]}
                onPress={handleCreateOrder}
                disabled={loading}
              >
                <Text style={styles.confirmButtonText}>
                  {loading ? '提交中...' : '确认'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {loading && <JDLoading />}
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FF6900',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  container: {
    padding: 16,
    gap: 16,
  },
  addressSection: {
    marginBottom: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  changeAddressText: {
    fontSize: 14,
    color: '#FF6900',
  },
  addAddressButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
    borderRadius: 8,
  },
  addAddressText: {
    fontSize: 14,
    color: '#999999',
    marginTop: 8,
  },
  addressCard: {
    marginBottom: 0,
  },
  addressCardInner: {
    marginBottom: 0,
  },
  addressContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  addressInfo: {
    flex: 1,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  addressName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  addressPhone: {
    fontSize: 16,
    color: '#666666',
  },
  defaultBadge: {
    backgroundColor: '#FF6900',
  },
  addressDetail: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  orderItemsSection: {
    marginBottom: 0,
  },
  orderItemsList: {
    marginTop: 16,
    gap: 8,
  },
  orderItemCard: {
    marginBottom: 0,
  },
  orderItemContent: {
    flexDirection: 'row',
    gap: 12,
  },
  productImageContainer: {
    width: 64,
    height: 64,
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  productDetails: {
    flex: 1,
    gap: 8,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    lineHeight: 20,
  },
  specsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  specBadge: {
    backgroundColor: '#F5F5F5',
  },
  priceQuantityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  currentPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6900',
  },
  originalPrice: {
    fontSize: 12,
    color: '#999999',
    textDecorationLine: 'line-through',
  },
  quantity: {
    fontSize: 14,
    color: '#666666',
  },
  paymentSection: {
    marginBottom: 0,
  },
  paymentOptions: {
    marginTop: 16,
    gap: 12,
  },
  paymentOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
  },
  paymentOptionSelected: {
    borderColor: '#FF6900',
    backgroundColor: '#FFF2E8',
  },
  paymentOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentOptionText: {
    fontSize: 14,
    color: '#333333',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  radioButtonSelected: {
    borderColor: '#FF6900',
    backgroundColor: '#FF6900',
  },
  costSection: {
    marginBottom: 0,
  },
  costDetails: {
    marginTop: 16,
    gap: 12,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costLabel: {
    fontSize: 14,
    color: '#666666',
  },
  costValue: {
    fontSize: 14,
    color: '#333333',
  },
  discountValue: {
    fontSize: 14,
    color: '#00C851',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6900',
  },
  bottomContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  bottomContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryText: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },
  totalSummary: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666666',
  },
  summaryTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6900',
  },
  submitButton: {
    minWidth: 120,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  dialog: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    margin: 32,
    minWidth: 280,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 16,
  },
  dialogContent: {
    gap: 8,
    marginBottom: 24,
  },
  dialogText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  dialogButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666666',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#FF6900',
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  confirmButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
