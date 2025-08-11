/**
 * 测试订单数据生成工具
 */

import { Order, OrderItem, ShippingAddress, PaymentResult } from '../types';

// 生成随机订单ID
const generateOrderId = (): string => {
  return 'ORD' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
};

// 生成随机用户ID
const generateUserId = (): string => {
  return 'user_' + Math.random().toString(36).substr(2, 8);
};

// 生成随机商品ID
const generateProductId = (): string => {
  return 'prod_' + Math.random().toString(36).substr(2, 8);
};

// 生成随机店铺ID
const generateShopId = (): string => {
  return 'shop_' + Math.random().toString(36).substr(2, 8);
};

// 测试商品数据
const testProducts = [
  { name: 'iPhone 14 Pro', price: 7999, image: 'https://example.com/iphone.jpg' },
  { name: 'MacBook Pro', price: 12999, image: 'https://example.com/macbook.jpg' },
  { name: 'AirPods Pro', price: 1899, image: 'https://example.com/airpods.jpg' },
  { name: 'iPad Air', price: 4399, image: 'https://example.com/ipad.jpg' },
  { name: 'Apple Watch', price: 2999, image: 'https://example.com/watch.jpg' },
];

// 测试店铺数据
const testShops = [
  { name: '苹果官方旗舰店', logo: 'https://example.com/apple-logo.jpg' },
  { name: '华为官方店', logo: 'https://example.com/huawei-logo.jpg' },
  { name: '小米旗舰店', logo: 'https://example.com/xiaomi-logo.jpg' },
  { name: '三星官方店', logo: 'https://example.com/samsung-logo.jpg' },
  { name: 'OPPO官方店', logo: 'https://example.com/oppo-logo.jpg' },
];

// 生成随机订单项
const generateOrderItem = (): OrderItem => {
  const product = testProducts[Math.floor(Math.random() * testProducts.length)];
  const shop = testShops[Math.floor(Math.random() * testShops.length)];
  const quantity = Math.floor(Math.random() * 3) + 1;
  const productId = generateProductId();

  return {
    id: productId,
    _id: productId,
    productId,
    shopId: generateShopId(),
    name: product.name,
    price: product.price,
    quantity,
    image: product.image,
    shopName: shop.name,
    shopLogo: shop.logo,
    color: ['黑色', '白色', '蓝色', '红色'][Math.floor(Math.random() * 4)],
    size: ['S', 'M', 'L', 'XL'][Math.floor(Math.random() * 4)],
    specifications: {
      color: ['黑色', '白色', '蓝色', '红色'][Math.floor(Math.random() * 4)],
      storage: ['128GB', '256GB', '512GB'][Math.floor(Math.random() * 3)],
    }
  };
};

// 生成随机收货地址
const generateShippingAddress = (): ShippingAddress => {
  const provinces = ['北京', '上海', '广东', '浙江', '江苏'];
  const cities = ['北京市', '上海市', '广州市', '杭州市', '南京市'];
  const names = ['张三', '李四', '王五', '赵六', '钱七'];

  return {
    _id: 'addr_' + Math.random().toString(36).substr(2, 8),
    name: names[Math.floor(Math.random() * names.length)],
    recipientName: names[Math.floor(Math.random() * names.length)],
    phone: '138' + Math.floor(Math.random() * 100000000).toString().padStart(8, '0'),
    province: provinces[Math.floor(Math.random() * provinces.length)],
    city: cities[Math.floor(Math.random() * cities.length)],
    district: '朝阳区',
    address: '某某街道123号 某某小区某某楼某某室',
    street: '某某街道123号',
    detailAddress: '某某小区某某楼某某室',
    postalCode: '100000',
    isDefault: Math.random() > 0.5,
  };
};

// 生成随机支付结果
const generatePaymentResult = (): PaymentResult => {
  return {
    id: 'pay_' + Date.now() + Math.random().toString(36).substr(2, 8),
    status: Math.random() > 0.1 ? 'COMPLETED' : 'FAILED', // 90% 成功率
    update_time: new Date().toISOString(),
    email_address: 'user@example.com',
    success: Math.random() > 0.1, // 90% 成功率
    transactionId: 'txn_' + Date.now() + Math.random().toString(36).substr(2, 8),
    paymentMethod: ['alipay', 'wechat', 'card'][Math.floor(Math.random() * 3)] as 'alipay' | 'wechat' | 'card',
    amount: 0, // 会在生成订单时设置
    paidAt: new Date(),
  };
};

// 生成单个测试订单
export const generateTestOrder = (userId?: string): Order => {
  const items = Array.from({ length: Math.floor(Math.random() * 3) + 1 }, generateOrderItem);
  const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shippingFee = totalAmount > 99 ? 0 : 10;
  const finalAmount = totalAmount + shippingFee;

  const paymentResult = generatePaymentResult();
  paymentResult.amount = finalAmount;

  const statuses: Order['status'][] = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];

  const orderId = generateOrderId();

  return {
    id: orderId,
    _id: orderId,
    userId: userId || generateUserId(),
    orderItems: items,
    items,
    totalAmount,
    shippingFee,
    finalAmount,
    // 添加Order接口需要的字段
    itemsPrice: totalAmount,
    shippingPrice: shippingFee,
    taxPrice: 0,
    totalPrice: finalAmount,
    isPaid: status !== 'pending',
    isDelivered: status === 'delivered',
    paymentMethod: 'alipay',
    status,
    shippingAddress: generateShippingAddress(),
    paymentResult: status !== 'pending' ? paymentResult : undefined,
    createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(), // 最近30天内
    updatedAt: new Date().toISOString(),
    orderNumber: orderId,
  };
};

// 生成多个测试订单
export const generateTestOrders = (count: number = 10, userId?: string): Order[] => {
  return Array.from({ length: count }, () => generateTestOrder(userId));
};

// 按状态生成测试订单
export const generateOrdersByStatus = (status: Order['status'], count: number = 5, userId?: string): Order[] => {
  return Array.from({ length: count }, () => {
    const order = generateTestOrder(userId);
    order.status = status;
    return order;
  });
};

// 生成特定用户的测试订单
export const generateUserTestOrders = (userId: string, count: number = 10): Order[] => {
  return generateTestOrders(count, userId);
};

// 测试订单工具类
export class TestOrdersUtil {
  static generateOrder = generateTestOrder;
  static generateOrders = generateTestOrders;
  static generateOrdersByStatus = generateOrdersByStatus;
  static generateUserOrders = generateUserTestOrders;

  // 创建测试订单（兼容旧接口）
  static createTestOrders(count: number = 10): Order[] {
    return generateTestOrders(count);
  }

  // 获取随机订单状态
  static getRandomStatus(): Order['status'] {
    const statuses: Order['status'][] = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    return statuses[Math.floor(Math.random() * statuses.length)];
  }

  // 获取订单状态的中文描述
  static getStatusText(status: Order['status']): string {
    const statusMap = {
      pending: '待付款',
      paid: '已付款',
      shipped: '已发货',
      delivered: '已送达',
      cancelled: '已取消',
    };
    return statusMap[status] || '未知状态';
  }
}

export default TestOrdersUtil;
