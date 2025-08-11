/**
 * 简单的PV测试脚本
 * 测试PV记录和统计功能
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002/api';

// 测试数据
const testPages = [
  'HomePage',
  'ProductList',
  'ProductDetail',
  'Cart',
  'Profile'
];

const testUserAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (iPad; CPU OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'
];

// 发送PV记录
async function sendPageView(page, userAgent) {
  try {
    const response = await axios.post(`${API_BASE}/analytics/pageview`, {
      page,
      userAgent,
      ip: '127.0.0.1',
      userId: `test-user-${Math.floor(Math.random() * 100)}`,
      sessionId: `session-${Date.now()}`,
      timestamp: new Date().toISOString()
    });

    console.log(`✅ 记录页面访问成功: ${page} - ${response.data.message}`);
    return response.data;
  } catch (error) {
    console.error(`❌ 记录页面访问失败: ${page} - ${error.message}`);
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
    return null;
  }
}

// 获取统计数据
async function getStats() {
  try {
    const response = await axios.get(`${API_BASE}/analytics/stats/test`);

    console.log('📊 当前统计数据:');
    console.log(`  总访问量: ${response.data.totalViews}`);
    console.log(`  今日访问量: ${response.data.today}`);
    console.log(`  活跃用户: ${response.data.activeUsers}`);
    console.log(`  设备分布:`, response.data.byDevice);
    console.log(`  页面分布:`, response.data.byPage);
    console.log(`  小时分布总和: ${response.data.byHour.reduce((sum, val) => sum + val, 0)}`);

    return response.data;
  } catch (error) {
    console.error(`❌ 获取统计数据失败: ${error.message}`);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
    return null;
  }
}

// 主测试函数
async function runTest() {
  console.log('🚀 开始PV系统测试...\n');

  // 发送一些测试PV记录
  console.log('📝 发送测试PV记录...');
  for (let i = 0; i < 10; i++) {
    const page = testPages[Math.floor(Math.random() * testPages.length)];
    const userAgent = testUserAgents[Math.floor(Math.random() * testUserAgents.length)];

    await sendPageView(page, userAgent);

    // 稍微延迟一下
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log('\n⏱️ 等待2秒后获取统计数据...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 获取统计数据
  console.log('\n📊 获取统计数据...');
  await getStats();

  console.log('\n✅ 测试完成!');
}

// 运行测试
runTest().catch(error => {
  console.error('❌ 测试过程中发生错误:', error);
  process.exit(1);
});
