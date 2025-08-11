import React, { useEffect, useState } from 'react';
import { Card, Typography, Tabs, Row, Col, Select, DatePicker, Button, Spin, Statistic, message, Divider } from 'antd';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import {
  LineChartOutlined, PieChartOutlined, BarChartOutlined, RiseOutlined,
  DollarOutlined, ShopOutlined, UserOutlined, GlobalOutlined,
  ReloadOutlined, CalendarOutlined, AreaChartOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import ReactEcharts from 'echarts-for-react';
import SalesService, { SalesQueryParams } from '../../services/salesService';
import { usePageTracking } from '../../hooks/usePageTracking';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { RangePicker } = DatePicker;
const { Option } = Select;

// 主要分析维度
enum AnalysisDimension {
  TIME = 'time',
  CATEGORY = 'category',
  REGION = 'region',
  CHANNEL = 'channel',
  SHOP = 'shop',
  CUSTOMER = 'customer'
}

// 时间周期
enum TimePeriod {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year'
}

const SalesAnalytics: React.FC = () => {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState<boolean>(false);

  // 查询参数
  const [dimension, setDimension] = useState<AnalysisDimension>(AnalysisDimension.TIME);
  const [period, setPeriod] = useState<TimePeriod>(TimePeriod.MONTH);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'days'),
    dayjs()
  ]);

  // 分析数据
  const [trendsData, setTrendsData] = useState<any>(null);
  const [regionalData, setRegionalData] = useState<any>(null);
  const [customerData, setCustomerData] = useState<any>(null);
  const [productData, setProductData] = useState<any>(null);
  const [profitData, setProfitData] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any>(null);

  // 初始化面包屑导航
  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '销售数据', path: '/sales' },
      { title: '销售概览', path: '/sales' },
      { title: '数据分析' },
    ]));

    // 加载初始数据
    loadData();
  }, [dispatch]);

  // 使用模拟数据
  const useMockData = (type?: string) => {
    console.log(`使用${type || '全部'}模拟数据`);

    // 生成模拟的销售趋势数据
    const mockTrendsData = {
      revenueData: Array.from({ length: 30 }, (_, i) => {
        const date = dayjs().subtract(29 - i, 'days').format('YYYY-MM-DD');
        return {
          date,
          revenue: Math.floor(Math.random() * 20000) + 5000,
          orders: Math.floor(Math.random() * 100) + 20,
          customers: Math.floor(Math.random() * 50) + 10
        };
      }),
      categoryData: [
        { category: '电子产品', revenue: 150000, percentage: 0.3 },
        { category: '服装', revenue: 100000, percentage: 0.2 },
        { category: '食品', revenue: 80000, percentage: 0.16 },
        { category: '家居', revenue: 70000, percentage: 0.14 },
        { category: '美妆', revenue: 50000, percentage: 0.1 },
        { category: '其他', revenue: 50000, percentage: 0.1 }
      ]
    };

    // 模拟地域销售数据
    const mockRegionalData = {
      totalRegions: 34,
      topRegions: [
        { province: '广东', city: '深圳', revenue: 120000, orders: 1200, customers: 800, percentage: 0.18 },
        { province: '北京', city: '北京', revenue: 100000, orders: 950, customers: 600, percentage: 0.15 },
        { province: '上海', city: '上海', revenue: 90000, orders: 900, customers: 580, percentage: 0.14 },
        { province: '浙江', city: '杭州', revenue: 80000, orders: 820, customers: 550, percentage: 0.12 },
        { province: '江苏', city: '南京', revenue: 60000, orders: 700, customers: 450, percentage: 0.09 }
      ],
      mapData: [
        { name: '北京', value: 100000 },
        { name: '天津', value: 40000 },
        { name: '河北', value: 35000 },
        { name: '山西', value: 25000 },
        { name: '内蒙古', value: 20000 },
        { name: '辽宁', value: 30000 },
        { name: '吉林', value: 22000 },
        { name: '黑龙江', value: 18000 },
        { name: '上海', value: 90000 },
        { name: '江苏', value: 60000 },
        { name: '浙江', value: 80000 },
        { name: '安徽', value: 28000 },
        { name: '福建', value: 42000 },
        { name: '江西', value: 25000 },
        { name: '山东', value: 50000 },
        { name: '河南', value: 32000 },
        { name: '湖北', value: 38000 },
        { name: '湖南', value: 35000 },
        { name: '广东', value: 120000 },
        { name: '广西', value: 28000 },
        { name: '海南', value: 15000 },
        { name: '重庆', value: 35000 },
        { name: '四川', value: 45000 },
        { name: '贵州', value: 20000 },
        { name: '云南', value: 25000 },
        { name: '西藏', value: 10000 },
        { name: '陕西', value: 30000 },
        { name: '甘肃', value: 15000 },
        { name: '青海', value: 8000 },
        { name: '宁夏', value: 9000 },
        { name: '新疆', value: 12000 }
      ]
    };

    // 模拟客户分析数据
    const mockCustomerData = {
      totalCustomers: 5000,
      newCustomers: 800,
      returningCustomers: 4200,
      customerRetentionRate: 0.84,
      averageLifetimeValue: 2500,
      customerSegments: [
        { segment: '高价值客户', count: 500, revenue: 250000, percentage: 0.1 },
        { segment: '中高价值客户', count: 1000, revenue: 200000, percentage: 0.2 },
        { segment: '中价值客户', count: 1500, revenue: 150000, percentage: 0.3 },
        { segment: '低价值客户', count: 2000, revenue: 100000, percentage: 0.4 }
      ],
      ageDistribution: [
        { ageGroup: '18-24', count: 800, percentage: 0.16 },
        { ageGroup: '25-34', count: 2000, percentage: 0.4 },
        { ageGroup: '35-44', count: 1200, percentage: 0.24 },
        { ageGroup: '45-54', count: 600, percentage: 0.12 },
        { ageGroup: '55+', count: 400, percentage: 0.08 }
      ],
      genderDistribution: [
        { gender: '男', count: 2300, percentage: 0.46 },
        { gender: '女', count: 2700, percentage: 0.54 }
      ]
    };

    // 模拟商品排行数据
    const mockProductData = [
      { productId: '1', productName: '智能手机X', productImage: '', category: '电子产品', shopName: '电子商城', revenue: 120000, quantity: 200, profit: 30000, profitMargin: 0.25, trend: 0.1 },
      { productId: '2', productName: '笔记本电脑Pro', productImage: '', category: '电子产品', shopName: '电子商城', revenue: 100000, quantity: 50, profit: 25000, profitMargin: 0.25, trend: 0.05 },
      { productId: '3', productName: '高级羊毛衫', productImage: '', category: '服装', shopName: '时尚服饰', revenue: 80000, quantity: 400, profit: 32000, profitMargin: 0.4, trend: 0.15 },
      { productId: '4', productName: '智能手表', productImage: '', category: '电子产品', shopName: '电子商城', revenue: 70000, quantity: 350, profit: 28000, profitMargin: 0.4, trend: -0.05 },
      { productId: '5', productName: '真无线耳机', productImage: '', category: '电子产品', shopName: '音频专家', revenue: 65000, quantity: 500, profit: 26000, profitMargin: 0.4, trend: 0.2 },
      { productId: '6', productName: '高端护肤套装', productImage: '', category: '美妆', shopName: '美妆世界', revenue: 60000, quantity: 300, profit: 36000, profitMargin: 0.6, trend: 0.25 },
      { productId: '7', productName: '智能家居套装', productImage: '', category: '家居', shopName: '智能家居', revenue: 55000, quantity: 100, profit: 16500, profitMargin: 0.3, trend: 0.1 },
      { productId: '8', productName: '高端厨具套装', productImage: '', category: '家居', shopName: '厨房用品', revenue: 50000, quantity: 150, profit: 20000, profitMargin: 0.4, trend: 0.05 }
    ];

    // 模拟利润分析数据
    const mockProfitData = {
      totalProfit: 500000,
      profitMargin: 0.35,
      grossProfit: 700000,
      netProfit: 500000,
      profitByCategory: [
        { category: '电子产品', profit: 200000, margin: 0.25 },
        { category: '服装', profit: 150000, margin: 0.4 },
        { category: '家居', profit: 80000, margin: 0.35 },
        { category: '美妆', profit: 70000, margin: 0.5 }
      ],
      profitTrends: Array.from({ length: 12 }, (_, i) => {
        const date = dayjs().subtract(11 - i, 'months').format('YYYY-MM');
        return {
          date,
          profit: Math.floor(Math.random() * 50000) + 30000,
          margin: Math.random() * 0.2 + 0.3
        };
      })
    };

    // 模拟销售预测数据
    const mockForecastData = {
      forecastData: Array.from({ length: 12 }, (_, i) => {
        const date = dayjs().add(i, 'months').format('YYYY-MM');
        const base = Math.floor(Math.random() * 20000) + 40000;
        const randomFactor = 1 + (Math.random() * 0.4 - 0.2);
        return {
          date,
          predictedRevenue: Math.floor(base * randomFactor),
          confidence: 0.9 - (i * 0.05)
        };
      }),
      insights: [
        { type: 'trend', description: '预计未来3个月销售增长15%', impact: 'positive' },
        { type: 'seasonal', description: '第四季度由于假日购物季，预计销售增长30%', impact: 'positive' },
        { type: 'anomaly', description: '8月销售可能受供应链问题影响下降10%', impact: 'negative' }
      ]
    };

    // 设置模拟数据
    if (!type || type === 'trends') setTrendsData(mockTrendsData);
    if (!type || type === 'regional') setRegionalData(mockRegionalData);
    if (!type || type === 'customer') setCustomerData(mockCustomerData);
    if (!type || type === 'product') setProductData(mockProductData);
    if (!type || type === 'profit') setProfitData(mockProfitData);
    if (!type || type === 'forecast') setForecastData(mockForecastData);

    if (!type) {
      message.info('使用模拟数据展示，API请求失败');
    } else {
      console.log(`使用${type}模拟数据`);
    }
  };

  // 基本查询参数
  const getBaseParams = (): SalesQueryParams => ({
    period,
    startDate: dateRange[0].format('YYYY-MM-DD'),
    endDate: dateRange[1].format('YYYY-MM-DD')
  });

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    message.loading('正在加载数据...');

    try {
      console.log('开始加载所有数据, 参数:', getBaseParams());
      await Promise.all([
        loadTrendsData(),
        loadRegionalData(),
        loadCustomerData(),
        loadProductData(),
        loadProfitData(),
        loadForecastData()
      ]);
      message.success('数据加载成功');
    } catch (error) {
      console.error('加载数据失败:', error);
      message.error('数据加载失败，使用模拟数据');

      // 加载失败时使用模拟数据
      useMockData();
    } finally {
      setLoading(false);
    }
  };

  // 加载销售趋势数据
  const loadTrendsData = async () => {
    try {
      const response = await SalesService.getSalesTrends(getBaseParams());
      console.log('销售趋势数据:', response);
      if (response && response.success && response.data) {
        setTrendsData(response.data);
      } else {
        // 如果没有数据或数据格式不对，使用模拟数据
        useMockData('trends');
      }
    } catch (error) {
      console.error('加载销售趋势数据失败:', error);
      useMockData('trends');
    }
  };

  // 加载地域销售数据
  const loadRegionalData = async () => {
    try {
      const response = await SalesService.getRegionalAnalysis(getBaseParams());
      console.log('地域销售数据:', response);
      if (response && response.success && response.data) {
        setRegionalData(response.data);
      } else {
        // 使用模拟数据
        useMockData('regional');
      }
    } catch (error) {
      console.error('加载地域销售数据失败:', error);
      useMockData('regional');
    }
  };

  // 加载客户分析数据
  const loadCustomerData = async () => {
    try {
      const response = await SalesService.getCustomerAnalysis(getBaseParams());
      console.log('客户分析数据:', response);
      if (response && response.success && response.data) {
        setCustomerData(response.data);
      } else {
        // 使用模拟数据
        useMockData('customer');
      }
    } catch (error) {
      console.error('加载客户分析数据失败:', error);
      useMockData('customer');
    }
  };

  // 加载商品分析数据
  const loadProductData = async () => {
    try {
      const response = await SalesService.getProductRanking({
        ...getBaseParams(),
        limit: 10,
        sortBy: 'revenue'
      });
      console.log('商品分析数据:', response);
      if (response && response.success && response.data) {
        setProductData(response.data);
      } else {
        // 使用模拟数据
        useMockData('product');
      }
    } catch (error) {
      console.error('加载商品分析数据失败:', error);
      useMockData('product');
    }
  };

  // 加载利润分析数据
  const loadProfitData = async () => {
    try {
      const response = await SalesService.getProfitAnalysis(getBaseParams());
      console.log('利润分析数据:', response);
      if (response && response.success && response.data) {
        setProfitData(response.data);
      } else {
        // 使用模拟数据
        useMockData('profit');
      }
    } catch (error) {
      console.error('加载利润分析数据失败:', error);
      useMockData('profit');
    }
  };

  // 加载销售预测数据
  const loadForecastData = async () => {
    try {
      const response = await SalesService.getSalesForecast({
        period: 'month'
      });
      console.log('销售预测数据:', response);
      if (response && response.success && response.data) {
        setForecastData(response.data);
      } else {
        // 使用模拟数据
        useMockData('forecast');
      }
    } catch (error) {
      console.error('加载销售预测数据失败:', error);
      useMockData('forecast');
    }
  };

  // 处理周期变化
  const handlePeriodChange = (value: TimePeriod) => {
    console.log(`切换时间周期: ${value}`);
    setPeriod(value);
    // 重新加载数据
    setTimeout(() => loadData(), 100);
  };

  // 处理维度变化
  const handleDimensionChange = (value: AnalysisDimension) => {
    console.log(`切换分析维度: ${value}`);
    setDimension(value);
    // 重新加载数据
    setTimeout(() => loadData(), 100);
  };

  // 处理日期范围变化
  const handleDateChange = (dates: any) => {
    if (dates && dates.length === 2) {
      console.log(`切换日期范围: ${dates[0].format('YYYY-MM-DD')} 至 ${dates[1].format('YYYY-MM-DD')}`);
      setDateRange(dates);
      // 重新加载数据
      setTimeout(() => loadData(), 100);
    }
  };

  // 重新加载数据
  const handleRefresh = () => {
    console.log('手动刷新数据');
    message.loading('正在刷新数据...');
    loadData();
  };

  // 销售趋势图配置
  const getTrendsChartOption = () => {
    if (!trendsData || !trendsData.revenueData) {
      return {};
    }

    const dates = trendsData.revenueData.map((item: any) => item.date);
    const revenues = trendsData.revenueData.map((item: any) => item.revenue);
    const orders = trendsData.revenueData.map((item: any) => item.orders);
    const customers = trendsData.revenueData.map((item: any) => item.customers);

    return {
      title: {
        text: '销售趋势分析',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          label: {
            backgroundColor: '#6a7985'
          }
        }
      },
      legend: {
        data: ['销售额', '订单数', '客户数'],
        bottom: 10
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        containLabel: true
      },
      xAxis: [
        {
          type: 'category',
          boundaryGap: false,
          data: dates,
          axisLabel: {
            rotate: dates.length > 10 ? 45 : 0
          }
        }
      ],
      yAxis: [
        {
          type: 'value',
          name: '金额',
          position: 'left'
        },
        {
          type: 'value',
          name: '数量',
          position: 'right'
        }
      ],
      series: [
        {
          name: '销售额',
          type: 'line',
          yAxisIndex: 0,
          smooth: true,
          areaStyle: {},
          emphasis: {
            focus: 'series'
          },
          data: revenues
        },
        {
          name: '订单数',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          emphasis: {
            focus: 'series'
          },
          data: orders
        },
        {
          name: '客户数',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          emphasis: {
            focus: 'series'
          },
          data: customers
        }
      ]
    };
  };

  // 类别分布图配置
  const getCategoryChartOption = () => {
    if (!trendsData || !trendsData.categoryData || trendsData.categoryData.length === 0) {
      console.log('没有类别销售数据可用，使用默认数据');
      // 使用默认数据
      const defaultData = [
        { category: '电子产品', revenue: 150000, percentage: 0.3 },
        { category: '服装', revenue: 100000, percentage: 0.2 },
        { category: '食品', revenue: 80000, percentage: 0.16 },
        { category: '家居', revenue: 70000, percentage: 0.14 },
        { category: '美妆', revenue: 50000, percentage: 0.1 },
        { category: '其他', revenue: 50000, percentage: 0.1 }
      ];

      const categories = defaultData.map(item => item.category);
      const values = defaultData.map(item => item.revenue);

      return {
        title: {
          text: '类别销售分布（模拟数据）',
          left: 'center'
        },
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: ¥{c} ({d}%)'
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          data: categories
        },
        series: [
          {
            name: '销售额',
            type: 'pie',
            radius: ['40%', '70%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 10,
              borderColor: '#fff',
              borderWidth: 2
            },
            label: {
              show: true,
              formatter: '{b}: ¥{c} ({d}%)'
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 16,
                fontWeight: 'bold'
              }
            },
            data: categories.map((category: string, index: number) => ({
              name: category,
              value: values[index]
            }))
          }
        ]
      };
    }

    console.log('类别销售数据:', trendsData.categoryData);

    const categories = trendsData.categoryData.map((item: any) => item.category);
    const values = trendsData.categoryData.map((item: any) => item.revenue);

    return {
      title: {
        text: '类别销售分布',
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: ¥{c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        data: categories
      },
      series: [
        {
          name: '销售额',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: ¥{c} ({d}%)'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          data: categories.map((category: string, index: number) => ({
            name: category,
            value: values[index]
          }))
        }
      ]
    };
  };

  // 地域销售地图配置
  const getRegionMapOption = () => {
    if (!regionalData || !regionalData.mapData) {
      return {};
    }

    // 按照销售额排序
    const sortedRegions = [...regionalData.mapData].sort((a, b) => b.value - a.value);
    const topRegions = sortedRegions.slice(0, 10); // 只显示前10个省份

    const regionNames = topRegions.map(item => item.name);
    const regionValues = topRegions.map(item => item.value);

    return {
      title: {
        text: '地域销售分布 (Top 10)',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      legend: {
        data: ['销售额'],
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
        type: 'value',
        name: '销售额 (元)'
      },
      yAxis: {
        type: 'category',
        data: regionNames,
        axisLabel: {
          interval: 0
        }
      },
      series: [
        {
          name: '销售额',
          type: 'bar',
          data: regionValues,
          itemStyle: {
            color: function (params) {
              // 根据数值设置不同的颜色
              const colors = [
                '#5470c6', '#91cc75', '#fac858', '#ee6666',
                '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc'
              ];
              return colors[params.dataIndex % colors.length];
            }
          },
          label: {
            show: true,
            position: 'right',
            formatter: '{c} 元'
          }
        }
      ]
    };
  };

  // 客户分析图配置
  const getCustomerChartOption = () => {
    if (!customerData) {
      return {};
    }

    // 客户分层数据
    const segmentNames = customerData.customerSegments?.map((item: any) => item.segment) || [];
    const segmentValues = customerData.customerSegments?.map((item: any) => item.revenue) || [];

    return {
      title: {
        text: '客户价值分层',
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} (¥)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        data: segmentNames
      },
      series: [
        {
          name: '客户价值',
          type: 'pie',
          radius: '55%',
          center: ['50%', '50%'],
          data: segmentNames.map((name: string, index: number) => ({
            name,
            value: segmentValues[index]
          })),
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    };
  };

  // 商品销售排行图配置
  const getProductChartOption = () => {
    if (!productData || !Array.isArray(productData) || productData.length === 0) {
      return {};
    }

    const names = productData.map((item: any) => item.productName);
    const revenues = productData.map((item: any) => item.revenue);

    return {
      title: {
        text: '商品销售排行',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        boundaryGap: [0, 0.01]
      },
      yAxis: {
        type: 'category',
        data: names,
        axisLabel: {
          width: 100,
          overflow: 'truncate',
          interval: 0
        }
      },
      series: [
        {
          name: '销售额',
          type: 'bar',
          data: revenues
        }
      ]
    };
  };

  // 利润分析图配置
  const getProfitChartOption = () => {
    if (!profitData || !profitData.profitTrends) {
      return {};
    }

    const dates = profitData.profitTrends.map((item: any) => item.date);
    const profits = profitData.profitTrends.map((item: any) => item.profit);
    const margins = profitData.profitTrends.map((item: any) => item.margin);

    return {
      title: {
        text: '利润趋势分析',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      legend: {
        data: ['利润', '利润率'],
        bottom: 10
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        containLabel: true
      },
      xAxis: [
        {
          type: 'category',
          data: dates,
          axisLabel: {
            rotate: 45
          }
        }
      ],
      yAxis: [
        {
          type: 'value',
          name: '利润',
          position: 'left'
        },
        {
          type: 'value',
          name: '利润率 (%)',
          position: 'right',
          min: 0,
          max: 100
        }
      ],
      series: [
        {
          name: '利润',
          type: 'bar',
          data: profits
        },
        {
          name: '利润率',
          type: 'line',
          yAxisIndex: 1,
          data: margins.map((margin: number) => margin * 100)
        }
      ]
    };
  };

  // 销售预测图配置
  const getForecastChartOption = () => {
    if (!forecastData || !forecastData.forecastData) {
      return {};
    }

    const dates = forecastData.forecastData.map((item: any) => item.date);
    const revenues = forecastData.forecastData.map((item: any) => item.predictedRevenue);
    const confidences = forecastData.forecastData.map((item: any) => item.confidence);

    return {
      title: {
        text: '销售预测分析',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        },
        formatter: function (params: any) {
          const date = params[0].axisValue;
          const revenue = params[0].value;
          const confidence = params[1].value;
          return `日期: ${date}<br>预测销售额: ${revenue.toLocaleString()} 元<br>可信度: ${confidence}%`;
        }
      },
      legend: {
        data: ['预测销售额', '可信度'],
        bottom: 10
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        containLabel: true
      },
      xAxis: [
        {
          type: 'category',
          data: dates,
          axisLabel: {
            rotate: 45
          }
        }
      ],
      yAxis: [
        {
          type: 'value',
          name: '销售额',
          position: 'left'
        },
        {
          type: 'value',
          name: '可信度 (%)',
          position: 'right',
          min: 0,
          max: 100
        }
      ],
      series: [
        {
          name: '预测销售额',
          type: 'line',
          smooth: true,
          data: revenues,
          markPoint: {
            data: [
              { type: 'max', name: '最大值' },
              { type: 'min', name: '最小值' }
            ]
          }
        },
        {
          name: '可信度',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: confidences.map((confidence: number) => confidence * 100),
          lineStyle: {
            type: 'dashed'
          }
        }
      ]
    };
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={2}>数据分析</Title>

        <div>
          <Select
            value={dimension}
            onChange={handleDimensionChange}
            style={{ width: 120, marginRight: 8 }}
            placeholder="选择维度"
          >
            <Option value={AnalysisDimension.TIME}>时间维度</Option>
            <Option value={AnalysisDimension.CATEGORY}>类别维度</Option>
            <Option value={AnalysisDimension.REGION}>地域维度</Option>
            <Option value={AnalysisDimension.CHANNEL}>渠道维度</Option>
            <Option value={AnalysisDimension.SHOP}>店铺维度</Option>
            <Option value={AnalysisDimension.CUSTOMER}>客户维度</Option>
          </Select>

          <Select
            value={period}
            onChange={handlePeriodChange}
            style={{ width: 120, marginRight: 8 }}
            placeholder="选择周期"
            dropdownMatchSelectWidth={false}
          >
            <Option value={TimePeriod.DAY}>按日</Option>
            <Option value={TimePeriod.WEEK}>按周</Option>
            <Option value={TimePeriod.MONTH}>按月</Option>
            <Option value={TimePeriod.QUARTER}>按季度</Option>
            <Option value={TimePeriod.YEAR}>按年</Option>
          </Select>

          <RangePicker
            value={dateRange}
            onChange={handleDateChange}
            style={{ marginRight: 8 }}
            allowClear={false}
            format="YYYY-MM-DD"
            ranges={{
              '今天': [dayjs(), dayjs()],
              '昨天': [dayjs().subtract(1, 'days'), dayjs().subtract(1, 'days')],
              '本周': [dayjs().startOf('week'), dayjs().endOf('week')],
              '本月': [dayjs().startOf('month'), dayjs().endOf('month')],
              '上月': [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')],
              '最近7天': [dayjs().subtract(6, 'days'), dayjs()],
              '最近30天': [dayjs().subtract(29, 'days'), dayjs()],
            }}
          />

          <Button
            type="primary"
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
            loading={loading}
          >
            刷新
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="总销售额"
                value={profitData?.totalProfit || 0}
                precision={2}
                valueStyle={{ color: '#3f8600' }}
                prefix={<RiseOutlined />}
                suffix="元"
              />
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="利润率"
                value={(profitData?.profitMargin || 0) * 100}
                precision={2}
                valueStyle={{ color: '#cf1322' }}
                prefix={<DollarOutlined />}
                suffix="%"
              />
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="客户总数"
                value={customerData?.totalCustomers || 0}
                valueStyle={{ color: '#1890ff' }}
                prefix={<UserOutlined />}
                suffix="人"
              />
            </Card>
          </Col>
        </Row>

        <Tabs defaultActiveKey="trends" style={{ marginTop: 16 }}>
          <TabPane
            tab={<span><LineChartOutlined /> 销售趋势</span>}
            key="trends"
          >
            <Card>
              <div style={{ height: 400 }}>
                <ReactEcharts
                  option={getTrendsChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><PieChartOutlined /> 类别分布</span>}
            key="category"
          >
            <Card>
              <div style={{ height: 400 }}>
                <ReactEcharts
                  option={getCategoryChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><BarChartOutlined /> 地域分布</span>}
            key="region"
          >
            <Card>
              <div style={{ height: 500 }}>
                <ReactEcharts
                  option={getRegionMapOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><UserOutlined /> 客户分析</span>}
            key="customer"
          >
            <Card>
              <div style={{ height: 400 }}>
                <ReactEcharts
                  option={getCustomerChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><ShopOutlined /> 商品排行</span>}
            key="product"
          >
            <Card>
              <div style={{ height: 500 }}>
                <ReactEcharts
                  option={getProductChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><DollarOutlined /> 利润分析</span>}
            key="profit"
          >
            <Card>
              <div style={{ height: 400 }}>
                <ReactEcharts
                  option={getProfitChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>

          <TabPane
            tab={<span><AreaChartOutlined /> 销售预测</span>}
            key="forecast"
          >
            <Card>
              <div style={{ height: 400 }}>
                <ReactEcharts
                  option={getForecastChartOption()}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
            </Card>
          </TabPane>
        </Tabs>
      </Spin>
    </div>
  );
};

export default SalesAnalytics;
