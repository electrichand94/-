/**
 * 简化版个人中心页面
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDCard,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import PageViewTracker from '../../components/common/PageViewTracker';
import { usePageTracking } from '../../hooks/usePageTracking';

type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  Login: undefined;
};

export const SimpleProfileScreen = () => {
  const navigation = useNavigation<StackNavigationProp<ProfileStackParamList>>();
  const { user } = useAuth();

  // 页面访问跟踪
  usePageTracking({
    pageName: 'ProfileScreen',
    properties: {
      userStatus: user ? 'logged_in' : 'guest',
      source: 'tab_navigation'
    },
    trackTimeOnPage: true
  });

  if (!user) {
    return (
      <SafeContainer>
        {/* 页面访问跟踪 */}
        <PageViewTracker screenName="ProfileScreen" />

        <View style={styles.container}>
          <JDCard customStyle={styles.loginCard}>
            <View style={styles.loginPrompt}>
              <Icon name="person-circle-outline" size={80} color="#CCCCCC" />
              <Text style={styles.loginText}>请先登录</Text>
              <TouchableOpacity
                style={styles.loginButton}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.loginButtonText}>立即登录</Text>
              </TouchableOpacity>
            </View>
          </JDCard>
        </View>
      </SafeContainer>
    );
  }

  return (
    <SafeContainer>
      {/* 页面访问跟踪 */}
      <PageViewTracker screenName="ProfileScreen" />

      <View style={styles.container}>
        <JDCard customStyle={styles.userCard}>
          <TouchableOpacity
            style={styles.userInfo}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Image
              source={{
                uri: user.avatar || 'https://via.placeholder.com/60x60/f0f0f0/999999?text=头像'
              }}
              style={styles.avatar}
            />
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{user.username}</Text>
              <Text style={styles.userPhone}>{user.phone}</Text>
            </View>
            <Icon name="chevron-forward" size={20} color="#999999" />
          </TouchableOpacity>
        </JDCard>
      </View>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 16,
  },
  loginCard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loginPrompt: {
    alignItems: 'center',
  },
  loginText: {
    fontSize: 16,
    color: '#666666',
    marginTop: 16,
    marginBottom: 24,
  },
  loginButton: {
    backgroundColor: '#FF6900',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  userCard: {
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  userDetails: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 14,
    color: '#666666',
  },
});
