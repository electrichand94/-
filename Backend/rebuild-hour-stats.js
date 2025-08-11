/**
 * 重建今日小时统计数据
 */

const mongoose = require('mongoose');
const { PageView, DailyStats } = require('./src/models/analytics.model');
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

async function rebuildHourStats() {
  console.log('🔧 开始重建今日小时统计数据...\n');
  
  try {
    await connectDB();
    
    const today = new Date().toISOString().split('T')[0];
    console.log(`📅 处理日期: ${today}`);
    
    // 1. 从PageView集合中统计今日各小时的访问量
    console.log('\n1. 统计今日各小时访问量...');
    const hourlyStats = await PageView.aggregate([
      { $match: { date: today } },
      { $group: { _id: '$hour', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    console.log('原始小时统计:');
    const hourlyArray = Array(24).fill(0);
    hourlyStats.forEach(stat => {
      hourlyArray[stat._id] = stat.count;
      console.log(`  ${stat._id}时: ${stat.count}次`);
    });
    
    const totalHourlyCount = hourlyArray.reduce((sum, val) => sum + val, 0);
    console.log(`小时统计总和: ${totalHourlyCount}`);
    
    // 2. 更新DailyStats记录
    console.log('\n2. 更新DailyStats记录...');
    const dailyStats = await DailyStats.findOne({ date: today });
    
    if (dailyStats) {
      // 更新byHour数组
      dailyStats.byHour = hourlyArray;
      await dailyStats.save();
      
      console.log('✅ DailyStats记录已更新');
      console.log('更新后的byHour:', dailyStats.byHour);
      console.log('更新后的byHour总和:', dailyStats.byHour.reduce((sum, val) => sum + val, 0));
      
      // 验证数据一致性
      console.log('\n3. 验证数据一致性:');
      const todayPageViews = await PageView.countDocuments({ date: today });
      console.log(`数据库今日PV总数: ${todayPageViews}`);
      console.log(`DailyStats总PV: ${dailyStats.totalPV}`);
      console.log(`DailyStats小时统计总和: ${dailyStats.byHour.reduce((sum, val) => sum + val, 0)}`);
      
      const isConsistent = (
        todayPageViews === dailyStats.totalPV &&
        todayPageViews === dailyStats.byHour.reduce((sum, val) => sum + val, 0)
      );
      
      console.log(`数据一致性: ${isConsistent ? '✅ 一致' : '❌ 不一致'}`);
      
      if (!isConsistent) {
        console.log('\n4. 修复数据不一致问题...');
        dailyStats.totalPV = todayPageViews;
        await dailyStats.save();
        console.log('✅ 总PV数已修复');
      }
      
    } else {
      console.log('❌ 没有找到今日的DailyStats记录');
    }
    
    console.log('\n✅ 重建完成');
    
  } catch (error) {
    console.error('❌ 重建过程中发生错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 数据库连接已关闭');
    process.exit(0);
  }
}

rebuildHourStats();
