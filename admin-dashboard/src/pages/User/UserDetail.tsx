import React, { useEffect, useState } from 'react';
import {
  Card,
  Typography,
  Row,
  Col,
  Descriptions,
  Button,
  Avatar,
  Tabs,
  Table,
  Tag,
  Space,
  Statistic,
  Modal,
  Form,
  Input,
  Select,
  message,
  Spin,
  List,
  Popconfirm,
  Divider,
  Badge
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  EditOutlined,
  LockOutlined,
  UnlockOutlined,
  DeleteOutlined,
  KeyOutlined,
  ShoppingOutlined,
  HeartOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  IdcardOutlined,
  CrownOutlined,
  CustomerServiceOutlined
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import { UserService } from '../../services/userService';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;
const { confirm } = Modal;

interface Address {
  _id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  address: string;
  isDefault: boolean;
}

interface Order {
  _id: string;
  orderNo: string;
  total: number;
  status: string;
  createdAt: string;
  items: any[];
}

interface UserData {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  nickname?: string;
  gender?: string;
  birthday?: string;
  role?: string;
  isAdmin?: boolean;
  status?: 'active' | 'inactive' | 'banned';
  level?: number;
  points?: number;
  balance?: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  addresses?: Address[];
  verification?: {
    email: boolean;
    phone: boolean;
    identity: boolean;
  };
  stats?: {
    totalOrders: number;
    totalSpent: number;
    averageSpent: number;
    favoriteCount: number;
  }
}

const UserDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderPagination, setOrderPagination] = useState({ current: 1, pageSize: 5, total: 0 });

  const [favorites, setFavorites] = useState<any[]>([]);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [resetPasswordModalVisible, setResetPasswordModalVisible] = useState(false);

  // 设置面包屑
  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '首页', path: '/' },
      { title: '用户管理', path: '/users' },
      { title: '用户列表', path: '/users' },
      { title: `用户详情 (${id})` },
    ]));
  }, [dispatch, id]);

  // 加载用户数据
  const loadUserData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      console.log('正在加载用户详情数据，用户ID:', id);

      // 获取用户基本数据
      const response = await UserService.getUser(id);
      console.log('获取到的用户基本响应:', response);

      // 确保从正确的数据结构中获取用户信息
      const userData = response.data || response;
      console.log('提取的用户基本数据:', userData);

      // 如果API没有正确返回数据，提供一些默认值
      const defaultUserData = {
        _id: id,
        name: '',
        email: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const validUserData = userData || defaultUserData;

      try {
        // 尝试获取用户详细资料
        const profileResponse = await UserService.getUserProfile(id);
        console.log('获取到的用户详情资料响应:', profileResponse);

        // 确保从正确的数据结构中获取用户详情
        const profileData = profileResponse.data || profileResponse;
        console.log('提取的用户详情数据:', profileData);

        // 组合用户数据
        const combinedData = {
          ...validUserData,
          ...(profileData || {}),
        };

        console.log('组合后的用户数据:', combinedData);
        setUserData(combinedData);

        // 预加载表单数据
        form.setFieldsValue({
          name: combinedData.name,
          email: combinedData.email,
          phone: combinedData.phone,
          role: combinedData.role,
          status: combinedData.status,
          nickname: combinedData.nickname,
          gender: combinedData.gender
        });
      } catch (profileError) {
        console.error('加载用户详细资料失败:', profileError);
        // 即使获取详情失败，也使用基本用户数据
        setUserData(validUserData);

        form.setFieldsValue({
          name: validUserData.name,
          email: validUserData.email,
          role: validUserData.role,
          status: validUserData.status,
        });
      }

      setLoading(false);
    } catch (error) {
      console.error('加载用户数据失败:', error);
      message.error('加载用户数据失败');
      setLoading(false);
    }
  };

  // 加载用户订单
  const loadUserOrders = async (page = 1, pageSize = 5) => {
    if (!id) return;

    try {
      setOrderLoading(true);
      const response = await UserService.getUserOrders(id, {
        page,
        limit: pageSize
      });

      setOrders(response.data);
      setOrderPagination({
        current: page,
        pageSize,
        total: response.total
      });
      setOrderLoading(false);
    } catch (error) {
      message.error('加载订单数据失败');
      setOrderLoading(false);
    }
  };

  // 加载用户收藏
  const loadUserFavorites = async () => {
    if (!id) return;

    try {
      setFavoriteLoading(true);
      const response = await UserService.getUserFavorites(id, { page: 1, limit: 10 });
      setFavorites(response.data);
      setFavoriteLoading(false);
    } catch (error) {
      message.error('加载收藏数据失败');
      setFavoriteLoading(false);
    }
  };

  // 初始加载
  useEffect(() => {
    loadUserData();
    loadUserOrders();
    loadUserFavorites();
  }, [id]);

  // 处理订单分页变化
  const handleOrderTableChange = (pagination: any) => {
    loadUserOrders(pagination.current, pagination.pageSize);
  };

  // 保存编辑信息
  const handleSaveEdit = async (values: any) => {
    try {
      setLoading(true);
      await UserService.updateUser(id!, values);
      await UserService.updateUserProfile(id!, {
        nickname: values.nickname,
        gender: values.gender
      });
      message.success('用户信息已更新');
      setEditModalVisible(false);
      loadUserData();
    } catch (error) {
      message.error('更新失败');
      setLoading(false);
    }
  };

  // 重置密码
  const handleResetPassword = async (values: any) => {
    try {
      setLoading(true);
      await UserService.resetUserPassword(id!, values.password);
      message.success('密码已重置');
      setResetPasswordModalVisible(false);
      setLoading(false);
    } catch (error) {
      message.error('密码重置失败');
      setLoading(false);
    }
  };

  // 更改用户状态
  const handleToggleStatus = async () => {
    if (!userData) return;

    try {
      setLoading(true);
      const newStatus = userData.status === 'banned' ? 'active' : 'banned';
      await UserService.updateUserStatus(id!, newStatus);
      message.success(`用户已${newStatus === 'banned' ? '封禁' : '解封'}`);
      loadUserData();
    } catch (error) {
      message.error('状态更新失败');
      setLoading(false);
    }
  };

  // 删除用户
  const handleDeleteUser = async () => {
    confirm({
      title: '确定要删除该用户吗?',
      content: '删除后无法恢复，该用户的所有数据将被永久删除。',
      okText: '确定',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await UserService.deleteUser(id!);
          message.success('用户已删除');
          navigate('/users');
        } catch (error) {
          message.error('删除失败');
        }
      }
    });
  };

  // 强制用户退出
  const handleForceLogout = async () => {
    try {
      await UserService.forceUserLogout(id!);
      message.success('用户已强制退出登录');
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 获取状态标签
  const getStatusTag = (status?: string) => {
    const statusConfig = {
      active: { color: 'green', text: '正常' },
      inactive: { color: 'orange', text: '未激活' },
      banned: { color: 'red', text: '已封禁' },
    };
    const config = status && statusConfig[status as keyof typeof statusConfig] || { color: 'default', text: '未知状态' };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  // 获取角色标签
  const getRoleTag = (role?: string) => {
    const roleConfig = {
      admin: { color: 'red', text: '管理员', icon: <CrownOutlined /> },
      seller: { color: 'blue', text: '商家', icon: <ShoppingOutlined /> },
      customer_service: { color: 'purple', text: '客服', icon: <CustomerServiceOutlined /> },
      customer: { color: 'green', text: '普通用户', icon: <UserOutlined /> },
    };
    const config = role && roleConfig[role as keyof typeof roleConfig] || { color: 'default', text: '未知角色', icon: <UserOutlined /> };
    return <Tag color={config.color} icon={config.icon}>{config.text}</Tag>;
  };

  // 格式化值或显示占位符
  const formatValue = (value: any, placeholder: string = '未设置', formatter?: (val: any) => string) => {
    if (value === undefined || value === null || value === '') {
      return <Text type="secondary">{placeholder}</Text>;
    }
    if (formatter) {
      return formatter(value);
    }
    return value;
  };

  // 格式化日期
  const formatDate = (dateString?: string, format: string = 'YYYY-MM-DD HH:mm:ss') => {
    if (!dateString) return <Text type="secondary">未设置</Text>;
    try {
      const date = new Date(dateString);
      // 检查日期是否有效
      if (isNaN(date.getTime())) return <Text type="secondary">无效日期</Text>;

      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (error) {
      return <Text type="secondary">日期格式错误</Text>;
    }
  };

  // 格式化订单状态
  const formatOrderStatus = (status: string) => {
    const statusConfig: Record<string, { color: string; text: string }> = {
      pending: { color: 'processing', text: '待付款' },
      paid: { color: 'warning', text: '待发货' },
      shipped: { color: 'processing', text: '已发货' },
      completed: { color: 'success', text: '已完成' },
      cancelled: { color: 'default', text: '已取消' },
      refunded: { color: 'error', text: '已退款' },
    };

    const config = statusConfig[status] || { color: 'default', text: status };
    return <Badge status={config.color as any} text={config.text} />;
  };

  // 订单列表列定义
  const orderColumns = [
    {
      title: '订单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      render: (text: string) => <a href={`/orders/${text}`}>{text}</a>,
    },
    {
      title: '订单金额',
      dataIndex: 'total',
      key: 'total',
      render: (total: number) => `¥${total.toFixed(2)}`,
    },
    {
      title: '订单状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => formatOrderStatus(status),
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: string) => new Date(time).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Order) => (
        <Button
          size="small"
          type="link"
          onClick={() => navigate(`/orders/${record._id}`)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  if (loading && !userData) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Spin size="large" />
        <p>加载用户数据中...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      {/* 用户基本信息卡片 */}
      <Card style={{ marginBottom: '24px' }}>
        <Row gutter={24}>
          {/* 左侧：头像和基本资料 */}
          <Col span={6}>
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <Avatar
                size={120}
                src={userData?.avatar}
                icon={<UserOutlined />}
                style={{
                  marginBottom: '16px',
                  border: '4px solid #f0f0f0',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
                }}
              />
              <Title level={4} style={{ margin: '8px 0' }}>
                {userData?.nickname || userData?.name || '未知用户'}
              </Title>
              <div style={{ margin: '8px 0' }}>
                {getRoleTag(userData?.role)}
                {getStatusTag(userData?.status)}
              </div>
              <div style={{
                margin: '16px 0',
                background: '#f5f5f5',
                padding: '8px',
                borderRadius: '4px'
              }}>
                <Badge
                  count={userData?.level || 0}
                  overflowCount={999}
                  style={{ backgroundColor: '#52c41a' }}
                />
                <span style={{ marginLeft: '8px' }}>
                  等级 {userData?.level || 0}
                </span>
              </div>
              <div>
                <Text type="secondary">
                  <ClockCircleOutlined style={{ marginRight: '4px' }} />
                  注册时间: {userData?.createdAt ? new Date(userData.createdAt).toLocaleDateString() : '未知'}
                </Text>
              </div>
            </div>
          </Col>

          {/* 右侧：联系方式和详细信息 */}
          <Col span={18}>
            <Row gutter={[16, 16]}>
              {/* 操作按钮 */}
              <Col span={24} style={{ textAlign: 'right' }}>
                <Space>
                  <Button
                    type="primary"
                    icon={<EditOutlined />}
                    onClick={() => setEditModalVisible(true)}
                  >
                    编辑
                  </Button>
                  <Button
                    icon={<KeyOutlined />}
                    onClick={() => setResetPasswordModalVisible(true)}
                  >
                    重置密码
                  </Button>
                  <Button
                    icon={userData?.status === 'banned' ? <UnlockOutlined /> : <LockOutlined />}
                    danger={userData?.status !== 'banned'}
                    onClick={handleToggleStatus}
                  >
                    {userData?.status === 'banned' ? '解封用户' : '封禁用户'}
                  </Button>
                  <Button
                    icon={<ClockCircleOutlined />}
                    onClick={handleForceLogout}
                  >
                    强制退出
                  </Button>
                  <Popconfirm
                    title="确定要删除该用户吗?"
                    onConfirm={handleDeleteUser}
                    okText="确定"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <Button
                      type="primary"
                      danger
                      icon={<DeleteOutlined />}
                    >
                      删除
                    </Button>
                  </Popconfirm>
                </Space>
              </Col>

              {/* 账户信息 */}
              <Col span={12}>
                <Card title="账户信息" size="small" bordered={false}>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="用户ID">
                      <Text copyable>{userData?._id}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="用户名">
                      <Text strong>{userData?.name || '未设置'}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="电子邮箱">
                      <Space>
                        <MailOutlined /> {userData?.email || '未设置'}
                        {userData?.verification?.email && <Tag color="green">已验证</Tag>}
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="手机号码">
                      <Space>
                        <PhoneOutlined /> {formatValue(userData?.phone)}
                        {userData?.verification?.phone && <Tag color="green">已验证</Tag>}
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="上次登录">
                      {formatDate(userData?.lastLoginAt)}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              {/* 个人资料 */}
              <Col span={12}>
                <Card title="个人资料" size="small" bordered={false}>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="昵称">
                      {formatValue(userData?.nickname)}
                    </Descriptions.Item>
                    <Descriptions.Item label="性别">
                      {formatValue(userData?.gender, '未设置', (gender) =>
                        gender === 'male' ? '男' : gender === 'female' ? '女' : '未知'
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="生日">
                      {formatValue(userData?.birthday, '未设置', (date) => formatDate(date, 'YYYY-MM-DD'))}
                    </Descriptions.Item>
                    <Descriptions.Item label="实名认证">
                      {userData?.verification?.identity ?
                        <Tag color="green">已认证</Tag> :
                        <Tag color="orange">未认证</Tag>}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              {/* 账户统计 */}
              <Col span={24}>
                <Card size="small" bordered={false}>
                  <Row gutter={24}>
                    <Col span={6}>
                      <Statistic
                        title="订单总数"
                        value={userData?.stats?.totalOrders || 0}
                        prefix={<ShoppingOutlined style={{ color: '#1890ff' }} />}
                        valueStyle={{ color: '#1890ff' }}
                      />
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {userData?.stats?.totalOrders ? '用户有购买记录' : '暂无购买记录'}
                        </Text>
                      </div>
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="总消费"
                        value={userData?.stats?.totalSpent || 0}
                        precision={2}
                        prefix="¥"
                        valueStyle={{ color: '#cf1322' }}
                      />
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {userData?.stats?.averageSpent ? `平均客单价 ¥${userData.stats.averageSpent.toFixed(2)}` : '暂无消费数据'}
                        </Text>
                      </div>
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="积分"
                        value={userData?.points || 0}
                        valueStyle={{ color: '#faad14' }}
                        prefix={<CrownOutlined style={{ color: '#faad14' }} />}
                      />
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {userData?.points ? '可用于兑换优惠券' : '暂无积分'}
                        </Text>
                      </div>
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="账户余额"
                        value={userData?.balance || 0}
                        precision={2}
                        prefix="¥"
                        valueStyle={{ color: '#52c41a' }}
                      />
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {userData?.balance ? '可用于下单支付' : '账户余额为零'}
                        </Text>
                      </div>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      {/* 详细信息标签页 */}
      <Card>
        <Tabs defaultActiveKey="orders">
          <TabPane
            tab={<><ShoppingOutlined /> 订单记录</>}
            key="orders"
          >
            <Table
              columns={orderColumns}
              dataSource={orders}
              rowKey="_id"
              pagination={orderPagination}
              loading={orderLoading}
              onChange={handleOrderTableChange}
            />
          </TabPane>

          <TabPane
            tab={<><HeartOutlined /> 收藏夹</>}
            key="favorites"
          >
            <List
              loading={favoriteLoading}
              itemLayout="horizontal"
              dataSource={favorites}
              renderItem={item => (
                <List.Item
                  actions={[
                    <a key="view" href={`/products/${item.targetId}`}>查看详情</a>
                  ]}
                >
                  <List.Item.Meta
                    avatar={<Avatar shape="square" src={item.target?.image} />}
                    title={<a href={`/products/${item.targetId}`}>{item.target?.name}</a>}
                    description={`收藏于 ${new Date(item.createdAt).toLocaleDateString()}`}
                  />
                  {item.target?.price && <div>¥{item.target.price.toFixed(2)}</div>}
                </List.Item>
              )}
            />
          </TabPane>

          <TabPane
            tab={<><EnvironmentOutlined /> 收货地址</>}
            key="addresses"
          >
            <List
              dataSource={userData?.addresses || []}
              renderItem={item => (
                <List.Item>
                  <Card style={{ width: '100%' }}>
                    <Row>
                      <Col span={18}>
                        <div>
                          <Text strong>{item.name}</Text>
                          <Text style={{ marginLeft: '16px' }}>{item.phone}</Text>
                          {item.isDefault && <Tag color="blue" style={{ marginLeft: '8px' }}>默认地址</Tag>}
                        </div>
                        <div style={{ marginTop: '8px' }}>
                          <Text>{`${item.province} ${item.city} ${item.district} ${item.address}`}</Text>
                        </div>
                      </Col>
                    </Row>
                  </Card>
                </List.Item>
              )}
            />
          </TabPane>

          <TabPane
            tab={<><IdcardOutlined /> 账户日志</>}
            key="logs"
          >
            <Table
              columns={[
                {
                  title: '时间',
                  dataIndex: 'createdAt',
                  key: 'createdAt',
                  render: (time: string) => new Date(time).toLocaleString()
                },
                {
                  title: '类型',
                  dataIndex: 'type',
                  key: 'type',
                  render: (type: string) => {
                    const typeMap: Record<string, { color: string, text: string }> = {
                      login: { color: 'green', text: '登录' },
                      logout: { color: 'default', text: '退出' },
                      update: { color: 'blue', text: '信息更新' },
                      password: { color: 'orange', text: '密码修改' }
                    };
                    const config = typeMap[type] || { color: 'default', text: type };
                    return <Tag color={config.color}>{config.text}</Tag>;
                  }
                },
                {
                  title: 'IP地址',
                  dataIndex: 'ip',
                  key: 'ip'
                },
                {
                  title: '设备',
                  dataIndex: 'device',
                  key: 'device'
                },
                {
                  title: '备注',
                  dataIndex: 'remark',
                  key: 'remark'
                }
              ]}
              dataSource={[]}
              rowKey="id"
              pagination={{ pageSize: 5 }}
            />
            <Divider />
            <div style={{ textAlign: 'center' }}>
              <Text type="secondary">登录日志功能正在开发中...</Text>
            </div>
          </TabPane>
        </Tabs>
      </Card>

      {/* 编辑用户信息对话框 */}
      <Modal
        title="编辑用户信息"
        visible={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveEdit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="用户名"
                name="name"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="昵称"
                name="nickname"
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="邮箱"
                name="email"
                rules={[
                  { required: true, message: '请输入邮箱' },
                  { type: 'email', message: '请输入有效的邮箱地址' },
                ]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="手机号"
                name="phone"
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="性别"
                name="gender"
              >
                <Select>
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                  <Option value="unknown">未知</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="角色"
                name="role"
                rules={[{ required: true, message: '请选择角色' }]}
              >
                <Select>
                  <Option value="admin">管理员</Option>
                  <Option value="seller">商家</Option>
                  <Option value="customer_service">客服</Option>
                  <Option value="customer">普通用户</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="状态"
                name="status"
                rules={[{ required: true, message: '请选择状态' }]}
              >
                <Select>
                  <Option value="active">正常</Option>
                  <Option value="inactive">未激活</Option>
                  <Option value="banned">已封禁</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <div style={{ textAlign: 'right' }}>
              <Button style={{ marginRight: 8 }} onClick={() => setEditModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                保存
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>

      {/* 重置密码对话框 */}
      <Modal
        title="重置用户密码"
        visible={resetPasswordModalVisible}
        onCancel={() => setResetPasswordModalVisible(false)}
        footer={null}
      >
        <Form
          layout="vertical"
          onFinish={handleResetPassword}
        >
          <Form.Item
            label="新密码"
            name="password"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码至少6个字符' }
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            label="确认密码"
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: '请确认密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'));
                },
              }),
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item>
            <div style={{ textAlign: 'right' }}>
              <Button style={{ marginRight: 8 }} onClick={() => setResetPasswordModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={loading} danger>
                重置密码
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserDetail;
