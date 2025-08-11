import { useEffect, useState, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Analytics } from '../utils/analytics';

interface PageTrackingOptions {
  pageName: string;
  properties?: Record<string, any>;
  trackOnFocus?: boolean;
  trackTimeOnPage?: boolean;
}

export const usePageTracking = (options: PageTrackingOptions) => {
  const {
    pageName,
    properties = {},
    trackOnFocus = true,
    trackTimeOnPage = true
  } = options;

  const [currentPage, setCurrentPage] = useState<string>(pageName);
  const startTimeRef = useRef<number>(Date.now());
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // 跟踪页面访问
  useEffect(() => {
    // 记录访问开始时间
    startTimeRef.current = Date.now();

    console.log(`🔍 跟踪页面访问: ${pageName}`);

    // 记录页面访问
    Analytics.trackPageView(pageName);

    // 更新当前页面
    setCurrentPage(pageName);

    // 如果需要跟踪页面停留时间
    if (trackTimeOnPage) {
      // 处理应用状态变化
      const handleAppStateChange = (nextAppState: AppStateStatus) => {
        const timeSpent = Date.now() - startTimeRef.current;

        // 当应用从活动状态变为后台
        if (appStateRef.current === 'active' && nextAppState.match(/inactive|background/)) {
          console.log(`页面 ${pageName} 停留时间: ${timeSpent}ms`);

          // 记录页面退出事件
          Analytics.trackEvent('page_exit', {
            page: pageName,
            timeSpent,
            ...properties
          });
        }

        // 当应用从后台恢复到活动状态
        if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active' && trackOnFocus) {
          console.log(`页面 ${pageName} 重新获得焦点`);

          // 重置计时
          startTimeRef.current = Date.now();

          // 记录页面重新获得焦点
          Analytics.trackEvent('page_focus', {
            page: pageName,
            ...properties
          });
        }

        // 更新应用状态引用
        appStateRef.current = nextAppState;
      };

      // 订阅应用状态变化
      const subscription = AppState.addEventListener('change', handleAppStateChange);

      // 清理函数
      return () => {
        // 计算页面停留时间
        const timeSpent = Date.now() - startTimeRef.current;

        console.log(`离开页面 ${pageName}，停留时间: ${timeSpent}ms`);

        // 记录页面退出事件
        Analytics.trackEvent('page_exit', {
          page: pageName,
          timeSpent,
          ...properties
        });

        // 移除应用状态变化监听
        subscription.remove();
      };
    }
  }, [pageName]);

  // 返回当前页面名称
  return { currentPage };
};

/**
 * 简化版的页面跟踪Hook，只需要页面名称
 */
export const useSimplePageTracking = (pageName: string, referrer?: string) => {
  return usePageTracking({ pageName, referrer });
};
