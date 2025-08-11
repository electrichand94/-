/**
 * 登录页面 - 重构版本
 * 使用React Native Elements和新的组件库
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import { useAuth } from '../../contexts/AuthContext';
import { LoginParams } from '../../services/auth.service';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDButton,
  JDInput,
  JDCard,
  JDLoading,
} from '../../components';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const LoginScreen = () => {
  const [formData, setFormData] = useState<LoginParams>({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!formData.email || !formData.password) {
      Alert.alert('提示', '请填写完整信息');
      return;
    }

    try {
      setLoading(true);
      await login(formData.email, formData.password);
      Alert.alert('成功', '登录成功');
      navigation.navigate('MainTab');
    } catch (error: any) {
      Alert.alert('登录失败', error.message || '请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (type: 'wechat' | 'qq' | 'phone') => {
    const typeNames = {
      wechat: '微信',
      qq: 'QQ',
      phone: '手机号'
    };
    Alert.alert('提示', `${typeNames[type]}登录功能开发中...`);
  };

  const handleRegister = () => {
    navigation.navigate('Register');
  };

  const handleForgotPassword = () => {
    Alert.alert('提示', '忘记密码功能开发中...');
  };

  return (
    <SafeContainer backgroundColor="#e02f2f">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 顶部Logo区域 */}
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <Icon name="storefront" size={40} color="#e02f2f" />
              </View>
              <Text style={styles.logoText}>京东商城</Text>
              <Text style={styles.logoSubtext}>品质生活，尽在京东</Text>
            </View>
          </View>

          {/* 登录表单 */}
          <JDCard customStyle={styles.formCard}>
            <Text style={styles.formTitle}>账号登录</Text>

            <JDInput
              placeholder="请输入邮箱"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              leftIconName="email"
              variant="filled"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <JDInput
              placeholder="请输入密码"
              value={formData.password}
              onChangeText={(text) => setFormData({ ...formData, password: text })}
              leftIconName="lock"
              rightIconName={showPassword ? "visibility" : "visibility-off"}
              onRightIconPress={() => setShowPassword(!showPassword)}
              variant="filled"
              secureTextEntry={!showPassword}
            />

            <View style={styles.forgotPasswordContainer}>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={styles.forgotPasswordText}>忘记密码？</Text>
              </TouchableOpacity>
            </View>

            <JDButton
              title="登录"
              onPress={handleLogin}
              variant="primary"
              size="large"
              fullWidth
              disabled={loading}
            />

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>还没有账号？</Text>
              <TouchableOpacity onPress={handleRegister}>
                <Text style={styles.registerLink}>立即注册</Text>
              </TouchableOpacity>
            </View>
          </JDCard>

          {/* 快捷登录 */}
          <JDCard customStyle={styles.quickLoginCard}>
            <Text style={styles.quickLoginTitle}>快捷登录</Text>
            <View style={styles.quickLoginButtons}>
              <TouchableOpacity
                style={styles.quickLoginButton}
                onPress={() => handleQuickLogin('wechat')}
              >
                <Icon name="chat" size={24} color="#07c160" />
                <Text style={styles.quickLoginButtonText}>微信</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickLoginButton}
                onPress={() => handleQuickLogin('qq')}
              >
                <Icon name="forum" size={24} color="#1296db" />
                <Text style={styles.quickLoginButtonText}>QQ</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickLoginButton}
                onPress={() => handleQuickLogin('phone')}
              >
                <Icon name="phone" size={24} color="#ff6900" />
                <Text style={styles.quickLoginButtonText}>手机</Text>
              </TouchableOpacity>
            </View>
          </JDCard>
        </ScrollView>

        {loading && <JDLoading overlay text="登录中..." />}
      </KeyboardAvoidingView>
    </SafeContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: SCREEN_HEIGHT,
  },
  headerSection: {
    backgroundColor: '#e02f2f',
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    width: 80,
    height: 80,
    backgroundColor: '#ffffff',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  logoSubtext: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.8,
  },
  formCard: {
    margin: 24,
    marginTop: -20,
    padding: 24,
    borderRadius: 20,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 24,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#e02f2f',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  registerText: {
    fontSize: 14,
    color: '#666666',
    marginRight: 8,
  },
  registerLink: {
    fontSize: 14,
    color: '#e02f2f',
    fontWeight: 'bold',
  },
  quickLoginCard: {
    margin: 24,
    marginTop: 0,
    padding: 24,
  },
  quickLoginTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 20,
  },
  quickLoginButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  quickLoginButton: {
    alignItems: 'center',
    padding: 16,
  },
  quickLoginButtonText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 8,
  },
});
