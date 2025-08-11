/**
 * 修复DailyStats数据结构
 */

const mongoose = require('mongoose');
const { DailyStats } = require('./src/models/analytics.model');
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

async function fixDailyStats() {
  console.log('🔧 开始修复DailyStats数据结构...\n');
  
  try {
    await connectDB();
    
    const today = new Date().toISOString().split('T')[0];
    
    // 查看当前的DailyStats记录
    console.log('1. 检查当前DailyStats记录:');
    const currentStats = await DailyStats.findOne({ date: today });
    console.log('当前记录:', JSON.stringify(currentStats, null, 2));
    
    if (currentStats) {
      // 修复byHour字段
      console.log('\n2. 修复byHour字段...');
      
      // 如果byHour不存在或不是数组，初始化为24个0的数组
      if (!currentStats.byHour || !Array.isArray(currentStats.byHour)) {
        currentStats.byHour = Array(24).fill(0);
        console.log('初始化byHour为24个0的数组');
      }
      
      // 确保byHour数组长度为24
      if (currentStats.byHour.length !== 24) {
        const newByHour = Array(24).fill(0);
        // 复制现有数据
        for (let i = 0; i < Math.min(currentStats.byHour.length, 24); i++) {
          newByHour[i] = currentStats.byHour[i] || 0;
        }
        currentStats.byHour = newByHour;
        console.log('调整byHour数组长度为24');
      }
      
      // 保存修复后的数据
      await currentStats.save();
      console.log('✅ DailyStats记录已修复');
      
      // 验证修复结果
      console.log('\n3. 验证修复结果:');
      const fixedStats = await DailyStats.findOne({ date: today });
      console.log('修复后的byHour:', fixedStats.byHour);
      console.log('byHour长度:', fixedStats.byHour.length);
      console.log('byHour总和:', fixedStats.byHour.reduce((sum, val) => sum + val, 0));
      
    } else {
      console.log('❌ 没有找到今日的DailyStats记录');
      
      // 创建一个新的DailyStats记录
      console.log('\n2. 创建新的DailyStats记录...');
      const newStats = new DailyStats({
        date: today,
        totalPV: 0,
        byDevice: { desktop: 0, mobile: 0, tablet: 0 },
        byPage: new Map(),
        byHour: Array(24).fill(0)
      });
      
      await newStats.save();
      console.log('✅ 新的DailyStats记录已创建');
    }
    
    console.log('\n✅ 修复完成');
    
  } catch (error) {
    console.error('❌ 修复过程中发生错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 数据库连接已关闭');
    process.exit(0);
  }
}

fixDailyStats();
