/**
 * 个人中心页面测试组件
 * 用于验证重构后的页面是否正常工作
 */

import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { ProfileScreen } from './index';

// 简单的测试组件
export const ProfileTest = () => {
  try {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>个人中心页面测试</Text>
        <ProfileScreen />
      </View>
    );
  } catch (error) {
    Alert.alert('错误', `个人中心页面加载失败: ${error}`);
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>页面加载失败</Text>
        <Text style={styles.errorDetail}>{String(error)}</Text>
      </View>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    padding: 10,
    backgroundColor: '#f0f0f0',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff4d4f',
    marginBottom: 10,
  },
  errorDetail: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
});

export default ProfileTest;
