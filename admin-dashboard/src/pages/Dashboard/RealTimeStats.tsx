import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Statistic,
  Table,
  Tag,
  Button,
  Space,
  Alert,
  List,
  Divider,
  Badge,
  Avatar,
  Skeleton,
  Progress,
  DatePicker,
  Select,
  Tooltip
} from 'antd';
import ReactEcharts from 'echarts-for-react';
import {
  EyeOutlined,
  UserOutlined,
  GlobalOutlined,
  ClockCircleOutlined,
  LoadingOutlined,
  DisconnectOutlined,
  MobileOutlined,
  ReloadOutlined,
  TabletOutlined,
  ShoppingCartOutlined,
  FileTextOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import { apiClient } from '../../utils/apiClient';
import { usePageTracking } from '../../hooks/usePageTracking';
import moment from 'moment';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

// SSE连接状态
type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

// 统计数据类型
interface StatsData {
  totalViews: number;
  activeUsers: number;
  byDevice: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  byPage: Record<string, number>;
  byHour: number[];
  recentEvents: {
    id?: string;
    timestamp: string;
    page: string;
    userId?: string;
    device?: string;
    deviceType?: string;
    recordedAt?: string;
  }[];
}

// 辅助函数：格式化页面名称
const formatPageName = (pageName: string): string => {
  if (!pageName) return '未知页面';

  // 检查是否为产品详情页
  if (pageName.startsWith('ProductDetail_')) {
    const productId = pageName.split('_')[1];

    // 如果产品ID存在且超过6位，显示完整ID但格式化为可读形式
    if (productId && productId.length > 6) {
      // 每4位数字添加一个空格，增加可读性
      return `产品详情 (${productId.match(/.{1,4}/g)?.join(' ') || productId})`;
    }
    return `产品详情 (${productId || '未知'})`;
  }

  // 常见页面名称映射
  const pageNameMap: Record<string, string> = {
    'Cart': '购物车页面',
    'Home': '首页',
    'ProductList': '产品列表',
    'Login': '登录页面',
    'Register': '注册页面',
    'Profile': '个人资料',
    'Order': '订单页面',
    'OrderDetail': '订单详情',
    'Checkout': '结账页面',
    'Payment': '支付页面',
    'Category': '分类页面',
    'Search': '搜索页面',
    'Favorites': '收藏页面'
  };

  return pageNameMap[pageName] || pageName;
};

// 获取页面图标
const getPageIcon = (pageName: string) => {
  if (pageName.startsWith('ProductDetail_')) {
    return <FileTextOutlined />;
  }

  const iconMap: Record<string, React.ReactNode> = {
    'Cart': <ShoppingCartOutlined />,
    'Home': <GlobalOutlined />,
    'ProductList': <FileTextOutlined />,
    'Login': <UserOutlined />,
    'Register': <UserOutlined />,
    'Profile': <UserOutlined />,
    'Order': <FileTextOutlined />,
    'Checkout': <ShoppingCartOutlined />,
    'Payment': <ShoppingCartOutlined />
  };

  return iconMap[pageName] || <FileTextOutlined />;
};

const RealTimeStats = () => {
  // 页面访问跟踪
  usePageTracking({ pageName: '实时访问统计' });

  // 状态定义
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const [timeRange, setTimeRange] = useState<[moment.Moment, moment.Moment] | null>(null);
  const [timeFilter, setTimeFilter] = useState<string>('today');

  // 尝试重连的计数器
  const reconnectCountRef = useRef(0);
  const maxReconnectAttempts = 5;

  // 关闭现有连接
  const closeEventSource = useCallback(() => {
    if (eventSourceRef.current) {
      console.log('关闭现有SSE连接');
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  // 连接到SSE流
  const connectToEventStream = useCallback(() => {
    setConnectionStatus('connecting');
    setLoading(true);
    setError(null);

    // 关闭现有连接
    closeEventSource();

    try {
      // 从localStorage获取token - 修正token键名为admin_token
      const token = localStorage.getItem('admin_token');
      console.log('Admin token:', token ? '存在' : '不存在');

      if (!token) {
        setError('未登录或登录已过期，请重新登录');
        setConnectionStatus('disconnected');
        setLoading(false);
        return;
      }

      // 构建URL参数
      let params = new URLSearchParams();
      params.append('token', token);
      // 添加随机字符串防止缓存
      params.append('_', Date.now().toString());

      // 添加时间筛选参数
      if (timeRange && timeRange[0] && timeRange[1]) {
        params.append('startDate', timeRange[0].format('YYYY-MM-DD'));
        params.append('endDate', timeRange[1].format('YYYY-MM-DD'));
      } else if (timeFilter) {
        params.append('timeFilter', timeFilter);
      }

      // 创建新的SSE连接 - 修正API路径为完整URL并添加token查询参数
      const sseUrl = `${apiClient.defaults.baseURL}/analytics/stats/stream?${params.toString()}`;
      console.log('SSE连接URL:', sseUrl);

      // 创建EventSource
      const eventSource = new EventSource(sseUrl);

      // 处理连接打开
      eventSource.onopen = () => {
        console.log('SSE连接已打开');
        setConnectionStatus('connected');
        setLoading(false);
        // 重置重连计数
        reconnectCountRef.current = 0;
      };

      // 处理消息
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('收到SSE数据:', data);

          // 更新心跳时间
          setLastHeartbeat(Date.now());

          // 处理keep-alive消息
          if (data.type === 'keep-alive') {
            console.log('收到心跳消息');
            return;
          }

          // 提取stats数据
          const statsData = data.data || data;

          // 转换为组件需要的格式
          const formattedStats: StatsData = {
            totalViews: statsData.total || statsData.totalViews || statsData.today || 0,
            activeUsers: statsData.activeUsers || 0,
            byDevice: statsData.byDevice || { desktop: 0, mobile: 0, tablet: 0 },
            byPage: statsData.byPage || {},
            byHour: statsData.byHour || Array(24).fill(0),
            // 确保recentEvents数据格式正确
            recentEvents: (statsData.recentPageViews || statsData.recentEvents || []).map((item: any) => ({
              page: item.page || '未知页面',
              timestamp: item.timestamp,
              device: item.device || item.deviceType || 'desktop',
              userId: item.userId
            }))
          };

          // 数据验证：确保关键数据不为空或无效
          const isValidData = (
            formattedStats.totalViews >= 0 &&
            formattedStats.activeUsers >= 0 &&
            formattedStats.byDevice &&
            formattedStats.byPage &&
            formattedStats.byHour &&
            Array.isArray(formattedStats.byHour) &&
            formattedStats.byHour.length === 24
          );

          if (isValidData) {
            // 立即更新状态，不等待下一次数据推送
            setStats(formattedStats);
          } else {
            console.warn('接收到无效数据，保持当前状态:', formattedStats);
          }
          setLoading(false);
        } catch (err) {
          console.error('解析SSE数据失败:', err);
          setError('解析实时数据失败');
        }
      };

      // 处理错误
      eventSource.onerror = (err) => {
        console.error('SSE连接错误:', err);
        closeEventSource();
        setConnectionStatus('disconnected');
        // 不要清除stats数据，保留最后接收到的数据
        // 只显示连接错误消息
        setError('与实时数据服务的连接已断开');
        setLoading(false);

        // 增加重连尝试次数
        reconnectCountRef.current += 1;

        // 如果还没达到最大重试次数，则进行重连
        if (reconnectCountRef.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(1.5, reconnectCountRef.current), 10000); // 加快指数退避，最大10秒
          console.log(`将在${delay / 1000}秒后尝试第${reconnectCountRef.current}次重连`);

          setTimeout(() => {
            console.log('自动尝试重新连接...');
            connectToEventStream();
          }, delay);
        } else {
          console.log('达到最大重连尝试次数，停止自动重连');
          setError(`连接失败，已尝试${maxReconnectAttempts}次重连。请手动刷新页面或点击"刷新连接"按钮。`);
        }
      };

      eventSourceRef.current = eventSource;
    } catch (err) {
      console.error('连接SSE失败:', err);
      setConnectionStatus('disconnected');
      setError('无法连接到实时数据服务');
      setLoading(false);
    }
  }, [closeEventSource, timeFilter, timeRange]);

  // 组件挂载时连接
  useEffect(() => {
    connectToEventStream();

    // 组件卸载时关闭连接
    return () => {
      closeEventSource();
    };
  }, [connectToEventStream, closeEventSource]);

  // 移除自动刷新连接的定时器，避免不必要的重连
  // 只在真正需要时才重连，依靠心跳检测来判断连接状态

  // 添加心跳检测
  const [lastHeartbeat, setLastHeartbeat] = useState<number>(Date.now());

  // 监听心跳超时
  useEffect(() => {
    const heartbeatCheck = setInterval(() => {
      // 如果超过60秒没有收到心跳，尝试重新连接
      if (connectionStatus === 'connected' && Date.now() - lastHeartbeat > 60000) {
        console.log('心跳超时，尝试重新连接...');
        handleReconnect();
      }
    }, 15000); // 每15秒检查一次心跳

    return () => {
      clearInterval(heartbeatCheck);
    };
  }, [connectionStatus, lastHeartbeat]);

  // 手动重连
  const handleReconnect = () => {
    // 重置重连计数
    reconnectCountRef.current = 0;
    connectToEventStream();
  };

  // 处理时间范围变化
  const handleTimeRangeChange = (value: any) => {
    if (value === 'custom') {
      return; // 自定义时间范围将通过RangePicker处理
    }

    setTimeFilter(value);
    setTimeRange(null); // 清除自定义时间范围
    reconnectCountRef.current = 0;
    connectToEventStream();
  };

  // 处理日期选择器变化
  const handleDateRangeChange = (dates: any) => {
    setTimeRange(dates);
    setTimeFilter('custom');
    reconnectCountRef.current = 0;
    connectToEventStream();
  };

  // 准备小时数据
  const getHourlyChartOption = () => {
    if (!stats) return {
      tooltip: {
        trigger: 'axis',
      },
      xAxis: {
        type: 'category',
        data: Array.from({ length: 24 }, (_, i) => `${i}:00`),
        axisLabel: {
          interval: 3
        }
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '访问次数',
          type: 'bar',
          data: Array(24).fill(0),
          itemStyle: {
            color: '#8884d8'
          }
        }
      ],
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      }
    };

    // 确保byHour数据为数组
    const hourData = Array.isArray(stats.byHour) ? stats.byHour : Array(24).fill(0);
    const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);

    return {
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 次访问',
        backgroundColor: 'rgba(50, 50, 50, 0.9)',
        borderRadius: 4,
        textStyle: {
          color: '#fff'
        }
      },
      xAxis: {
        type: 'category',
        data: hours,
        axisLabel: {
          interval: 3,
          color: '#666'
        },
        axisLine: {
          lineStyle: {
            color: '#ddd'
          }
        }
      },
      yAxis: {
        type: 'value',
        splitLine: {
          lineStyle: {
            type: 'dashed',
            color: '#eee'
          }
        },
        axisLabel: {
          color: '#666'
        }
      },
      series: [
        {
          name: '访问次数',
          type: 'bar',
          data: hourData,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [{
                offset: 0, color: '#4096ff' // 顶部颜色
              }, {
                offset: 1, color: '#1677ff' // 底部颜色
              }]
            },
            borderRadius: [3, 3, 0, 0]
          },
          emphasis: {
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [{
                  offset: 0, color: '#1677ff' // 顶部颜色
                }, {
                  offset: 1, color: '#0958d9' // 底部颜色
                }]
              }
            }
          },
          barWidth: '60%'
        }
      ],
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      }
    };
  };

  // 准备页面分布数据
  const getPagePieOption = () => {
    if (!stats) return {
      tooltip: {
        trigger: 'item',
      },
      series: [
        {
          name: '页面访问',
          type: 'pie',
          radius: ['40%', '70%'],
          data: [{ name: '无数据', value: 1 }],
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2,
            color: '#f0f0f0'
          },
          label: {
            show: true,
            formatter: '无数据'
          }
        }
      ]
    };

    // 确保byPage数据为对象
    const pageData = stats.byPage && typeof stats.byPage === 'object' ?
      Object.entries(stats.byPage)
        .map(([name, value]) => ({
          name: formatPageName(name),
          value,
          // 保存原始页面名称
          rawName: name
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6) :
      [{ name: '无数据', value: 1, rawName: '无数据' }];

    console.log('页面数据用于图表:', pageData);

    // 如果没有数据，显示占位符
    if (pageData.length === 0) {
      pageData.push({ name: '无数据', value: 1, rawName: '无数据' });
    }

    // 定义一组漂亮的颜色
    const colorPalette = [
      '#1677ff', '#52c41a', '#fa8c16', '#722ed1', '#eb2f96', '#13c2c2',
      '#2f54eb', '#52c41a', '#faad14', '#eb2f96', '#fadb14'
    ];

    return {
      tooltip: {
        trigger: 'item',
        formatter: function (params: any) {
          const percent = params.percent.toFixed(1);
          return `${params.name}<br />访问: ${params.value} (${percent}%)`;
        },
        backgroundColor: 'rgba(50, 50, 50, 0.9)',
        borderRadius: 4,
        textStyle: {
          color: '#fff'
        }
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center',
        type: 'scroll',
        textStyle: {
          color: '#666',
          fontSize: 12
        },
        formatter: function (name: string) {
          // 限制图例文本长度
          return name.length > 15 ? name.slice(0, 15) + '...' : name;
        }
      },
      series: [
        {
          name: '页面访问',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 1
          },
          label: {
            show: false
          },
          emphasis: {
            label: {
              show: true,
              formatter: '{b}: {c} ({d}%)',
              fontSize: 14,
              fontWeight: 'bold'
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.2)'
            }
          },
          labelLine: {
            show: false
          },
          data: pageData,
          color: colorPalette
        }
      ]
    };
  };

  // 渲染最近访问记录列表项
  const renderRecentEventItem = (item: any) => {
    // 安全地访问属性
    const page = formatPageName(item.page || '未知页面');
    const originalPage = item.page;
    const timestamp = item.timestamp ? new Date(item.timestamp).toLocaleString() : '未知时间';
    const userId = item.userId;
    // 修正设备类型字段名，后端返回的是device而不是deviceType
    const deviceType = item.device || item.deviceType || 'desktop';

    // 获取设备图标
    const getDeviceIcon = (device: string) => {
      switch (device) {
        case 'mobile':
          return <MobileOutlined style={{ color: '#722ed1' }} />;
        case 'tablet':
          return <TabletOutlined style={{ color: '#52c41a' }} />;
        case 'desktop':
        default:
          return <GlobalOutlined style={{ color: '#fa8c16' }} />;
      }
    };

    // 获取设备标签颜色
    const getDeviceTagColor = (device: string) => {
      switch (device) {
        case 'mobile':
          return 'purple';
        case 'tablet':
          return 'green';
        case 'desktop':
        default:
          return 'orange';
      }
    };

    // 获取页面图标
    const pageIcon = getPageIcon(originalPage);

    return (
      <List.Item style={{ padding: '8px 0' }}>
        <List.Item.Meta
          avatar={
            <Avatar
              icon={pageIcon}
              style={{
                backgroundColor: originalPage.startsWith('ProductDetail_') ? '#1677ff' :
                  originalPage === 'Cart' ? '#fa8c16' : '#52c41a'
              }}
            />
          }
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px' }}>
              <Tooltip title={originalPage}>
                <Text strong style={{ fontSize: '13px' }}>{page}</Text>
              </Tooltip>
              <Tag color={getDeviceTagColor(deviceType)} style={{ margin: 0 }}>
                {deviceType}
              </Tag>
            </div>
          }
          description={
            <div style={{ fontSize: '12px' }}>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                {new Date(item.timestamp).toLocaleTimeString()}
              </Text>
              {userId && (
                <Text type="secondary" style={{ marginLeft: 8, fontSize: '12px' }}>
                  • 用户 {userId}
                </Text>
              )}
            </div>
          }
        />
      </List.Item>
    );
  };

  // 准备页面访问数据表格
  const preparePageViewData = () => {
    if (!stats || !stats.byPage || typeof stats.byPage !== 'object') return [];

    return Object.entries(stats.byPage)
      .map(([page, count], index) => ({
        key: index,
        rank: index + 1,
        name: page,
        displayName: formatPageName(page),
        value: count,
      }))
      .sort((a, b) => b.value - a.value);
  };

  // 渲染连接状态标签
  const renderConnectionStatus = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Tag color="success" icon={<ClockCircleOutlined />}>实时连接中</Tag>;
      case 'connecting':
        return <Tag color="processing" icon={<LoadingOutlined />}>正在连接...</Tag>;
      case 'disconnected':
        return <Tag color="error" icon={<DisconnectOutlined />}>已断开</Tag>;
      default:
        return null;
    }
  };

  return (
    <div className="realtime-stats-container">
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <Title level={4} style={{ margin: 0 }}>实时页面访问统计</Title>
          <Space wrap>
            <Select
              defaultValue="today"
              style={{ width: 120 }}
              onChange={handleTimeRangeChange}
              options={[
                { value: 'today', label: '今天' },
                { value: 'yesterday', label: '昨天' },
                { value: 'last7days', label: '过去7天' },
                { value: 'last30days', label: '过去30天' },
                { value: 'custom', label: '自定义' },
              ]}
            />
            {timeFilter === 'custom' && (
              <RangePicker onChange={handleDateRangeChange} />
            )}
            {renderConnectionStatus()}
            <Button
              icon={<ReloadOutlined />}
              onClick={handleReconnect}
              loading={loading}
              type="primary"
            >
              刷新连接
            </Button>
          </Space>
        </div>

        {error && (
          <Alert
            message="连接错误"
            description={error}
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        {loading && !stats ? (
          <div style={{ padding: '20px 0' }}>
            <Skeleton active />
          </div>
        ) : (
          <>
            {/* 统计卡片 */}
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={8} md={6}>
                <Card size="small" bordered hoverable className="stat-card">
                  <Statistic
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>总浏览量</span>
                        <Tooltip title="当前选择时间段内的总页面浏览量">
                          <InfoCircleOutlined style={{ color: '#999', cursor: 'help' }} />
                        </Tooltip>
                      </div>
                    }
                    value={stats?.totalViews || 0}
                    prefix={<EyeOutlined style={{ color: '#3f8600' }} />}
                    valueStyle={{ color: '#3f8600' }}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Progress
                      percent={100}
                      showInfo={false}
                      strokeColor="#3f8600"
                      trailColor="#e6f7e6"
                      size="small"
                    />
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={8} md={6}>
                <Card size="small" bordered hoverable className="stat-card">
                  <Statistic
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>活跃用户</span>
                        <Tooltip title="当前在线的活跃用户数量">
                          <InfoCircleOutlined style={{ color: '#999', cursor: 'help' }} />
                        </Tooltip>
                      </div>
                    }
                    value={stats?.activeUsers || 0}
                    prefix={<UserOutlined style={{ color: '#1890ff' }} />}
                    valueStyle={{ color: '#1890ff' }}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Progress
                      percent={stats?.totalViews ? Math.min(100, Math.round((stats.activeUsers / stats.totalViews) * 100)) : 0}
                      showInfo={false}
                      strokeColor="#1890ff"
                      trailColor="#e6f7ff"
                      size="small"
                    />
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={8} md={6}>
                <Card size="small" bordered hoverable className="stat-card">
                  <Statistic
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>移动端访问</span>
                        <Tooltip title="来自手机端的访问量">
                          <InfoCircleOutlined style={{ color: '#999', cursor: 'help' }} />
                        </Tooltip>
                      </div>
                    }
                    value={stats?.byDevice.mobile || 0}
                    prefix={<MobileOutlined style={{ color: '#722ed1' }} />}
                    valueStyle={{ color: '#722ed1' }}
                    suffix={stats?.totalViews ? `(${Math.round((stats.byDevice.mobile / stats.totalViews) * 100)}%)` : ''}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Progress
                      percent={stats?.totalViews ? Math.round((stats.byDevice.mobile / stats.totalViews) * 100) : 0}
                      showInfo={false}
                      strokeColor="#722ed1"
                      trailColor="#f9f0ff"
                      size="small"
                    />
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={8} md={6}>
                <Card size="small" bordered hoverable className="stat-card">
                  <Statistic
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>桌面端访问</span>
                        <Tooltip title="来自桌面端的访问量">
                          <InfoCircleOutlined style={{ color: '#999', cursor: 'help' }} />
                        </Tooltip>
                      </div>
                    }
                    value={stats?.byDevice.desktop || 0}
                    prefix={<GlobalOutlined style={{ color: '#fa8c16' }} />}
                    valueStyle={{ color: '#fa8c16' }}
                    suffix={stats?.totalViews ? `(${Math.round((stats.byDevice.desktop / stats.totalViews) * 100)}%)` : ''}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Progress
                      percent={stats?.totalViews ? Math.round((stats.byDevice.desktop / stats.totalViews) * 100) : 0}
                      showInfo={false}
                      strokeColor="#fa8c16"
                      trailColor="#fff7e6"
                      size="small"
                    />
                  </div>
                </Card>
              </Col>
            </Row>

            {/* 图表区域 */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
              {/* 按小时访问量图表 */}
              <Col xs={24} lg={12}>
                <Card
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ClockCircleOutlined />
                      <span>小时访问量分布</span>
                    </div>
                  }
                  bordered
                  hoverable
                >
                  <ReactEcharts
                    option={getHourlyChartOption()}
                    style={{ height: 300 }}
                    notMerge={true}
                    lazyUpdate={true}
                    opts={{ renderer: 'canvas' }}
                  />
                </Card>
              </Col>

              {/* 按页面访问量饼图 */}
              <Col xs={24} lg={12}>
                <Card
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileTextOutlined />
                      <span>页面访问分布</span>
                    </div>
                  }
                  bordered
                  hoverable
                >
                  <ReactEcharts
                    option={getPagePieOption()}
                    style={{ height: 300 }}
                    notMerge={true}
                    lazyUpdate={true}
                    opts={{ renderer: 'canvas' }}
                  />
                </Card>
              </Col>
            </Row>

            {/* 按页面访问量列表 */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
              <Col xs={24} md={12}>
                <Card
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <EyeOutlined />
                      <span>页面访问排行</span>
                    </div>
                  }
                  bordered
                  hoverable
                  extra={<Tooltip title="点击表头可排序"><InfoCircleOutlined style={{ color: '#999' }} /></Tooltip>}
                >
                  <Table
                    dataSource={preparePageViewData()}
                    columns={[
                      {
                        title: '排名',
                        dataIndex: 'rank',
                        key: 'rank',
                        width: 60,
                        render: (rank) => (
                          <Badge
                            count={rank}
                            style={{
                              backgroundColor: rank <= 3 ?
                                ['#f56a00', '#7cb305', '#1677ff'][rank - 1] : '#999'
                            }}
                          />
                        )
                      },
                      {
                        title: '页面',
                        dataIndex: 'displayName',
                        key: 'displayName',
                        render: (text, record: any) => (
                          <Tooltip title={record.name}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {getPageIcon(record.name)}
                              <span>{text}</span>
                            </div>
                          </Tooltip>
                        )
                      },
                      {
                        title: '访问量',
                        dataIndex: 'value',
                        key: 'value',
                        sorter: (a, b) => a.value - b.value,
                        defaultSortOrder: 'descend',
                        render: (value, record: any) => (
                          <div>
                            <div style={{ fontWeight: 'bold' }}>{value}</div>
                            {stats?.totalViews && (
                              <Progress
                                percent={Math.round((value / stats.totalViews) * 100)}
                                size="small"
                                showInfo={false}
                              />
                            )}
                          </div>
                        )
                      },
                    ]}
                    pagination={{ pageSize: 5, size: 'small' }}
                    size="small"
                    locale={{ emptyText: '暂无数据' }}
                  />
                </Card>
              </Col>

              {/* 最近访问记录 */}
              <Col xs={24} md={12}>
                <Card
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ClockCircleOutlined />
                      <span>最近页面访问</span>
                    </div>
                  }
                  bordered
                  hoverable
                  extra={
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      显示最近5条记录
                    </Text>
                  }
                >
                  <List
                    itemLayout="horizontal"
                    dataSource={(stats?.recentEvents || []).slice(0, 5)}
                    renderItem={renderRecentEventItem}
                    locale={{ emptyText: '暂无访问记录' }}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Card>

      {/* 添加一些自定义样式 */}
      <style jsx>{`
        .stat-card {
          transition: all 0.3s ease;
        }
        
        .stat-card:hover {
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          transform: translateY(-2px);
        }
      `}</style>
    </div>
  );
};

export default RealTimeStats; 