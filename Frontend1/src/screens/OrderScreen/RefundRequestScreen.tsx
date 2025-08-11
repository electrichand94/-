/**
 * 申请退款页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import orderService from '../../services/order.service';
import { Order } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDLoading,
} from '../../components';

type RefundRequestScreenProps = {
  route: {
    params: {
      order: Order;
    };
  };
};

// 退款原因选项
const REFUND_REASONS = [
  '商品质量问题',
  '商品与描述不符',
  '收到商品破损',
  '不喜欢/不合适',
  '重复下单',
  '发货太慢',
  '其他原因',
];

export const RefundRequestScreen = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const route = useRoute<RefundRequestScreenProps['route']>();
  const { order } = route.params;

  const [selectedReason, setSelectedReason] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleSubmitRefund = async () => {
    if (!selectedReason) {
      Alert.alert('提示', '请选择退款原因');
      return;
    }

    if (!description.trim()) {
      Alert.alert('提示', '请填写退款说明');
      return;
    }

    Alert.alert(
      '确认申请退款',
      `确定要申请退款吗？\n订单号：${order.orderNumber}\n退款金额：¥${order.totalPrice.toFixed(2)}`,
      [
        { text: '取消', style: 'cancel' },
        { text: '确定', onPress: submitRefund },
      ]
    );
  };

  const submitRefund = async () => {
    try {
      setLoading(true);
      await orderService.requestRefund(order.id, {
        reason: selectedReason,
        description: description.trim(),
      });

      Alert.alert(
        '申请成功',
        '退款申请已提交，我们会在1-3个工作日内处理您的申请',
        [
          {
            text: '确定',
            onPress: () => {
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('申请退款失败:', error);
      Alert.alert('申请失败', error.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeContainer>
      <JDHeader
        title="申请退款"
        showBack
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView style={styles.container}>
        {/* 订单信息 */}
        <JDCard customStyle={styles.orderCard}>
          <Text style={styles.sectionTitle}>订单信息</Text>
          <View style={styles.orderInfo}>
            <Text style={styles.orderNumber}>订单号：{order.orderNumber}</Text>
            <Text style={styles.orderAmount}>
              退款金额：¥{order.totalPrice.toFixed(2)}
            </Text>
          </View>

          {/* 商品列表 */}
          <View style={styles.itemsContainer}>
            {order.orderItems.map((item, index) => (
              <View key={index} style={styles.orderItem}>
                <Image
                  source={{
                    uri: item.image || 'https://via.placeholder.com/60x60/f0f0f0/999999?text=商品'
                  }}
                  style={styles.itemImage}
                  resizeMode="cover"
                />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <View style={styles.itemPriceRow}>
                    <Text style={styles.itemPrice}>¥{item.price.toFixed(2)}</Text>
                    <Text style={styles.itemQuantity}>x{item.quantity}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </JDCard>

        {/* 退款原因 */}
        <JDCard customStyle={styles.reasonCard}>
          <Text style={styles.sectionTitle}>退款原因</Text>
          <View style={styles.reasonContainer}>
            {REFUND_REASONS.map((reason, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.reasonOption,
                  selectedReason === reason && styles.reasonOptionSelected,
                ]}
                onPress={() => setSelectedReason(reason)}
              >
                <Text
                  style={[
                    styles.reasonText,
                    selectedReason === reason && styles.reasonTextSelected,
                  ]}
                >
                  {reason}
                </Text>
                {selectedReason === reason && (
                  <Icon name="checkmark-circle" size={20} color="#E02F2F" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </JDCard>

        {/* 退款说明 */}
        <JDCard customStyle={styles.descriptionCard}>
          <Text style={styles.sectionTitle}>退款说明</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="请详细说明退款原因，以便我们更好地为您处理"
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={setDescription}
            maxLength={200}
          />
          <Text style={styles.charCount}>{description.length}/200</Text>
        </JDCard>

        {/* 退款说明 */}
        <JDCard customStyle={styles.noticeCard}>
          <Text style={styles.noticeTitle}>退款说明</Text>
          <Text style={styles.noticeText}>
            • 退款申请提交后，我们会在1-3个工作日内处理
          </Text>
          <Text style={styles.noticeText}>
            • 退款金额将原路返回到您的支付账户
          </Text>
          <Text style={styles.noticeText}>
            • 如有疑问，请联系客服：400-123-4567
          </Text>
        </JDCard>
      </ScrollView>

      {/* 底部按钮 */}
      <View style={styles.bottomContainer}>
        <JDButton
          title={loading ? '提交中...' : '提交申请'}
          onPress={handleSubmitRefund}
          disabled={loading}
          loading={loading}
          customStyle={styles.submitButton}
        />
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  orderCard: {
    margin: 15,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  orderInfo: {
    marginBottom: 15,
  },
  orderNumber: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E02F2F',
  },
  itemsContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 15,
  },
  orderItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  itemPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E02F2F',
  },
  itemQuantity: {
    fontSize: 14,
    color: '#666',
  },
  reasonCard: {
    margin: 15,
    marginTop: 0,
    marginBottom: 10,
  },
  reasonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    margin: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  reasonOptionSelected: {
    borderColor: '#E02F2F',
    backgroundColor: '#FFF1F0',
  },
  reasonText: {
    fontSize: 14,
    color: '#666',
    marginRight: 5,
  },
  reasonTextSelected: {
    color: '#E02F2F',
  },
  descriptionCard: {
    margin: 15,
    marginTop: 0,
    marginBottom: 10,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
    textAlignVertical: 'top',
    minHeight: 100,
  },
  charCount: {
    textAlign: 'right',
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  noticeCard: {
    margin: 15,
    marginTop: 0,
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  noticeText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 5,
  },
  bottomContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  submitButton: {
    backgroundColor: '#E02F2F',
  },
});

export default RefundRequestScreen;
