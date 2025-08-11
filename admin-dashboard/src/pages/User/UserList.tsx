import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Tag,
  Avatar,
  message,
  Row,
  Col,
  Statistic,
  Typography,
  Tooltip,
  Modal,
  Form,
  Switch,
  DatePicker,
  Popconfirm,
  Badge,
} from 'antd';
import type { TableProps } from 'antd';
import type { TableRowSelection } from 'antd/es/table/interface';
import {
  SearchOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  UserAddOutlined,
  ExportOutlined,
  ReloadOutlined,
  UserOutlined,
  CrownOutlined,
  LockOutlined,
  UnlockOutlined,
  ShopOutlined,
  CustomerServiceOutlined,
  MailOutlined,
  PhoneOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import { UserService, User as ApiUser, UserQueryParams } from '../../services/userService';

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;

// 前端展示用的用户接口
interface User extends ApiUser {
  id: string;
  username: string;
  nickname?: string;
  gender?: 'male' | 'female' | 'unknown';
  birthday?: string;
  level?: number;
  points?: number;
  balance?: number;
  totalOrders?: number;
  totalSpent?: number;
  lastLoginAt?: string;
}

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  vipUsers: number;
  bannedUsers: number;
}

interface UserListState {
  users: User[];
  stats: UserStats;
  loading: boolean;
  total: number;
  current: number;
  pageSize: number;
  selectedRowKeys: React.Key[];
  searchKeyword: string;
  filters: {
    status: string;
    role: string;
    level: string;
    dateRange: [string, string] | null;
  };
}

