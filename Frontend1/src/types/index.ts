// 用户类型
export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  isAdmin: boolean;
  addresses: Address[];
  wishlist: string[];
  points: number;
  level: number;
}

// 地址类型
export interface Address {
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  address: string;
  postalCode?: string;
  isDefault: boolean;
}

// 店铺类型
export interface Shop {
  _id?: string;  // MongoDB的_id字段
  id: string;
  name: string;
  description: string;
  logo: string;
  banner: string;
  owner: string;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  type: 'official' | 'flagship' | 'authorized' | 'personal';
  categories: string[];
  rating: {
    overall: number;
    service: number;
    logistics: number;
    description: number;
  };
  reviewCount: number;
  contact?: {
    phone?: string;
    email?: string;
    wechat?: string;
    qq?: string;
    address?: {
      province?: string;
      city?: string;
      district?: string;
      detail?: string;
    };
  };
  announcement?: string;
  tags: string[];
  certification: {
    isVerified: boolean;
    verifiedAt?: string;
    businessLicense?: string;
    certificationDocs?: string[];
  };
  shipping: {
    freeShippingThreshold: number;
    shippingFee: number;
    supportedRegions: string[];
    averageDeliveryTime: number;
  };
  afterSales: {
    returnPolicy: string;
    warrantyPeriod: number;
    supportRefund: boolean;
    supportExchange: boolean;
  };
  stats: {
    totalProducts: number;
    totalSales: number;
    totalOrders: number;
    monthlyRevenue: number;
    followers: number;
  };
  followers: string[];
  createdAt: string;
  updatedAt: string;
}

// 产品类型
export interface Product {
  _id?: string;  // MongoDB的_id字段
  id: string;
  name: string;
  description: string;
  shop: Shop | string; // 可以是完整的店铺对象或店铺ID
  price: number;
  originalPrice?: number;
  images: string[];
  mainImage: string;
  brand: string;
  category: string;
  subcategory?: string;
  tags: string[];
  countInStock: number;
  rating: number;
  numReviews: number;
  isFeatured: boolean;
  isOnSale: boolean;
  salePrice?: number;
  salesCount: number;
  specifications?: Record<string, string>; // 商品参数（仅展示）
  specs?: Record<string, string[]>; // 可选择的规格（如颜色、容量）
  reviews?: Review[];
}

// 评论类型
export interface Review {
  id: string;
  user: string;
  name: string;
  rating: number;
  comment: string;
  images?: string[];
  createdAt: string;
}

// 购物车商品类型
export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  specifications?: Record<string, string>;
  selected: boolean;
}

// 订单类型
export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  orderItems: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  paymentResult?: PaymentResult;
  itemsPrice: number;
  shippingPrice: number;
  taxPrice: number;
  discountPrice?: number;
  totalPrice: number;
  isPaid: boolean;
  paidAt?: string;
  isDelivered: boolean;
  deliveredAt?: string;
  trackingNumber?: string;
  status: OrderStatus;
  note?: string;
  couponCode?: string;
  refundInfo?: {
    reason?: string;
    description?: string;
    requestedAt?: string;
    processedAt?: string;
    status?: 'pending' | 'approved' | 'rejected';
    adminNote?: string;
  };
  createdAt: string;
  updatedAt: string;
}

// 订单商品类型
export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  color?: string;
  size?: string;
  specifications?: Record<string, string>;
}

// 收货地址类型
export interface ShippingAddress {
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  address: string;
  postalCode?: string;
}

// 支付结果类型
export interface PaymentResult {
  id: string;
  status: string;
  update_time: string;
  email_address?: string;
}

// 订单状态枚举
export type OrderStatus = '待付款' | '待发货' | '已发货' | '已完成' | '已取消' | '已退款' | '退款中';

// API响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// 收藏类型
export interface FavoriteItem {
  id: string;
  userId: string;
  type: 'product' | 'shop';
  targetId: string;
  target?: Product | Shop; // 关联的商品或店铺信息
  createdAt: string;
}

// 收藏列表响应
export interface FavoriteListResponse {
  favorites: FavoriteItem[];
  total: number;
  page: number;
  limit: number;
}

// 收藏操作参数
export interface FavoriteParams {
  type: 'product' | 'shop';
  targetId: string;
}

// 收藏状态响应
export interface FavoriteStatusResponse {
  isFavorited: boolean;
  favoriteId?: string;
}

// 注意：以下类型定义已移至各自的类型声明文件中
// 请安装对应的类型声明包：
// npm install --save-dev @types/react-native-vector-icons
// npm install --save @miblanchard/react-native-slider
