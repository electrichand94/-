import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { theme } from '../../theme';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';

const { width } = Dimensions.get('window');

export const NewProfileScreen = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();

  // 模拟数据
  const userInfo = {
    name: '京东用户 (已更新)',
    avatar: null,
    level: 5,
    points: 1280,
    vip: '普通会员',
    isPlus: true
  };

  const orderMenus = [
    { id: 1, title: '待付款', icon: 'wallet-outline', badge: 2 },
    { id: 2, title: '待收货', icon: 'cube-outline', badge: 1 },
    { id: 3, title: '待评价', icon: 'chatbubble-outline', badge: 0 },
    { id: 4, title: '退换/售后', icon: 'refresh-outline', badge: 0 },
    { id: 5, title: '全部订单', icon: 'document-text-outline', badge: 0 }
  ];

  const serviceMenus = [
    { id: 1, title: '收货地址', icon: 'location-outline', action: () => handleNavigation('AddressList') },
    { id: 2, title: '客户服务', icon: 'headset-outline', action: () => Alert.alert('客户服务', '客户服务功能') },
    { id: 3, title: '我的评价', icon: 'star-outline', action: () => Alert.alert('我的评价', '我的评价功能') },
    { id: 4, title: '收藏商品', icon: 'heart-outline', action: () => Alert.alert('收藏商品', '收藏商品功能') },
    { id: 5, title: '浏览记录', icon: 'eye-outline', action: () => Alert.alert('浏览记录', '浏览记录功能') },
    { id: 6, title: '优惠券', icon: 'pricetag-outline', action: () => Alert.alert('优惠券', '优惠券功能') },
    { id: 7, title: '账号设置', icon: 'settings-outline', action: () => handleNavigation('EditProfile') },
    { id: 8, title: '关于京东', icon: 'information-circle-outline', action: () => Alert.alert('关于京东', '关于京东功能') }
  ];

  // 导航处理函数
  const handleNavigation = (screenName: keyof RootStackParamList, params?: any) => {
    try {
      navigation.navigate(screenName as any, params);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('导航错误', `无法跳转到${screenName}页面`);
    }
  };

  const handleLogin = () => {
    console.log('🔥 Login button pressed');
    Alert.alert('测试', '登录按钮被点击了！', [
      { text: '取消', style: 'cancel' },
      { text: '导航到登录', onPress: () => handleNavigation('Login') }
    ]);
  };

  const handleRegister = () => {
    console.log('Register button pressed');
    handleNavigation('Register');
  };

  const handleOrderPress = (order) => {
    Alert.alert('订单', `点击了${order.title}`);
  };

  const handlePlusPress = () => {
    Alert.alert('京东PLUS会员', '立即开通PLUS会员');
  };

  // 测试导航到Category页面（我们知道这个应该工作）
  const handleTestNavigation = () => {
    console.log('Test navigation button pressed');
    handleNavigation('Category');
  };

  // 测试直接导航到ProductDetail（我们知道HomeScreen可以这样做）
  const handleTestProductDetail = () => {
    console.log('🧪 Test ProductDetail navigation - copying HomeScreen method');
    // 完全复制HomeScreen的导航代码
    const productId = 'test-product-123';
    if (productId) {
      navigation.navigate('ProductDetail', { id: productId });
    }
  };

  // 测试直接复制HomeScreen的Category导航
  const handleTestCategoryDirect = () => {
    console.log('🧪 Test Category navigation - direct copy from HomeScreen');
    // 完全复制HomeScreen的导航代码
    navigation.navigate('Category');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 用户信息头部 */}
      <LinearGradient
        colors={[theme.colors.primary, '#ff6b6b']}
        style={styles.header}
      >
        <View style={styles.userInfo}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>京</Text>
            </View>
            {userInfo.isPlus && (
              <View style={styles.plusBadge}>
                <Text style={styles.plusText}>PLUS</Text>
              </View>
            )}
          </View>

          <View style={styles.userDetails}>
            <Text style={styles.userName}>{userInfo.name}</Text>
            <Text style={styles.userLevel}>Lv.{userInfo.level}</Text>
          </View>

          <Pressable style={styles.settingsButton} onPress={() => Alert.alert('设置', '设置功能')}>
            <Ionicons name="settings-outline" size={24} color="white" />
          </Pressable>
        </View>

        {/* 用户统计 */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{userInfo.points}</Text>
            <Text style={styles.statLabel}>京豆</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>优惠券</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>--</Text>
            <Text style={styles.statLabel}>白条额度</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>--</Text>
            <Text style={styles.statLabel}>我的钱包</Text>
          </View>
        </View>
      </LinearGradient>

      {/* 我的订单 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>我的订单</Text>
          <Pressable onPress={() => Alert.alert('查看全部', '查看全部订单')}>
            <Text style={styles.viewAll}>查看全部 ›</Text>
          </Pressable>
        </View>

        <View style={styles.orderContainer}>
          {orderMenus.map((order) => (
            <Pressable
              key={order.id}
              style={styles.orderItem}
              onPress={() => handleOrderPress(order)}
            >
              <View style={styles.orderIconContainer}>
                <Ionicons name={order.icon} size={24} color={theme.colors.text} />
                {order.badge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{order.badge}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.orderTitle}>{order.title}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* 京东PLUS会员 */}
      <Pressable style={styles.plusSection} onPress={handlePlusPress}>
        <View style={styles.plusContent}>
          <Ionicons name="diamond" size={20} color="#FFD700" />
          <Text style={styles.plusTitle}>京东PLUS会员</Text>
        </View>
        <View style={styles.plusButton}>
          <Text style={styles.plusButtonText}>立即开通</Text>
        </View>
      </Pressable>

      {/* 我的服务 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>我的服务</Text>

        <View style={styles.serviceGrid}>
          {serviceMenus.map((service) => (
            <Pressable
              key={service.id}
              style={styles.serviceItem}
              onPress={service.action}
            >
              <Ionicons name={service.icon} size={24} color={theme.colors.text} />
              <Text style={styles.serviceTitle}>{service.title}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* 为您推荐 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>为您推荐</Text>
        <View style={styles.recommendContainer}>
          <Text style={styles.recommendText}>推荐内容区域</Text>
        </View>
      </View>



      {/* 登录注册按钮 */}
      <View style={styles.authSection}>
        <Pressable style={styles.loginButton} onPress={handleLogin}>
          <Text style={styles.loginButtonText}>登录</Text>
        </Pressable>
        <Pressable style={styles.registerButton} onPress={handleRegister}>
          <Text style={styles.registerButtonText}>注册</Text>
        </Pressable>
      </View>

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  plusBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFD700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  plusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  userDetails: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  userLevel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  settingsButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  section: {
    backgroundColor: 'white',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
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
    color: '#333',
  },
  viewAll: {
    fontSize: 14,
    color: '#999',
  },
  orderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderItem: {
    alignItems: 'center',
    flex: 1,
  },
  orderIconContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
  },
  orderTitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  plusSection: {
    backgroundColor: 'white',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plusContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plusTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  plusButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  plusButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  serviceItem: {
    width: width / 5,
    alignItems: 'center',
    paddingVertical: 16,
  },
  serviceTitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  recommendContainer: {
    height: 100,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendText: {
    fontSize: 14,
    color: '#999',
  },
  authSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
  },
  loginButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  registerButton: {
    flex: 1,
    backgroundColor: 'white',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  registerButtonText: {
    color: theme.colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },

  resetButton: {
    flex: 1,
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 6,
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomSpace: {
    height: 20,
  },
});
