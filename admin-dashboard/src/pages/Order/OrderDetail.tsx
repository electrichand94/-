import React, { useEffect, useState } from 'react';
import {
  Card,
  Typography,
  Row,
  Col,
  Descriptions,
  Table,
  Tag,
  Button,
  Space,
  Steps,
  Timeline,
  Image,
  Divider,
  message,
  Modal,
  Form,
  Input,
  Select,
  Spin,
  InputNumber,
  Popconfirm,
  Result,
  Radio,
  AutoComplete,
  Alert,
  Tooltip,
} from 'antd';
import {
  PrinterOutlined,
  EditOutlined,
  TruckOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  CalendarOutlined,
  RollbackOutlined,
  DeleteOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import OrderService from '../../services/orderService';

const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;
const { Option } = Select;
const { TextArea } = Input;

// 物流公司数据
const SHIPPING_COMPANIES = [
  { label: '顺丰速运', value: 'SF', code: 'SF', prefix: 'SF' },
  { label: '中通快递', value: 'ZTO', code: 'ZTO', prefix: '' },
  { label: '圆通速递', value: 'YTO', code: 'YTO', prefix: 'YT' },
  { label: '韵达速递', value: 'YD', code: 'YD', prefix: '' },
  { label: '申通快递', value: 'STO', code: 'STO', prefix: '' },
  { label: '百世快递', value: 'BEST', code: 'BEST', prefix: '' },
  { label: '京东物流', value: 'JD', code: 'JD', prefix: 'JD' },
  { label: '中国邮政EMS', value: 'EMS', code: 'EMS', prefix: 'EM' },
  { label: '天天快递', value: 'TTKD', code: 'TTKD', prefix: '' },
  { label: '德邦快递', value: 'DBL', code: 'DBL', prefix: 'DB' },
  { label: '极兔速递', value: 'JT', code: 'JT', prefix: 'JT' },
  { label: '邮政快递包裹', value: 'POSTB', code: 'POSTB', prefix: '' },
  { label: '其他', value: 'OTHER', code: 'OTHER', prefix: '' }
];

// 订单商品接口
interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  specifications?: Record<string, string>;
}

interface OrderDetailProps {
  edit?: boolean;
}

// 日志信息接口
interface LogisticsInfo {
  time: string;
  status: string;
  location?: string;
  description?: string;
}

