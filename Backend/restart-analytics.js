/**
 * 重启analytics服务并重新初始化统计数据
 */

const mongoose = require('mongoose');
require('dotenv').config();

async function connectDB() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://2264521353:1234567890@six0.hic1spu.mongodb.net/goshop';
    await mongoose.connect(MONGODB_URI, {
      dbName: 'goshop',
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    });
    console.log('✅ 数据库连接成功');
  } catch (error) {
    console.error('❌ 数据库连接失败:', error);
    throw error;
  }
}

async function restartAnalytics() {
  console.log('🔄 重启analytics服务...\n');
  
  try {
    await connectDB();
    
    // 重新加载analytics服务
    delete require.cache[require.resolve('./src/services/analytics.service')];
    const analyticsService = require('./src/services/analytics.service');
    
    console.log('⏱️ 等待初始化完成...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 获取重新初始化后的统计数据
    const stats = analyticsService.getStats();
    console.log('📊 重新初始化后的统计数据:');
    console.log(`  总访问量: ${stats.total}`);
    console.log(`  今日访问量: ${stats.today}`);
    console.log(`  设备分布:`, stats.byDevice);
    console.log(`  小时分布:`, stats.byHour);
    console.log(`  小时分布总和: ${stats.byHour.reduce((sum, val) => sum + val, 0)}`);
    console.log(`  页面数量: ${Object.keys(stats.byPage).length}`);
    console.log(`  最近访问记录数: ${stats.recentPageViews.length}`);
    
    console.log('\n✅ Analytics服务重启完成');
    
  } catch (error) {
    console.error('❌ 重启过程中发生错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 数据库连接已关闭');
    process.exit(0);
  }
}

restartAnalytics();
