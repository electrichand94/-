import React, { useEffect, useRef } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Analytics } from '../../utils/analytics';
import { Alert } from 'react-native';

interface DebugPageViewTrackerProps {
  screenName?: string;
}

/**
 * 调试版本的页面访问跟踪器
 * 会显示详细的调试信息
 */
const DebugPageViewTracker: React.FC<DebugPageViewTrackerProps> = ({ screenName }) => {
  const navigation = useNavigation();
  const route = useRoute();
  const previousScreen = useRef<string | null>(null);
  const enterTime = useRef<number>(Date.now());

  const pageName = screenName || route.name;
  const pageParams = route.params ? JSON.stringify(route.params) : undefined;

  useEffect(() => {
    const trackPageView = async () => {
      try {
        console.log(`🔍 [DEBUG] 开始跟踪页面: ${pageName}`);
        console.log(`🔍 [DEBUG] 页面参数: ${pageParams || '无'}`);
        console.log(`🔍 [DEBUG] 前一个页面: ${previousScreen.current || '无'}`);
        
        // 显示调试弹窗（仅在开发模式下）
        if (__DEV__) {
          console.log(`📱 [DEBUG] 即将发送PV数据: ${pageName}`);
        }
        
        // 发送页面访问数据
        const result = await Analytics.trackPageView(pageName);
        
        console.log(`✅ [DEBUG] 页面访问跟踪成功: ${pageName}`, result);
        
        // 更新前一个页面
        previousScreen.current = pageName;
        enterTime.current = Date.now();
        
      } catch (error) {
        console.error(`❌ [DEBUG] 页面访问跟踪失败: ${pageName}`, error);
        
        // 在开发模式下显示错误弹窗
        if (__DEV__) {
          Alert.alert(
            '页面跟踪错误',
            `页面: ${pageName}\n错误: ${error.message}`,
            [{ text: '确定' }]
          );
        }
      }
    };

    trackPageView();

    // 清理函数
    return () => {
      if (previousScreen.current === pageName) {
        const timeOnPage = Date.now() - enterTime.current;
        console.log(`🕐 [DEBUG] 页面停留时间: ${pageName} - ${Math.round(timeOnPage / 1000)}秒`);
        
        try {
          // 发送页面离开事件
          Analytics.trackEvent('page_exit', {
            page: pageName,
            timeOnPage: Math.round(timeOnPage / 1000),
            exitTime: new Date().toISOString()
          });
        } catch (error) {
          console.error(`❌ [DEBUG] 页面离开跟踪失败: ${pageName}`, error);
        }
      }
    };
  }, [pageName, pageParams]);

  // 这个组件不渲染任何UI
  return null;
};

export default DebugPageViewTracker;
