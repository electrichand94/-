import React, { useEffect, useState } from 'react';
import {
  Card, Typography, Row, Col, Statistic, DatePicker, Select,
  Table, Button, Space, Spin, Divider, Tabs, message
} from 'antd';
import {
  ArrowUpOutlined, ArrowDownOutlined, ReloadOutlined,
  LineChartOutlined, BarChartOutlined, PieChartOutlined,
  DollarOutlined, ShoppingOutlined, UserOutlined, TagOutlined
} from '@ant-design/icons';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import dayjs from 'dayjs';
import SalesService from '../../services/salesService';
import ReactEcharts from 'echarts-for-react';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { TabPane } = Tabs;

const SalesOverview: React.FC = () => {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'days'),
    dayjs()
  ]);
  const [salesData, setSalesData] = useState<any>(null);
  const [timeUnit, setTimeUnit] = useState<string>('day');

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '销售数据' },
      { title: '销售概览' },
    ]));

    // 加载销售数据
    loadSalesData();
  }, [dispatch]);

  // 加载销售数据
  const loadSalesData = async () => {
    try {
      setLoading(true);

      // 准备查询参数
      const params = {
        period: timeUnit,
        startDate: timeRange[0].format('YYYY-MM-DD'),
        endDate: timeRange[1].format('YYYY-MM-DD')
      };

      console.log('请求销售数据参数:', params);

      // 调用API获取销售概览数据
      const response = await SalesService.getSalesOverview(params);

      if (response && response.success && response.data) {
        console.log('成功获取销售数据');
        setSalesData(response.data);
      } else {
        message.error(response?.message || '加载销售数据失败');
      }
    } catch (error) {
      console.error('加载销售数据失败:', error);
      message.error('加载销售数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 使用模拟数据（当API失败时的备用方案）
  const useMockData = () => {
    console.log('使用模拟销售数据');

    // 生成最近30天的日期
    const dates = Array.from({ length: 30 }, (_, i) => {
      return dayjs().subtract(29 - i, 'day').format('YYYY-MM-DD');
    });

    // 生成销售数据
    const mockDailySales = dates.map(date => {
      return {
        date,
        salesAmount: Math.floor(Math.random() * 20000) + 5000,
        orderCount: Math.floor(Math.random() * 50) + 20,
        userCount: Math.floor(Math.random() * 30) + 10
      };
    });

    // 计算总计
    const totalSales = mockDailySales.reduce((sum, item) => sum + item.salesAmount, 0);
    const totalOrders = mockDailySales.reduce((sum, item) => sum + item.orderCount, 0);
    const totalUsers = mockDailySales.reduce((sum, item) => sum + item.userCount, 0);

    // 模拟热销商品
    const mockTopProducts = Array.from({ length: 5 }, (_, i) => ({
      id: `product-${i + 1}`,
      name: `热销商品 ${i + 1}`,
      salesCount: Math.floor(Math.random() * 500) + 100,
      salesAmount: Math.floor(Math.random() * 10000) + 1000,
      category: ['手机', '电脑', '服装', '食品', '家电'][Math.floor(Math.random() * 5)],
    }));

    // 模拟销售渠道数据
    const mockSalesChannels = [
      { channel: '应用商城', value: Math.floor(Math.random() * 50000) + 10000 },
      { channel: '官方网站', value: Math.floor(Math.random() * 40000) + 8000 },
      { channel: '微信小程序', value: Math.floor(Math.random() * 30000) + 15000 },
      { channel: '实体店', value: Math.floor(Math.random() * 20000) + 5000 },
      { channel: '第三方平台', value: Math.floor(Math.random() * 25000) + 7000 },
    ];

    const mockData = {
      dailySales: mockDailySales,
      summary: {
        totalSales,
        totalOrders,
        totalUsers,
        salesGrowth: 12.5,
        ordersGrowth: 8.7,
        usersGrowth: 5.2,
        averageOrderValue: Math.round(totalSales / totalOrders)
      },
      topProducts: mockTopProducts,
      salesChannels: mockSalesChannels
    };

    setSalesData(mockData);
    message.warning('使用模拟数据显示，实际API请求失败');
  };

  // 处理日期范围变化
  const handleDateRangeChange = (dates: any) => {
    if (dates && dates.length === 2) {
      setTimeRange([dates[0], dates[1]]);
      // 日期变化时重新加载数据
      setTimeout(() => loadSalesData(), 0);
    }
  };

  // 处理时间单位变化
  const handleTimeUnitChange = (value: string) => {
    setTimeUnit(value);
    // 时间单位变化时重新加载数据
    setTimeout(() => loadSalesData(), 0);
  };

  // 生成销售趋势图表配置
  const getSalesTrendOptions = () => {
    if (!salesData || !salesData.dailySales) return {};

    const dates = salesData.dailySales.map((item: any) => item.date);
    const salesAmounts = salesData.dailySales.map((item: any) => item.salesAmount);
    const orderCounts = salesData.dailySales.map((item: any) => item.orderCount);
    const userCounts = salesData.dailySales.map((item: any) => item.userCount);

    return {
      title: {
        text: '销售趋势分析',
        left: 'center',
        textStyle: {
          fontSize: 16
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          label: {
            backgroundColor: '#6a7985'
          }
        },
        formatter: function (params: any) {
          let result = `<div style="font-weight: bold; margin-bottom: 5px;">${params[0].name}</div>`;
          params.forEach((item: any) => {
            const color = item.color;
            const seriesName = item.seriesName;
            const value = item.seriesName === '销售额'
              ? `¥${item.value.toLocaleString()}`
              : item.value;

            result += `<div style="display: flex; justify-content: space-between; align-items: center; margin: 3px 0;">
              <span style="display:inline-block; width: 10px; height: 10px; border-radius: 5px; background-color: ${color}; margin-right: 5px;"></span>
              <span style="margin-right: 15px;">${seriesName}:</span>
              <span style="font-weight: bold;">${value}</span>
            </div>`;
          });
          return result;
        }
      },
      legend: {
        data: ['销售额', '订单数', '用户数'],
        bottom: 10
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: {
          lineStyle: {
            color: '#cccccc'
          }
        },
        axisLabel: {
          rotate: dates.length > 14 ? 45 : 0,
          interval: 'auto'
        }
      },
      yAxis: [
        {
          type: 'value',
          name: '销售额(元)',
          position: 'left',
          axisLine: {
            lineStyle: {
              color: '#5470c6'
            }
          },
          axisLabel: {
            formatter: '{value} 元'
          },
          splitLine: {
            lineStyle: {
              type: 'dashed'
            }
          }
        },
        {
          type: 'value',
          name: '数量',
          position: 'right',
          axisLine: {
            lineStyle: {
              color: '#91cc75'
            }
          },
          splitLine: {
            show: false
          }
        }
      ],
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100
        },
        {
          start: 0,
          end: 100
        }
      ],
      series: [
        {
          name: '销售额',
          type: 'line',
          smooth: true,
          data: salesAmounts,
          yAxisIndex: 0,
          itemStyle: {
            color: '#5470c6'
          },
          lineStyle: {
            width: 3
          },
          areaStyle: {
            opacity: 0.2
          },
          emphasis: {
            focus: 'series'
          },
        },
        {
          name: '订单数',
          type: 'bar',
          data: orderCounts,
          yAxisIndex: 1,
          itemStyle: {
            color: '#91cc75'
          },
          emphasis: {
            focus: 'series'
          },
        },
        {
          name: '用户数',
          type: 'line',
          data: userCounts,
          yAxisIndex: 1,
          itemStyle: {
            color: '#fac858'
          },
          lineStyle: {
            type: 'dashed',
            width: 2
          },
          emphasis: {
            focus: 'series'
          },
        }
      ]
    };
  };

  // 生成销售渠道图表配置
  const getSalesChannelOptions = () => {
    if (!salesData || !salesData.salesChannels) return {};

    const channelData = salesData.salesChannels.map((item: any) => ({
      name: item.channel,
      value: item.value
    }));

    const channelColors = [
      '#5470c6',
      '#91cc75',
      '#fac858',
      '#ee6666',
      '#73c0de'
    ];

    return {
      title: {
        text: '销售渠道分布',
        left: 'center',
        textStyle: {
          fontSize: 16
        }
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        data: salesData.salesChannels.map((item: any) => item.channel)
      },
      series: [
        {
          name: '销售额',
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {c} 元 ({d}%)'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          },
          labelLine: {
            show: true
          },
          data: channelData,
          color: channelColors
        }
      ]
    };
  };

  // 热销商品表格列
  const topProductColumns = [
    {
      title: '商品名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
    },
    {
      title: '销售量',
      dataIndex: 'salesCount',
      key: 'salesCount',
      sorter: (a: any, b: any) => a.salesCount - b.salesCount,
    },
    {
      title: '销售额',
      dataIndex: 'salesAmount',
      key: 'salesAmount',
      sorter: (a: any, b: any) => a.salesAmount - b.salesAmount,
      render: (value: number) => `¥${value.toLocaleString()}`
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={2}>销售概览</Title>
        <Space>
          <RangePicker
            value={timeRange}
            onChange={handleDateRangeChange}
            format="YYYY-MM-DD"
          />
          <Select value={timeUnit} onChange={handleTimeUnitChange} style={{ width: 120 }}>
            <Option value="day">按日</Option>
            <Option value="week">按周</Option>
            <Option value="month">按月</Option>
          </Select>
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            onClick={loadSalesData}
            loading={loading}
          >
            刷新
          </Button>
        </Space>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Spin size="large" />
        </div>
      ) : salesData ? (
        <>
          {/* 核心指标卡片 */}
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={6}>
              <Card>
                <Statistic
                  title="总销售额"
                  value={salesData.summary.totalSales}
                  precision={2}
                  valueStyle={{ color: '#3f8600' }}
                  prefix={<DollarOutlined />}
                  suffix="元"
                />
                <div style={{ marginTop: 10 }}>
                  {salesData.summary.salesGrowth >= 0 ? (
                    <Text type="success">
                      <ArrowUpOutlined /> {salesData.summary.salesGrowth.toFixed(2)}%
                    </Text>
                  ) : (
                    <Text type="danger">
                      <ArrowDownOutlined /> {Math.abs(salesData.summary.salesGrowth).toFixed(2)}%
                    </Text>
                  )}
                  <Text type="secondary"> 较上期</Text>
                </div>
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="订单总数"
                  value={salesData.summary.totalOrders}
                  valueStyle={{ color: '#1890ff' }}
                  prefix={<ShoppingOutlined />}
                  suffix="单"
                />
                <div style={{ marginTop: 10 }}>
                  {salesData.summary.ordersGrowth >= 0 ? (
                    <Text type="success">
                      <ArrowUpOutlined /> {salesData.summary.ordersGrowth.toFixed(2)}%
                    </Text>
                  ) : (
                    <Text type="danger">
                      <ArrowDownOutlined /> {Math.abs(salesData.summary.ordersGrowth).toFixed(2)}%
                    </Text>
                  )}
                  <Text type="secondary"> 较上期</Text>
                </div>
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="下单用户数"
                  value={salesData.summary.totalUsers}
                  valueStyle={{ color: '#722ed1' }}
                  prefix={<UserOutlined />}
                  suffix="人"
                />
                <div style={{ marginTop: 10 }}>
                  {salesData.summary.usersGrowth >= 0 ? (
                    <Text type="success">
                      <ArrowUpOutlined /> {salesData.summary.usersGrowth.toFixed(2)}%
                    </Text>
                  ) : (
                    <Text type="danger">
                      <ArrowDownOutlined /> {Math.abs(salesData.summary.usersGrowth).toFixed(2)}%
                    </Text>
                  )}
                  <Text type="secondary"> 较上期</Text>
                </div>
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="平均客单价"
                  value={salesData.summary.averageOrderValue}
                  precision={2}
                  valueStyle={{ color: '#cf1322' }}
                  prefix={<TagOutlined />}
                  suffix="元"
                />
                <div style={{ marginTop: 10 }}>
                  <Text type="secondary">客单价 = 总销售额 / 订单总数</Text>
                </div>
              </Card>
            </Col>
          </Row>

          <Tabs defaultActiveKey="1">
            <TabPane
              tab={<span><LineChartOutlined />销售趋势</span>}
              key="1"
            >
              <Card style={{ marginBottom: 16 }}>
                <div style={{ height: '500px', width: '100%' }}>
                  <ReactEcharts
                    option={getSalesTrendOptions()}
                    style={{ height: '100%', width: '100%' }}
                    opts={{ renderer: 'canvas' }}
                    notMerge={true}
                    lazyUpdate={true}
                  />
                </div>
              </Card>
            </TabPane>
            <TabPane
              tab={<span><BarChartOutlined />热销商品</span>}
              key="2"
            >
              <Card style={{ marginBottom: 16 }}>
                {salesData.topProducts && salesData.topProducts.length > 0 ? (
                  <Table
                    rowKey="id"
                    columns={topProductColumns}
                    dataSource={salesData.topProducts}
                    pagination={false}
                  />
                ) : (
                  <div style={{ textAlign: 'center', padding: '50px' }}>
                    <Text type="secondary">暂无热销商品数据</Text>
                  </div>
                )}
              </Card>
            </TabPane>
            <TabPane
              tab={<span><PieChartOutlined />销售渠道</span>}
              key="3"
            >
              <Card style={{ marginBottom: 16 }}>
                <div style={{ height: '500px', width: '100%' }}>
                  <ReactEcharts
                    option={getSalesChannelOptions()}
                    style={{ height: '100%', width: '100%' }}
                    opts={{ renderer: 'canvas' }}
                    notMerge={true}
                    lazyUpdate={true}
                  />
                </div>
              </Card>
            </TabPane>
          </Tabs>
        </>
      ) : (
        <Card>
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <Text type="secondary">暂无销售数据</Text>
          </div>
        </Card>
      )}
    </div>
  );
};

export default SalesOverview;
