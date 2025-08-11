/**
 * 测试用户数据生成工具
 */

import { User, Address } from '../types';

// 生成随机用户ID
const generateUserId = (): string => {
  return 'user_' + Date.now() + Math.random().toString(36).substr(2, 8);
};

// 生成随机手机号
const generatePhoneNumber = (): string => {
  const prefixes = ['138', '139', '150', '151', '152', '158', '159', '188', '189'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
  return prefix + suffix;
};

// 生成随机邮箱
const generateEmail = (username: string): string => {
  const domains = ['gmail.com', 'qq.com', '163.com', 'sina.com', 'hotmail.com'];
  const domain = domains[Math.floor(Math.random() * domains.length)];
  return `${username}@${domain}`;
};

// 测试用户名列表
const testUsernames = [
  '张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十',
  '郑十一', '王十二', '冯十三', '陈十四', '褚十五', '卫十六',
  '蒋十七', '沈十八', '韩十九', '杨二十'
];

// 测试头像列表
const testAvatars = [
  'https://example.com/avatar1.jpg',
  'https://example.com/avatar2.jpg',
  'https://example.com/avatar3.jpg',
  'https://example.com/avatar4.jpg',
  'https://example.com/avatar5.jpg',
  'https://example.com/avatar6.jpg',
  'https://example.com/avatar7.jpg',
  'https://example.com/avatar8.jpg',
];

// 生成测试地址
const generateTestAddress = (): Address => {
  const provinces = ['北京', '上海', '广东', '浙江', '江苏'];
  const cities = ['北京市', '上海市', '广州市', '杭州市', '南京市'];
  const names = ['张三', '李四', '王五', '赵六', '钱七'];

  return {
    id: 'addr_' + Math.random().toString(36).substr(2, 8),
    name: names[Math.floor(Math.random() * names.length)],
    phone: generatePhoneNumber(),
    province: provinces[Math.floor(Math.random() * provinces.length)],
    city: cities[Math.floor(Math.random() * cities.length)],
    district: '朝阳区',
    address: '某某街道123号 某某小区某某楼某某室',
    postalCode: '100000',
    isDefault: Math.random() > 0.5,
  };
};

// 生成单个测试用户
export const generateTestUser = (customData?: Partial<User>): User => {
  const username = testUsernames[Math.floor(Math.random() * testUsernames.length)];
  const userId = generateUserId();

  const baseUser: User = {
    id: userId,
    name: username,
    email: generateEmail(username.toLowerCase()),
    phone: generatePhoneNumber(),
    avatar: testAvatars[Math.floor(Math.random() * testAvatars.length)],
    isAdmin: Math.random() > 0.9, // 10% 管理员概率
    addresses: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, generateTestAddress),
    wishlist: [], // 空的愿望清单
    points: Math.floor(Math.random() * 10000), // 随机积分
    level: Math.floor(Math.random() * 5) + 1, // 1-5级
  };

  // 合并自定义数据
  return { ...baseUser, ...customData };
};

// 生成多个测试用户
export const generateTestUsers = (count: number = 10): User[] => {
  return Array.from({ length: count }, () => generateTestUser());
};

// 生成特定类型的测试用户
export const generateUserByType = (type: 'admin' | 'vip' | 'normal' = 'normal'): User => {
  const baseUser = generateTestUser();

  switch (type) {
    case 'admin':
      return {
        ...baseUser,
        name: '管理员_' + baseUser.name,
        email: 'admin_' + baseUser.email,
        isAdmin: true,
        level: 5,
        points: 50000,
      };
    case 'vip':
      return {
        ...baseUser,
        name: 'VIP_' + baseUser.name,
        level: 4,
        points: 20000,
      };
    default:
      return baseUser;
  }
};

// 创建默认测试用户
export const createDefaultTestUser = (): User => {
  return generateTestUser({
    name: '测试用户',
    email: 'test@example.com',
    phone: '13800138000',
    isAdmin: false,
    level: 1,
    points: 100,
  });
};

// 测试用户工具类
export class TestUserUtil {
  static generateUser = generateTestUser;
  static generateUsers = generateTestUsers;
  static generateUserByType = generateUserByType;
  static createDefaultUser = createDefaultTestUser;

  // 验证用户数据格式
  static validateUser(user: User): boolean {
    return !!(
      user.id &&
      user.name &&
      user.email
    );
  }

  // 获取用户显示名称
  static getDisplayName(user: User): string {
    return user.name;
  }

  // 获取用户等级描述
  static getLevelDescription(level: number): string {
    const levelMap = {
      1: '新手',
      2: '青铜',
      3: '白银',
      4: '黄金',
      5: '钻石',
    };
    return levelMap[level as keyof typeof levelMap] || '未知';
  }

  // 格式化用户信息
  static formatUserInfo(user: User): string {
    const levelDesc = this.getLevelDescription(user.level);
    const adminStr = user.isAdmin ? ' [管理员]' : '';

    return `${user.name} (${levelDesc}级, ${user.points}积分)${adminStr}`;
  }

  // 获取默认地址
  static getDefaultAddress(user: User): Address | null {
    return user.addresses.find(addr => addr.isDefault) || user.addresses[0] || null;
  }

  // 添加地址到用户
  static addAddressToUser(user: User, address: Address): User {
    return {
      ...user,
      addresses: [...user.addresses, address],
    };
  }

  // 更新用户积分
  static updateUserPoints(user: User, points: number): User {
    const newPoints = Math.max(0, user.points + points);
    let newLevel = user.level;

    // 简单的升级逻辑
    if (newPoints >= 50000) newLevel = 5;
    else if (newPoints >= 20000) newLevel = 4;
    else if (newPoints >= 5000) newLevel = 3;
    else if (newPoints >= 1000) newLevel = 2;
    else newLevel = 1;

    return {
      ...user,
      points: newPoints,
      level: newLevel,
    };
  }
}

export default TestUserUtil;