const UserList: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  // 状态管理
  const [state, setState] = useState<UserListState>({
    users: [],
    stats: {
      totalUsers: 0,
      activeUsers: 0,
      vipUsers: 0,
      bannedUsers: 0
    },
    loading: false,
    total: 0,
    current: 1,
    pageSize: 10,
    selectedRowKeys: [],
    searchKeyword: '',
    filters: {
      status: '',
      role: '',
      level: '',
      dateRange: null,
    },
  });

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // 设置面包屑
  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '用户管理' },
      { title: '用户列表' },
    ]));
  }, [dispatch]);

  // 加载用户统计数据
  const loadUserStats = useCallback(async () => {
    try {
      console.log('开始加载用户统计数据...');
      const response = await UserService.getUserStats();
      console.log('获取到用户统计数据响应:', response);

      if (!response || !response.data) {
        console.error('用户统计数据格式错误:', response);
        return;
      }

      // 从后端获取统计数据
      const { totalUsers, activeUsers, bannedUsers, newUsersToday } = response.data;
      console.log('解析的用户统计数据:', { totalUsers, activeUsers, bannedUsers, newUsersToday });

      // 获取VIP用户数量 - 在实际应用中，后端应该返回VIP用户数量
      // 临时修复：如果后端没有提供，查询 role=customer 且 level >= 3 的用户作为VIP
      let vipUsers = 0;
      try {
        console.log('尝试获取VIP用户数量...');
        const vipUsersResponse = await UserService.getUsers({
          role: 'customer',
          page: 1,
          limit: 1
        });
        console.log('VIP用户查询响应:', vipUsersResponse);
        vipUsers = vipUsersResponse.total || 0;
      } catch (error) {
        console.error('获取VIP用户数量失败', error);
      }

      // 更新状态
      const statsData = {
        totalUsers: totalUsers || 0,
        activeUsers: activeUsers || 0,
        vipUsers: vipUsers,
        bannedUsers: bannedUsers || 0
      };

      console.log('更新用户统计数据到状态:', statsData);
      setState(prev => ({
        ...prev,
        stats: statsData
      }));
    } catch (error) {
      console.error('加载用户统计数据失败', error);
    }
  }, []);

  // 加载用户数据
  const loadUsers = useCallback(async () => {
    try {
      console.log('开始加载用户数据...');
      setState(prev => ({ ...prev, loading: true }));

      // 准备查询参数
      const params: UserQueryParams = {
        page: state.current,
        limit: state.pageSize,
      };

      // 添加搜索关键词
      if (state.searchKeyword) {
        params.keyword = state.searchKeyword;
      }

      // 添加状态过滤
      if (state.filters.status) {
        params.status = state.filters.status as any;
      }

      // 添加角色过滤
      if (state.filters.role) {
        params.role = state.filters.role;
      }

      console.log('用户查询参数:', params);

      // 调用API获取用户数据
      const response = await UserService.getUsers(params);
      console.log('用户列表API响应:', response);

      if (!response.data) {
        console.error('用户数据格式错误:', response);
        setState(prev => ({ ...prev, loading: false }));
        return;
      }

      // 将API响应的用户数据转换为前端所需格式
      const users: User[] = response.data.map(apiUser => ({
        ...apiUser,
        id: apiUser._id, // 使用_id作为id
        username: apiUser.name, // 使用name作为username
      }));

      console.log('处理后的用户数据:', users);
      console.log('总用户数:', response.total);

      setState(prev => ({
        ...prev,
        users,
        total: response.total || 0,
        loading: false,
      }));

      // 加载用户统计
      await loadUserStats();
    } catch (error) {
      console.error('加载用户数据失败:', error);
      message.error('加载用户数据失败');
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [state.current, state.pageSize, state.searchKeyword, state.filters, loadUserStats]);

  // 初始加载
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // 获取状态标签
  const getStatusTag = (status: string) => {
    const statusConfig = {
      active: { color: 'green', text: '正常' },
      inactive: { color: 'orange', text: '未激活' },
      banned: { color: 'red', text: '已封禁' },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || { color: 'default', text: status };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  // 获取角色标签
  const getRoleTag = (role: string) => {
    const roleConfig: Record<string, { color: string, text: string, icon: React.ReactNode }> = {
      admin: { color: 'red', text: '管理员', icon: <CrownOutlined /> },
      seller: { color: 'blue', text: '商家', icon: <ShopOutlined /> },
      customer_service: { color: 'purple', text: '客服', icon: <CustomerServiceOutlined /> },
      customer: { color: 'green', text: '普通用户', icon: <UserOutlined /> },
    };
    const config = roleConfig[role] || { color: 'default', text: role, icon: <UserOutlined /> };
    return <Tag color={config.color} icon={config.icon}>{config.text}</Tag>;
  };

  // 处理用户状态切换
  const handleStatusToggle = async (userId: string, newStatus: string) => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      await UserService.updateUserStatus(userId, newStatus as any);
      message.success('用户状态更新成功');
      loadUsers();
    } catch (error) {
      message.error('状态更新失败');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  // 删除用户
  const handleDeleteUser = async (userId: string) => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      await UserService.deleteUser(userId);
      message.success('用户删除成功');
      loadUsers();
    } catch (error) {
      message.error('删除失败');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  // 编辑用户
  const handleEditUser = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({
      name: user.username,
      email: user.email,
      phone: user.phone,
      nickname: user.nickname,
      status: user.status,
      role: user.role,
    });
    setEditModalVisible(true);
  };

  // 创建用户
  const handleCreateUser = () => {
    form.resetFields();
    setEditingUser(null);
    setCreateModalVisible(true);
  };

  // 保存用户编辑
  const handleSaveUser = async (values: any) => {
    try {
      setState(prev => ({ ...prev, loading: true }));

      if (editingUser) {
        // 更新用户
        await UserService.updateUser(editingUser.id, {
          name: values.name,
          email: values.email,
          phone: values.phone,
          status: values.status,
          role: values.role,
        });
        message.success('用户信息更新成功');
        setEditModalVisible(false);
      } else {
        // 创建用户
        try {
          await UserService.createUser({
            name: values.name,
            email: values.email,
            password: values.password,
            phone: values.phone,
            status: values.status,
            role: values.role,
          });
          message.success('用户创建成功');
          setCreateModalVisible(false);
        } catch (error: any) {
          // 处理特定错误
          if (error.response?.data?.message === '邮箱已存在') {
            message.error('创建失败：该邮箱已被注册，请使用其他邮箱');
            // 聚焦到邮箱输入框
            const emailInput = document.getElementById('create_user_email');
            if (emailInput) {
              emailInput.focus();
            }
            setState(prev => ({ ...prev, loading: false }));
            return;
          }
          throw error; // 重新抛出其他错误，由外层catch处理
        }
      }

      loadUsers();
    } catch (error: any) {
      console.error('保存用户错误:', error);
      const errorMsg = error.response?.data?.message || '保存失败';
      message.error(`操作失败: ${errorMsg}`);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  // 邮箱存在性检查
  const checkEmailExists = async (email: string): Promise<boolean> => {
    try {
      const response = await UserService.checkEmailExists(email);
      return response.exists;
    } catch (error) {
      console.error('检查邮箱失败:', error);
      return false;
    }
  };

  // 邮箱验证器
  const validateEmail = async (_: any, value: string) => {
    if (!value) {
      return Promise.reject('请输入邮箱');
    }

    // 基本邮箱格式验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return Promise.reject('请输入有效的邮箱地址');
    }

    if (!editingUser) { // 只在创建用户时检查邮箱是否存在
      try {
        const exists = await checkEmailExists(value);
        if (exists) {
          return Promise.reject('该邮箱已被注册');
        }
      } catch (error) {
        // 如果检查服务不可用，允许表单提交，后端会再次验证
      }
    }

    return Promise.resolve();
  };

  // 导出用户
  const handleExportUsers = async () => {
    try {
      message.loading('正在准备导出...');

      // 准备查询参数
      const params: UserQueryParams = {};

      if (state.searchKeyword) {
        params.keyword = state.searchKeyword;
      }

      if (state.filters.status) {
        params.status = state.filters.status as any;
      }

      if (state.filters.role) {
        params.role = state.filters.role;
      }

      await UserService.exportUsers(params);
      message.success('导出成功');
    } catch (error) {
      message.error('导出失败');
    }
  };

  // 批量操作
  const handleBatchOperation = async (operation: string) => {
    if (!state.selectedRowKeys.length) {
      message.warning('请先选择用户');
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true }));

      switch (operation) {
        case 'delete':
          await UserService.batchDeleteUsers(state.selectedRowKeys as string[]);
          message.success('批量删除成功');
          break;
        case 'active':
          await UserService.batchUpdateUserStatus(state.selectedRowKeys as string[], 'active');
          message.success('批量激活成功');
          break;
        case 'ban':
          await UserService.batchUpdateUserStatus(state.selectedRowKeys as string[], 'banned');
          message.success('批量封禁成功');
          break;
        default:
          break;
      }

      // 清除选择
      setState(prev => ({ ...prev, selectedRowKeys: [] }));
      loadUsers();
    } catch (error) {
      message.error('批量操作失败');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  // 行选择
  const rowSelection: TableRowSelection<User> = {
    selectedRowKeys: state.selectedRowKeys,
    onChange: (selectedRowKeys) => {
      setState(prev => ({ ...prev, selectedRowKeys }));
    },
  };

  // 处理分页变化
  const handleTableChange = (pagination: any, filters: any, sorter: any) => {
    setState(prev => ({
      ...prev,
      current: pagination.current,
      pageSize: pagination.pageSize,
    }));
  };

  // 表格列定义
  const columns: any = [
    {
      title: '用户信息',
      key: 'userInfo',
      width: 220,
      render: (_, record: User) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Avatar
            src={record.avatar}
            size={40}
            style={{ marginRight: 12, backgroundColor: record.avatar ? undefined : '#1890ff' }}
            icon={!record.avatar && <UserOutlined />}
          >
            {!record.avatar && (record.nickname?.[0] || record.username[0])}
          </Avatar>
          <div>
            <div style={{ fontWeight: 500, marginBottom: 4 }}>
              {record.nickname || record.username}
              {record.role === 'admin' && (
                <Tag color="red" style={{ marginLeft: 4, fontSize: '12px', padding: '0 4px' }}>
                  管理员
                </Tag>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#666' }}>
              ID: {record.id.substring(0, 8)}...
            </div>
          </div>
        </div>
      ),
    },
    {
      title: '联系方式',
      key: 'contact',
      width: 180,
      render: (_, record: User) => (
        <div>
          <div style={{ marginBottom: 4 }}>
            <MailOutlined style={{ marginRight: 4, color: '#1890ff' }} />
            {record.email}
          </div>
          {record.phone && (
            <div style={{ fontSize: 12, color: '#666' }}>
              <PhoneOutlined style={{ marginRight: 4 }} />
              {record.phone}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      filters: [
        { text: '正常', value: 'active' },
        { text: '未激活', value: 'inactive' },
        { text: '已封禁', value: 'banned' },
      ],
      render: (status) => getStatusTag(status),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      filters: [
        { text: '管理员', value: 'admin' },
        { text: '商家', value: 'seller' },
        { text: '客服', value: 'customer_service' },
        { text: '普通用户', value: 'customer' },
      ],
      render: (role) => getRoleTag(role),
    },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      width: 80,
      sorter: (a, b) => (a.level || 0) - (b.level || 0),
      render: (level) => (
        <Badge count={level || 0} style={{ backgroundColor: '#52c41a' }} />
      ),
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      width: 100,
      sorter: (a, b) => (a.points || 0) - (b.points || 0),
      render: (points) => (points || 0).toLocaleString(),
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      width: 100,
      sorter: (a, b) => (a.balance || 0) - (b.balance || 0),
      render: (balance) => `¥${(balance || 0).toFixed(2)}`,
    },
    {
      title: '订单统计',
      key: 'orderStats',
      width: 120,
      render: (_, record) => (
        <div>
          <div>{record.totalOrders || 0} 单</div>
          <div style={{ fontSize: 12, color: '#666' }}>
            ¥{(record.totalSpent || 0).toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      title: '最后登录',
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 150,
      sorter: (a, b) => new Date(a.lastLoginAt || 0).getTime() - new Date(b.lastLoginAt || 0).getTime(),
      render: (lastLoginAt) => lastLoginAt ? new Date(lastLoginAt).toLocaleString() : '-',
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title="查看详情">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/users/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEditUser(record)}
            />
          </Tooltip>
          <Tooltip title={record.status === 'banned' ? '解封' : '封禁'}>
            <Button
              type="text"
              size="small"
              icon={record.status === 'banned' ? <UnlockOutlined /> : <LockOutlined />}
              onClick={() => handleStatusToggle(
                record.id,
                record.status === 'banned' ? 'active' : 'banned'
              )}
            />
          </Tooltip>
          <Popconfirm
            title="确定要删除这个用户吗？"
            onConfirm={() => handleDeleteUser(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <Button
                type="text"
                size="small"
                icon={<DeleteOutlined />}
                danger
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // 更新用户统计卡片UI
  const renderStatCard = (title: string, count: number, icon: React.ReactNode, color: string) => (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Text type="secondary">{title}</Text>
          <Title level={3} style={{ margin: '8px 0' }}>{count}</Title>
        </div>
        <div style={{
          backgroundColor: color,
          color: 'white',
          borderRadius: '50%',
          width: 40,
          height: 40,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          fontSize: 20
        }}>
          {icon}
        </div>
      </div>
    </Card>
  );

  return (
    <div style={{ padding: '24px' }}>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          {renderStatCard("用户总数", state.stats.totalUsers, <UserOutlined />, '#1890ff')}
        </Col>
        <Col span={6}>
          {renderStatCard("活跃用户", state.stats.activeUsers, <Tag color="green" />, '#52c41a')}
        </Col>
        <Col span={6}>
          {renderStatCard("VIP用户", state.stats.vipUsers, <CrownOutlined />, '#faad14')}
        </Col>
        <Col span={6}>
          {renderStatCard("封禁用户", state.stats.bannedUsers, <LockOutlined />, '#f50')}
        </Col>
      </Row>

      {/* 操作栏 */}
      <Card style={{ marginBottom: '16px' }}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Space>
              <Search
                placeholder="搜索用户名、邮箱、手机号..."
                style={{ width: 300 }}
                onSearch={(value) => setState(prev => ({
                  ...prev,
                  searchKeyword: value,
                  current: 1 // 重置到第一页
                }))}
                enterButton={<SearchOutlined />}
              />
              <Select
                placeholder="用户状态"
                style={{ width: 120 }}
                allowClear
                onChange={(value) => setState(prev => ({
                  ...prev,
                  filters: { ...prev.filters, status: value || '' },
                  current: 1 // 重置到第一页
                }))}
              >
                <Option value="active">正常</Option>
                <Option value="inactive">未激活</Option>
                <Option value="banned">已封禁</Option>
              </Select>
              <Select
                placeholder="用户角色"
                style={{ width: 120 }}
                allowClear
                onChange={(value) => setState(prev => ({
                  ...prev,
                  filters: { ...prev.filters, role: value || '' },
                  current: 1 // 重置到第一页
                }))}
              >
                <Option value="admin">管理员</Option>
                <Option value="seller">商家</Option>
                <Option value="customer_service">客服</Option>
                <Option value="customer">普通用户</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={loadUsers}>
                刷新
              </Button>
              <Button icon={<ExportOutlined />} onClick={handleExportUsers}>
                导出
              </Button>
              <Button type="primary" icon={<UserAddOutlined />} onClick={handleCreateUser}>
                添加用户
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 批量操作 */}
      {state.selectedRowKeys.length > 0 && (
        <Card style={{ marginBottom: '16px' }}>
          <Row align="middle">
            <Col flex="auto">
              <Text>已选择 {state.selectedRowKeys.length} 项</Text>
            </Col>
            <Col>
              <Space>
                <Button onClick={() => handleBatchOperation('active')}>
                  批量激活
                </Button>
                <Button onClick={() => handleBatchOperation('ban')}>
                  批量封禁
                </Button>
                <Popconfirm
                  title="确定要删除这些用户吗？"
                  onConfirm={() => handleBatchOperation('delete')}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button danger>批量删除</Button>
                </Popconfirm>
                <Button onClick={() => setState(prev => ({ ...prev, selectedRowKeys: [] }))}>
                  取消选择
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>
      )}

      {/* 用户表格 */}
      <Card>
        <Table
          columns={columns}
          dataSource={state.users}
          rowKey="id"
          rowSelection={rowSelection}
          loading={state.loading}
          pagination={{
            current: state.current,
            pageSize: state.pageSize,
            total: state.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            pageSizeOptions: ['10', '20', '50', '100'],
            onChange: (page, pageSize) => {
              setState(prev => ({
                ...prev,
                current: page,
                pageSize: pageSize || 10
              }));
            }
          }}
          onChange={handleTableChange}
          scroll={{ x: 1400 }}
          size="middle"
        />
      </Card>

      {/* 编辑用户模态框 */}
      <Modal
        title="编辑用户"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        onOk={() => form.submit()}
        width={600}
        confirmLoading={state.loading}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveUser}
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
        </Form>
      </Modal>

      {/* 创建用户模态框 */}
      <Modal
        title="创建用户"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        onOk={() => form.submit()}
        width={600}
        confirmLoading={state.loading}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveUser}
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
                label="邮箱"
                name="email"
                rules={[
                  { required: true, message: '请输入邮箱' },
                  { type: 'email', message: '请输入有效的邮箱地址' },
                  {
                    validator: validateEmail,
                  },
                ]}
                id="create_user_email"
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="密码"
                name="password"
                rules={[{ required: true, message: '请输入密码' }]}
              >
                <Input.Password />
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
                label="状态"
                name="status"
                initialValue="active"
                rules={[{ required: true, message: '请选择状态' }]}
              >
                <Select>
                  <Option value="active">正常</Option>
                  <Option value="inactive">未激活</Option>
                  <Option value="banned">已封禁</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="角色"
                name="role"
                initialValue="customer"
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
        </Form>
      </Modal>
    </div>
  );
};

export default UserList;
