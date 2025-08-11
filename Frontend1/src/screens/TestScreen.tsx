import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import orderService from '../services/order.service';
import userService from '../services/user.service';
import storage from '../utils/storage';
import { getApiBaseUrl } from '../utils/config';

export const TestScreen = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testApiConnection = async () => {
    addResult('开始测试API连接...');
    try {
      const baseUrl = getApiBaseUrl();
      addResult(`API基础URL: ${baseUrl}`);
      
      // 测试基础连接
      const response = await fetch(`${baseUrl.replace('/api', '')}/health`);
      if (response.ok) {
        addResult('✅ API服务器连接成功');
      } else {
        addResult(`❌ API服务器响应错误: ${response.status}`);
      }
    } catch (error) {
      addResult(`❌ API连接失败: ${error.message}`);
    }
  };

  const testUserAuth = async () => {
    addResult('开始测试用户认证...');
    try {
      const token = await storage.user.getToken();
      const userInfo = await storage.user.getUserInfo();
      
      addResult(`Token: ${token ? '已存在' : '未找到'}`);
      addResult(`用户信息: ${userInfo ? JSON.stringify(userInfo) : '未找到'}`);
      
      if (!token) {
        addResult('⚠️ 用户未登录，尝试登录测试用户...');
        await testLogin();
      }
    } catch (error) {
      addResult(`❌ 用户认证检查失败: ${error.message}`);
    }
  };

  const testLogin = async () => {
    try {
      // 尝试登录测试用户
      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };
      
      addResult('尝试登录测试用户...');
      const result = await userService.login(loginData);
      addResult('✅ 登录成功');
      addResult(`用户ID: ${result.user.id}`);
      addResult(`用户名: ${result.user.name}`);
    } catch (error) {
      addResult(`❌ 登录失败: ${error.message}`);
      addResult('尝试注册新用户...');
      await testRegister();
    }
  };

  const testRegister = async () => {
    try {
      const registerData = {
        name: '测试用户',
        email: 'test@example.com',
        password: 'password123',
        confirmPassword: 'password123'
      };
      
      addResult('尝试注册新用户...');
      const result = await userService.register(registerData);
      addResult('✅ 注册成功');
      addResult(`用户ID: ${result.user.id}`);
    } catch (error) {
      addResult(`❌ 注册失败: ${error.message}`);
    }
  };

  const testOrderAPI = async () => {
    addResult('开始测试订单API...');
    try {
      const result = await orderService.getMyOrders({
        page: 1,
        limit: 5
      });
      
      addResult(`✅ 订单API调用成功`);
      addResult(`订单数量: ${result.orders.length}`);
      addResult(`总订单数: ${result.pagination.total}`);
      
      if (result.orders.length > 0) {
        const firstOrder = result.orders[0];
        addResult(`第一个订单: ${firstOrder.orderNumber}`);
        addResult(`订单状态: ${firstOrder.status}`);
        addResult(`订单金额: ¥${firstOrder.totalPrice}`);
      }
    } catch (error) {
      addResult(`❌ 订单API调用失败: ${error.message}`);
    }
  };

  const runAllTests = async () => {
    setLoading(true);
    setTestResults([]);
    
    await testApiConnection();
    await testUserAuth();
    await testOrderAPI();
    
    setLoading(false);
    addResult('🎉 所有测试完成');
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>API 连接测试</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={runAllTests}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? '测试中...' : '运行所有测试'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={clearResults}
        >
          <Text style={styles.secondaryButtonText}>清除结果</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.resultsContainer}>
        {testResults.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  primaryButton: {
    backgroundColor: '#1890ff',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d9d9d9',
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  secondaryButtonText: {
    color: '#333',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
  },
  resultText: {
    fontSize: 12,
    marginBottom: 5,
    fontFamily: 'monospace',
    color: '#333',
  },
});

export default TestScreen;
