/**
 * JD电商应用 - React Native App
 */

import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { ThemeProvider } from 'react-native-elements';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import { BadgeProvider } from './src/contexts/BadgeContext';
import { AppNavigator } from './src/navigation';
import { jdElementsTheme } from './src/theme/elementsTheme';
import { Analytics } from './src/utils/analytics';

// 忽略一些常见的警告
LogBox.ignoreLogs([
  'ViewPropTypes will be removed',
  'ColorPropType will be removed',
]);

function App(): JSX.Element {
  // 初始化分析系统
  useEffect(() => {
    const initApp = async () => {
      try {
        // 初始化统计分析系统
        await Analytics.init();
        console.log('Analytics系统初始化完成');
      } catch (error) {
        console.warn('Analytics系统初始化失败', error);
      }
    };

    initApp();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider theme={jdElementsTheme}>
        <AuthProvider>
          <BadgeProvider>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            <AppNavigator />
          </BadgeProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
