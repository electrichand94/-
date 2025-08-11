/**
 * 测试移动端连接和PV发送
 * 模拟移动端发送的请求格式
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002/api';

// 模拟移动端发送的PV数据格式
const mobilePageViewData = {
  page: 'HomeScreen',
  timestamp: new Date().toISOString(),
  userId: 'mobile-test-user-123',
  sessionId: `mobile-session-${Date.now()}`,
  appVersion: '1.0.0',
  platform: 'ios'
};

const mobileProfilePageData = {
  page: 'ProfileScreen',
  timestamp: new Date().toISOString(),
  userId: 'mobile-test-user-123',
  sessionId: `mobile-session-${Date.now()}`,
  appVersion: '1.0.0',
  platform: 'ios'
};

// 测试移动端PV发送
async function testMobilePageView(pageData, description) {
  try {
    console.log(`📱 测试发送${description}...`);
    console.log('请求数据:', JSON.stringify(pageData, null, 2));
    
    const response = await axios.post(`${API_BASE}/analytics/pageview`, pageData, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MyApp/1.0.0 (iOS 14.6; iPhone 12)'
      }
    });
    
    console.log(`✅ ${description}发送成功:`, response.data);
    return response.data;
  } catch (error) {
    console.error(`❌ ${description}发送失败:`, {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });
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

// 主测试函数
async function runMobileConnectionTest() {
  console.log('🧪 开始移动端连接测试...\n');
  
  // 获取测试前的统计数据
  console.log('📊 测试前的统计数据:');
  const beforeStats = await getStats();
  if (beforeStats) {
    console.log(`  总访问量: ${beforeStats.totalViews}`);
    console.log(`  今日访问量: ${beforeStats.today}`);
    console.log(`  移动端访问量: ${beforeStats.byDevice.mobile}`);
    
    const homeScreenCount = beforeStats.byPage['HomeScreen'] || 0;
    const profileScreenCount = beforeStats.byPage['ProfileScreen'] || 0;
    console.log(`  HomeScreen访问量: ${homeScreenCount}`);
    console.log(`  ProfileScreen访问量: ${profileScreenCount}`);
  }
  
  console.log('\n🔄 开始发送移动端PV数据...');
  
  // 测试发送HomeScreen PV
  await testMobilePageView(mobilePageViewData, 'HomeScreen PV');
  
  // 稍微延迟
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 测试发送ProfileScreen PV
  await testMobilePageView(mobileProfilePageData, 'ProfileScreen PV');
  
  // 等待数据处理
  console.log('\n⏱️ 等待3秒后获取更新后的统计数据...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // 获取测试后的统计数据
  console.log('\n📊 测试后的统计数据:');
  const afterStats = await getStats();
  if (afterStats && beforeStats) {
    console.log(`  总访问量: ${beforeStats.totalViews} → ${afterStats.totalViews} (+${afterStats.totalViews - beforeStats.totalViews})`);
    console.log(`  今日访问量: ${beforeStats.today} → ${afterStats.today} (+${afterStats.today - beforeStats.today})`);
    console.log(`  移动端访问量: ${beforeStats.byDevice.mobile} → ${afterStats.byDevice.mobile} (+${afterStats.byDevice.mobile - beforeStats.byDevice.mobile})`);
    
    const beforeHomeScreen = beforeStats.byPage['HomeScreen'] || 0;
    const afterHomeScreen = afterStats.byPage['HomeScreen'] || 0;
    const beforeProfileScreen = beforeStats.byPage['ProfileScreen'] || 0;
    const afterProfileScreen = afterStats.byPage['ProfileScreen'] || 0;
    
    console.log(`  HomeScreen访问量: ${beforeHomeScreen} → ${afterHomeScreen} (+${afterHomeScreen - beforeHomeScreen})`);
    console.log(`  ProfileScreen访问量: ${beforeProfileScreen} → ${afterProfileScreen} (+${afterProfileScreen - beforeProfileScreen})`);
    
    // 验证结果
    const homeScreenIncreased = afterHomeScreen > beforeHomeScreen;
    const profileScreenIncreased = afterProfileScreen > beforeProfileScreen;
    const mobileDeviceIncreased = afterStats.byDevice.mobile > beforeStats.byDevice.mobile;
    
    console.log('\n🔍 测试结果验证:');
    console.log(`  HomeScreen PV增加: ${homeScreenIncreased ? '✅ 成功' : '❌ 失败'}`);
    console.log(`  ProfileScreen PV增加: ${profileScreenIncreased ? '✅ 成功' : '❌ 失败'}`);
    console.log(`  移动端设备统计增加: ${mobileDeviceIncreased ? '✅ 成功' : '❌ 失败'}`);
    
    if (homeScreenIncreased && profileScreenIncreased && mobileDeviceIncreased) {
      console.log('\n🎉 移动端PV发送测试完全成功！');
      console.log('   如果移动端实际操作没有数据变化，可能是以下原因：');
      console.log('   1. 移动端代码没有重新编译部署');
      console.log('   2. 移动端网络请求失败但被静默处理');
      console.log('   3. 移动端API地址配置错误');
    } else {
      console.log('\n⚠️ 部分测试失败，请检查后端API实现');
    }
  }
  
  console.log('\n✅ 测试完成!');
}

// 运行测试
runMobileConnectionTest().catch(error => {
  console.error('❌ 测试过程中发生错误:', error);
  process.exit(1);
});
