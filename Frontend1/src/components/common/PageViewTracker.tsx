import React, { useEffect, useRef } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Analytics } from '../../utils/analytics';

interface PageViewTrackerProps {
  screenName?: string; // 可选的页面名称，如果未提供将使用路由名
}

/**
 * 页面访问跟踪器组件
 * 放置在需要跟踪PV的页面组件内
 * 会在组件挂载时自动发送页面访问事件
 */
const PageViewTracker: React.FC<PageViewTrackerProps> = ({ screenName }) => {
  const navigation = useNavigation();
  const route = useRoute();
  const previousScreen = useRef<string | null>(null);

  // 记录进入页面的时间
  const enterTime = useRef<number>(Date.now());

  // 获取页面名称
  const pageName = screenName || route.name;

  // 记录页面参数（如果有）
  const pageParams = route.params ? JSON.stringify(route.params) : undefined;

  // 在组件挂载和卸载时记录页面访问
  useEffect(() => {
    console.log(`📱 PageViewTracker: 准备跟踪页面 "${pageName}"`);
    console.log(`📱 PageViewTracker: 前一个页面 "${previousScreen.current}"`);

    try {
      // 发送页面访问数据
      Analytics.trackPageView(pageName);

      // 更新前一个页面
      previousScreen.current = pageName;

      // 记录进入时间
      enterTime.current = Date.now();

      // 在组件卸载时记录停留时间
      return () => {
        try {
          const duration = Date.now() - enterTime.current;

          // 记录页面停留时间事件
          Analytics.trackEvent('page_exit', {
            page: pageName,
            duration,
            params: pageParams,
          });
        } catch (error) {
          console.warn('记录页面离开事件失败:', error);
        }
      };
    } catch (error) {
      console.warn('记录页面访问事件失败:', error);
      return undefined;
    }
  }, [pageName, pageParams]);

  // 无需渲染任何UI
  return null;
};

export default PageViewTracker; 