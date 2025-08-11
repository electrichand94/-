import React, { useEffect, useState } from 'react';
import {
  Card, Typography, Table, Button, Space, Input, Select,
  Tag, Modal, message, Popconfirm, DatePicker, Form, Row,
  Col, Badge, Tooltip, Divider
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined,
  ReloadOutlined, EyeOutlined, CheckCircleOutlined, CloseCircleOutlined
} from '@ant-design/icons';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

// 定义优惠券类型
interface Coupon {
  _id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'shipping';
  value: number;
  minPurchase: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  isPublic: boolean;
  startDate: string;
  endDate: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

// 搜索参数接口
interface CouponSearchParams {
  page: number;
  limit: number;
  keyword?: string;
  type?: string;
  isActive?: boolean;
  dateRange?: [string, string];
}

const CouponList: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  // 状态管理
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  // 搜索参数
  const [searchParams, setSearchParams] = useState<CouponSearchParams>({
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '营销管理' },
      { title: '优惠券列表' },
    ]));
  }, [dispatch]);

  // 加载优惠券数据 (模拟数据，实际项目中应该从API获取)
  const loadCoupons = async (params: CouponSearchParams = searchParams) => {
    try {
      setLoading(true);
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));

      // 模拟数据
      const mockData: Coupon[] = Array(15).fill(0).map((_, index) => ({
        _id: `coupon-${index + 1}`,
        code: `COUPON${1000 + index}`,
        type: ['percentage', 'fixed', 'shipping'][Math.floor(Math.random() * 3)] as any,
        value: Math.floor(Math.random() * 50) + 5,
        minPurchase: Math.floor(Math.random() * 100) * 10,
        maxUses: Math.floor(Math.random() * 1000),
        usedCount: Math.floor(Math.random() * 100),
        isActive: Math.random() > 0.3,
        isPublic: Math.random() > 0.5,
        startDate: dayjs().subtract(Math.floor(Math.random() * 10), 'day').format('YYYY-MM-DD'),
        endDate: dayjs().add(Math.floor(Math.random() * 30), 'day').format('YYYY-MM-DD'),
        description: `优惠券示例 ${index + 1}`,
        createdAt: dayjs().subtract(Math.floor(Math.random() * 20), 'day').format('YYYY-MM-DD HH:mm:ss'),
        updatedAt: dayjs().subtract(Math.floor(Math.random() * 5), 'day').format('YYYY-MM-DD HH:mm:ss'),
      }));

      // 过滤模拟数据
      let filteredData = [...mockData];

      if (params.keyword) {
        filteredData = filteredData.filter(coupon =>
          coupon.code.toLowerCase().includes(params.keyword!.toLowerCase()) ||
          coupon.description.toLowerCase().includes(params.keyword!.toLowerCase())
        );
      }

      if (params.type) {
        filteredData = filteredData.filter(coupon => coupon.type === params.type);
      }

      if (params.isActive !== undefined) {
        filteredData = filteredData.filter(coupon => coupon.isActive === params.isActive);
      }

      if (params.dateRange) {
        const [start, end] = params.dateRange;
        filteredData = filteredData.filter(coupon =>
          dayjs(coupon.startDate).isAfter(dayjs(start)) &&
          dayjs(coupon.endDate).isBefore(dayjs(end))
        );
      }

      // 计算分页
      const startIndex = (params.page - 1) * params.limit;
      const endIndex = startIndex + params.limit;
      const paginatedData = filteredData.slice(startIndex, endIndex);

      setCoupons(paginatedData);
      setPagination({
        current: params.page,
        pageSize: params.limit,
        total: filteredData.length,
      });
    } catch (error) {
      message.error('加载优惠券列表失败');
      console.error('加载优惠券列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  // 搜索处理
  const handleSearch = (values: any) => {
    const params: CouponSearchParams = {
      ...searchParams,
      page: 1,
      keyword: values.keyword,
      type: values.type,
      isActive: values.isActive,
      dateRange: values.dateRange ? [
        values.dateRange[0].format('YYYY-MM-DD'),
        values.dateRange[1].format('YYYY-MM-DD')
      ] : undefined,
    };

    setSearchParams(params);
    loadCoupons(params);
  };

  // 重置搜索
  const handleReset = () => {
    form.resetFields();
    const params: CouponSearchParams = {
      page: 1,
      limit: pagination.pageSize,
    };
    setSearchParams(params);
    loadCoupons(params);
  };

  // 表格变化处理
  const handleTableChange = (paginationInfo: any) => {
    const params = {
      ...searchParams,
      page: paginationInfo.current,
      limit: paginationInfo.pageSize,
    };
    setPagination({
      ...pagination,
      current: paginationInfo.current,
      pageSize: paginationInfo.pageSize,
    });
    setSearchParams(params);
    loadCoupons(params);
  };

  // 删除优惠券
  const handleDelete = async (id: string) => {
    try {
      setLoading(true);
      // 模拟API请求
      await new Promise(resolve => setTimeout(resolve, 500));
      setCoupons(coupons.filter(coupon => coupon._id !== id));
      message.success('优惠券删除成功');
    } catch (error) {
      message.error('删除优惠券失败');
      console.error('删除优惠券失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 批量删除
  const handleBatchDelete = async () => {
    try {
      setLoading(true);
      // 模拟API请求
      await new Promise(resolve => setTimeout(resolve, 800));
      setCoupons(coupons.filter(coupon => !selectedRowKeys.includes(coupon._id)));
      setSelectedRowKeys([]);
      message.success(`成功删除 ${selectedRowKeys.length} 个优惠券`);
    } catch (error) {
      message.error('批量删除失败');
      console.error('批量删除失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 渲染优惠券类型标签
  const renderCouponType = (type: string) => {
    switch (type) {
      case 'percentage':
        return <Tag color="blue">百分比折扣</Tag>;
      case 'fixed':
        return <Tag color="green">固定金额</Tag>;
      case 'shipping':
        return <Tag color="purple">免运费</Tag>;
      default:
        return <Tag>未知类型</Tag>;
    }
  };

  // 渲染优惠券值
  const renderCouponValue = (coupon: Coupon) => {
    switch (coupon.type) {
      case 'percentage':
        return `${coupon.value}% 折扣`;
      case 'fixed':
        return `¥${coupon.value.toFixed(2)} 元`;
      case 'shipping':
        return '免运费';
      default:
        return `${coupon.value}`;
    }
  };

  // 表格列定义
  const columns = [
    {
      title: '优惠券码',
      dataIndex: 'code',
      key: 'code',
      render: (text: string) => <strong>{text}</strong>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => renderCouponType(type),
    },
    {
      title: '优惠值',
      key: 'value',
      render: (_, record: Coupon) => renderCouponValue(record),
    },
    {
      title: '最低消费',
      dataIndex: 'minPurchase',
      key: 'minPurchase',
      render: (value: number) => `¥${value.toFixed(2)}`,
    },
    {
      title: '使用情况',
      key: 'usage',
      render: (_, record: Coupon) => (
        <Tooltip title={`已使用 ${record.usedCount} / 最大 ${record.maxUses}`}>
          <span>{record.usedCount} / {record.maxUses}</span>
        </Tooltip>
      ),
    },
    {
      title: '有效期',
      key: 'validity',
      render: (_, record: Coupon) => (
        <span>
          {record.startDate} 至 {record.endDate}
        </span>
      ),
    },
    {
      title: '状态',
      key: 'status',
      render: (_, record: Coupon) => (
        <Badge
          status={record.isActive ? 'success' : 'default'}
          text={record.isActive ? '启用' : '禁用'}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record: Coupon) => (
        <Space size="middle">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => navigate(`/coupons/${record._id}/edit`)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除此优惠券吗?"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={2}>优惠券管理</Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/coupons/create')}
        >
          添加优惠券
        </Button>
      </div>

      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSearch}
        >
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="keyword" label="关键词搜索">
                <Input
                  placeholder="优惠券码/描述"
                  prefix={<SearchOutlined />}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="type" label="优惠券类型">
                <Select placeholder="选择类型" allowClear>
                  <Option value="percentage">百分比折扣</Option>
                  <Option value="fixed">固定金额</Option>
                  <Option value="shipping">免运费</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="isActive" label="状态">
                <Select placeholder="选择状态" allowClear>
                  <Option value={true}>启用</Option>
                  <Option value={false}>禁用</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="dateRange" label="有效期范围">
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row>
            <Col span={24} style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={handleReset} icon={<ReloadOutlined />}>
                  重置
                </Button>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                  搜索
                </Button>
              </Space>
            </Col>
          </Row>
        </Form>

        <Divider />

        <div style={{ marginBottom: 16 }}>
          <Space>
            <Popconfirm
              title="确定要删除选中的优惠券吗?"
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
              disabled={selectedRowKeys.length === 0}
            >
              <Button
                danger
                disabled={selectedRowKeys.length === 0}
                icon={<DeleteOutlined />}
              >
                批量删除
              </Button>
            </Popconfirm>
            <Button
              onClick={() => loadCoupons()}
              icon={<ReloadOutlined />}
            >
              刷新
            </Button>
          </Space>
          <span style={{ marginLeft: 8 }}>
            {selectedRowKeys.length > 0 ? `已选择 ${selectedRowKeys.length} 项` : ''}
          </span>
        </div>

        <Table
          rowKey="_id"
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys),
          }}
          columns={columns}
          dataSource={coupons}
          pagination={pagination}
          loading={loading}
          onChange={handleTableChange}
        />
      </Card>
    </div>
  );
};

export default CouponList;
