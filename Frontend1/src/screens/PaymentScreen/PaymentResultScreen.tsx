import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDLoading,
} from '../../components';
import orderService from '../../services/order.service';
import paymentService from '../../services/payment.service';
import { usePageTracking } from '../../hooks/usePageTracking';
import { Analytics } from '../../utils/analytics';

type PaymentResultStackParamList = {
  PaymentResult: { success: boolean; orderId: string };
  OrderList: undefined;
  OrderDetail: { orderId: string };
  MainTab: { screen?: string } | undefined;
};

interface RouteParams {
  success: boolean;
  orderId: string;
}

export const PaymentResultScreen = () => {
  const navigation = useNavigation<StackNavigationProp<PaymentResultStackParamList>>();
  const route = useRoute();
  const { success, orderId } = route.params as RouteParams;

  const [loading, setLoading] = useState(true);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 页面加载时调用后端更新订单状态
  useEffect(() => {
    updateOrderStatus();
  }, []);

  // 页面访问跟踪
  usePageTracking({
    pageName: 'PaymentResult',
    properties: {
      orderId,
      paymentSuccess: success
    }
  });

  // 跟踪支付结果事件
  useEffect(() => {
    const trackPaymentResult = async () => {
      try {
        if (success) {
          // 跟踪成功支付事件
          await Analytics.trackEvent('payment_success', {
            orderId,
            amount: 0, // orderAmount is not available in this component's scope
            paymentMethod: 'unknown', // paymentMethod is not available in this component's scope
            currency: 'CNY'
          });
        } else {
          // 跟踪失败支付事件
          await Analytics.trackEvent('payment_failed', {
            orderId,
            amount: 0, // orderAmount is not available in this component's scope
            reason: 'unknown_error', // error is not available in this component's scope
            paymentMethod: 'unknown' // paymentMethod is not available in this component's scope
          });
        }
      } catch (error) {
        console.warn('跟踪支付结果失败:', error);
      }
    };

    trackPaymentResult();
  }, [orderId, success]);

  const updateOrderStatus = async () => {
    if (!success) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('正在更新订单状态...');

      // 调用支付结果处理API
      const result = await paymentService.confirmPaymentResult(orderId, {
        success: true,
        timestamp: new Date().toISOString(),
        paymentMethod: 'alipay',
      });

      console.log('支付结果处理完成:', result);
      setUpdateSuccess(true);

      // 如果支付成功，更新本地订单状态为"待发货"
      if (success) {
        try {
          await orderService.updateOrderStatus(orderId, '待发货');
          console.log('订单状态已更新为"待发货"');
        } catch (statusError) {
          console.error('更新订单状态失败:', statusError);
          // 不阻止流程，因为支付处理已经成功
        }
      }
    } catch (error) {
      console.error('更新订单状态失败:', error);
      setError('订单状态更新失败，但您的支付可能已经成功处理。您可以在订单详情中查看最新状态。');
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = () => {
    navigation.navigate('OrderDetail', { orderId });
  };

  const handleBackToHome = () => {
    navigation.navigate('MainTab', { screen: 'Home' });
  };

  const handleViewOrderList = () => {
    navigation.navigate('OrderList');
  };

  if (loading) {
    return (
      <SafeContainer>
        <JDHeader
          title="支付结果"
          showBack={false}
          customStyle={styles.header}
        />
        <View style={styles.loadingContainer}>
          <JDLoading />
          <Text style={styles.loadingText}>正在处理支付结果...</Text>
        </View>
      </SafeContainer>
    );
  }

  return (
    <SafeContainer>
      <JDHeader
        title="支付结果"
        showBack={false}
        customStyle={styles.header}
      />

      <View style={styles.container}>
        {/* 支付结果图标和状态 */}
        <JDCard customStyle={styles.resultSection}>
          <View style={styles.resultContent}>
            <View style={[
              styles.iconContainer,
              { backgroundColor: success ? '#52c41a' : '#ff4d4f' }
            ]}>
              <Icon
                name={success ? 'checkmark' : 'close'}
                size={40}
                color="#fff"
              />
            </View>

            <Text style={[
              styles.resultTitle,
              { color: success ? '#52c41a' : '#ff4d4f' }
            ]}>
              {success ? '支付成功' : '支付失败'}
            </Text>

            <Text style={styles.resultDescription}>
              {success
                ? '恭喜您，订单支付成功！我们将尽快为您安排发货。'
                : '很抱歉，支付未能完成。您可以重新尝试支付或选择其他支付方式。'
              }
            </Text>

            {error && (
              <View style={styles.errorContainer}>
                <Icon name="warning" size={16} color="#faad14" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        </JDCard>

        {/* 订单信息 */}
        <JDCard customStyle={styles.orderSection}>
          <Text style={styles.sectionTitle}>订单信息</Text>
          <View style={styles.orderInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>订单号</Text>
              <Text style={styles.infoValue}>{orderId}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>支付状态</Text>
              <Text style={[
                styles.infoValue,
                { color: success ? '#52c41a' : '#ff4d4f' }
              ]}>
                {success ? '支付成功' : '支付失败'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>订单状态</Text>
              <Text style={styles.infoValue}>
                {success ? '待发货' : '待支付'}
              </Text>
            </View>
          </View>
        </JDCard>

        {/* 操作按钮 */}
        <View style={styles.buttonSection}>
          {success ? (
            <>
              <JDButton
                title="查看订单详情"
                onPress={handleViewOrder}
                customStyle={styles.primaryButton}
              />
              <JDButton
                title="查看我的订单"
                onPress={handleViewOrderList}
                customStyle={styles.secondaryButton}
                textStyle={styles.secondaryButtonText}
              />
            </>
          ) : (
            <>
              <JDButton
                title="重新支付"
                onPress={() => navigation.goBack()}
                customStyle={styles.primaryButton}
              />
              <JDButton
                title="查看订单详情"
                onPress={handleViewOrder}
                customStyle={styles.secondaryButton}
                textStyle={styles.secondaryButtonText}
              />
            </>
          )}

          <TouchableOpacity
            style={styles.homeButton}
            onPress={handleBackToHome}
          >
            <Text style={styles.homeButtonText}>返回首页</Text>
          </TouchableOpacity>
        </View>

        {/* 温馨提示 */}
        {success && (
          <JDCard customStyle={styles.tipSection}>
            <View style={styles.tipHeader}>
              <Icon name="information-circle" size={20} color="#52c41a" />
              <Text style={styles.tipTitle}>温馨提示</Text>
            </View>
            <Text style={styles.tipContent}>
              • 您的购物车已自动清空{'\n'}
              • 订单状态已更新为"待发货"{'\n'}
              • 我们将在1-3个工作日内为您发货{'\n'}
              • 如有问题，请联系客服
            </Text>
          </JDCard>
        )}
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FF6900',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 16,
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  resultSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  resultContent: {
    alignItems: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff7e6',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#faad14',
    lineHeight: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  resultDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  orderSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  orderInfo: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  buttonSection: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#FF6900',
    paddingVertical: 16,
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#FF6900',
    paddingVertical: 16,
  },
  secondaryButtonText: {
    color: '#FF6900',
  },
  homeButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  homeButtonText: {
    fontSize: 16,
    color: '#666',
  },
  tipSection: {
    padding: 16,
    backgroundColor: '#f6ffed',
    borderColor: '#b7eb8f',
    borderWidth: 1,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#52c41a',
  },
  tipContent: {
    fontSize: 14,
    color: '#52c41a',
    lineHeight: 20,
  },
});
