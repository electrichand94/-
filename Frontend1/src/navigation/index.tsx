import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { HomeScreen } from '../screens/HomeScreen';
import { BrowseScreen } from '../screens/BrowseScreen';
import { MessageScreen } from '../screens/MessageScreen';
import { CartScreen } from '../screens/CartScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SimpleProfileScreen } from '../screens/ProfileScreen/SimpleProfileScreen';
import { NewProfileScreen } from '../screens/ProfileScreen/NewProfileScreen';
import { CategoryScreen } from '../screens/CategoryScreen';
import { ProductDetailScreen } from '../screens/ProductDetailScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SearchResultScreen } from '../screens/SearchResultScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { OrderListScreen } from '../screens/OrderScreen/OrderListScreen';
import { OrderDetailScreen } from '../screens/OrderScreen/OrderDetailScreen';
import { RefundRequestScreen } from '../screens/OrderScreen/RefundRequestScreen';
import { PaymentScreen } from '../screens/PaymentScreen';
import { PaymentResultScreen } from '../screens/PaymentScreen/PaymentResultScreen';
import { LoginScreen } from '../screens/AuthScreen/LoginScreen';
import { RegisterScreen } from '../screens/AuthScreen/RegisterScreen';
import { EditProfileScreen } from '../screens/ProfileScreen/EditProfileScreen';
import { AddressListScreen } from '../screens/ProfileScreen/AddressListScreen';
import { AddressEditScreen } from '../screens/ProfileScreen/AddressEditScreen';
import { ShopDetailScreen, ShopListScreen } from '../screens/ShopScreen';
import { FavoriteScreen } from '../screens/FavoriteScreen';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';
import { useBadge } from '../contexts/BadgeContext';
import { theme } from '../theme';
import { Text, View, StyleSheet } from 'react-native';
import { TabBarIcon } from '../components';

// 类型定义
export type RootStackParamList = {
  MainTab: { screen?: keyof MainTabParamList } | undefined;
  Category: undefined;
  ProductDetail: { id: string };
  Search: { query?: string };
  SearchResults: { query: string };
  Checkout: { selectedItems: any[] };
  OrderList: { initialTab?: string } | undefined;
  OrderDetail: { orderId: string };
  RefundRequest: { order: any };
  Payment: { orderId: string; amount: number };
  PaymentResult: { success: boolean; orderId: string };
  Login: undefined;
  Register: undefined;
  EditProfile: undefined;
  AddressList: undefined;
  AddressEdit: { address?: any } | undefined;
  ShopList: undefined;
  ShopDetail: { shopId: string };
  Favorite: undefined;
  NotificationSettings: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Browse: undefined;
  Message: undefined;
  Cart: undefined;
  Profile: undefined;
};

// 创建导航器
const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// TabBarIcon 已从组件库导入

// 受保护的购物车组件
const ProtectedCartScreen = () => (
  <ProtectedRoute>
    <CartScreen />
  </ProtectedRoute>
);

// 受保护的个人页面组件
const ProtectedProfileScreen = () => (
  <ProtectedRoute>
    <ProfileScreen />
  </ProtectedRoute>
);

// 底部标签导航
const MainTabNavigator = () => {
  const { cartCount, messageCount } = useBadge();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.primaryColor,
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          borderTopColor: '#eee',
          paddingTop: 5,
          paddingBottom: 5,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: '首页',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="home-outline" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Browse"
        component={BrowseScreen}
        options={{
          tabBarLabel: '逛',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="compass-outline" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Message"
        component={MessageScreen}
        options={{
          tabBarLabel: '消息',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="chatbubble-ellipses-outline" color={color} size={size} badgeCount={messageCount} />
          ),
        }}
      />
      <Tab.Screen
        name="Cart"
        component={ProtectedCartScreen}
        options={{
          tabBarLabel: '购物车',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="cart-outline" color={color} size={size} badgeCount={cartCount} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProtectedProfileScreen}
        options={{
          tabBarLabel: '我的',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="person-outline" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

// 根导航
export const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="MainTab"
          component={MainTabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Category"
          component={CategoryScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ProductDetail"
          component={ProductDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Search"
          component={SearchScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SearchResults"
          component={SearchResultScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="OrderList"
          component={OrderListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="OrderDetail"
          component={OrderDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="RefundRequest"
          component={RefundRequestScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Payment"
          component={PaymentScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="PaymentResult"
          component={PaymentResultScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="EditProfile"
          component={EditProfileScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddressList"
          component={AddressListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddressEdit"
          component={AddressEditScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ShopList"
          component={ShopListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ShopDetail"
          component={ShopDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Favorite"
          component={FavoriteScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// 样式已移至TabBarIcon组件中