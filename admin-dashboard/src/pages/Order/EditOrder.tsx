import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  Select,
  Button,
  message,
  Spin,
  Divider,
  Row,
  Col,
  Alert,
  Tabs,
  Space,
  Typography,
  Tag,
  Modal,
  AutoComplete
} from 'antd';
import {
  SaveOutlined,
  RollbackOutlined,
  TruckOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import OrderService from '../../services/orderService';

const { TextArea } = Input;
const { Option } = Select;
const { Title, Text } = Typography;
const { TabPane } = Tabs;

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

// 订单状态选项
const ORDER_STATUS_OPTIONS = [
  { label: '待付款', value: '待付款' },
  { label: '待发货', value: '待发货' },
  { label: '已发货', value: '已发货' },
  { label: '已完成', value: '已完成' },
  { label: '已取消', value: '已取消' },
  { label: '退款中', value: '退款中' },
  { label: '已退款', value: '已退款' }
];

// 状态标签配置
const STATUS_TAG_CONFIG = {
  '待付款': { color: 'orange', text: '待付款' },
  '待发货': { color: 'blue', text: '待发货' },
  '已发货': { color: 'cyan', text: '已发货' },
  '已完成': { color: 'green', text: '已完成' },
  '已取消': { color: 'red', text: '已取消' },
  '已退款': { color: 'purple', text: '已退款' },
  '退款中': { color: 'gold', text: '退款中' }
};

const EditOrder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [form] = Form.useForm();
  const [shipForm] = Form.useForm();

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [shipModalVisible, setShipModalVisible] = useState(false);

  // 设置面包屑
  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '订单管理', path: '/orders' },
      { title: '订单列表', path: '/orders' },
      { title: `编辑订单` },
    ]));
  }, [dispatch]);

  // 加载订单详情
  useEffect(() => {
    const loadOrderDetail = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const orderData = await OrderService.getOrder(id);
        setOrder(orderData);

        // 初始化表单数据
        form.setFieldsValue({
          orderStatus: orderData.orderStatus || '',
          trackingNumber: orderData.trackingNumber || '',
          shippingCompany: orderData.shippingCompany || '',
          remark: orderData.remark || ''
        });
      } catch (error) {
        console.error('获取订单详情失败:', error);
        message.error('获取订单详情失败');
      } finally {
        setLoading(false);
      }
    };

    loadOrderDetail();
  }, [id, form]);

  // 处理表单提交
  const handleSubmit = async (values: any) => {
    if (!id) return;

    try {
      setSaving(true);
      await OrderService.updateOrder(id, values);
      message.success('订单更新成功');
      navigate('/orders');
    } catch (error) {
      console.error('更新订单失败:', error);
      message.error('更新订单失败');
    } finally {
      setSaving(false);
    }
  };

  // 打开发货模态框
  const showShipModal = () => {
    if (!order?.shippingAddress) {
      message.warning('订单没有收货地址信息');
      return;
    }

    // 初始化发货表单
    shipForm.setFieldsValue({
      receiverName: order.shippingAddress?.name || '',
      receiverPhone: order.shippingAddress?.phone || '',
      receiverAddress: `${order.shippingAddress?.province || ''}${order.shippingAddress?.city || ''}${order.shippingAddress?.district || ''}${order.shippingAddress?.address || ''}`,
      shippingCompany: '',
      trackingNumber: ''
    });

    setShipModalVisible(true);
  };

  // 处理发货
  const handleShip = async (values: any) => {
    if (!id) return;

    try {
      setSaving(true);
      await OrderService.shipOrder(id, {
        trackingNumber: values.trackingNumber.trim(),
        shippingCompany: values.shippingCompany,
        notes: values.notes
      });

      message.success('订单已成功发货');
      setShipModalVisible(false);

      // 重新加载订单数据
      const orderData = await OrderService.getOrder(id);
      setOrder(orderData);

      // 更新表单数据
      form.setFieldsValue({
        orderStatus: orderData.orderStatus,
        trackingNumber: orderData.trackingNumber,
        shippingCompany: orderData.shippingCompany
      });
    } catch (error) {
      console.error('发货失败:', error);
      message.error('发货失败，请重试');
    } finally {
      setSaving(false);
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
    const shippingCompany = shipForm.getFieldValue('shippingCompany');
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

  // 获取物流公司前缀
  const getCompanyPrefix = () => {
    const shippingCompany = shipForm.getFieldValue('shippingCompany');
    const company = SHIPPING_COMPANIES.find(c => c.value === shippingCompany);
    return company?.prefix || '';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}>
        <Spin size="large" tip="正在加载订单数据..." />
      </div>
    );
  }

  if (!order) {
    return (
      <Card>
        <Alert message="订单不存在或已被删除" type="error" showIcon />
        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <Button type="primary" onClick={() => navigate('/orders')}>返回订单列表</Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="edit-order-page">
      <Card
        title={
          <Space>
            <span>编辑订单</span>
            <Tag color="blue">{order.orderNo}</Tag>
            {order.orderStatus && (
              <Tag color={STATUS_TAG_CONFIG[order.orderStatus]?.color || 'default'}>
                {STATUS_TAG_CONFIG[order.orderStatus]?.text || order.orderStatus}
              </Tag>
            )}
          </Space>
        }
        extra={
          <Space>
            {order.orderStatus === '待发货' && (
              <Button
                type="primary"
                icon={<TruckOutlined />}
                onClick={showShipModal}
              >
                发货
              </Button>
            )}
            <Button
              type="default"
              icon={<RollbackOutlined />}
              onClick={() => navigate('/orders')}
            >
              返回
            </Button>
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            orderStatus: order.orderStatus,
            trackingNumber: order.trackingNumber || '',
            shippingCompany: order.shippingCompany || '',
            remark: order.remark || ''
          }}
        >
          <Tabs defaultActiveKey="basic">
            <TabPane tab="基本信息" key="basic">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="orderStatus"
                    label="订单状态"
                    rules={[{ required: true, message: '请选择订单状态' }]}
                  >
                    <Select options={ORDER_STATUS_OPTIONS} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  {order.orderStatus === '待发货' && (
                    <Alert
                      message="注意：如需发货，请使用右上角的「发货」按钮"
                      type="info"
                      showIcon
                      style={{ marginBottom: 16 }}
                    />
                  )}
                </Col>
              </Row>

              <Divider orientation="left">物流信息</Divider>

              <Alert
                message="此处只用于修改订单记录，不会执行实际的发货操作。如需完整发货流程，请使用右上角的「发货」按钮。"
                type="warning"
                showIcon
                style={{ marginBottom: 16 }}
              />

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="trackingNumber"
                    label="物流单号"
                  >
                    <Input placeholder="请输入物流单号" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="shippingCompany"
                    label="物流公司"
                  >
                    <Select
                      placeholder="选择物流公司"
                      showSearch
                      optionFilterProp="label"
                      options={SHIPPING_COMPANIES}
                      allowClear
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="remark"
                label="订单备注"
              >
                <TextArea rows={4} placeholder="请输入订单备注" />
              </Form.Item>
            </TabPane>
          </Tabs>

          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={saving}
              style={{ marginRight: 16 }}
            >
              保存修改
            </Button>
            <Button onClick={() => navigate('/orders')}>取消</Button>
          </div>
        </Form>
      </Card>

      {/* 发货模态框 */}
      <Modal
        title={
          <Space>
            <TruckOutlined />
            <span>订单发货</span>
            <Tag color="blue">{order.orderNo}</Tag>
          </Space>
        }
        open={shipModalVisible}
        onCancel={() => setShipModalVisible(false)}
        onOk={() => shipForm.submit()}
        confirmLoading={saving}
        width={600}
        maskClosable={false}
      >
        <Form form={shipForm} layout="vertical" onFinish={handleShip}>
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
                    shipForm.setFieldsValue({ trackingNumber: prefix });
                  }
                }
              }}
            />
          </Form.Item>

          <Form.Item label="发货备注" name="notes">
            <TextArea rows={3} placeholder="发货备注（可选）" />
          </Form.Item>

          <Alert
            message={
              <span>
                <InfoCircleOutlined style={{ marginRight: 8 }} />
                发货后订单状态将自动更新为"已发货"，并向客户发送通知。
              </span>
            }
            type="info"
            showIcon
            style={{ marginTop: 16 }}
          />
        </Form>
      </Modal>
    </div>
  );
};

export default EditOrder; 