const OrderDetail: React.FC<OrderDetailProps> = ({ edit = false }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [order, setOrder] = useState<any>(null);
  const [logistics, setLogistics] = useState<LogisticsInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [actionType, setActionType] = useState<'ship' | 'refund' | 'cancel' | 'confirm'>();
  const [form] = Form.useForm();
  const [trackingLoading, setTrackingLoading] = useState(false);

  // 加载订单详情
  useEffect(() => {
    if (id) {
      loadOrderDetail();
    }
  }, [id]);

  useEffect(() => {
    // 根据是否是编辑模式设置不同的面包屑导航
    dispatch(setBreadcrumbs([
      { title: '订单管理', path: '/orders' },
      { title: '订单列表', path: '/orders' },
      { title: edit ? `编辑订单` : `订单详情` },
    ]));
  }, [dispatch, edit]);

  const loadOrderDetail = async () => {
    try {
      setLoading(true);

      try {
        // 从API获取真实订单数据
        const orderData = await OrderService.getOrder(id!);
        console.log('获取到的订单数据:', orderData);

        // 确保orderData是有效的对象
        if (!orderData || typeof orderData !== 'object') {
          throw new Error('获取到的订单数据无效');
        }

        // 设置订单数据
        setOrder(orderData);

        // 如果有物流单号，尝试获取物流信息
        if (orderData.trackingNumber) {
          loadLogisticsInfo(orderData.trackingNumber);
        } else {
          // 没有物流信息时，创建基本的订单时间线
          const basicLogistics: LogisticsInfo[] = [
            {
              time: new Date(orderData.createdAt || Date.now()).toLocaleString('zh-CN'),
              status: '订单创建',
              location: '系统',
            },
          ];

          if (orderData.isPaid && orderData.paidAt) {
            basicLogistics.push({
              time: new Date(orderData.paidAt).toLocaleString('zh-CN'),
              status: '付款确认',
              location: '系统',
            });
          }

          if (orderData.orderStatus === '已发货' && orderData.shippedAt) {
            basicLogistics.push({
              time: new Date(orderData.shippedAt).toLocaleString('zh-CN'),
              status: '商品已发货',
              location: '发货仓库',
            });
          }

          if (orderData.orderStatus === '已完成') {
            basicLogistics.push({
              time: new Date(orderData.updatedAt || Date.now()).toLocaleString('zh-CN'),
              status: '订单完成',
              location: '系统',
            });
          }

          setLogistics(basicLogistics);
        }
      } catch (error) {
        console.error('获取订单数据失败:', error);
        message.error('获取订单数据失败');
      }
    } catch (error) {
      console.error('加载订单详情失败:', error);
      message.error('加载订单详情失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载物流信息
  const loadLogisticsInfo = async (trackingNumber: string) => {
    try {
      setTrackingLoading(true);

      // 获取物流信息
      const trackingInfo = await OrderService.getOrderTracking(id!);
      console.log('获取到的物流信息:', trackingInfo);

      if (trackingInfo && trackingInfo.trackingInfo) {
        // 将物流信息转换为时间线格式
        const logisticsData = trackingInfo.trackingInfo.map(info => ({
          time: info.time,
          status: info.description,
          location: info.location,
        }));

        setLogistics(logisticsData);
      } else {
        // 如果无法获取到真实物流信息，创建一个基本的状态
        const basicLogistics: LogisticsInfo[] = [
          {
            time: new Date().toLocaleString('zh-CN'),
            status: '物流信息查询中',
            description: `物流单号: ${trackingNumber}`,
          },
        ];
        setLogistics(basicLogistics);
      }
    } catch (error) {
      console.error('加载物流信息失败:', error);
      // 不展示错误消息，只是在控制台打印
    } finally {
      setTrackingLoading(false);
    }
  };

  // 获取订单状态标签
  const getStatusTag = (status: string) => {
    const statusConfig = {
      '待付款': { color: 'orange', text: '待付款' },
      '待发货': { color: 'blue', text: '待发货' },
      '已发货': { color: 'cyan', text: '已发货' },
      '已完成': { color: 'green', text: '已完成' },
      '已取消': { color: 'red', text: '已取消' },
      '已退款': { color: 'purple', text: '已退款' },
      '退款中': { color: 'purple', text: '退款中' },
      // 兼容英文状态
      pending: { color: 'orange', text: '待付款' },
      paid: { color: 'blue', text: '已付款' },
      shipped: { color: 'cyan', text: '已发货' },
      delivered: { color: 'green', text: '已完成' },
      cancelled: { color: 'red', text: '已取消' },
      refunded: { color: 'purple', text: '已退款' },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || { color: 'default', text: status };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  // 获取支付方式标签
  const getPaymentMethodTag = (method: string) => {
    const methodConfig = {
      alipay: { color: 'blue', text: '支付宝' },
      wechat: { color: 'green', text: '微信支付' },
      credit_card: { color: 'gold', text: '信用卡' },
      cash: { color: 'default', text: '现金' },
    };
    const config = methodConfig[method as keyof typeof methodConfig] || { color: 'default', text: method };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  // 获取订单步骤
  const getOrderSteps = (order: any) => {
    const steps = [
      { title: '订单创建', status: 'finish', time: order.createdAt, icon: <CalendarOutlined />, description: new Date(order.createdAt).toLocaleString() },
      { title: '支付成功', status: order.isPaid ? 'finish' : 'wait', time: order.paidAt, icon: <DollarOutlined />, description: order.paidAt ? new Date(order.paidAt).toLocaleString() : '等待支付' },
      { title: '商品发货', status: order.orderStatus === '已发货' || order.orderStatus === '已完成' ? 'finish' : (order.isPaid ? 'wait' : 'wait'), time: order.shippedAt, icon: <TruckOutlined />, description: order.shippedAt ? new Date(order.shippedAt).toLocaleString() : '等待发货' },
      { title: '订单完成', status: order.orderStatus === '已完成' ? 'finish' : 'wait', time: order.deliveredAt, icon: <CheckCircleOutlined />, description: order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : '等待收货' },
    ];

    if (order.orderStatus === '已取消') {
      return [
        { title: '订单创建', status: 'finish', time: order.createdAt, icon: <CalendarOutlined /> },
        { title: '订单取消', status: 'error', time: order.updatedAt, icon: <CloseCircleOutlined /> },
      ];
    }

    if (order.orderStatus === '已退款' || order.orderStatus === '退款中') {
      const refundStep = {
        title: order.orderStatus === '已退款' ? '退款完成' : '退款处理中',
        status: order.orderStatus === '已退款' ? 'finish' as const : 'process' as const,
        time: order.refundInfo?.processedAt || order.refundInfo?.requestedAt || order.updatedAt,
        icon: <RollbackOutlined />,
      };

      // 查找最后一个已完成的步骤的索引
      const lastCompletedIndex = steps.findIndex(step => step.status === 'wait') - 1;

      if (lastCompletedIndex >= 0) {
        // 在最后一个已完成的步骤后插入退款步骤
        return [
          ...steps.slice(0, lastCompletedIndex + 1),
          refundStep,
        ];
      }
    }

    return steps;
  };

  // 处理操作
  const handleAction = (type: 'ship' | 'refund' | 'cancel' | 'confirm') => {
    setActionType(type);
    form.resetFields();

    if (type === 'ship' && order?.shippingAddress) {
      // 预填收货人信息
      form.setFieldsValue({
        receiverName: order.shippingAddress?.name || '',
        receiverPhone: order.shippingAddress?.phone || '',
        receiverAddress: `${order.shippingAddress?.province || ''}${order.shippingAddress?.city || ''}${order.shippingAddress?.district || ''}${order.shippingAddress?.address || ''}`,
      });
    } else if (type === 'refund') {
      // 预填退款金额
      form.setFieldsValue({
        refundAmount: order?.totalAmount || 0,
      });
    }

    setActionModalVisible(true);
  };

  // 执行操作
  const executeAction = async (values: any) => {
    if (!id || !actionType) return;

    try {
      setLoading(true);

      switch (actionType) {
        case 'ship':
          // 发货
          await OrderService.shipOrder(id, {
            trackingNumber: values.trackingNumber,
            shippingCompany: values.shippingCompany,
            notes: values.notes,
          });
          message.success('订单已成功发货');
          break;

        case 'cancel':
          // 取消订单
          await OrderService.cancelOrder(id, values.reason);
          message.success('订单已成功取消');
          break;

        case 'refund':
          // 申请退款
          await OrderService.requestRefund(id, {
            reason: values.reason,
            amount: values.refundAmount,
            items: values.items,
          });
          message.success('退款申请已提交');
          break;

        case 'confirm':
          // 确认收货
          await OrderService.confirmDelivery(id);
          message.success('已确认收货');
          break;
      }

      setActionModalVisible(false);
      // 重新加载订单信息
      loadOrderDetail();
    } catch (error) {
      console.error('操作失败:', error);
      message.error('操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 处理退款审批
  const handleRefundProcess = async (approved: boolean) => {
    if (!id) return;

    try {
      setLoading(true);

      await OrderService.processRefund(id, {
        approved,
        reason: approved ? '管理员已同意退款' : '管理员拒绝退款',
        amount: approved ? (order?.refundInfo?.amount || order?.totalAmount || 0) : 0,
      });

      message.success(approved ? '退款已批准' : '退款已拒绝');
      loadOrderDetail();
    } catch (error) {
      console.error('处理退款失败:', error);
      message.error('处理退款失败');
    } finally {
      setLoading(false);
    }
  };

  // 验证物流单号
  const validateTrackingNumber = (_: any, value: string) => {
    if (!value) {
      return Promise.reject(new Error('请输入物流单号'));
    }

    const trimmedValue = value.trim();
    if (trimmedValue.length < 6) {
      return Promise.reject(new Error('物流单号长度不能少于6位'));
    }

    // 根据不同物流公司进行验证
    const shippingCompany = form.getFieldValue('shippingCompany');
    if (shippingCompany === 'SF') {
      // 顺丰单号通常是12位或15位
      if (!/^[A-Za-z0-9]{10,15}$/.test(trimmedValue)) {
        return Promise.reject(new Error('顺丰单号格式不正确'));
      }
      // 顺丰单号通常以SF开头
      if (!trimmedValue.toUpperCase().startsWith('SF') && !trimmedValue.toUpperCase().startsWith('S')) {
        return Promise.reject(new Error('顺丰单号通常以SF开头'));
      }
    } else if (shippingCompany === 'EMS') {
      // EMS单号通常是13位
      if (!/^[A-Za-z]{1,2}[0-9]{9,13}[A-Za-z]{0,2}$/.test(trimmedValue)) {
        return Promise.reject(new Error('EMS单号格式不正确'));
      }
    } else if (shippingCompany) {
      // 一般物流单号验证
      if (!/^[A-Za-z0-9]{6,30}$/.test(trimmedValue)) {
        return Promise.reject(new Error('物流单号只能包含字母和数字，长度在6-30位之间'));
      }
    }

    return Promise.resolve();
  };

  // 获取操作模态框内容
  const getModalContent = () => {
    if (!actionType) return null;

    switch (actionType) {
      case 'ship':
        // 获取选中物流公司的前缀
        const getCompanyPrefix = () => {
          const shippingCompany = form.getFieldValue('shippingCompany');
          const company = SHIPPING_COMPANIES.find(c => c.value === shippingCompany);
          return company?.prefix || '';
        };

        return (
          <Form form={form} layout="vertical" onFinish={executeAction} requiredMark="optional">
            <Divider orientation="left">收货信息</Divider>
            <Form.Item
              label="收货人信息"
              style={{ marginBottom: 8 }}
            >
              <Input.Group compact>
                <Form.Item
                  name="receiverName"
                  noStyle
                >
                  <Input style={{ width: '40%' }} placeholder="收货人姓名" disabled />
                </Form.Item>
                <Form.Item
                  name="receiverPhone"
                  noStyle
                >
                  <Input style={{ width: '60%' }} placeholder="收货人电话" disabled />
                </Form.Item>
              </Input.Group>
            </Form.Item>

            <Form.Item
              name="receiverAddress"
              style={{ marginBottom: 16 }}
            >
              <TextArea rows={2} placeholder="收货地址" disabled />
            </Form.Item>

            <Divider orientation="left">物流信息</Divider>
            <Form.Item
              label="物流公司"
              name="shippingCompany"
              rules={[{ required: true, message: '请选择物流公司' }]}
            >
              <Select
                placeholder="选择物流公司"
                showSearch
                optionFilterProp="label"
                options={SHIPPING_COMPANIES}
              />
            </Form.Item>

            <Form.Item
              label="物流单号"
              name="trackingNumber"
              rules={[{ validator: validateTrackingNumber }]}
              extra="请仔细核对物流单号，确保准确无误"
            >
              <AutoComplete
                placeholder="请输入物流单号"
                onChange={(value) => {
                  // 如果用户删除了所有内容，添加物流公司前缀
                  if (value === '') {
                    const prefix = getCompanyPrefix();
                    if (prefix) {
                      form.setFieldsValue({ trackingNumber: prefix });
                    }
                  }
                }}
              />
            </Form.Item>

            <Form.Item label="发货备注" name="notes">
              <TextArea rows={3} placeholder="发货备注（可选）" />
            </Form.Item>

            {/* 智能提示 */}
            <Alert
              message={
                <span>
                  <strong>发货小贴士:</strong> {' '}
                  请仔细核对物流单号，确保准确无误。发货后订单状态将自动更新为"已发货"。
                </span>
              }
              type="info"
              showIcon
            />
          </Form>
        );

      case 'cancel':
        return (
          <Form form={form} layout="vertical" onFinish={executeAction}>
            <Form.Item
              label="取消原因"
              name="reason"
              rules={[{ required: true, message: '请选择取消原因' }]}
            >
              <Select placeholder="选择取消原因">
                <Option value="out_of_stock">商品缺货</Option>
                <Option value="price_error">价格错误</Option>
                <Option value="customer_request">客户要求</Option>
                <Option value="system_error">系统错误</Option>
                <Option value="other">其他原因</Option>
              </Select>
            </Form.Item>
            <Form.Item label="详细说明" name="description">
              <TextArea rows={3} placeholder="详细说明（可选）" />
            </Form.Item>
          </Form>
        );

      case 'refund':
        return (
          <Form form={form} layout="vertical" onFinish={executeAction}>
            <Form.Item
              label="退款金额"
              name="refundAmount"
              rules={[{ required: true, message: '请输入退款金额' }]}
              initialValue={order?.totalAmount || 0}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                max={order?.totalAmount || 0}
                precision={2}
                placeholder="请输入退款金额"
                addonBefore="¥"
              />
            </Form.Item>
            <Form.Item
              label="退款原因"
              name="reason"
              rules={[{ required: true, message: '请选择退款原因' }]}
            >
              <Select placeholder="选择退款原因">
                <Option value="quality_issue">质量问题</Option>
                <Option value="not_as_described">与描述不符</Option>
                <Option value="customer_regret">客户后悔</Option>
                <Option value="shipping_damage">运输损坏</Option>
                <Option value="other">其他原因</Option>
              </Select>
            </Form.Item>
            <Form.Item label="退款说明" name="description">
              <TextArea rows={3} placeholder="退款说明（可选）" />
            </Form.Item>
          </Form>
        );

      default:
        return null;
    }
  };

  // 获取模态框标题
  const getModalTitle = () => {
    if (!actionType) return '';

    const titles = {
      ship: '订单发货',
      cancel: '取消订单',
      refund: '申请退款',
      confirm: '确认收货',
    };

    return titles[actionType];
  };

  // 获取订单操作按钮
  const getActionButtons = () => {
    if (!order) return null;

    return (
      <Space>
        {/* 待发货状态 */}
        {order.orderStatus === '待发货' && (
          <>
            <Button
              type="primary"
              icon={<TruckOutlined />}
              onClick={() => handleAction('ship')}
            >
              发货
            </Button>
            <Button
              icon={<RollbackOutlined />}
              onClick={() => handleAction('refund')}
            >
              退款
            </Button>
          </>
        )}

        {/* 待付款状态 */}
        {order.orderStatus === '待付款' && (
          <Popconfirm
            title="确定要取消这个订单吗？"
            onConfirm={() => handleAction('cancel')}
            okText="确定"
            cancelText="取消"
          >
            <Button
              danger
              icon={<CloseCircleOutlined />}
            >
              取消订单
            </Button>
          </Popconfirm>
        )}

        {/* 已发货状态 */}
        {order.orderStatus === '已发货' && (
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={() => handleAction('confirm')}
          >
            确认收货
          </Button>
        )}

        {/* 退款中状态 */}
        {order.orderStatus === '退款中' && (
          <Space>
            <Popconfirm
              title="确定同意退款吗？"
              onConfirm={() => handleRefundProcess(true)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
              >
                同意退款
              </Button>
            </Popconfirm>
            <Popconfirm
              title="确定拒绝退款吗？"
              onConfirm={() => handleRefundProcess(false)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                danger
                icon={<CloseCircleOutlined />}
              >
                拒绝退款
              </Button>
            </Popconfirm>
          </Space>
        )}

        <Button icon={<PrinterOutlined />}>
          打印订单
        </Button>
      </Space>
    );
  };

  // 编辑模式下的表单部分需要修改
  const renderEditForm = () => {
    if (!edit || !order) return null;

    return (
      <Form
        layout="vertical"
        initialValues={{
          status: order.orderStatus,
          trackingNumber: order.trackingNumber || '',
          shippingCompany: order.shippingCompany || '',
          remark: order.remark || '',
        }}
        onFinish={async (values) => {
          try {
            setLoading(true);
            await OrderService.updateOrder(id!, values);
            message.success('订单更新成功');
            navigate(-1);
          } catch (error) {
            console.error('更新订单失败:', error);
            message.error('更新订单失败');
          } finally {
            setLoading(false);
          }
        }}
        style={{ marginBottom: '24px' }}
      >
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item label="订单状态" name="status" rules={[{ required: true, message: '请选择订单状态' }]}>
              <Select>
                <Option value="待付款">待付款</Option>
                <Option value="待发货">待发货</Option>
                <Option value="已发货">已发货</Option>
                <Option value="已完成">已完成</Option>
                <Option value="已取消">已取消</Option>
                <Option value="退款中">退款中</Option>
                <Option value="已退款">已退款</Option>
              </Select>
            </Form.Item>
          </Col>

          {/* 根据不同状态显示不同的表单项 */}
          {order.orderStatus === '待发货' || order.orderStatus === '已发货' ? (
            <>
              <Col span={16}>
                <Alert
                  message="请注意：此处只修改订单信息，不会实际执行发货操作。如需发货，请使用页面顶部的「发货」按钮。"
                  type="warning"
                  showIcon
                  style={{ marginBottom: '16px' }}
                />
              </Col>
              <Col span={8}>
                <Form.Item
                  label={
                    <span>物流单号
                      <Tooltip title="如需完整的发货流程，请使用页面顶部的「发货」按钮">
                        <InfoCircleOutlined style={{ marginLeft: 4 }} />
                      </Tooltip>
                    </span>
                  }
                  name="trackingNumber"
                >
                  <Input placeholder="请输入物流单号" />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="快递公司" name="shippingCompany">
                  <Select
                    placeholder="选择物流公司"
                    showSearch
                    optionFilterProp="label"
                    options={SHIPPING_COMPANIES}
                  />
                </Form.Item>
              </Col>
            </>
          ) : null}

          {/* 退款相关表单项 */}
          {order.orderStatus === '退款中' && (
            <>
              <Col span={8}>
                <Form.Item label="退款操作" name="refundAction">
                  <Radio.Group>
                    <Radio value="approve">同意退款</Radio>
                    <Radio value="reject">拒绝退款</Radio>
                  </Radio.Group>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="退款原因" name="refundReason">
                  <Input disabled={true} />
                </Form.Item>
              </Col>
            </>
          )}
        </Row>

        <Form.Item label="备注" name="remark">
          <TextArea rows={3} placeholder="订单备注信息" />
        </Form.Item>

        {/* 操作按钮 */}
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存修改
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate(-1)}>
            返回
          </Button>
        </Form.Item>
      </Form>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Result
          status="warning"
          title="订单不存在"
          subTitle="未找到该订单信息，请检查订单号是否正确"
          extra={
            <Button type="primary" onClick={() => navigate('/orders')}>
              返回订单列表
            </Button>
          }
        />
      </div>
    );
  }

  // 确保关键字段有默认值
  const safeOrder = {
    ...order,
    orderStatus: order.orderStatus || '未知状态',
    totalAmount: order.totalAmount || 0,
    discountAmount: order.discountAmount || 0,
    shippingFee: order.shippingFee || 0,
    items: order.items || [],
    orderItems: order.orderItems || order.items || [],
    shopName: order.shopName || '未知店铺',
    paymentMethod: order.paymentMethod || '未知支付方式',
    createdAt: order.createdAt || new Date().toISOString(),
    updatedAt: order.updatedAt || new Date().toISOString(),
  };

  const steps = getOrderSteps(safeOrder);
  const currentStep = steps.findIndex(step => step.status === 'wait');
  const orderItems = safeOrder.orderItems || safeOrder.items || [];

  // 定义一个本地占位符图片
  const placeholderImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjYwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGFsaWdubWVudC1iYXNlbGluZT0ibWlkZGxlIiBmaWxsPSIjOTk5OTk5Ij7llYblk4E8L3RleHQ+PC9zdmc+';

  // 商品表格列定义
  const itemColumns = [
    {
      title: '商品信息',
      key: 'product',
      render: (item: OrderItem) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Image
            src={item.productImage || placeholderImage}
            alt={item.productName || '商品'}
            width={60}
            height={60}
            style={{ borderRadius: 4, marginRight: 12, objectFit: 'cover' }}
            fallback={placeholderImage}
            onError={(e) => {
              e.currentTarget.src = placeholderImage;
            }}
          />
          <div>
            <div style={{ fontWeight: 500, marginBottom: 4 }}>
              {item.productName || '未知商品'}
            </div>
            {item.specifications && Object.keys(item.specifications).length > 0 && (
              <div style={{ fontSize: 12, color: '#666' }}>
                {Object.entries(item.specifications).map(([key, value]) => (
                  <span key={key} style={{ marginRight: 8 }}>
                    {key}: {value || '-'}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: '单价',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (price: number) => `¥${(price || 0).toFixed(2)}`,
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 80,
    },
    {
      title: '小计',
      key: 'subtotal',
      width: 100,
      render: (item: OrderItem) => {
        const price = item.price || 0;
        const quantity = item.quantity || 0;
        return `¥${(price * quantity).toFixed(2)}`;
      },
    },
  ];

  return (
    <div className="order-detail-page">
      <Card
        title={
          <Space align="center" size={16}>
            <Typography.Text strong style={{ fontSize: 16 }}>
              {edit ? '编辑订单' : '订单详情'}
              <Tag color="blue" style={{ marginLeft: 8 }}>
                {safeOrder.orderNo}
              </Tag>
            </Typography.Text>
            {getStatusTag(safeOrder.orderStatus)}
          </Space>
        }
        extra={getActionButtons()}
      >
        {/* 订单进度 */}
        <Steps
          current={currentStep === -1 ? steps.length - 1 : currentStep}
          size="small"
          status={safeOrder.orderStatus === '已取消' ? 'error' : undefined}
          style={{ marginBottom: '24px' }}
        >
          {steps.map(item => (
            <Step
              key={item.title}
              title={item.title}
              description={item.description}
              icon={item.icon}
              status={item.status as any}
            />
          ))}
        </Steps>

        {/* 编辑模式表单 */}
        {edit && renderEditForm()}

        {/* 退款信息 */}
        {safeOrder.refundInfo && (
          <Card
            title={
              <Space>
                <RollbackOutlined />
                退款信息
              </Space>
            }
            style={{ marginBottom: '24px' }}
            bordered={false}
            type="inner"
          >
            <Descriptions column={2} size="small">
              <Descriptions.Item label="退款状态">
                <Tag color={safeOrder.orderStatus === '已退款' ? 'green' : 'gold'}>
                  {safeOrder.orderStatus === '已退款' ? '已退款' : '退款处理中'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="申请时间">
                {safeOrder.refundInfo.requestedAt ? new Date(safeOrder.refundInfo.requestedAt).toLocaleString() : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="退款原因">
                {safeOrder.refundInfo.reason || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="退款金额">
                ¥{safeOrder.refundInfo?.amount ? safeOrder.refundInfo.amount.toFixed(2) : (safeOrder.totalAmount || 0).toFixed(2)}
              </Descriptions.Item>
              {safeOrder.refundInfo && safeOrder.refundInfo.description && (
                <Descriptions.Item label="详细说明" span={2}>
                  {safeOrder.refundInfo.description}
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        )}

        {/* 基本信息 */}
        <Row gutter={24}>
          <Col span={12}>
            <Descriptions title="订单信息" bordered column={1} size="small">
              <Descriptions.Item label="订单编号">{safeOrder.orderNo}</Descriptions.Item>
              <Descriptions.Item label="订单状态">{getStatusTag(safeOrder.orderStatus)}</Descriptions.Item>
              <Descriptions.Item label="支付方式">{getPaymentMethodTag(safeOrder.paymentMethod)}</Descriptions.Item>
              <Descriptions.Item label="支付状态">
                <Tag color={safeOrder.isPaid ? 'green' : 'orange'}>
                  {safeOrder.isPaid ? '已支付' : '未支付'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="物流单号">
                {safeOrder.trackingNumber ? (
                  <Space>
                    <Tag color="blue">{safeOrder.trackingNumber}</Tag>
                    {safeOrder.shippingCompany && (
                      <Tag color="cyan">
                        {SHIPPING_COMPANIES.find(company =>
                          company.value === safeOrder.shippingCompany ||
                          company.value === safeOrder.shippingCompany?.toUpperCase()
                        )?.label || safeOrder.shippingCompany}
                      </Tag>
                    )}
                  </Space>
                ) : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="备注">
                {safeOrder.remark || '-'}
              </Descriptions.Item>
            </Descriptions>
          </Col>
          <Col span={12}>
            <Descriptions title="用户信息" bordered column={1} size="small">
              <Descriptions.Item label="用户姓名">{safeOrder.userName || '未知用户'}</Descriptions.Item>
              <Descriptions.Item label="用户ID">{safeOrder.userId || '-'}</Descriptions.Item>
              {safeOrder.shippingAddress ? (
                <>
                  <Descriptions.Item label="收货人">{safeOrder.shippingAddress.name || '-'}</Descriptions.Item>
                  <Descriptions.Item label="联系电话">
                    <Space>
                      <PhoneOutlined />
                      {safeOrder.shippingAddress.phone || '-'}
                    </Space>
                  </Descriptions.Item>
                  <Descriptions.Item label="收货地址">
                    <Space>
                      <EnvironmentOutlined />
                      {safeOrder.shippingAddress.province || ''}{safeOrder.shippingAddress.city || ''}{safeOrder.shippingAddress.district || ''}{safeOrder.shippingAddress.address || ''}
                    </Space>
                  </Descriptions.Item>
                </>
              ) : (
                <Descriptions.Item label="收货信息">未提供收货信息</Descriptions.Item>
              )}
              <Descriptions.Item label="店铺">{safeOrder.shopName || '-'}</Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>
      </Card>

      {/* 商品信息 */}
      <Card title="商品信息" style={{ marginBottom: '24px' }}>
        <Table
          columns={itemColumns}
          dataSource={orderItems}
          rowKey="id"
          pagination={false}
          size="small"
        />

        <Divider />

        <Row justify="end">
          <Col span={8}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ marginBottom: '8px' }}>
                <Text>商品总额: </Text>
                <Text strong>¥{(safeOrder.totalAmount || 0).toFixed(2)}</Text>
              </div>
              {safeOrder.discountAmount > 0 && (
                <div style={{ marginBottom: '8px' }}>
                  <Text>优惠金额: </Text>
                  <Text strong style={{ color: '#52c41a' }}>-¥{(safeOrder.discountAmount || 0).toFixed(2)}</Text>
                </div>
              )}
              {safeOrder.shippingFee > 0 && (
                <div style={{ marginBottom: '8px' }}>
                  <Text>运费: </Text>
                  <Text strong>¥{(safeOrder.shippingFee || 0).toFixed(2)}</Text>
                </div>
              )}
              <div style={{ fontSize: '16px', marginBottom: '8px' }}>
                <Text>实付金额: </Text>
                <Text strong style={{ color: '#f50', fontSize: '18px' }}>
                  ¥{((safeOrder.totalAmount || 0) - (safeOrder.discountAmount || 0) + (safeOrder.shippingFee || 0)).toFixed(2)}
                </Text>
              </div>
            </div>
          </Col>
        </Row>
      </Card>

      {/* 物流信息 */}
      {(safeOrder.trackingNumber || logistics.length > 0) && (
        <Card title={
          <Space>
            <TruckOutlined />
            物流跟踪
            {safeOrder.trackingNumber && <Tag color="blue">{safeOrder.trackingNumber}</Tag>}
          </Space>
        }>
          {trackingLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
              <Spin size="small" tip="加载物流信息中..." />
            </div>
          ) : (
            <Timeline>
              {logistics.map((item, index) => (
                <Timeline.Item
                  key={index}
                  color={index === 0 ? 'green' : 'blue'}
                  dot={index === 0 ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.status}</div>
                    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                      {item.time} {item.location && `· ${item.location}`}
                    </div>
                    {item.description && (
                      <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                        {item.description}
                      </div>
                    )}
                  </div>
                </Timeline.Item>
              ))}
            </Timeline>
          )}
        </Card>
      )}

      {/* 统一的操作模态框 */}
      <Modal
        title={getModalTitle()}
        open={actionModalVisible}
        onCancel={() => setActionModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={loading}
        width={500}
        destroyOnClose
      >
        {getModalContent()}
      </Modal>
    </div>
  );
};

export default OrderDetail;
