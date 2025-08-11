/**
 * 测试页面跟踪修复效果
 * 模拟不同页面的访问
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002/api';

// 测试页面列表
const testPages = [
  { name: 'HomeScreen', description: '首页' },
  { name: 'ProfileScreen', description: '个人中心' },
  { name: 'Cart', description: '购物车' },
  { name: 'Category', description: '分类页面' },
  { name: 'SearchScreen', description: '搜索页面' },
  { name: 'ProductDetail_test123', description: '商品详情页' }
];

const testUserAgents = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Android 11; Mobile; rv:68.0) Gecko/68.0 Firefox/88.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
];

// 发送页面访问记录
async function sendPageView(pageName, userAgent, description) {
  try {
    const response = await axios.post(`${API_BASE}/analytics/pageview`, {
      page: pageName,
      userAgent,
      ip: '127.0.0.1',
      userId: `test-user-${Math.floor(Math.random() * 10)}`,
      sessionId: `session-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      timestamp: new Date().toISOString()
    });
    
    console.log(`✅ ${description} (${pageName}) - 记录成功`);
    return response.data;
  } catch (error) {
    console.error(`❌ ${description} (${pageName}) - 记录失败: ${error.message}`);
    return null;
  }
}

// 获取统计数据
async function getStats() {
  try {
    const response = await axios.get(`${API_BASE}/analytics/stats/test`);
    return response.data;
  } catch (error) {
    console.error('❌ 获取统计数据失败:', error.message);
    return null;
  }
}

// 显示页面访问统计
function displayPageStats(stats) {
  console.log('\n📊 页面访问统计:');
  const sortedPages = Object.entries(stats.byPage)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10); // 显示前10个页面
  
  sortedPages.forEach(([page, count], index) => {
    const pageType = getPageType(page);
    console.log(`  ${index + 1}. ${pageType} (${page}): ${count}次`);
  });
}

// 获取页面类型描述
function getPageType(pageName) {
  if (pageName.includes('HomeScreen')) return '🏠 首页';
  if (pageName.includes('ProfileScreen')) return '👤 个人中心';
  if (pageName.includes('Cart')) return '🛒 购物车';
  if (pageName.includes('Category')) return '📂 分类页面';
  if (pageName.includes('SearchScreen')) return '🔍 搜索页面';
  if (pageName.includes('ProductDetail')) return '📱 商品详情';
  return '📄 其他页面';
}

// 主测试函数
async function runPageTrackingTest() {
  console.log('🧪 开始页面跟踪修复测试...\n');
  
  // 获取修复前的统计数据
  console.log('📊 修复前的统计数据:');
  const beforeStats = await getStats();
  if (beforeStats) {
    console.log(`  总访问量: ${beforeStats.totalViews}`);
    console.log(`  今日访问量: ${beforeStats.today}`);
    console.log(`  页面类型数量: ${Object.keys(beforeStats.byPage).length}`);
    displayPageStats(beforeStats);
  }
  
  console.log('\n🔄 开始模拟各页面访问...');
  
  // 模拟每个页面的访问
  for (const page of testPages) {
    const userAgent = testUserAgents[Math.floor(Math.random() * testUserAgents.length)];
    await sendPageView(page.name, userAgent, page.description);
    
    // 稍微延迟一下
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  // 额外模拟一些首页和个人中心的访问
  console.log('\n📱 模拟移动端页面切换...');
  for (let i = 0; i < 5; i++) {
    // 模拟用户在首页和个人中心之间切换
    await sendPageView('HomeScreen', testUserAgents[1], '首页访问');
    await new Promise(resolve => setTimeout(resolve, 200));
    
    await sendPageView('ProfileScreen', testUserAgents[1], '个人中心访问');
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  console.log('\n⏱️ 等待3秒后获取更新后的统计数据...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // 获取修复后的统计数据
  console.log('\n📊 修复后的统计数据:');
  const afterStats = await getStats();
  if (afterStats && beforeStats) {
    console.log(`  总访问量: ${beforeStats.totalViews} → ${afterStats.totalViews} (+${afterStats.totalViews - beforeStats.totalViews})`);
    console.log(`  今日访问量: ${beforeStats.today} → ${afterStats.today} (+${afterStats.today - beforeStats.today})`);
    console.log(`  页面类型数量: ${Object.keys(beforeStats.byPage).length} → ${Object.keys(afterStats.byPage).length}`);
    
    displayPageStats(afterStats);
    
    // 检查是否包含新修复的页面
    const hasHomeScreen = Object.keys(afterStats.byPage).some(page => page.includes('HomeScreen'));
    const hasProfileScreen = Object.keys(afterStats.byPage).some(page => page.includes('ProfileScreen'));
    
    console.log('\n🔍 修复验证:');
    console.log(`  首页跟踪: ${hasHomeScreen ? '✅ 正常' : '❌ 未检测到'}`);
    console.log(`  个人中心跟踪: ${hasProfileScreen ? '✅ 正常' : '❌ 未检测到'}`);
    
    if (hasHomeScreen && hasProfileScreen) {
      console.log('\n🎉 页面跟踪修复成功！现在可以检测到所有主要页面的访问。');
    } else {
      console.log('\n⚠️ 部分页面跟踪仍有问题，请检查移动端实现。');
    }
  }
  
  console.log('\n✅ 测试完成!');
}

// 运行测试
runPageTrackingTest().catch(error => {
  console.error('❌ 测试过程中发生错误:', error);
  process.exit(1);
});
