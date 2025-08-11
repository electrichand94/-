/**
 * 个人中心主页面 - 重构版本
 * 京东风格设计，包含渐变背景和现代化布局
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
  Dimensions,
  StatusBar,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {
  SafeContainer,
  JDCard,
  JDButton,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useBadge } from '../../contexts/BadgeContext';
import { theme } from '../../theme';
import testUser from '../../utils/testUser';

const { width } = Dimensions.get('window');

type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  AddressList: undefined;
  OrderList: { initialTab?: string } | undefined;
  Login: undefined;
};

export const ProfileScreen = () => {
  const navigation = useNavigation<StackNavigationProp<ProfileStackParamList>>();
  const { user, logout, refreshUser } = useAuth();
  const { orderCounts, refreshOrderCounts } = useBadge();

  // 页面聚焦时刷新订单统计数据
  useFocusEffect(
    React.useCallback(() => {
      if (user) {
        refreshOrderCounts();
      }
    }, [user, refreshOrderCounts])
  );

  const handleLogout = () => {
    Alert.alert(
      '退出登录',
      '确定要退出登录吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            await logout();
            navigation.navigate('Login');
          }
        }
      ]
    );
  };

  // 调试功能：设置测试用户
  const handleSetTestUser = async () => {
    try {
      await testUser.setTestUser();
      await refreshUser();
      Alert.alert('成功', '测试用户已设置');
    } catch (error) {
      Alert.alert('错误', '设置测试用户失败');
    }
  };

  // 处理订单状态按钮点击
  const handleOrderStatusPress = (status: string) => {
    // 根据状态跳转到对应的订单列表页面
    navigation.navigate('OrderList', { initialTab: status });
  };

  // 订单状态数据 - 使用动态数据
  const orderStats = [
    {
      icon: 'time-outline',
      title: '待付款',
      count: orderCounts.待付款,
      color: '#faad14',
      onPress: () => handleOrderStatusPress('待付款')
    },
    {
      icon: 'cube-outline',
      title: '待收货',
      count: orderCounts.待发货 + orderCounts.已发货, // 待收货包含待发货和已发货
      color: '#1890ff',
      onPress: () => handleOrderStatusPress('待发货')
    },
    {
      icon: 'chatbubble-outline',
      title: '待评价',
      count: orderCounts.已完成,
      color: '#52c41a',
      onPress: () => handleOrderStatusPress('已完成')
    },
    {
      icon: 'refresh-outline',
      title: '退换/售后',
      count: orderCounts.已退款 + orderCounts.退款中,
      color: '#ff4d4f',
      onPress: () => handleOrderStatusPress('已取消')
    },
  ];

  // 我的服务菜单
  const serviceItems = [
    {
      icon: 'location-outline',
      title: '收货地址',
      subtitle: '管理收货地址',
      onPress: () => navigation.navigate('AddressList'),
    },
    {
      icon: 'headset-outline',
      title: '客户服务',
      subtitle: '在线客服',
      onPress: () => Alert.alert('提示', '客服功能开发中'),
    },
    {
      icon: 'star-outline',
      title: '我的评价',
      subtitle: '查看商品评价',
      onPress: () => Alert.alert('提示', '评价功能开发中'),
    },
    {
      icon: 'heart-outline',
      title: '收藏商品',
      subtitle: '我的收藏夹',
      onPress: () => navigation.navigate('Favorite'),
    },
    {
      icon: 'eye-outline',
      title: '浏览记录',
      subtitle: '最近浏览',
      onPress: () => Alert.alert('提示', '浏览记录功能开发中'),
    },
    {
      icon: 'card-outline',
      title: '优惠券',
      subtitle: '我的优惠券',
      onPress: () => Alert.alert('提示', '优惠券功能开发中'),
    },
    {
      icon: 'settings-outline',
      title: '账号设置',
      subtitle: '个人信息设置',
      onPress: () => navigation.navigate('EditProfile'),
    },
    {
      icon: 'information-circle-outline',
      title: '关于京东',
      subtitle: '版本信息',
      onPress: () => Alert.alert('关于京东', '京东商城 v1.0.0'),
    },
  ];

  return (
    <SafeContainer>
      <StatusBar barStyle="light-content" backgroundColor="#e02f2f" />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* 用户信息头部 - 渐变背景 */}
        <LinearGradient
          colors={['#e02f2f', '#f2270c']}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <View style={styles.userSection}>
              <TouchableOpacity
                style={styles.avatarContainer}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Image
                  source={{
                    uri: user?.avatar || 'https://via.placeholder.com/80x80/f0f0f0/999999?text=头像'
                  }}
                  style={styles.avatar}
                />
                <View style={styles.plusBadge}>
                  <Text style={styles.plusText}>PLUS</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.userInfo}>
                <View style={styles.userNameRow}>
                  <Text style={styles.userName}>
                    {user?.name || '京东用户 (已更新)'}
                  </Text>
                  <Text style={styles.userLevel}>Lv.{user?.level || 5}</Text>
                </View>
                <Text style={styles.userPhone}>
                  {user?.phone || user?.email || '点击登录'}
                </Text>
              </View>

              <View style={styles.headerButtons}>
                <TouchableOpacity style={styles.settingsButton}>
                  <Icon name="settings-outline" size={24} color="#ffffff" />
                </TouchableOpacity>
                {__DEV__ && (
                  <TouchableOpacity
                    style={styles.debugButton}
                    onPress={handleSetTestUser}
                  >
                    <Icon name="person-add-outline" size={20} color="#ffffff" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* 用户数据统计 */}
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{user?.points || 0}</Text>
                <Text style={styles.statLabel}>京豆</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>0</Text>
                <Text style={styles.statLabel}>优惠券</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>--</Text>
                <Text style={styles.statLabel}>白条额度</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>--</Text>
                <Text style={styles.statLabel}>我的钱包</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* 我的订单 */}
        <JDCard customStyle={styles.orderCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>我的订单</Text>
            <TouchableOpacity onPress={() => navigation.navigate('OrderList')}>
              <Text style={styles.sectionMore}>查看全部</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.orderStatsContainer}>
            {orderStats.map((stat, index) => (
              <TouchableOpacity
                key={index}
                style={styles.orderStatItem}
                onPress={stat.onPress}
              >
                <View style={styles.orderIconContainer}>
                  <Icon name={stat.icon} size={24} color={stat.color} />
                  {stat.count > 0 && (
                    <View style={styles.orderBadge}>
                      <Text style={styles.orderBadgeText}>{stat.count}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.orderStatTitle}>{stat.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </JDCard>

        {/* 京东PLUS会员 */}
        <JDCard customStyle={styles.plusCard}>
          <View style={styles.plusContainer}>
            <View style={styles.plusLeft}>
              <Icon name="diamond-outline" size={24} color="#faad14" />
              <Text style={styles.plusTitle}>京东PLUS会员</Text>
            </View>
            <TouchableOpacity style={styles.plusButton}>
              <Text style={styles.plusButtonText}>立即开通</Text>
            </TouchableOpacity>
          </View>
        </JDCard>

        {/* 我的服务 */}
        <JDCard customStyle={styles.serviceCard}>
          <Text style={styles.sectionTitle}>我的服务</Text>
          <View style={styles.serviceGrid}>
            {serviceItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.serviceItem}
                onPress={item.onPress}
              >
                <View style={styles.serviceIcon}>
                  <Icon name={item.icon} size={24} color={theme.primaryColor} />
                </View>
                <Text style={styles.serviceTitle}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </JDCard>

        {/* 为您推荐 */}
        <JDCard customStyle={styles.recommendCard}>
          <Text style={styles.sectionTitle}>为您推荐</Text>
          <View style={styles.recommendContent}>
            <Text style={styles.recommendText}>推荐内容区域</Text>
          </View>
        </JDCard>



        {/* 登录/注册按钮 */}
        {!user && (
          <View style={styles.authButtons}>
            <TouchableOpacity
              style={[styles.authButton, styles.loginButton]}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginButtonText}>登录</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.authButton, styles.registerButton]}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.registerButtonText}>注册</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 退出登录按钮 */}
        {user && (
          <View style={styles.logoutContainer}>
            <JDButton
              title="退出登录"
              onPress={handleLogout}
              variant="outline"
              customButtonStyle={styles.logoutButton}
            />
          </View>
        )}
      </ScrollView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerGradient: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  headerContent: {
    paddingHorizontal: 16,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  plusBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#faad14',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  plusText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginRight: 8,
  },
  userLevel: {
    fontSize: 12,
    color: '#ffffff',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  userPhone: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsButton: {
    padding: 8,
  },
  debugButton: {
    padding: 6,
    marginLeft: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingVertical: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 8,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  // 订单卡片样式
  orderCard: {
    margin: 16,
    marginTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  sectionMore: {
    fontSize: 14,
    color: '#e02f2f',
  },
  orderStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  orderStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  orderIconContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  orderBadge: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: '#e02f2f',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  orderStatTitle: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  // PLUS会员卡片
  plusCard: {
    margin: 16,
    marginTop: 0,
  },
  plusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginLeft: 8,
  },
  plusButton: {
    backgroundColor: '#faad14',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  plusButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // 服务网格
  serviceCard: {
    margin: 16,
    marginTop: 0,
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceItem: {
    width: '22%',
    alignItems: 'center',
    marginBottom: 20,
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceTitle: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  // 推荐卡片
  recommendCard: {
    margin: 16,
    marginTop: 0,
  },
  recommendContent: {
    height: 100,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendText: {
    fontSize: 14,
    color: '#999999',
  },

  // 登录注册按钮
  authButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 32,
    gap: 16,
  },
  authButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
  },
  loginButton: {
    backgroundColor: '#e02f2f',
  },
  registerButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#e02f2f',
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  registerButtonText: {
    color: '#e02f2f',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // 退出登录
  logoutContainer: {
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  logoutButton: {
    borderColor: '#ff4d4f',
    borderWidth: 1,
  },
});
