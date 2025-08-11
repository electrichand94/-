/**
 * 订单详情页面
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import orderService, { LogisticsInfo } from '../../services/order.service';
import { Order } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDBadge,
  JDLoading,
} from '../../components';
import { theme } from '../../theme';

type OrderStackParamList = {
  OrderList: undefined;
  OrderDetail: { orderId: string };
  Payment: { orderId: string; amount: number };
};

type OrderDetailRouteProp = RouteProp<OrderStackParamList, 'OrderDetail'>;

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
  };
  return configs[status] || { label: status, bgColor: '#F0F0F0', color: '#666666' };
};

export const OrderDetailScreen = () => {
  const navigation = useNavigation<StackNavigationProp<OrderStackParamList>>();
  const route = useRoute<OrderDetailRouteProp>();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refundDialogVisible, setRefundDialogVisible] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundDescription, setRefundDescription] = useState('');
  const [logisticsInfo, setLogisticsInfo] = useState<LogisticsInfo | null>(null);
  const [loadingLogistics, setLoadingLogistics] = useState(false);
  const [confirmingDelivery, setConfirmingDelivery] = useState(false);

  useEffect(() => {
    loadOrderDetail();
  }, [orderId]);

  const loadOrderDetail = async () => {
    try {
      setLoading(true);
      const orderDetail = await orderService.getOrderById(orderId);
      setOrder(orderDetail);

      // 如果订单已发货，加载物流信息
      if (orderDetail.status === '已发货' && orderDetail.trackingNumber) {
        loadLogisticsInfo();
      }
    } catch (error) {
      console.error('加载订单详情失败:', error);
      Alert.alert('加载失败', '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  // 加载物流信息
  const loadLogisticsInfo = async () => {
    if (!order?.id) return;

    try {
      setLoadingLogistics(true);
      const logistics = await orderService.getOrderTracking(order.id);
      setLogisticsInfo(logistics);
    } catch (error) {
      console.error('加载物流信息失败:', error);
      // 不显示错误提示，静默失败
    } finally {
      setLoadingLogistics(false);
    }
  };

  // 打开物流跟踪网站/应用
  const trackPackage = () => {
    if (!order?.trackingNumber) return;

    // 根据不同物流公司打开不同跟踪链接
    let trackingUrl = '';
    const trackingNumber = order.trackingNumber;

    switch (order.shippingCompany?.toUpperCase()) {
      case 'SF':
        trackingUrl = `https://www.sf-express.com/cn/sc/dynamic_function/waybill/#search/bill-number/${trackingNumber}`;
        break;
      case 'EMS':
        trackingUrl = `https://www.ems.com.cn/queryResult.html?mailNum=${trackingNumber}`;
        break;
      case 'JD':
        trackingUrl = `https://www.jdwl.com/order/search?waybillCodes=${trackingNumber}`;
        break;
      default:
        // 通用快递查询网站
        trackingUrl = `https://m.kuaidi100.com/result.jsp?nu=${trackingNumber}`;
    }

    Linking.canOpenURL(trackingUrl).then(supported => {
      if (supported) {
        Linking.openURL(trackingUrl);
      } else {
        Alert.alert('无法打开链接', '请手动复制单号查询');
      }
    });
  };

  const handleActionPress = (action: string) => {
    switch (action) {
      case 'pay':
        navigation.navigate('Payment', { orderId: order!.id, amount: order!.totalPrice });
        break;
      case 'cancel':
        Alert.alert(
          '确认取消',
          '确定要取消这个订单吗？',
          [
            { text: '取消', style: 'cancel' },
            { text: '确定', onPress: () => cancelOrder() }
          ]
        );
        break;
      case 'confirm':
        Alert.alert(
          '确认收货',
          '确定已收到商品吗？',
          [
            { text: '取消', style: 'cancel' },
            { text: '确定', onPress: () => confirmOrder() }
          ]
        );
        break;
      case 'rebuy':
        // 重新购买逻辑
        Alert.alert('提示', '重新购买功能开发中');
        break;
      case 'review':
        // 评价逻辑
        Alert.alert('提示', '评价功能开发中');
        break;
      case 'refund':
        // 申请退款逻辑
        showRefundDialog();
        break;
    }
  };

  const cancelOrder = async () => {
    try {
      await orderService.cancelOrder(orderId);
      Alert.alert('成功', '订单已取消');
      loadOrderDetail();
    } catch (error) {
      Alert.alert('取消失败', '请稍后重试');
    }
  };

  const confirmOrder = async () => {
    if (!orderId) return;

    try {
      setConfirmingDelivery(true);

      console.log('开始确认收货，订单ID:', orderId);

      // 显示加载提示
      const updatedOrder = await orderService.confirmDelivery(orderId);

      console.log('确认收货API返回:', updatedOrder);

      // 更新本地订单状态
      setOrder(updatedOrder);

      // 显示成功消息
      Alert.alert(
        '确认成功',
        '已确认收货，订单已完成',
        [{
          text: '确定',
          onPress: () => {
            console.log('确认收货完成，订单状态:', updatedOrder.status);
          }
        }]
      );

    } catch (error: any) {
      console.error('确认收货失败:', error);

      // 提取错误消息
      const errorMessage = error?.message ||
        error?.response?.data?.message ||
        '确认收货失败，请稍后重试';

      console.log('确认收货错误详情:', {
        message: errorMessage,
        response: error?.response?.data,
        status: error?.response?.status
      });

      // 显示更友好的错误提示
      Alert.alert(
        '确认失败',
        errorMessage,
        [
          {
            text: '重试',
            onPress: () => confirmOrder()
          },
          {
            text: '取消',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setConfirmingDelivery(false);
    }
  };

  const showRefundDialog = () => {
    setRefundDialogVisible(true);
  };

  const hideRefundDialog = () => {
    setRefundDialogVisible(false);
    setRefundReason('');
    setRefundDescription('');
  };

  const submitRefund = async () => {
    if (!refundReason.trim()) {
      Alert.alert('提示', '请选择退款原因');
      return;
    }

    try {
      await orderService.requestRefund(orderId, {
        reason: refundReason,
        description: refundDescription
      });
      Alert.alert('成功', '退款申请已提交，请等待处理');
      hideRefundDialog();
      loadOrderDetail();
    } catch (error: any) {
      console.error('退款申请错误:', error);
      const errorMessage = error?.response?.data?.message || error?.message || '请稍后重试';
      Alert.alert('申请失败', errorMessage);
    }
  };

  const getActionButtons = () => {
    if (!order) return [];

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
          {
            label: confirmingDelivery ? '确认中...' : '确认收货',
            action: 'confirm',
            variant: 'solid',
            disabled: confirmingDelivery
          }
        );
        break;
      case '已完成':
        buttons.push(
          { label: '再次购买', action: 'rebuy', variant: 'outline' },
          { label: '评价', action: 'review', variant: 'solid' }
        );
        break;
    }
    return buttons;
  };

  // 渲染订单状态卡片
  const renderStatusCard = () => {
    if (!order) return null;

    const statusConfig = getStatusConfig(order.status);

    return (
      <JDCard customStyle={styles.statusCard}>
        <View style={styles.statusHeader}>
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
          <Text style={styles.orderNumber}>订单号: {order.orderNumber}</Text>
        </View>
        <Text style={styles.orderTime}>下单时间: {new Date(order.createdAt).toLocaleString()}</Text>
      </JDCard>
    );
  };

  // 根据订单状态渲染物流信息
  const renderLogisticsCard = () => {
    if (!order) return null;

    // 只有已发货或已完成的订单才显示物流卡片
    if (!['已发货', '已完成'].includes(order.status)) return null;

    return (
      <JDCard customStyle={styles.logisticsCard}>
        <View style={styles.cardHeader}>
          <Icon name="cube-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.cardTitle}>物流信息</Text>
          <TouchableOpacity onPress={() => loadLogisticsInfo()} style={styles.refreshButton}>
            <Icon name="refresh-outline" size={18} color="#666" />
          </TouchableOpacity>
        </View>

        {loadingLogistics ? (
          <View style={styles.loadingContainer}>
            <JDLoading size="small" />
          </View>
        ) : logisticsInfo ? (
          <View>
            <View style={styles.logisticsMainInfo}>
              <View style={styles.logisticsRow}>
                <Text style={styles.logisticsLabel}>物流公司:</Text>
                <Text style={styles.logisticsValue}>{logisticsInfo.shippingCompanyName}</Text>
              </View>
              <View style={styles.logisticsRow}>
                <Text style={styles.logisticsLabel}>运单号码:</Text>
                <Text style={styles.logisticsValue}>{logisticsInfo.trackingNumber}</Text>
              </View>
              {logisticsInfo.estimatedDeliveryTime && (
                <View style={styles.logisticsRow}>
                  <Text style={styles.logisticsLabel}>预计送达:</Text>
                  <Text style={styles.logisticsValue}>{logisticsInfo.estimatedDeliveryTime}</Text>
                </View>
              )}
            </View>

            <View style={styles.trackingContainer}>
              {logisticsInfo.trackingInfo.map((track, index) => (
                <View key={index} style={styles.trackingItem}>
                  <View style={styles.timelinePoint} />
                  <View style={[
                    styles.timelineLine,
                    index === logisticsInfo.trackingInfo.length - 1 && styles.lastLine
                  ]} />
                  <View style={styles.trackingContent}>
                    <Text style={styles.trackingDesc}>{track.description}</Text>
                    <View style={styles.trackingBottomRow}>
                      {track.location && <Text style={styles.trackingLocation}>{track.location}</Text>}
                      <Text style={styles.trackingTime}>{track.time}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.trackPackageButton}
              onPress={trackPackage}
            >
              <Text style={styles.trackPackageText}>查看完整物流信息</Text>
              <Icon name="chevron-forward" size={16} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noLogistics}>
            <Text style={styles.noLogisticsText}>
              {order.trackingNumber
                ? `物流单号: ${order.trackingNumber}`
                : '暂无物流信息'
              }
            </Text>
          </View>
        )}
      </JDCard>
    );
  };

  if (loading) {
    return (
      <SafeContainer>
        <JDHeader title="订单详情" showBack />
        <JDLoading />
      </SafeContainer>
    );
  }

  if (!order) {
    return (
      <SafeContainer>
        <JDHeader title="订单详情" showBack />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>订单不存在</Text>
        </View>
      </SafeContainer>
    );
  }

  return (
    <SafeContainer>
      <JDHeader title="订单详情" showBack />

      <ScrollView style={styles.container}>
        {/* 订单状态 */}
        {renderStatusCard()}

        {/* 物流信息 - 仅在已发货或已完成状态显示 */}
        {renderLogisticsCard()}

        {/* 收货地址 */}
        <JDCard customStyle={styles.addressCard}>
          <View style={styles.addressHeader}>
            <Icon name="location-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.addressTitle}>收货地址</Text>
          </View>
          <Text style={styles.addressName}>{order.shippingAddress.name} {order.shippingAddress.phone}</Text>
          <Text style={styles.addressDetail}>
            {order.shippingAddress.province} {order.shippingAddress.city} {order.shippingAddress.district} {order.shippingAddress.address}
          </Text>
        </JDCard>

        {/* 商品列表 */}
        <JDCard customStyle={styles.itemsCard}>
          <Text style={styles.sectionTitle}>商品信息</Text>
          {order.orderItems.map((item, index) => (
            <View key={index} style={styles.orderItem}>
              <Image source={{ uri: item.image }} style={styles.itemImage} />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                {item.color && <Text style={styles.itemSpec}>颜色: {item.color}</Text>}
                {item.size && <Text style={styles.itemSpec}>规格: {item.size}</Text>}
                <View style={styles.itemPriceRow}>
                  <Text style={styles.itemPrice}>¥{item.price}</Text>
                  <Text style={styles.itemQuantity}>x{Number(item.quantity) || 0}</Text>
                </View>
              </View>
            </View>
          ))}
        </JDCard>

        {/* 价格明细 */}
        <JDCard customStyle={styles.priceCard}>
          <Text style={styles.sectionTitle}>价格明细</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>商品总价</Text>
            <Text style={styles.priceValue}>¥{order.itemsPrice}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>运费</Text>
            <Text style={styles.priceValue}>¥{order.shippingPrice}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>税费</Text>
            <Text style={styles.priceValue}>¥{order.taxPrice}</Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>实付款</Text>
            <Text style={styles.totalValue}>¥{order.totalPrice}</Text>
          </View>
        </JDCard>

        {/* 支付信息 */}
        <JDCard customStyle={styles.paymentCard}>
          <Text style={styles.sectionTitle}>支付信息</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>支付方式</Text>
            <Text style={styles.priceValue}>{order.paymentMethod}</Text>
          </View>
          {order.isPaid && order.paidAt && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>支付时间</Text>
              <Text style={styles.priceValue}>{new Date(order.paidAt).toLocaleString()}</Text>
            </View>
          )}
        </JDCard>
      </ScrollView>

      {/* 底部操作按钮 */}
      {getActionButtons().length > 0 && (
        <View style={styles.actionContainer}>
          {getActionButtons().map((button, index) => (
            <JDButton
              key={index}
              title={button.label}
              variant={button.variant as any}
              onPress={() => handleActionPress(button.action)}
              customStyle={[
                styles.actionButton,
                index === getActionButtons().length - 1 && styles.primaryButton
              ]}
              disabled={button.disabled}
            />
          ))}
        </View>
      )}

      {/* 退款申请对话框 */}
      <Modal
        visible={refundDialogVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={hideRefundDialog}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>申请退款</Text>
              <TouchableOpacity onPress={hideRefundDialog}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalLabel}>退款原因 *</Text>
              <View style={styles.reasonContainer}>
                {[
                  { value: '质量问题', label: '质量问题' },
                  { value: '与描述不符', label: '与描述不符' },
                  { value: '不想要了', label: '不想要了' },
                  { value: '发错货', label: '发错货' },
                  { value: '其他原因', label: '其他原因' },
                ].map((reason) => (
                  <TouchableOpacity
                    key={reason.value}
                    style={[
                      styles.reasonOption,
                      refundReason === reason.value && styles.reasonOptionSelected
                    ]}
                    onPress={() => setRefundReason(reason.value)}
                  >
                    <Text style={[
                      styles.reasonText,
                      refundReason === reason.value && styles.reasonTextSelected
                    ]}>
                      {reason.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>详细说明（可选）</Text>
              <TextInput
                style={styles.descriptionInput}
                placeholder="请详细描述退款原因..."
                value={refundDescription}
                onChangeText={setRefundDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={hideRefundDialog}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={submitRefund}
              >
                <Text style={styles.submitButtonText}>提交申请</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
  statusCard: {
    margin: 12,
    padding: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 14,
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
  orderNumber: {
    fontSize: 14,
    color: '#666',
  },
  orderTime: {
    fontSize: 12,
    color: '#999',
  },
  addressCard: {
    margin: 12,
    marginTop: 0,
    padding: 16,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    color: '#333',
  },
  addressName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  addressDetail: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  itemsCard: {
    margin: 12,
    marginTop: 0,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  orderItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  itemSpec: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  itemPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  itemQuantity: {
    fontSize: 14,
    color: '#666',
  },
  priceCard: {
    margin: 12,
    marginTop: 0,
    padding: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  priceValue: {
    fontSize: 14,
    color: '#333',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 8,
    paddingTop: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  paymentCard: {
    margin: 12,
    marginTop: 0,
    padding: 16,
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 6,
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
  },
  // 退款对话框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalBody: {
    padding: 16,
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 12,
  },
  reasonContainer: {
    marginBottom: 20,
  },
  reasonOption: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    marginBottom: 8,
  },
  reasonOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: '#f0f8ff',
  },
  reasonText: {
    fontSize: 14,
    color: '#666',
  },
  reasonTextSelected: {
    color: theme.colors.primary,
    fontWeight: '500',
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
    minHeight: 100,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
  },
  submitButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    marginLeft: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  // 新增物流信息相关样式
  logisticsCard: {
    margin: 12,
    marginTop: 0,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    color: '#333',
    flex: 1,
  },
  refreshButton: {
    padding: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  logisticsMainInfo: {
    marginBottom: 16,
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
  },
  logisticsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  logisticsLabel: {
    fontSize: 14,
    color: '#666',
    width: 80,
  },
  logisticsValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  trackingContainer: {
    marginTop: 8,
    marginBottom: 16,
    paddingLeft: 10,
  },
  trackingItem: {
    flexDirection: 'row',
    marginBottom: 16,
    position: 'relative',
  },
  timelinePoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    marginRight: 10,
    marginTop: 6,
    zIndex: 2,
  },
  timelineLine: {
    position: 'absolute',
    left: 4,
    top: 16,
    width: 2,
    backgroundColor: '#e0e0e0',
    height: '100%',
    zIndex: 1,
  },
  lastLine: {
    display: 'none',
  },
  trackingContent: {
    flex: 1,
  },
  trackingDesc: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  trackingBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  trackingLocation: {
    fontSize: 12,
    color: '#666',
  },
  trackingTime: {
    fontSize: 12,
    color: '#999',
  },
  trackPackageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 8,
  },
  trackPackageText: {
    fontSize: 14,
    color: theme.colors.primary,
    marginRight: 4,
  },
  noLogistics: {
    padding: 16,
    alignItems: 'center',
  },
  noLogisticsText: {
    fontSize: 14,
    color: '#666',
  },
});

export default OrderDetailScreen;
