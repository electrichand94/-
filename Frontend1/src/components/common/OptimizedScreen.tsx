import React, { useCallback, useState, ReactNode, useEffect } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  ScrollView,
  Text,
  ActivityIndicator,
  Platform,
  ViewStyle,
  InteractionManager,
  SafeAreaView
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import EmptyState from './EmptyState';

interface OptimizedScreenProps {
  children: ReactNode;
  screenName: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyStateMessage?: string;
  emptyStateIcon?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  headerComponent?: ReactNode;
  footerComponent?: ReactNode;
  enableScrollView?: boolean;
  contentContainerStyle?: ViewStyle;
  showPerformanceStats?: boolean;
}

/**
 * 优化的屏幕组件
 * 
 * 提供统一的性能监控、加载状态、空状态、网络状态和刷新功能
 */
const OptimizedScreen: React.FC<OptimizedScreenProps> = ({
  children,
  screenName,
  isLoading = false,
  isEmpty = false,
  emptyStateMessage = '暂无数据',
  emptyStateIcon = '🔍',
  onRefresh,
  refreshing = false,
  headerComponent,
  footerComponent,
  enableScrollView = true,
  contentContainerStyle,
  showPerformanceStats = __DEV__
}) => {
  // 基本性能指标
  const [renderTime, setRenderTime] = useState(0);
  const [fps, setFps] = useState<number | null>(null);

  // 网络状态管理
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isInteractionComplete, setIsInteractionComplete] = useState(false);

  // 开始时间记录
  const startTime = React.useRef(Date.now()).current;

  // 计算渲染时间
  useEffect(() => {
    const initialRenderTime = Date.now() - startTime;
    setRenderTime(initialRenderTime);

    // 每秒更新FPS
    let frameCount = 0;
    let lastTime = Date.now();

    const updateFps = () => {
      const now = Date.now();
      const delta = now - lastTime;

      if (delta >= 1000) {
        const currentFps = Math.round((frameCount * 1000) / delta);
        setFps(currentFps);
        frameCount = 0;
        lastTime = now;
      } else {
        frameCount++;
      }

      requestAnimationFrame(updateFps);
    };

    const animationId = requestAnimationFrame(updateFps);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [startTime]);

  // 监听网络状态
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
    });

    // 初始化获取网络状态
    NetInfo.fetch().then(state => {
      setIsConnected(state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  // 确保交互完成后再渲染复杂内容
  useEffect(() => {
    const interactionPromise = InteractionManager.runAfterInteractions(() => {
      setIsInteractionComplete(true);
    });

    return () => interactionPromise.cancel();
  }, []);

  // 处理下拉刷新
  const handleRefresh = useCallback(() => {
    if (onRefresh) {
      onRefresh();
    }
  }, [onRefresh]);

  // 渲染内容
  const renderContent = useCallback(() => {
    if (isLoading && !refreshing) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#e02f2f" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      );
    }

    if (isEmpty) {
      return (
        <View style={styles.centerContainer}>
          <EmptyState
            message={emptyStateMessage}
            icon={emptyStateIcon}
            onRetry={onRefresh}
          />
        </View>
      );
    }

    if (!isConnected) {
      return (
        <View style={styles.centerContainer}>
          <EmptyState
            message="网络连接失败，请检查网络设置"
            icon="📶"
            onRetry={() => NetInfo.fetch()}
          />
        </View>
      );
    }

    // 条件渲染以优化性能
    return (
      <>
        {headerComponent}
        {isInteractionComplete ? children : null}
        {footerComponent}
      </>
    );
  }, [
    isLoading,
    refreshing,
    isEmpty,
    emptyStateMessage,
    emptyStateIcon,
    onRefresh,
    isConnected,
    headerComponent,
    children,
    footerComponent,
    isInteractionComplete
  ]);

  // 渲染性能统计
  const renderPerformanceStats = useCallback(() => {
    if (!showPerformanceStats) return null;

    return (
      <View style={styles.performanceContainer}>
        <Text style={styles.performanceText}>
          {`渲染: ${renderTime}ms | FPS: ${fps || '?'}`}
        </Text>
      </View>
    );
  }, [renderTime, fps, showPerformanceStats]);

  // 根据配置选择是否使用ScrollView
  if (enableScrollView) {
    return (
      <SafeAreaView style={[styles.container]}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={['#e02f2f']}
                tintColor="#e02f2f"
              />
            ) : undefined
          }
        >
          {renderContent()}
        </ScrollView>
        {renderPerformanceStats()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container]}>
      <View style={[styles.container, contentContainerStyle]}>
        {renderContent()}
      </View>
      {renderPerformanceStats()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  scrollContent: {
    flexGrow: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  performanceContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 4,
    alignItems: 'center',
  },
  performanceText: {
    color: '#fff',
    fontSize: 10,
  },
});

export default OptimizedScreen; 