/**
 * PV检测系统调试脚本
 * 用于检查PV统计系统的各个组件是否正常工作
 */

const mongoose = require('mongoose');
const analyticsService = require('./src/services/analytics.service');
const { PageView, DailyStats } = require('./src/models/analytics.model');
require('dotenv').config();

// 连接数据库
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

// 检查数据库中的数据
async function checkDatabaseData() {
  console.log('\n=== 检查数据库数据 ===');
  
  try {
    // 检查PageView集合
    const totalPageViews = await PageView.countDocuments();
    console.log(`📊 总页面访问记录数: ${totalPageViews}`);
    
    // 检查今日数据
    const today = new Date().toISOString().split('T')[0];
    const todayPageViews = await PageView.countDocuments({ date: today });
    console.log(`📅 今日页面访问记录数: ${todayPageViews}`);
    
    // 检查最近的几条记录
    const recentViews = await PageView.find()
      .sort({ timestamp: -1 })
      .limit(5)
      .select('page timestamp device ip date hour');
    
    console.log('\n📋 最近5条访问记录:');
    recentViews.forEach((view, index) => {
      console.log(`  ${index + 1}. ${view.page} - ${view.device} - ${view.timestamp} - ${view.date}:${view.hour}`);
    });
    
    // 检查DailyStats集合
    const dailyStats = await DailyStats.findOne({ date: today });
    console.log('\n📈 今日统计汇总:');
    if (dailyStats) {
      console.log(`  总PV: ${dailyStats.totalPV}`);
      console.log(`  设备分布:`, dailyStats.byDevice);
      console.log(`  页面分布:`, Object.fromEntries(dailyStats.byPage));
      console.log(`  小时分布:`, dailyStats.byHour);
      console.log(`  小时分布总和:`, dailyStats.byHour.reduce((sum, val) => sum + val, 0));
    } else {
      console.log('  ❌ 没有找到今日统计汇总数据');
    }
    
  } catch (error) {
    console.error('❌ 检查数据库数据失败:', error);
  }
}

// 检查内存统计数据
async function checkMemoryStats() {
  console.log('\n=== 检查内存统计数据 ===');
  
  try {
    const stats = analyticsService.getStats();
    console.log('📊 内存统计数据:');
    console.log(`  总访问量: ${stats.total}`);
    console.log(`  今日访问量: ${stats.today}`);
    console.log(`  设备分布:`, stats.byDevice);
    console.log(`  页面分布:`, stats.byPage);
    console.log(`  小时分布:`, stats.byHour);
    console.log(`  小时分布总和:`, stats.byHour.reduce((sum, val) => sum + val, 0));
    console.log(`  最近访问记录数: ${stats.recentPageViews.length}`);
    
    // 检查数据一致性
    const today = new Date().toISOString().split('T')[0];
    const dbTodayCount = await PageView.countDocuments({ date: today });
    
    console.log('\n🔍 数据一致性检查:');
    console.log(`  数据库今日PV: ${dbTodayCount}`);
    console.log(`  内存今日PV: ${stats.today}`);
    console.log(`  是否一致: ${dbTodayCount === stats.today ? '✅' : '❌'}`);
    
  } catch (error) {
    console.error('❌ 检查内存统计数据失败:', error);
  }
}

// 测试记录新的页面访问
async function testRecordPageView() {
  console.log('\n=== 测试记录页面访问 ===');
  
  try {
    const testData = {
      page: 'test-debug-page',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      ip: '127.0.0.1'
    };
    
    console.log('📝 记录测试页面访问...');
    const beforeStats = analyticsService.getStats();
    
    const result = await analyticsService.recordPageView(
      testData.page,
      testData.userAgent,
      testData.ip
    );
    
    const afterStats = analyticsService.getStats();
    
    console.log('✅ 页面访问记录成功');
    console.log(`  记录前总数: ${beforeStats.total}`);
    console.log(`  记录后总数: ${afterStats.total}`);
    console.log(`  记录前今日: ${beforeStats.today}`);
    console.log(`  记录后今日: ${afterStats.today}`);
    console.log(`  增量是否正确: ${(afterStats.total - beforeStats.total === 1) && (afterStats.today - beforeStats.today === 1) ? '✅' : '❌'}`);
    
  } catch (error) {
    console.error('❌ 测试记录页面访问失败:', error);
  }
}

// 检查数据库索引
async function checkDatabaseIndexes() {
  console.log('\n=== 检查数据库索引 ===');
  
  try {
    const pageViewIndexes = await PageView.collection.getIndexes();
    const dailyStatsIndexes = await DailyStats.collection.getIndexes();
    
    console.log('📋 PageView集合索引:');
    Object.keys(pageViewIndexes).forEach(indexName => {
      console.log(`  ${indexName}:`, pageViewIndexes[indexName]);
    });
    
    console.log('\n📋 DailyStats集合索引:');
    Object.keys(dailyStatsIndexes).forEach(indexName => {
      console.log(`  ${indexName}:`, dailyStatsIndexes[indexName]);
    });
    
  } catch (error) {
    console.error('❌ 检查数据库索引失败:', error);
  }
}

// 检查数据库连接状态
function checkDatabaseConnection() {
  console.log('\n=== 检查数据库连接状态 ===');
  
  const connection = mongoose.connection;
  console.log(`📡 连接状态: ${connection.readyState}`); // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  console.log(`🏠 数据库主机: ${connection.host}`);
  console.log(`📦 数据库名称: ${connection.name}`);
  console.log(`🔌 连接端口: ${connection.port}`);
}

// 主函数
async function main() {
  console.log('🔍 开始PV检测系统调试...\n');
  
  try {
    // 连接数据库
    await connectDB();
    
    // 检查数据库连接状态
    checkDatabaseConnection();
    
    // 检查数据库索引
    await checkDatabaseIndexes();
    
    // 检查数据库中的数据
    await checkDatabaseData();
    
    // 检查内存统计数据
    await checkMemoryStats();
    
    // 测试记录新的页面访问
    await testRecordPageView();
    
    // 再次检查内存统计数据
    await checkMemoryStats();
    
    console.log('\n✅ PV检测系统调试完成');
    
  } catch (error) {
    console.error('❌ 调试过程中发生错误:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.connection.close();
    console.log('🔌 数据库连接已关闭');
    process.exit(0);
  }
}

// 运行调试
main();
