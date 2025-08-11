import { useEffect, useRef, useState } from 'react';
import { InteractionManager } from 'react-native';

interface PerformanceMetrics {
  renderTime: number;
  interactionTime: number;
  memoryUsage: number | null;
}

/**
 * 性能监控Hook
 * 跟踪组件渲染时间、交互完成时间和内存使用情况
 */
export const usePerformanceMonitor = (componentName: string) => {
  const startTime = useRef(Date.now());
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    interactionTime: 0,
    memoryUsage: null,
  });

  useEffect(() => {
    // 记录初始渲染时间
    const initialRenderTime = Date.now() - startTime.current;

    // 等待所有交互和动画完成
    const interactionPromise = InteractionManager.runAfterInteractions(() => {
      const interactionTime = Date.now() - startTime.current;

      // 更新性能指标
      setMetrics(prev => ({
        ...prev,
        renderTime: initialRenderTime,
        interactionTime: interactionTime,
      }));

      // 日志输出
      if (__DEV__) {
        console.log(`[性能] ${componentName}: 初始渲染 ${initialRenderTime}ms, 交互完成 ${interactionTime}ms`);
      }
    });

    // 尝试获取内存使用情况（仅在开发模式下）
    if (__DEV__ && global.performance && global.performance.memory) {
      const memoryInfo = global.performance.memory;
      setMetrics(prev => ({
        ...prev,
        memoryUsage: memoryInfo.usedJSHeapSize / (1024 * 1024), // MB
      }));
    }

    return () => {
      interactionPromise.cancel();
    };
  }, [componentName]);

  return metrics;
};

export default usePerformanceMonitor; 