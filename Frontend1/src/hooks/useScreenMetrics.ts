import { useEffect, useRef, useState } from 'react';
import { InteractionManager, AppState } from 'react-native';

interface ScreenMetrics {
  renderTime: number;
  interactionTime: number;
  memoryUsage: number | null;
  fps: number | null;
  loadTime: number;
  isVisible: boolean;
}

/**
 * 屏幕性能指标监控Hook
 * 
 * 监控屏幕渲染性能、内存使用和帧率
 * 可用于性能优化和问题排查
 * 
 * @param screenName 屏幕名称，用于日志和性能报告
 * @param trackWhenVisible 是否只在屏幕可见时监控（减少后台性能消耗）
 */
export const useScreenMetrics = (
  screenName: string,
  trackWhenVisible: boolean = true
): ScreenMetrics => {
  // 记录初始时间
  const mountTime = useRef(Date.now());
  const frameCountRef = useRef(0);
  const lastFrameTime = useRef(Date.now());
  const animationFrameId = useRef<number | null>(null);
  const isScreenMounted = useRef(true);

  // 性能指标状态
  const [metrics, setMetrics] = useState<ScreenMetrics>({
    renderTime: 0,
    interactionTime: 0,
    memoryUsage: null,
    fps: null,
    loadTime: 0,
    isVisible: true
  });

  // 计算帧率
  const measureFPS = () => {
    if (!isScreenMounted.current || (trackWhenVisible && !metrics.isVisible)) {
      return;
    }

    // 增加帧数
    frameCountRef.current += 1;
    
    // 每秒计算一次FPS
    const now = Date.now();
    const elapsed = now - lastFrameTime.current;
    
    if (elapsed >= 1000) { // 1秒钟计算一次
      const fps = Math.round((frameCountRef.current * 1000) / elapsed);
      
      // 更新状态
      setMetrics(prev => ({
        ...prev,
        fps
      }));
      
      // 重置计数器
      frameCountRef.current = 0;
      lastFrameTime.current = now;
    }
    
    // 请求下一帧
    animationFrameId.current = requestAnimationFrame(measureFPS);
  };

  // 初始化监控
  useEffect(() => {
    isScreenMounted.current = true;
    const startTime = Date.now();
    
    // 开始测量FPS
    if (!trackWhenVisible || metrics.isVisible) {
      animationFrameId.current = requestAnimationFrame(measureFPS);
    }

    // 记录渲染完成时间
    const initialRenderTime = Date.now() - mountTime.current;

    // 等待所有交互和动画完成
    const interactionPromise = InteractionManager.runAfterInteractions(() => {
      if (!isScreenMounted.current) return;
      
      const interactionTime = Date.now() - mountTime.current;
      const loadTime = Date.now() - startTime;

      // 更新性能指标
      setMetrics(prev => ({
        ...prev,
        renderTime: initialRenderTime,
        interactionTime,
        loadTime
      }));

      // 开发模式下输出日志
      if (__DEV__) {
        console.log(
          `[性能指标] ${screenName}:\n` +
          `- 初始渲染: ${initialRenderTime}ms\n` +
          `- 交互完成: ${interactionTime}ms\n` +
          `- 加载时间: ${loadTime}ms`
        );
      }
    });

    // 监听应用状态变化
    const subscription = AppState.addEventListener('change', nextAppState => {
      const isVisible = nextAppState === 'active';
      
      setMetrics(prev => ({
        ...prev,
        isVisible
      }));
      
      // 如果回到前台并且配置为只在可见时监控，则重新开始测量FPS
      if (isVisible && trackWhenVisible && !animationFrameId.current) {
        animationFrameId.current = requestAnimationFrame(measureFPS);
      }
      
      // 如果进入后台并且配置为只在可见时监控，则停止测量FPS
      if (!isVisible && trackWhenVisible && animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
    });
    
    // 尝试获取内存使用情况（如果可用）
    if (__DEV__ && global.performance && global.performance.memory) {
      const memoryInfo = global.performance.memory;
      setMetrics(prev => ({
        ...prev,
        memoryUsage: memoryInfo.usedJSHeapSize / (1024 * 1024) // MB
      }));
    }

    // 清理函数
    return () => {
      isScreenMounted.current = false;
      interactionPromise.cancel();
      subscription.remove();
      
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      
      // 开发模式下记录卸载信息
      if (__DEV__) {
        const mountDuration = Date.now() - mountTime.current;
        console.log(`[性能指标] ${screenName} 已卸载，存活时间: ${mountDuration}ms`);
      }
    };
  }, [screenName, trackWhenVisible]);

  return metrics;
};

export default useScreenMetrics; 