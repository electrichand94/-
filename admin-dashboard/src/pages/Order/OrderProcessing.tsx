import React, { useEffect, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  message,
  Row,
  Col,
  Statistic,
  Badge,
  Typography,
  Tooltip,
  Popconfirm,
  Steps,
  DatePicker,
  InputNumber,
  Spin,
  AutoComplete,
  Divider,
  Alert,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  TruckOutlined,
  DollarOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  SendOutlined,
  UndoOutlined,
  SyncOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import type { ColumnsType, TableRowSelection } from 'antd/es/table';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import OrderService from '../../services/orderService';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { Step } = Steps;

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

interface Order {
  id: string;
  orderNo: string;
  userName: string;
  userId: string;
  shopName: string;
  shopId?: string;
  totalAmount: number;
  finalAmount: number;
  status: string;
  orderStatus: string;
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  isPaid: boolean;
  isDelivered: boolean;
  createdAt: string;
  updatedAt: string;
  trackingNumber?: string;
  shippingCompany?: string;
  shippingAddress?: {
    name: string;
    phone: string;
    address: string;
    province?: string;
    city?: string;
    district?: string;
  };
  items: Array<{
    id: string;
    productId: string;
    name: string;
    image?: string;
    productName: string;
    quantity: number;
    price: number;
  }>;
  refundInfo?: {
    status: string;
    reason: string;
    description?: string;
    amount?: number;
    requestedAt?: string;
    processedAt?: string;
  };
}

interface ProcessingAction {
  type: 'ship' | 'cancel' | 'refund' | 'confirm' | 'reject_refund' | 'approve_refund';
  orderIds: string[];
  data?: any;
}

// 批量发货接口
interface BatchShippingData {
  orderIds: string[];
  trackingNumbers: Record<string, string>;
  shippingCompany: string;
  notes?: string;
}

const OrderProcessing: React.FC = () => {
  const dispatch = useAppDispatch();
  const [form] = Form.useForm();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [currentAction, setCurrentAction] = useState<ProcessingAction | null>(null);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [stats, setStats] = useState({
    pending: 0,
    paid: 0,
    shipped: 0,
    refundRequested: 0,
    pendingAmount: 0,
  });

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '订单管理' },
      { title: '订单处理' },
    ]));
  }, [dispatch]);

  useEffect(() => {
    loadOrders();
  }, []);

  // 加载待处理订单
  const loadOrders = async () => {
    try {
      setLoading(true);

      // 调用API获取订单数据
      const response = await OrderService.getPendingOrders({ page: 1, limit: 50 });
      console.log('获取到的订单数据:', response);

      if (response && response.data) {
        setOrders(response.data);

        // 计算统计数据
        const pendingCount = response.data.filter(o => o.orderStatus === '待付款').length;
        const paidCount = response.data.filter(o => o.orderStatus === '待发货').length;
        const shippedCount = response.data.filter(o => o.orderStatus === '已发货').length;
        const refundCount = response.data.filter(o => o.orderStatus === '退款中').length;
        const pendingAmount = response.data
          .filter(o => o.orderStatus === '待发货')
          .reduce((sum, order) => sum + (order.totalAmount || 0), 0);

        setStats({
          pending: pendingCount,
          paid: paidCount,
          shipped: shippedCount,
          refundRequested: refundCount,
          pendingAmount: pendingAmount,
        });
      }
    } catch (error) {
      console.error('加载订单数据失败:', error);
      message.error('加载订单数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取状态标签
  const getStatusTag = (status: string) => {
    const statusConfig = {
      '待付款': { color: 'orange', text: '待付款' },
      '待发货': { color: 'blue', text: '待发货' },
      '已发货': { color: 'cyan', text: '已发货' },
      '已完成': { color: 'green', text: '已完成' },
      '已取消': { color: 'red', text: '已取消' },
      '已退款': { color: 'purple', text: '已退款' },
      '退款中': { color: 'gold', text: '退款中' },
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

  // 处理订单操作
  const handleOrderAction = (action: ProcessingAction, order?: Order) => {
    setCurrentAction(action);
    setCurrentOrder(order || null);
    form.resetFields();

    // 如果是单个订单操作，预填表单数据
    if (order && action.type === 'ship' && order.shippingAddress) {
      form.setFieldsValue({
        receiverName: order.shippingAddress.name,
        receiverPhone: order.shippingAddress.phone,
        receiverAddress: order.shippingAddress.address,
        batchMode: 'same' // 默认批量模式为相同单号
      });
    } else if (action.type === 'ship' && action.orderIds.length > 1) {
      // 如果是批量发货，设置默认批量模式
      form.setFieldsValue({
        batchMode: 'same'
      });
    }

    setActionModalVisible(true);
  };

  // 执行订单操作
  const executeAction = async (values: any) => {
    try {
      if (!currentAction) return;
      setLoading(true);

      const { type, orderIds } = currentAction;

      switch (type) {
        case 'ship':
          if (orderIds.length === 1) {
            // 单个订单发货
            const orderId = orderIds[0];
            await OrderService.shipOrder(orderId, {
              trackingNumber: values.trackingNumber.trim(),
              shippingCompany: values.shippingCompany,
              notes: values.notes,
            });
            message.success(`订单 ${orderId} 已成功发货`);
          } else {
            // 批量发货 - 相同物流公司、不同单号
            if (values.batchMode === 'different') {
              // 构建每个订单对应的物流单号映射
              const trackingNumbers: Record<string, string> = {};
              orderIds.forEach((orderId: string) => {
                trackingNumbers[orderId] = values[`tracking_${orderId}`].trim();
              });

              await OrderService.batchShipOrders({
                orderIds,
                trackingNumbers,
                shippingCompany: values.shippingCompany,
                notes: values.notes
              });
            } else {
              // 批量发货 - 相同物流公司、相同单号
              for (const orderId of orderIds) {
                await OrderService.shipOrder(orderId, {
                  trackingNumber: values.trackingNumber.trim(),
                  shippingCompany: values.shippingCompany,
                  notes: values.notes,
                });
              }
            }
            message.success(`${orderIds.length}个订单已成功发货`);
          }
          break;

        case 'cancel':
          await OrderService.cancelOrder(orderId, values.reason);
          message.success(`订单 ${orderId} 已成功取消`);
          break;

        case 'refund':
          await OrderService.requestRefund(orderId, {
            reason: values.reason,
            amount: values.refundAmount,
            items: values.items,
          });
          message.success(`订单 ${orderId} 退款申请已提交`);
          break;

        case 'approve_refund':
          await OrderService.processRefund(orderId, {
            approved: true,
            reason: values.reason,
            amount: values.refundAmount,
          });
          message.success(`订单 ${orderId} 退款已批准`);
          break;

        case 'reject_refund':
          await OrderService.processRefund(orderId, {
            approved: false,
            reason: values.reason,
          });
          message.success(`订单 ${orderId} 退款已拒绝`);
          break;

        case 'confirm':
          await OrderService.confirmDelivery(orderId);
          message.success(`订单 ${orderId} 已确认收货`);
          break;
      }

      setActionModalVisible(false);
      setSelectedRowKeys([]);
      loadOrders();
    } catch (error) {
      console.error('执行操作失败:', error);
      message.error('操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 行选择
  const rowSelection: TableRowSelection<Order> = {
    selectedRowKeys,
    onChange: setSelectedRowKeys,
    getCheckboxProps: (record) => ({
      disabled: record.orderStatus === '已完成' || record.orderStatus === '已取消',
    }),
  };

  // 表格列定义
  const columns: ColumnsType<Order> = [
    {
      title: '订单信息',
      key: 'orderInfo',
      width: 200,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>
            {record.orderNo}
          </div>
          <div style={{ fontSize: 12, color: '#666' }}>
            {new Date(record.createdAt).toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      title: '用户信息',
      key: 'userInfo',
      width: 150,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.userName}</div>
          <div style={{ fontSize: 12, color: '#666' }}>
            ID: {record.userId}
          </div>
          {record.shippingAddress && (
            <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              {record.shippingAddress.name} {record.shippingAddress.phone}
            </div>
          )}
        </div>
      ),
    },
    {
      title: '商品信息',
      key: 'products',
      width: 250,
      render: (_, record) => (
        <div>
          {record.items?.slice(0, 2).map((item, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', marginBottom: index < 1 ? 4 : 0 }}>
              <img
                src={item.image || 'https://via.placeholder.com/30x30/f0f0f0/999999?text=商品'}
                alt={item.name || item.productName}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 4,
                  marginRight: 8,
                  objectFit: 'cover',
                  backgroundColor: '#f5f5f5'
                }}
                onError={(e) => {
                  e.currentTarget.src = 'https://via.placeholder.com/30x30/f0f0f0/999999?text=商品';
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12 }}>{item.name || item.productName}</div>
                <div style={{ fontSize: 11, color: '#666' }}>
                  ¥{item.price} × {item.quantity}
                </div>
              </div>
            </div>
          ))}
          {record.items?.length > 2 && (
            <div style={{ fontSize: 12, color: '#666' }}>
              等{record.items.length}件商品
            </div>
          )}
        </div>
      ),
    },
    {
      title: '订单金额',
      key: 'amount',
      width: 120,
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, color: '#f50' }}>
            ¥{record.totalAmount?.toFixed(2) || '0.00'}
          </div>
          <div style={{ fontSize: 12, color: record.isPaid ? '#52c41a' : '#999' }}>
            {record.isPaid ? '已支付' : '未支付'}
          </div>
        </div>
      ),
    },
    {
      title: '订单状态',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      width: 100,
      filters: [
        { text: '待付款', value: '待付款' },
        { text: '待发货', value: '待发货' },
        { text: '已发货', value: '已发货' },
        { text: '已完成', value: '已完成' },
        { text: '已取消', value: '已取消' },
        { text: '已退款', value: '已退款' },
        { text: '退款中', value: '退款中' },
      ],
      render: (status) => getStatusTag(status),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          {/* 待发货状态的订单 */}
          {record.orderStatus === '待发货' && (
            <Button
              type="primary"
              size="small"
              icon={<TruckOutlined />}
              onClick={() => handleOrderAction({
                type: 'ship',
                orderIds: [record.id],
              }, record)}
            >
              发货
            </Button>
          )}

          {/* 待付款状态的订单 */}
          {record.orderStatus === '待付款' && (
            <Popconfirm
              title="确定要取消这个订单吗？"
              onConfirm={() => handleOrderAction({
                type: 'cancel',
                orderIds: [record.id],
              }, record)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                size="small"
                danger
                icon={<CloseOutlined />}
              >
                取消
              </Button>
            </Popconfirm>
          )}

          {/* 已发货状态的订单 */}
          {record.orderStatus === '已发货' && (
            <Button
              size="small"
              type="primary"
              icon={<CheckOutlined />}
              onClick={() => handleOrderAction({
                type: 'confirm',
                orderIds: [record.id],
              }, record)}
            >
              确认收货
            </Button>
          )}

          {/* 退款中状态的订单 */}
          {record.orderStatus === '退款中' && (
            <Space>
              <Button
                size="small"
                type="primary"
                onClick={() => handleOrderAction({
                  type: 'approve_refund',
                  orderIds: [record.id],
                }, record)}
              >
                同意退款
              </Button>
              <Button
                size="small"
                danger
                onClick={() => handleOrderAction({
                  type: 'reject_refund',
                  orderIds: [record.id],
                }, record)}
              >
                拒绝
              </Button>
            </Space>
          )}

          {/* 已付款但未发货的订单可以退款 */}
          {record.orderStatus === '待发货' && (
            <Button
              size="small"
              icon={<UndoOutlined />}
              onClick={() => handleOrderAction({
                type: 'refund',
                orderIds: [record.id],
              }, record)}
            >
              退款
            </Button>
          )}
        </Space>
      ),
    },
  ];

  // 获取操作模态框内容
  const getModalContent = () => {
    if (!currentAction) return null;

    const { type } = currentAction;

    switch (type) {
      case 'ship':
        const isMultipleShipping = currentAction.orderIds.length > 1;
        const batchMode = Form.useWatch('batchMode', form);
        const selectedShippingCompany = Form.useWatch('shippingCompany', form);

        // 获取选中物流公司的前缀
        const getCompanyPrefix = () => {
          const company = SHIPPING_COMPANIES.find(c => c.value === selectedShippingCompany);
          return company?.prefix || '';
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
          if (selectedShippingCompany === 'SF') {
            // 顺丰单号通常是12位或15位
            if (!/^[A-Za-z0-9]{10,15}$/.test(trimmedValue)) {
              return Promise.reject(new Error('顺丰单号格式不正确'));
            }
            // 顺丰单号通常以SF开头
            if (!trimmedValue.toUpperCase().startsWith('SF') && !trimmedValue.toUpperCase().startsWith('S')) {
              return Promise.reject(new Error('顺丰单号通常以SF开头'));
            }
          } else if (selectedShippingCompany === 'EMS') {
            // EMS单号通常是13位
            if (!/^[A-Za-z]{1,2}[0-9]{9,13}[A-Za-z]{0,2}$/.test(trimmedValue)) {
              return Promise.reject(new Error('EMS单号格式不正确'));
            }
          } else if (selectedShippingCompany) {
            // 一般物流单号验证
            if (!/^[A-Za-z0-9]{6,30}$/.test(trimmedValue)) {
              return Promise.reject(new Error('物流单号只能包含字母和数字，长度在6-30位之间'));
            }
          }

          return Promise.resolve();
        };

        return (
          <Form form={form} layout="vertical" onFinish={executeAction} requiredMark="optional">
            {/* 收货信息部分 */}
            <Divider orientation="left">收货信息</Divider>
            <Form.Item label="收货人信息" style={{ marginBottom: 8 }}>
              <Input.Group compact>
                <Form.Item name="receiverName" noStyle>
                  <Input style={{ width: '40%' }} placeholder="收货人姓名" disabled />
                </Form.Item>
                <Form.Item name="receiverPhone" noStyle>
                  <Input style={{ width: '60%' }} placeholder="收货人电话" disabled />
                </Form.Item>
              </Input.Group>
            </Form.Item>

            <Form.Item name="receiverAddress" style={{ marginBottom: 16 }}>
              <Input.TextArea rows={2} placeholder="收货地址" disabled />
            </Form.Item>

            {/* 物流信息部分 */}
            <Divider orientation="left">物流信息</Divider>

            {/* 批量发货模式选择 */}
            {isMultipleShipping && (
              <Form.Item
                label="批量发货模式"
                name="batchMode"
                tooltip="选择相同单号将对所有订单使用相同的物流单号，选择不同单号需要为每个订单单独输入物流单号"
              >
                <Select>
                  <Select.Option value="same">相同物流单号</Select.Option>
                  <Select.Option value="different">不同物流单号</Select.Option>
                </Select>
              </Form.Item>
            )}

            {/* 物流公司选择 */}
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

            {/* 单个物流单号或批量相同物流单号 */}
            {(!isMultipleShipping || batchMode === 'same') && (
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
                    if (value === '' && selectedShippingCompany) {
                      const prefix = getCompanyPrefix();
                      if (prefix) {
                        form.setFieldsValue({ trackingNumber: prefix });
                      }
                    }
                  }}
                />
              </Form.Item>
            )}

            {/* 多个物流单号（批量不同单号模式） */}
            {isMultipleShipping && batchMode === 'different' && (
              <div style={{ maxHeight: '200px', overflow: 'auto', marginBottom: '16px' }}>
                <Alert
                  message="请为每个订单输入物流单号"
                  type="info"
                  showIcon
                  style={{ marginBottom: '16px' }}
                />
                {currentAction.orderIds.map((orderId, index) => {
                  const orderInfo = orders.find(o => o.id === orderId);
                  return (
                    <Form.Item
                      key={orderId}
                      label={`订单 ${orderInfo?.orderNo || orderId} 的物流单号`}
                      name={`tracking_${orderId}`}
                      rules={[{ validator: validateTrackingNumber }]}
                    >
                      <Input placeholder={`订单${index + 1}的物流单号`} />
                    </Form.Item>
                  );
                })}
              </div>
            )}

            {/* 发货备注 */}
            <Form.Item label="发货备注" name="notes">
              <TextArea rows={3} placeholder="发货备注（可选）" />
            </Form.Item>

            {/* 智能提示 */}
            {selectedShippingCompany && (
              <Alert
                message={
                  <span>
                    <strong>发货小贴士:</strong> {' '}
                    {SHIPPING_COMPANIES.find(c => c.value === selectedShippingCompany)?.label}
                    {selectedShippingCompany === 'SF' ? ' 支持运单号识别，单号以SF开头' : ''}
                    {selectedShippingCompany === 'EMS' ? ' 支持运单号识别，单号通常是13位' : ''}
                  </span>
                }
                type="info"
                showIcon
              />
            )}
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
              initialValue={currentOrder?.totalAmount}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                max={currentOrder?.totalAmount}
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

      case 'approve_refund':
        return (
          <Form form={form} layout="vertical" onFinish={executeAction}>
            <Form.Item
              label="退款金额"
              name="refundAmount"
              rules={[{ required: true, message: '请输入退款金额' }]}
              initialValue={currentOrder?.refundInfo?.amount || currentOrder?.totalAmount}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                max={currentOrder?.totalAmount}
                precision={2}
                placeholder="请输入退款金额"
                addonBefore="¥"
              />
            </Form.Item>
            <Form.Item label="退款备注" name="reason">
              <TextArea rows={3} placeholder="退款备注（可选）" />
            </Form.Item>
          </Form>
        );

      case 'reject_refund':
        return (
          <Form form={form} layout="vertical" onFinish={executeAction}>
            <Form.Item
              label="拒绝原因"
              name="reason"
              rules={[{ required: true, message: '请输入拒绝原因' }]}
            >
              <TextArea rows={3} placeholder="请输入拒绝退款的原因" />
            </Form.Item>
          </Form>
        );

      default:
        return null;
    }
  };

  const getModalTitle = () => {
    if (!currentAction) return '';

    const actionNames = {
      ship: '订单发货',
      cancel: '取消订单',
      refund: '申请退款',
      approve_refund: '批准退款',
      reject_refund: '拒绝退款',
      confirm: '确认收货',
    };

    return `${actionNames[currentAction.type]} (订单号: ${currentOrder?.orderNo || '未知'})`;
  };

  return (
    <div style={{ padding: '24px' }}>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="待付款"
              value={stats.pending}
              valueStyle={{ color: '#faad14' }}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="待发货"
              value={stats.paid}
              valueStyle={{ color: '#1890ff' }}
              prefix={<TruckOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已发货"
              value={stats.shipped}
              valueStyle={{ color: '#52c41a' }}
              prefix={<SendOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理金额"
              value={stats.pendingAmount}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#f50' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 批量操作栏 */}
      <Card style={{ marginBottom: '16px' }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Text>已选择 {selectedRowKeys.length} 个订单</Text>
              {selectedRowKeys.length > 0 && (
                <>
                  <Button
                    type="primary"
                    icon={<TruckOutlined />}
                    onClick={() => {
                      // 检查选择的所有订单是否都是待发货状态
                      const selectedOrders = orders.filter(order => selectedRowKeys.includes(order.id));
                      const allPending = selectedOrders.every(order => order.orderStatus === '待发货');

                      if (!allPending) {
                        message.error('批量发货只能处理"待发货"状态的订单');
                        return;
                      }

                      handleOrderAction({
                        type: 'ship',
                        orderIds: selectedOrders.map(order => order.id)
                      });
                    }}
                    disabled={selectedRowKeys.length === 0}
                  >
                    批量发货
                  </Button>
                </>
              )}
            </Space>
          </Col>
          <Col>
            <Button
              icon={<SyncOutlined />}
              onClick={loadOrders}
              loading={loading}
            >
              刷新
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 订单表格 */}
      <Card>
        {loading && !orders.length ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <Spin size="large" tip="加载订单数据中..." />
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={orders}
            rowKey="id"
            rowSelection={rowSelection}
            loading={loading}
            pagination={{
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            }}
          />
        )}
      </Card>

      {/* 操作模态框 */}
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

export default OrderProcessing;
