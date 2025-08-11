import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface PageView {
  path: string;
  timestamp: number;
  title?: string;
  pageName?: string;
}

interface UsePageTrackingOptions {
  pageName?: string;
}

export const usePageTracking = (options?: UsePageTrackingOptions) => {
  const location = useLocation();

  useEffect(() => {
    const pageView: PageView = {
      path: location.pathname,
      timestamp: Date.now(),
      title: document.title,
      pageName: options?.pageName
    };

    // 这里可以发送页面访问数据到分析服务
    console.log('Page view tracked:', pageView);

    // 示例：发送到分析服务
    // analytics.track('page_view', pageView);
  }, [location.pathname, options?.pageName]);

  return null;
};
