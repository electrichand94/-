import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation';
import { JDLoading, SafeContainer } from './';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: keyof RootStackParamList;
  showLoading?: boolean;
}

type NavigationProp = StackNavigationProp<RootStackParamList>;

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  fallback,
  redirectTo = 'Login',
  showLoading = true,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigation = useNavigation<NavigationProp>();

  // 如果正在加载认证状态
  if (isLoading && showLoading) {
    return (
      <SafeContainer>
        <JDLoading text="正在验证登录状态..." />
      </SafeContainer>
    );
  }

  // 如果未认证
  if (!isAuthenticated) {
    // 如果提供了自定义fallback，使用它
    if (fallback) {
      return <>{fallback}</>;
    }

    // 否则导航到登录页面
    React.useEffect(() => {
      navigation.navigate(redirectTo);
    }, [navigation, redirectTo]);

    return (
      <SafeContainer>
        <View style={styles.container}>
          <Text style={styles.text}>正在跳转到登录页面...</Text>
        </View>
      </SafeContainer>
    );
  }

  // 如果已认证，渲染子组件
  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 16,
    color: '#666666',
  },
});

export default ProtectedRoute;
