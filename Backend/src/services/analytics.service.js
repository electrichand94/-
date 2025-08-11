const { PageView, DailyStats } = require('../models/analytics.model');

class AnalyticsService {
  constructor() {
    this.memoryStats = {
      total: 0,
      today: 0,
      byDevice: {
        desktop: 0,
        mobile: 0,
        tablet: 0
      },
      byPage: {},
      byHour: Array(24).fill(0),
      recentPageViews: []
    };

    // 初始化时从数据库加载今日数据
    this.initTodayStats();
  }

  // 初始化今日统计数据
  async initTodayStats() {
    try {
      const today = new Date().toISOString().split('T')[0];

      // 从数据库获取今日统计
      const todayStats = await DailyStats.findOne({ date: today });
      console.log('今日统计数据:', todayStats);

      if (todayStats) {
        this.memoryStats.today = todayStats.totalPV;
        this.memoryStats.byDevice = { ...todayStats.byDevice };
        this.memoryStats.byPage = Object.fromEntries(todayStats.byPage);
        // 确保byHour是数组
        console.log('数据库中的byHour:', todayStats.byHour);
        this.memoryStats.byHour = Array.isArray(todayStats.byHour) ? [...todayStats.byHour] : new Array(24).fill(0);
        console.log('设置后的byHour:', this.memoryStats.byHour);
      } else {
        console.log('没有找到今日统计数据，使用默认值');
      }

      // 获取总PV数
      const totalStats = await PageView.countDocuments();
      this.memoryStats.total = totalStats;

      // 获取最近的页面访问记录
      const recentViews = await PageView.find()
        .sort({ timestamp: -1 })
        .limit(100)
        .select('page timestamp device');

      this.memoryStats.recentPageViews = recentViews.map(view => ({
        page: view.page,
        timestamp: view.timestamp,
        device: view.device
      }));

      console.log('Analytics stats initialized from database');
    } catch (error) {
      console.error('Error initializing analytics stats:', error);
    }
  }

  // 记录页面访问
  async recordPageView(page, userAgent, ip) {
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const hour = now.getHours();

      // 检测设备类型
      const device = this.detectDevice(userAgent);

      // 保存到数据库
      const pageView = new PageView({
        page,
        userAgent,
        device,
        ip,
        timestamp: now,
        date: today,
        hour
      });

      await pageView.save();

      // 更新内存统计
      this.updateMemoryStats(page, device, hour, now);

      // 更新每日统计汇总
      await this.updateDailyStats(today, page, device, hour);

      return this.memoryStats;
    } catch (error) {
      console.error('Error recording page view:', error);
      throw error;
    }
  }

  // 更新内存统计
  updateMemoryStats(page, device, hour, timestamp) {
    // 更新总数和今日数
    this.memoryStats.total++;
    this.memoryStats.today++;

    // 更新设备统计
    this.memoryStats.byDevice[device]++;

    // 更新页面统计
    this.memoryStats.byPage[page] = (this.memoryStats.byPage[page] || 0) + 1;

    // 更新小时统计
    console.log(`更新小时统计: hour=${hour}, 当前值=${this.memoryStats.byHour[hour]}`);
    this.memoryStats.byHour[hour]++;
    console.log(`更新后小时统计: hour=${hour}, 新值=${this.memoryStats.byHour[hour]}`);

    // 更新最近访问记录
    this.memoryStats.recentPageViews.unshift({
      page,
      timestamp,
      device
    });

    // 保持最近记录不超过100条
    if (this.memoryStats.recentPageViews.length > 100) {
      this.memoryStats.recentPageViews = this.memoryStats.recentPageViews.slice(0, 100);
    }
  }

  // 更新每日统计汇总
  async updateDailyStats(date, page, device, hour) {
    try {
      // 先查找是否存在该日期的统计记录
      let dailyStats = await DailyStats.findOne({ date });

      if (!dailyStats) {
        // 如果不存在，创建新记录
        dailyStats = new DailyStats({
          date,
          totalPV: 0,
          byDevice: { desktop: 0, mobile: 0, tablet: 0 },
          byPage: new Map(),
          byHour: Array(24).fill(0)
        });
      }

      // 确保byHour数组存在且长度正确
      if (!dailyStats.byHour || !Array.isArray(dailyStats.byHour) || dailyStats.byHour.length !== 24) {
        dailyStats.byHour = Array(24).fill(0);
      }

      // 更新统计数据
      dailyStats.totalPV += 1;
      dailyStats.byDevice[device] = (dailyStats.byDevice[device] || 0) + 1;
      dailyStats.byHour[hour] = (dailyStats.byHour[hour] || 0) + 1;

      // 更新页面统计（重新计算确保准确性）
      const pageCount = await PageView.countDocuments({ date, page });
      dailyStats.byPage.set(page, pageCount);

      // 保存更新
      await dailyStats.save();

      return dailyStats;
    } catch (error) {
      console.error('Error updating daily stats:', error);
      throw error;
    }
  }

  // 检测设备类型
  detectDevice(userAgent) {
    const ua = userAgent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return 'mobile';
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
      return 'tablet';
    }
    return 'desktop';
  }

  // 获取当前统计数据
  getStats() {
    return this.memoryStats;
  }

  // 获取历史统计数据
  async getHistoricalStats(days = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      const historicalStats = await DailyStats.find({
        date: {
          $gte: startDate.toISOString().split('T')[0],
          $lte: endDate.toISOString().split('T')[0]
        }
      }).sort({ date: 1 });

      return historicalStats;
    } catch (error) {
      console.error('Error getting historical stats:', error);
      throw error;
    }
  }

  // 重置今日统计（用于测试或每日重置）
  async resetTodayStats() {
    const today = new Date().toISOString().split('T')[0];

    // 重置内存统计
    this.memoryStats.today = 0;
    this.memoryStats.byDevice = { desktop: 0, mobile: 0, tablet: 0 };
    this.memoryStats.byPage = {};
    this.memoryStats.byHour = Array(24).fill(0);
    this.memoryStats.recentPageViews = [];

    // 删除数据库中今日的统计
    await DailyStats.deleteOne({ date: today });
    await PageView.deleteMany({ date: today });

    console.log('Today stats reset');
  }
}

module.exports = new AnalyticsService();
