/**
 * 注册页面 - 重构版本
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
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import { useAuth } from '../../contexts/AuthContext';
import { RegisterParams } from '../../services/auth.service';
import { CheckBox } from 'react-native-elements';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  SafeContainer,
  JDButton,
  JDInput,
  JDCard,
  JDLoading,
  JDHeader,
} from '../../components';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type RegisterScreenNavigationProp = StackNavigationProp<RootStackParamList>;

export const RegisterScreen = () => {
  const [formData, setFormData] = useState<RegisterParams & { confirmPassword: string }>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const navigation = useNavigation<RegisterScreenNavigationProp>();
  const { register } = useAuth();

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('提示', '请输入用户名');
      return false;
    }

    if (!formData.email.trim()) {
      Alert.alert('提示', '请输入邮箱');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert('提示', '请输入有效的邮箱地址');
      return false;
    }

    if (!formData.password.trim()) {
      Alert.alert('提示', '请输入密码');
      return false;
    }

    if (formData.password.length < 6) {
      Alert.alert('提示', '密码长度至少6位');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert('提示', '两次输入的密码不一致');
      return false;
    }

    if (!agreeTerms) {
      Alert.alert('提示', '请同意用户协议和隐私政策');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      const { confirmPassword, ...registerData } = formData;
      await register(registerData.name, registerData.email, registerData.password);

      Alert.alert('注册成功', '欢迎加入京东商城！', [
        {
          text: '确定',
          onPress: () => navigation.navigate('MainTab'),
        },
      ]);
    } catch (error: any) {
      Alert.alert('注册失败', error.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeContainer>
      <JDHeader
        title="创建账户"
        showBack
        onBackPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 注册表单 */}
          <JDCard customStyle={styles.formCard}>
            <Text style={styles.formTitle}>注册新账户</Text>
            <Text style={styles.formSubtitle}>加入京东商城大家庭</Text>

            <JDInput
              placeholder="请输入用户名"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              leftIconName="person"
              variant="filled"
            />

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

            <JDInput
              placeholder="请确认密码"
              value={formData.confirmPassword}
              onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
              leftIconName="lock"
              rightIconName={showConfirmPassword ? "visibility" : "visibility-off"}
              onRightIconPress={() => setShowConfirmPassword(!showConfirmPassword)}
              variant="filled"
              secureTextEntry={!showConfirmPassword}
            />

            <CheckBox
              title="我已阅读并同意用户协议和隐私政策"
              checked={agreeTerms}
              onPress={() => setAgreeTerms(!agreeTerms)}
              containerStyle={styles.checkboxContainer}
              textStyle={styles.checkboxText}
              checkedColor="#e02f2f"
            />

            <JDButton
              title="注册"
              onPress={handleRegister}
              variant="primary"
              size="large"
              fullWidth
              disabled={loading}
            />

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>已有账号？</Text>
              <TouchableOpacity onPress={handleLogin}>
                <Text style={styles.loginLink}>立即登录</Text>
              </TouchableOpacity>
            </View>
          </JDCard>
        </ScrollView>

        {loading && <JDLoading overlay text="注册中..." />}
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
  },
  formCard: {
    margin: 24,
    padding: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 32,
  },
  checkboxContainer: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
    marginLeft: 0,
    marginBottom: 24,
  },
  checkboxText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: 'normal',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  loginText: {
    fontSize: 14,
    color: '#666666',
    marginRight: 8,
  },
  loginLink: {
    fontSize: 14,
    color: '#e02f2f',
    fontWeight: 'bold',
  },
});
