/**
 * Token调试工具
 * 用于修复和调试token相关问题
 */

import storage from './storage';

// Token调试工具类
class TokenDebug {
  /**
   * 修复token格式问题
   * 确保token格式正确，移除可能的格式错误
   */
  async fixTokenFormat(): Promise<void> {
    try {
      const token = await storage.user.getToken();
      
      if (!token) {
        console.log('TokenDebug: 没有找到token');
        return;
      }

      // 检查token格式
      let fixedToken = token;
      
      // 移除可能的 "Bearer " 前缀（如果存在）
      if (token.startsWith('Bearer ')) {
        fixedToken = token.replace('Bearer ', '');
        console.log('TokenDebug: 移除了Bearer前缀');
      }
      
      // 移除可能的引号
      if (fixedToken.startsWith('"') && fixedToken.endsWith('"')) {
        fixedToken = fixedToken.slice(1, -1);
        console.log('TokenDebug: 移除了引号');
      }
      
      // 移除可能的空白字符
      const trimmedToken = fixedToken.trim();
      if (trimmedToken !== fixedToken) {
        fixedToken = trimmedToken;
        console.log('TokenDebug: 移除了空白字符');
      }
      
      // 如果token被修复了，保存修复后的token
      if (fixedToken !== token) {
        await storage.user.setToken(fixedToken);
        console.log('TokenDebug: Token格式已修复');
      } else {
        console.log('TokenDebug: Token格式正常');
      }
      
    } catch (error) {
      console.error('TokenDebug: 修复token格式时出错:', error);
    }
  }

  /**
   * 验证token格式
   */
  async validateTokenFormat(): Promise<boolean> {
    try {
      const token = await storage.user.getToken();
      
      if (!token) {
        console.log('TokenDebug: 没有token');
        return false;
      }
      
      // 基本格式检查
      if (typeof token !== 'string') {
        console.log('TokenDebug: Token不是字符串类型');
        return false;
      }
      
      if (token.length < 10) {
        console.log('TokenDebug: Token长度太短');
        return false;
      }
      
      // 检查是否包含非法字符
      if (token.includes('\n') || token.includes('\r') || token.includes('\t')) {
        console.log('TokenDebug: Token包含非法字符');
        return false;
      }
      
      console.log('TokenDebug: Token格式验证通过');
      return true;
      
    } catch (error) {
      console.error('TokenDebug: 验证token格式时出错:', error);
      return false;
    }
  }

  /**
   * 打印token信息（用于调试）
   */
  async debugTokenInfo(): Promise<void> {
    try {
      const token = await storage.user.getToken();
      
      if (!token) {
        console.log('TokenDebug: 没有token');
        return;
      }
      
      console.log('TokenDebug: Token信息:');
      console.log('- 长度:', token.length);
      console.log('- 类型:', typeof token);
      console.log('- 前10个字符:', token.substring(0, 10));
      console.log('- 后10个字符:', token.substring(token.length - 10));
      console.log('- 是否包含Bearer:', token.includes('Bearer'));
      console.log('- 是否包含引号:', token.includes('"'));
      
    } catch (error) {
      console.error('TokenDebug: 打印token信息时出错:', error);
    }
  }

  /**
   * 清除token（用于调试）
   */
  async clearToken(): Promise<void> {
    try {
      await storage.user.clearToken();
      console.log('TokenDebug: Token已清除');
    } catch (error) {
      console.error('TokenDebug: 清除token时出错:', error);
    }
  }
}

// 创建单例实例
const tokenDebug = new TokenDebug();

export default tokenDebug;
