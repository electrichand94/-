/**
 * 快速登录工具
 * 用于开发环境快速登录测试用户
 */

import authService from '../services/auth.service';
import storage from './storage';

// 测试用户列表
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
  },
  {
    email: 'user@test.com',
    password: '123456',
    name: '测试用户3'
  }
];

/**
 * 快速登录功能
 */
export const quickLogin = async (userIndex: number = 0): Promise<boolean> => {
  try {
    const user = TEST_USERS[userIndex];
    if (!user) {
      console.error('测试用户不存在，索引:', userIndex);
      return false;
    }

    console.log(`尝试快速登录: ${user.email}`);
    
    await authService.login({
      email: user.email,
      password: user.password
    });

    console.log('快速登录成功!');
    return true;
  } catch (error) {
    console.error('快速登录失败:', error);
    
    // 如果登录失败，尝试注册然后登录
    try {
      const user = TEST_USERS[userIndex];
      console.log('尝试注册新用户...');
      
      await authService.register({
        name: user.name,
        email: user.email,
        password: user.password
      });
      
      console.log('注册成功，现在登录...');
      await authService.login({
        email: user.email,
        password: user.password
      });
      
      console.log('注册并登录成功!');
      return true;
    } catch (registerError) {
      console.error('注册也失败了:', registerError);
      return false;
    }
  }
};

/**
 * 检查登录状态
 */
export const checkLoginStatus = async (): Promise<void> => {
  try {
    const token = await storage.user.getToken();
    const user = await storage.user.getUserInfo();
    const isLoggedIn = await authService.isLoggedIn();

    console.log('=== 登录状态检查 ===');
    console.log('Token存在:', !!token);
    console.log('用户信息存在:', !!user);
    console.log('认证状态:', isLoggedIn);
    
    if (user) {
      console.log('用户详情:', {
        id: user.id || user._id,
        name: user.name,
        email: user.email
      });
    }
    
    if (token) {
      console.log('Token长度:', token.length);
      console.log('Token前缀:', token.substring(0, 20) + '...');
    }
  } catch (error) {
    console.error('检查登录状态失败:', error);
  }
};

/**
 * 登出
 */
export const quickLogout = async (): Promise<void> => {
  try {
    await authService.logout();
    console.log('已登出');
  } catch (error) {
    console.error('登出失败:', error);
  }
};

/**
 * 循环尝试所有测试用户登录
 */
export const tryAllUsers = async (): Promise<boolean> => {
  for (let i = 0; i < TEST_USERS.length; i++) {
    console.log(`\n尝试用户 ${i + 1}/${TEST_USERS.length}: ${TEST_USERS[i].email}`);
    const success = await quickLogin(i);
    if (success) {
      console.log(`✅ 用户 ${i + 1} 登录成功!`);
      return true;
    }
    console.log(`❌ 用户 ${i + 1} 登录失败`);
  }
  
  console.log('❌ 所有测试用户都登录失败');
  return false;
};

// 全局暴露（仅开发环境）
if (__DEV__) {
  (global as any).quickLogin = quickLogin;
  (global as any).checkLoginStatus = checkLoginStatus;
  (global as any).quickLogout = quickLogout;
  (global as any).tryAllUsers = tryAllUsers;
}

export default {
  quickLogin,
  checkLoginStatus,
  quickLogout,
  tryAllUsers,
  TEST_USERS
};
