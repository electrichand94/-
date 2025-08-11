const mongoose = require('mongoose');
const AnalyticsService = require('./src/services/analytics.service');

// 连接数据库
mongoose.connect('mongodb://localhost:27017/xm2', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const analyticsService = new AnalyticsService();

async function testAnalytics() {
  try {
    console.log('开始测试分析服务...');
    
    // 模拟一些页面访问
    const testData = [
      { page: 'Home', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', ip: '127.0.0.1' },
      { page: 'ProductDetail_687f5684eeba37f16806e677', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)', ip: '127.0.0.2' },
      { page: 'TestPage', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', ip: '127.0.0.3' },
      { page: 'Cart', userAgent: 'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)', ip: '127.0.0.4' },
      { page: 'Home', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', ip: '127.0.0.5' }
    ];
    
    // 记录页面访问
    for (const data of testData) {
      console.log(`记录页面访问: ${data.page}`);
      await analyticsService.recordPageView(data.page, data.userAgent, data.ip);
      // 稍微延迟一下
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // 获取统计数据
    const stats = analyticsService.getStats();
    console.log('\n当前统计数据:');
    console.log('总访问量:', stats.total);
    console.log('今日访问量:', stats.today);
    console.log('设备分布:', stats.byDevice);
    console.log('页面分布:', stats.byPage);
    console.log('小时分布:', stats.byHour);
    console.log('小时分布总和:', stats.byHour.reduce((sum, val) => sum + val, 0));
    
    console.log('\n测试完成!');
    process.exit(0);
  } catch (error) {
    console.error('测试失败:', error);
    process.exit(1);
  }
}

testAnalytics();
