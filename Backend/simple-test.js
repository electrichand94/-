console.log('开始测试...');

const mongoose = require('mongoose');
require('dotenv').config();

async function test() {
  try {
    console.log('连接数据库...');
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://2264521353:1234567890@six0.hic1spu.mongodb.net/goshop';
    await mongoose.connect(MONGODB_URI, {
      dbName: 'goshop',
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    });
    console.log('✅ 数据库连接成功');
    
    const analyticsService = require('./src/services/analytics.service');
    console.log('✅ Analytics服务加载成功');
    
    const stats = analyticsService.getStats();
    console.log('📊 当前统计数据:', {
      total: stats.total,
      today: stats.today,
      byDevice: stats.byDevice,
      byPageCount: Object.keys(stats.byPage).length,
      byHourSum: stats.byHour.reduce((sum, val) => sum + val, 0)
    });
    
    await mongoose.connection.close();
    console.log('✅ 测试完成');
    process.exit(0);
  } catch (error) {
    console.error('❌ 测试失败:', error);
    process.exit(1);
  }
}

test();
