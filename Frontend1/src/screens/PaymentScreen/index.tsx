/**
 * 模拟支付页面
 * 提供模拟支付成功/失败的功能
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import orderService from '../../services/order.service';
import cartService from '../../services/cart.service';
import paymentService from '../../services/payment.service';
import storage from '../../utils/storage';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDLoading,
} from '../../components';

type PaymentStackParamList = {
  Payment: { orderId: string; amount: number };
  PaymentResult: { success: boolean; orderId: string };
};

type RouteParams = {
  orderId: string;
  amount: number;
};

// 模拟支付方式配置
const PAYMENT_METHOD_CONFIG = {
  mock_success: {
    name: '模拟支付成功',
    description: '用于测试支付成功流程',
    icon: 'checkmark-circle',
    color: '#52c41a',
  },
  mock_fail: {
    name: '模拟支付失败',
    description: '用于测试支付失败流程',
    icon: 'close-circle',
    color: '#ff4d4f',
  },
};

export const PaymentScreen = () => {
  const navigation = useNavigation<StackNavigationProp<PaymentStackParamList>>();
  const route = useRoute();
  const { orderId, amount } = route.params as RouteParams;

  const [selectedMethod, setSelectedMethod] = useState<'mock_success' | 'mock_fail'>('mock_success');
  const [timeLeft, setTimeLeft] = useState(300); // 5分钟倒计时
  const [processing, setProcessing] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const paymentMethods = [
    { method: 'mock_success', available: true },
    { method: 'mock_fail', available: true },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 检查用户认证状态
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const token = await storage.user.getToken();
        const user = await storage.user.getUserInfo();
        console.log('支付页面 - 用户认证状态:', {
          hasToken: !!token,
          hasUser: !!user,
          tokenLength: token?.length || 0,
          userId: user?.id || user?._id,
          orderId: orderId
        });
      } catch (error) {
        console.error('检查认证状态失败:', error);
      }
    };

    checkAuthStatus();
  }, [orderId]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleTimeout = () => {
    Alert.alert(
      '支付超时',
      '支付时间已超时，订单已取消',
      [
        {
          text: '确定',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const handlePayment = () => {
    setShowPaymentModal(true);
  };

  const processPayment = async (success: boolean) => {
    try {
      setProcessing(true);
      setShowPaymentModal(false);

      // 模拟支付处理时间
      await new Promise(resolve => setTimeout(resolve, 1500));

      if (success) {
        // 支付成功 - 调用真实API更新订单状态和清空购物车
        try {
          // 检查用户认证状态
          const token = await storage.user.getToken();
          const user = await storage.user.getUserInfo();
          console.log('支付处理 - 用户认证状态:', {
            hasToken: !!token,
            hasUser: !!user,
            userId: user?.id || user?._id
          });

          if (!token) {
            throw new Error('用户未登录，无法处理支付结果');
          }

          console.log('支付成功，开始处理支付结果...');

          // 最多重试2次支付处理
          let attempt = 0;
          const maxAttempts = 3;
          let paymentProcessed = false;
          let lastError = null;

          while (attempt < maxAttempts && !paymentProcessed) {
            try {
              attempt++;
              if (attempt > 1) {
                console.log(`重试处理支付结果 (${attempt}/${maxAttempts})...`);
              }

              const result = await paymentService.simulatePayment(orderId, true);
              console.log('支付处理结果:', result);
              paymentProcessed = true;

              if (result.success) {
                console.log('支付处理成功，订单状态已更新');

                // 不再手动清空购物车，服务器端会自动清理已购买的商品
                // 支付成功后自动刷新购物车数量角标
                try {
                  // 通知系统已经购买，获取最新的购物车数量
                  await cartService.getCartItemCount();
                } catch (cartError) {
                  console.warn('刷新购物车数据失败，但不影响支付流程:', cartError);
                }

                // 显示成功提示
                Alert.alert(
                  '支付成功',
                  '您的订单已支付成功，商家将尽快发货',
                  [
                    {
                      text: '确定',
                      onPress: () => navigation.replace('PaymentResult', {
                        success: true,
                        orderId,
                      })
                    }
                  ]
                );
                return;
              } else {
                throw new Error(result.message || '支付处理失败');
              }
            } catch (retryError) {
              lastError = retryError;

              // 如果是认证错误或参数错误，不再重试
              if (retryError.response?.status === 401 || retryError.response?.status === 400) {
                console.error('不可重试的错误，中断重试:', retryError);
                break;
              }

              if (attempt < maxAttempts) {
                // 等待后重试
                const waitTime = 1000 * attempt;
                await new Promise(resolve => setTimeout(resolve, waitTime));
              }
            }
          }

          if (!paymentProcessed) {
            // 所有重试均失败，但仍然显示支付成功，后台会继续处理
            console.error('支付后处理失败，已重试多次:', lastError);

            Alert.alert(
              '支付成功',
              '支付已完成，但系统更新可能有延迟。请稍后刷新查看最新状态。',
              [
                {
                  text: '确定',
                  onPress: () => navigation.replace('PaymentResult', {
                    success: true,
                    orderId,
                  }),
                },
              ]
            );
          }
        } catch (error) {
          console.error('支付后处理失败:', error);
          // 即使API调用失败，也显示支付成功，但提示用户可能需要手动刷新
          Alert.alert(
            '支付成功',
            '支付已完成，但系统更新可能有延迟。请稍后刷新查看最新状态。',
            [
              {
                text: '确定',
                onPress: () => navigation.replace('PaymentResult', {
                  success: true,
                  orderId,
                }),
              },
            ]
          );
        }
      } else {
        // 支付失败 - 调用模拟支付API处理失败结果
        try {
          console.log('支付失败，开始处理失败结果...');
          const result = await paymentService.simulatePayment(orderId, false);
          console.log('支付失败处理结果:', result);
        } catch (error) {
          console.error('支付失败处理错误:', error);
        }

        // 跳转到失败页面
        navigation.replace('PaymentResult', {
          success: false,
          orderId,
        });
      }
    } catch (error: any) {
      console.error('处理支付结果失败:', error);
      const errorMessage = error.message || '处理支付结果时出错，请稍后重试';
      Alert.alert('处理失败', errorMessage);
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      '取消支付',
      '确定要取消支付吗？订单将被取消且无法恢复。',
      [
        { text: '继续支付', style: 'cancel' },
        {
          text: '确定取消',
          style: 'destructive',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  return (
    <SafeContainer>
      <JDHeader
        title="支付订单"
        showBack
        onBackPress={handleCancel}
        rightComponent={
          <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
        }
        customStyle={styles.header}
      />

      <View style={styles.container}>
        {/* 支付金额 */}
        <JDCard customStyle={styles.amountSection}>
          <View style={styles.amountContainer}>
            <Text style={styles.amountLabel}>支付金额</Text>
            <Text style={styles.amountValue}>¥{amount.toFixed(2)}</Text>
            <Text style={styles.orderInfo}>订单号: {orderId}</Text>
          </View>
        </JDCard>

        {/* 倒计时进度条 */}
        <JDCard customStyle={styles.timerSection}>
          <View style={styles.timerHeader}>
            <Text style={styles.timerLabel}>支付剩余时间</Text>
            <Text style={styles.timerValue}>{formatTime(timeLeft)}</Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${(timeLeft / 300) * 100}%` }
              ]}
            />
          </View>
        </JDCard>

        {/* 支付方式选择 */}
        <JDCard customStyle={styles.methodSection}>
          <Text style={styles.sectionTitle}>选择支付方式</Text>
          <View style={styles.methodList}>
            {paymentMethods.map((method) => {
              const config = PAYMENT_METHOD_CONFIG[method.method as keyof typeof PAYMENT_METHOD_CONFIG];
              return (
                <TouchableOpacity
                  key={method.method}
                  style={[
                    styles.methodItem,
                    selectedMethod === method.method && styles.methodItemSelected
                  ]}
                  onPress={() => setSelectedMethod(method.method as 'mock_success' | 'mock_fail')}
                >
                  <View style={styles.methodContent}>
                    <Icon
                      name={config.icon}
                      size={24}
                      color={config.color}
                    />
                    <View style={styles.methodInfo}>
                      <Text style={styles.methodName}>{config.name}</Text>
                      <Text style={styles.methodDesc}>{config.description}</Text>
                    </View>
                  </View>
                  <View style={[
                    styles.radioButton,
                    selectedMethod === method.method && styles.radioButtonSelected
                  ]} />
                </TouchableOpacity>
              );
            })}
          </View>
        </JDCard>

        {/* 支付说明 */}
        <JDCard customStyle={styles.noticeSection}>
          <View style={styles.noticeHeader}>
            <Icon name="information-circle" size={20} color="#FF6900" />
            <Text style={styles.noticeTitle}>支付说明</Text>
          </View>
          <Text style={styles.noticeContent}>
            • 这是模拟支付环境，仅用于测试{'\n'}
            • 请选择模拟支付成功或失败来测试不同流程{'\n'}
            • 支付成功后订单状态将更新为"待发货"，购物车将被清空{'\n'}
            • 支付失败后可以重新尝试支付
          </Text>
        </JDCard>
      </View>

      {/* 底部支付按钮 */}
      <View style={styles.bottomContainer}>
        <JDButton
          title={processing ? "支付中..." : `确认支付 ¥${amount.toFixed(2)}`}
          onPress={handlePayment}
          disabled={processing || timeLeft <= 0}
          customStyle={styles.payButton}
        />
      </View>

      {processing && <JDLoading />}

      {/* 模拟支付选择模态框 */}
      <Modal
        visible={showPaymentModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>模拟支付</Text>
            <Text style={styles.modalSubtitle}>请选择支付结果进行测试</Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.successButton]}
                onPress={() => processPayment(true)}
              >
                <Icon name="checkmark-circle" size={24} color="#fff" />
                <Text style={styles.modalButtonText}>支付成功</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.failButton]}
                onPress={() => processPayment(false)}
              >
                <Icon name="close-circle" size={24} color="#fff" />
                <Text style={styles.modalButtonText}>支付失败</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setShowPaymentModal(false)}
            >
              <Text style={styles.modalCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FF6900',
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 16,
    gap: 16,
  },
  amountSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  amountContainer: {
    alignItems: 'center',
    gap: 8,
  },
  amountLabel: {
    fontSize: 14,
    color: '#666666',
  },
  amountValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6900',
  },
  orderInfo: {
    fontSize: 14,
    color: '#999999',
  },
  timerSection: {
    gap: 12,
  },
  timerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerLabel: {
    fontSize: 14,
    color: '#666666',
  },
  timerValue: {
    fontSize: 14,
    color: '#FF6900',
    fontWeight: '500',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF6900',
    borderRadius: 2,
  },
  methodSection: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  methodList: {
    gap: 12,
  },
  methodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
  },
  methodItemSelected: {
    borderColor: '#FF6900',
    backgroundColor: '#FFF2E8',
  },
  methodContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  methodInfo: {
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 4,
  },
  methodDesc: {
    fontSize: 14,
    color: '#999999',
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
  noticeSection: {
    gap: 12,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FF6900',
  },
  noticeContent: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 18,
  },
  bottomContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  payButton: {
    paddingVertical: 16,
  },
  // 模态框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    margin: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  successButton: {
    backgroundColor: '#52c41a',
  },
  failButton: {
    backgroundColor: '#ff4d4f',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  modalCancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  modalCancelText: {
    color: '#666',
    fontSize: 16,
  },
});
