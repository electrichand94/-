/**
 * 收货地址列表页面 - 重构版本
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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { Address } from '../../types';
import {
  SafeContainer,
  JDHeader,
  JDCard,
  JDButton,
  JDBadge,
  JDLoading,
  JDEmpty,
} from '../../components';

type AddressStackParamList = {
  AddressList: undefined;
  AddressEdit: { address?: Address };
};

// 地址卡片组件
const AddressCard = ({
  address,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) => (
  <JDCard customStyle={styles.addressCard}>
    <View style={styles.addressContent}>
      {/* 收货人信息 */}
      <View style={styles.addressHeader}>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{address.name}</Text>
          <Text style={styles.contactPhone}>{address.phone}</Text>
          {address.isDefault && (
            <JDBadge
              value="默认"
              variant="primary"
              size="small"
              customBadgeStyle={styles.defaultBadge}
            />
          )}
        </View>
      </View>

      {/* 地址信息 */}
      <Text style={styles.addressDetail}>
        {`${address.province} ${address.city} ${address.district} ${address.address}`}
      </Text>

      <View style={styles.divider} />

      {/* 操作按钮 */}
      <View style={styles.actionButtons}>
        <View style={styles.leftActions}>
          <TouchableOpacity onPress={onEdit} style={styles.actionButton}>
            <Icon name="create-outline" size={16} color="#FF6900" />
            <Text style={styles.actionButtonText}>编辑</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete} style={styles.actionButton}>
            <Icon name="trash-outline" size={16} color="#FF4444" />
            <Text style={[styles.actionButtonText, styles.deleteButtonText]}>删除</Text>
          </TouchableOpacity>
        </View>

        {!address.isDefault && (
          <TouchableOpacity onPress={onSetDefault}>
            <Text style={styles.setDefaultText}>设为默认</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  </JDCard>
);

export const AddressListScreen = () => {
  const navigation = useNavigation<StackNavigationProp<AddressStackParamList>>();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);

  useEffect(() => {
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 模拟地址数据
      const mockAddresses: Address[] = [
        {
          id: '1',
          name: '张三',
          phone: '13800138000',
          province: '北京市',
          city: '北京市',
          district: '朝阳区',
          address: '朝阳路123号',
          isDefault: true,
        },
        {
          id: '2',
          name: '李四',
          phone: '13900139000',
          province: '上海市',
          city: '上海市',
          district: '浦东新区',
          address: '世纪大道456号',
          isDefault: false,
        },
      ];

      setAddresses(mockAddresses);
    } catch (error) {
      console.error('加载地址失败:', error);
      Alert.alert('加载失败', '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (address: Address) => {
    navigation.navigate('AddressEdit', { address });
  };

  const handleDelete = (address: Address) => {
    setAddressToDelete(address);
    setDeleteDialogVisible(true);
  };

  const confirmDelete = async () => {
    if (!addressToDelete) return;

    try {
      // 模拟删除API调用
      await new Promise(resolve => setTimeout(resolve, 500));

      setAddresses(prev => prev.filter(addr => addr.id !== addressToDelete.id));
      Alert.alert('成功', '地址已删除');
    } catch (error) {
      Alert.alert('删除失败', '请稍后重试');
    } finally {
      setDeleteDialogVisible(false);
      setAddressToDelete(null);
    }
  };

  const handleSetDefault = async (address: Address) => {
    try {
      // 模拟设置默认地址API调用
      await new Promise(resolve => setTimeout(resolve, 500));

      setAddresses(prev => prev.map(addr => ({
        ...addr,
        isDefault: addr.id === address.id
      })));

      Alert.alert('成功', '已设为默认地址');
    } catch (error) {
      Alert.alert('设置失败', '请稍后重试');
    }
  };

  const handleAddAddress = () => {
    navigation.navigate('AddressEdit');
  };

  if (loading) {
    return <JDLoading />;
  }

  return (
    <SafeContainer>
      <JDHeader
        title="收货地址"
        showBack
        onBackPress={() => navigation.goBack()}
        customStyle={styles.header}
      />

      {addresses.length === 0 ? (
        <JDEmpty
          icon="location-outline"
          title="暂无收货地址"
          description="添加收货地址，享受便捷购物体验"
          actionText="添加地址"
          onAction={handleAddAddress}
          customStyle={styles.emptyContainer}
        />
      ) : (
        <ScrollView style={styles.scrollView}>
          <View style={styles.addressList}>
            {addresses.map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                onEdit={() => handleEdit(address)}
                onDelete={() => handleDelete(address)}
                onSetDefault={() => handleSetDefault(address)}
              />
            ))}
          </View>
        </ScrollView>
      )}

      {/* 添加地址浮动按钮 */}
      {addresses.length > 0 && (
        <View style={styles.fabContainer}>
          <TouchableOpacity onPress={handleAddAddress} style={styles.fab}>
            <Icon name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* 删除确认对话框 */}
      {deleteDialogVisible && (
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>确认删除</Text>
            <Text style={styles.dialogMessage}>
              确定要删除这个收货地址吗？删除后无法恢复。
            </Text>
            <View style={styles.dialogButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setDeleteDialogVisible(false)}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmButton}
                onPress={confirmDelete}
              >
                <Text style={styles.confirmButtonText}>删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  addressList: {
    padding: 16,
    gap: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addressCard: {
    marginBottom: 0,
  },
  addressContent: {
    gap: 12,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  contactPhone: {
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
  divider: {
    height: 1,
    backgroundColor: '#E5E5E5',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftActions: {
    flexDirection: 'row',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#FF6900',
  },
  deleteButtonText: {
    color: '#FF4444',
  },
  setDefaultText: {
    fontSize: 14,
    color: '#999999',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF6900',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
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
  dialogMessage: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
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
    backgroundColor: '#FF4444',
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
