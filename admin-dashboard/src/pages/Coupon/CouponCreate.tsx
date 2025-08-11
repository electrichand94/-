import React, { useEffect, useState } from 'react';
import {
  Card,
  Typography,
  Form,
  Input,
  Button,
  Select,
  DatePicker,
  InputNumber,
  Switch,
  Space,
  message,
  Divider,
  Row,
  Col,
  Radio
} from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  SaveOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import { useAppDispatch } from '../../store';
import { setBreadcrumbs } from '../../store/slices/uiSlice';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

// 优惠券表单数据类型
interface CouponFormData {
  code: string;
  type: 'percentage' | 'fixed' | 'shipping';
  value: number;
  minPurchase: number;
  maxUses: number;
  isActive: boolean;
  isPublic: boolean;
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  description: string;
  applicableProducts?: string[];
  applicableCategories?: string[];
  limitPerUser?: number;
}

const CouponCreate: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [couponType, setCouponType] = useState<string>('percentage');

  useEffect(() => {
    dispatch(setBreadcrumbs([
      { title: '营销管理', path: '/coupons' },
      { title: '添加优惠券' }
    ]));
  }, [dispatch]);

  // 根据优惠券类型设置最小值和最大值
  useEffect(() => {
    // 重置值字段
    form.setFieldsValue({ value: undefined });
  }, [couponType, form]);

  // 自动生成优惠券码
  const generateCouponCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    form.setFieldsValue({ code });
  };

  // 提交表单
  const handleSubmit = async (values: CouponFormData) => {
    try {
      setLoading(true);

      // 格式化数据
      const formattedData = {
        ...values,
        startDate: values.dateRange[0].format('YYYY-MM-DD'),
        endDate: values.dateRange[1].format('YYYY-MM-DD'),
      };

      // 移除dateRange字段
      delete formattedData.dateRange;

      // 模拟API请求
      await new Promise(resolve => setTimeout(resolve, 1000));

      console.log('创建优惠券:', formattedData);
      message.success('优惠券创建成功');
      navigate('/coupons');
    } catch (error) {
      console.error('创建优惠券失败:', error);
      message.error('创建优惠券失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/coupons')}
        >
          返回列表
        </Button>
      </div>

      <Title level={2}>创建优惠券</Title>

      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            type: 'percentage',
            isActive: true,
            isPublic: true,
            maxUses: 100,
            minPurchase: 0,
            dateRange: [dayjs(), dayjs().add(30, 'day')],
          }}
        >
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                label="优惠券码"
                name="code"
                rules={[{ required: true, message: '请输入优惠券码' }]}
                extra="优惠券的唯一标识，用户可以在结算时输入此码"
              >
                <Input
                  placeholder="输入优惠券码或自动生成"
                  addonAfter={
                    <Button
                      type="link"
                      size="small"
                      onClick={generateCouponCode}
                      style={{ margin: -7 }}
                    >
                      生成
                    </Button>
                  }
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="优惠券类型"
                name="type"
                rules={[{ required: true, message: '请选择优惠券类型' }]}
              >
                <Select
                  onChange={(value) => setCouponType(value)}
                  placeholder="选择优惠券类型"
                >
                  <Option value="percentage">百分比折扣</Option>
                  <Option value="fixed">固定金额</Option>
                  <Option value="shipping">免运费</Option>
                </Select>
              </Form.Item>
            </Col>

            {couponType !== 'shipping' && (
              <Col span={12}>
                <Form.Item
                  label={couponType === 'percentage' ? '折扣百分比' : '折扣金额'}
                  name="value"
                  rules={[{ required: true, message: '请输入优惠值' }]}
                  extra={couponType === 'percentage' ? '输入1-99之间的数值' : '输入折扣金额'}
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={couponType === 'percentage' ? 1 : 0.01}
                    max={couponType === 'percentage' ? 99 : 9999}
                    precision={couponType === 'percentage' ? 0 : 2}
                    addonAfter={couponType === 'percentage' ? '%' : '¥'}
                    placeholder={couponType === 'percentage' ? '如: 15表示85折' : '如: 50表示减50元'}
                  />
                </Form.Item>
              </Col>
            )}

            <Col span={12}>
              <Form.Item
                label="最低消费金额"
                name="minPurchase"
                rules={[{ required: true, message: '请输入最低消费金额' }]}
                extra="达到此消费金额才能使用优惠券，0表示无限制"
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  precision={2}
                  addonAfter="¥"
                  placeholder="0表示无最低消费限制"
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="使用次数限制"
                name="maxUses"
                rules={[{ required: true, message: '请输入使用次数限制' }]}
                extra="此优惠券可被使用的最大次数，0表示无限制"
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  precision={0}
                  placeholder="优惠券可使用的最大次数"
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="每位用户使用次数"
                name="limitPerUser"
                extra="每位用户可使用此优惠券的次数，0表示无限制"
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  precision={0}
                  placeholder="如: 1表示每位用户只能使用一次"
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="有效期"
                name="dateRange"
                rules={[{ required: true, message: '请选择有效期范围' }]}
              >
                <RangePicker
                  style={{ width: '100%' }}
                  format="YYYY-MM-DD"
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="是否公开"
                name="isPublic"
                valuePropName="checked"
                extra="公开的优惠券会显示在优惠券页面，否则只能通过优惠券码使用"
              >
                <Switch />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="是否启用"
                name="isActive"
                valuePropName="checked"
                extra="禁用的优惠券将无法使用"
              >
                <Switch />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                label="优惠券描述"
                name="description"
                rules={[{ required: true, message: '请输入优惠券描述' }]}
              >
                <TextArea
                  rows={4}
                  placeholder="优惠券的使用说明和限制条件描述"
                  maxLength={200}
                  showCount
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <Form.Item>
            <Space>
              <Button onClick={() => navigate('/coupons')}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                icon={<SaveOutlined />}
              >
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default CouponCreate;
