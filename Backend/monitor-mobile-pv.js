/**
 * 实时监控移动端PV数据
 * 用于验证移动端操作是否会修改数据
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002/api';

let previousStats = null;

// 获取当前统计数据
async function getCurrentStats() {
  try {
    const response = await axios.get(`${API_BASE}/analytics/stats/test`);
    return response.data;
  } catch (error) {
    console.error('❌ 获取统计数据失败:', error.message);
    return null;
  }
}

// 比较统计数据变化
function compareStats(current, previous) {
  if (!previous) {
    return {
      hasChanges: true,
      changes: ['首次获取数据']
    };
  }

  const changes = [];
  
  // 检查总访问量变化
  if (current.totalViews !== previous.totalViews) {
    changes.push(`总访问量: ${previous.totalViews} → ${current.totalViews} (+${current.totalViews - previous.totalViews})`);
  }
  
  // 检查今日访问量变化
  if (current.today !== previous.today) {
    changes.push(`今日访问量: ${previous.today} → ${current.today} (+${current.today - previous.today})`);
  }
  
  // 检查活跃用户变化
  if (current.activeUsers !== previous.activeUsers) {
    changes.push(`活跃用户: ${previous.activeUsers} → ${current.activeUsers}`);
  }
  
  // 检查设备分布变化
  const devices = ['desktop', 'mobile', 'tablet'];
  devices.forEach(device => {
    if (current.byDevice[device] !== previous.byDevice[device]) {
      changes.push(`${device}设备: ${previous.byDevice[device]} → ${current.byDevice[device]} (+${current.byDevice[device] - previous.byDevice[device]})`);
    }
  });
  
  // 检查页面访问变化
  const allPages = new Set([...Object.keys(current.byPage), ...Object.keys(previous.byPage)]);
  allPages.forEach(page => {
    const currentCount = current.byPage[page] || 0;
    const previousCount = previous.byPage[page] || 0;
    if (currentCount !== previousCount) {
      changes.push(`页面"${page}": ${previousCount} → ${currentCount} (+${currentCount - previousCount})`);
    }
  });
  
  // 检查小时分布变化
  const currentHourSum = current.byHour.reduce((sum, val) => sum + val, 0);
  const previousHourSum = previous.byHour.reduce((sum, val) => sum + val, 0);
  if (currentHourSum !== previousHourSum) {
    changes.push(`小时分布总和: ${previousHourSum} → ${currentHourSum} (+${currentHourSum - previousHourSum})`);
  }
  
  return {
    hasChanges: changes.length > 0,
    changes
  };
}

// 显示统计数据
function displayStats(stats, timestamp) {
  console.log(`\n📊 [${timestamp}] 当前统计数据:`);
  console.log(`  总访问量: ${stats.totalViews}`);
  console.log(`  今日访问量: ${stats.today}`);
  console.log(`  活跃用户: ${stats.activeUsers}`);
  console.log(`  设备分布: desktop:${stats.byDevice.desktop}, mobile:${stats.byDevice.mobile}, tablet:${stats.byDevice.tablet}`);
  console.log(`  小时分布总和: ${stats.byHour.reduce((sum, val) => sum + val, 0)}`);
  console.log(`  页面数量: ${Object.keys(stats.byPage).length}`);
}

// 主监控函数
async function startMonitoring() {
  console.log('🔍 开始实时监控移动端PV数据...');
  console.log('📱 请在移动端进行操作，观察数据变化');
  console.log('⏹️  按 Ctrl+C 停止监控\n');
  
  // 获取初始数据
  const initialStats = await getCurrentStats();
  if (initialStats) {
    displayStats(initialStats, new Date().toLocaleTimeString());
    previousStats = initialStats;
  }
  
  // 每3秒检查一次数据变化
  const monitorInterval = setInterval(async () => {
    const currentStats = await getCurrentStats();
    
    if (currentStats) {
      const comparison = compareStats(currentStats, previousStats);
      
      if (comparison.hasChanges) {
        console.log(`\n🔄 [${new Date().toLocaleTimeString()}] 检测到数据变化:`);
        comparison.changes.forEach(change => {
          console.log(`  ✨ ${change}`);
        });
        
        // 显示完整的当前统计
        displayStats(currentStats, new Date().toLocaleTimeString());
        
        // 更新上一次的数据
        previousStats = currentStats;
      } else {
        // 只显示时间戳，表示正在监控
        process.stdout.write(`⏱️  [${new Date().toLocaleTimeString()}] 监控中...\r`);
      }
    }
  }, 3000);
  
  // 处理程序退出
  process.on('SIGINT', () => {
    console.log('\n\n🛑 停止监控');
    clearInterval(monitorInterval);
    process.exit(0);
  });
}

// 启动监控
startMonitoring().catch(error => {
  console.error('❌ 监控启动失败:', error);
  process.exit(1);
});
