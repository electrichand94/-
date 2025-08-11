/**
 * PV系统诊断脚本
 * 详细检查PV统计的各个方面
 */

const mongoose = require('mongoose');
const { PageView, DailyStats } = require('./src/models/analytics.model');
const analyticsService = require('./src/services/analytics.service');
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

async function diagnose() {
  console.log('🔍 开始PV系统诊断...\n');
  
  try {
    await connectDB();
    
    const today = new Date().toISOString().split('T')[0];
    const currentHour = new Date().getHours();
    
    console.log(`📅 今日日期: ${today}`);
    console.log(`⏰ 当前小时: ${currentHour}\n`);
    
    // 1. 检查数据库中的原始数据
    console.log('1. 检查数据库原始数据:');
    const totalPageViews = await PageView.countDocuments();
    const todayPageViews = await PageView.countDocuments({ date: today });
    console.log(`   总PV记录数: ${totalPageViews}`);
    console.log(`   今日PV记录数: ${todayPageViews}`);
    
    // 按小时统计今日PV
    const hourlyStats = await PageView.aggregate([
      { $match: { date: today } },
      { $group: { _id: '$hour', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    console.log('   今日按小时分布 (数据库原始数据):');
    const hourlyArray = new Array(24).fill(0);
    hourlyStats.forEach(stat => {
      hourlyArray[stat._id] = stat.count;
      console.log(`     ${stat._id}时: ${stat.count}次`);
    });
    console.log(`   小时分布总和: ${hourlyArray.reduce((sum, val) => sum + val, 0)}`);
    
    // 2. 检查DailyStats汇总数据
    console.log('\n2. 检查DailyStats汇总数据:');
    const dailyStats = await DailyStats.findOne({ date: today });
    if (dailyStats) {
      console.log(`   汇总总PV: ${dailyStats.totalPV}`);
      console.log(`   汇总设备分布:`, dailyStats.byDevice);
      console.log(`   汇总小时分布:`, dailyStats.byHour);
      console.log(`   汇总小时分布总和: ${dailyStats.byHour.reduce((sum, val) => sum + val, 0)}`);
      console.log(`   汇总页面数量: ${dailyStats.byPage.size}`);
    } else {
      console.log('   ❌ 没有找到今日汇总数据');
    }
    
    // 3. 检查内存统计数据
    console.log('\n3. 检查内存统计数据:');
    const memoryStats = analyticsService.getStats();
    console.log(`   内存总PV: ${memoryStats.total}`);
    console.log(`   内存今日PV: ${memoryStats.today}`);
    console.log(`   内存设备分布:`, memoryStats.byDevice);
    console.log(`   内存小时分布:`, memoryStats.byHour);
    console.log(`   内存小时分布总和: ${memoryStats.byHour.reduce((sum, val) => sum + val, 0)}`);
    console.log(`   内存页面数量: ${Object.keys(memoryStats.byPage).length}`);
    console.log(`   内存最近访问记录数: ${memoryStats.recentPageViews.length}`);
    
    // 4. 数据一致性检查
    console.log('\n4. 数据一致性检查:');
    console.log(`   数据库今日PV vs 内存今日PV: ${todayPageViews} vs ${memoryStats.today} ${todayPageViews === memoryStats.today ? '✅' : '❌'}`);
    console.log(`   数据库总PV vs 内存总PV: ${totalPageViews} vs ${memoryStats.total} ${totalPageViews === memoryStats.total ? '✅' : '❌'}`);
    
    if (dailyStats) {
      const dbHourSum = dailyStats.byHour.reduce((sum, val) => sum + val, 0);
      const memHourSum = memoryStats.byHour.reduce((sum, val) => sum + val, 0);
      console.log(`   汇总小时分布 vs 内存小时分布: ${dbHourSum} vs ${memHourSum} ${dbHourSum === memHourSum ? '✅' : '❌'}`);
      console.log(`   汇总总PV vs 数据库今日PV: ${dailyStats.totalPV} vs ${todayPageViews} ${dailyStats.totalPV === todayPageViews ? '✅' : '❌'}`);
    }
    
    // 5. 检查最近的几条记录
    console.log('\n5. 最近5条访问记录:');
    const recentViews = await PageView.find()
      .sort({ timestamp: -1 })
      .limit(5)
      .select('page timestamp device date hour');
    
    recentViews.forEach((view, index) => {
      console.log(`   ${index + 1}. ${view.page} - ${view.device} - ${view.date} ${view.hour}时 - ${view.timestamp}`);
    });
    
    console.log('\n✅ 诊断完成');
    
  } catch (error) {
    console.error('❌ 诊断过程中发生错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 数据库连接已关闭');
    process.exit(0);
  }
}

diagnose();
