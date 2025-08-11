/**
 * 购物车测试辅助工具
 * 用于测试和调试购物车功能
 */

import authService from '../services/auth.service';
import cartService from '../services/cart.service';
import storage from './storage';
import quickLogin from './quickLogin';

// 测试用户凭据
const TEST_USERS = [
  {
    email: 'test@example.com',
    password: 'password123',
    name: '测试用户1'
  },
  {
    email: 'test@shop.com',
    password: 'password123',
    name: '测试用户2'
  }
];

// 测试商品数据
const TEST_PRODUCT = {
  id: '507f1f77bcf86cd799439011',
  name: '测试商品',
  price: 99.99,
  originalPrice: 199.99,
  mainImage: 'https://via.placeholder.com/300x300?text=Test+Product',
  countInStock: 10
};

/**
 * 购物车测试类
 */
export class CartTestHelper {

  /**
   * 测试用户登录
   */
  static async testLogin(userIndex: number = 0): Promise<boolean> {
    try {
      const user = TEST_USERS[userIndex];
      if (!user) {
        console.error('测试用户不存在');
        return false;
      }

      console.log(`尝试登录用户: ${user.email}`);
      await authService.login({
        email: user.email,
        password: user.password
      });

      const token = await storage.user.getToken();
      const userInfo = await storage.user.getUserInfo();

      console.log('登录成功:', {
        hasToken: !!token,
        hasUser: !!userInfo,
        tokenLength: token?.length || 0,
        userId: userInfo?.id || userInfo?._id
      });

      return true;
    } catch (error) {
      console.error('登录失败:', error);
      return false;
    }
  }

  /**
   * 测试添加商品到购物车
   */
  static async testAddToCart(): Promise<boolean> {
    try {
      console.log('测试添加商品到购物车...');

      const cartItem = await cartService.addToCart({
        productId: TEST_PRODUCT.id,
        quantity: 1,
        selectedSpecs: {},
        product: TEST_PRODUCT
      });

      console.log('添加成功:', cartItem);
      return true;
    } catch (error) {
      console.error('添加到购物车失败:', error);
      return false;
    }
  }

  /**
   * 测试获取购物车
   */
  static async testGetCart(): Promise<boolean> {
    try {
      console.log('测试获取购物车...');

      const cartItems = await cartService.getCartItems();
      console.log('购物车商品:', cartItems);

      return true;
    } catch (error) {
      console.error('获取购物车失败:', error);
      return false;
    }
  }

  /**
   * 检查用户认证状态
   */
  static async checkAuthStatus(): Promise<void> {
    try {
      const token = await storage.user.getToken();
      const user = await storage.user.getUserInfo();
      const isLoggedIn = await authService.isLoggedIn();

      console.log('=== 用户认证状态检查 ===');
      console.log('Token存在:', !!token);
      console.log('用户信息存在:', !!user);
      console.log('认证状态:', isLoggedIn);

      if (user) {
        console.log('用户详情:', {
          id: user.id || user._id,
          name: user.name,
          email: user.email,
          phone: user.phone
        });
      }

      if (token) {
        console.log('Token详情:', {
          length: token.length,
          preview: token.substring(0, 20) + '...',
          firstChar: token.charAt(0),
          lastChar: token.charAt(token.length - 1),
          hasQuotes: token.includes('"')
        });
      }

      // 如果已登录，显示成功状态
      if (isLoggedIn && user) {
        console.log('✅ 用户已成功登录!');
        console.log(`👤 欢迎回来，${user.name}!`);
      } else {
        console.log('❌ 用户未登录');
      }

      console.log('========================');
    } catch (error) {
      console.error('检查认证状态失败:', error);
    }
  }

  /**
   * 清除用户数据
   */
  static async clearUserData(): Promise<void> {
    try {
      await storage.user.clearUserData();
      console.log('用户数据已清除');
    } catch (error) {
      console.error('清除用户数据失败:', error);
    }
  }

  /**
   * 完整的购物车测试流程
   */
  static async runFullTest(): Promise<void> {
    console.log('=== 开始购物车完整测试 ===');

    // 1. 检查初始状态
    console.log('\n1. 检查初始认证状态');
    await this.checkAuthStatus();

    // 2. 清除旧数据
    console.log('\n2. 清除旧用户数据');
    await this.clearUserData();

    // 3. 使用快速登录
    console.log('\n3. 尝试快速登录');
    const loginSuccess = await quickLogin.tryAllUsers();

    if (!loginSuccess) {
      console.log('❌ 所有登录尝试都失败了');
      return;
    }

    // 4. 再次检查认证状态
    console.log('\n4. 检查登录后认证状态');
    await this.checkAuthStatus();

    // 5. 测试获取购物车
    console.log('\n5. 测试获取购物车');
    await this.testGetCart();

    // 6. 测试添加商品
    console.log('\n6. 测试添加商品到购物车');
    await this.testAddToCart();

    // 7. 再次获取购物车
    console.log('\n7. 再次获取购物车验证添加结果');
    await this.testGetCart();

    console.log('\n=== 购物车测试完成 ===');
  }
}

// 导出便捷方法
export const runCartTest = () => CartTestHelper.runFullTest();
export const checkAuth = () => CartTestHelper.checkAuthStatus();
export const testLogin = (index?: number) => CartTestHelper.testLogin(index);
export const testAddToCart = () => CartTestHelper.testAddToCart();

// 全局暴露（仅开发环境）
if (__DEV__) {
  (global as any).cartTest = CartTestHelper;
  (global as any).runCartTest = runCartTest;
  (global as any).checkAuth = checkAuth;
}

export default CartTestHelper;
