const mongoose = require('mongoose');

// PV记录模型 - 存储每次页面访问
const PageViewSchema = new mongoose.Schema({
  page: {
    type: String,
    required: true,
    index: true
  },
  userAgent: {
    type: String,
    required: true
  },
  device: {
    type: String,
    enum: ['desktop', 'mobile', 'tablet'],
    required: true,
    index: true
  },
  ip: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  date: {
    type: String, // YYYY-MM-DD格式，便于按日期查询
    required: true,
    index: true
  },
  hour: {
    type: Number, // 0-23，便于按小时统计
    required: true,
    index: true
  }
}, {
  timestamps: true
});

// 复合索引优化查询性能
PageViewSchema.index({ date: 1, hour: 1 });
PageViewSchema.index({ date: 1, device: 1 });
PageViewSchema.index({ date: 1, page: 1 });

// 每日PV统计汇总模型 - 存储每日汇总数据
const DailyStatsSchema = new mongoose.Schema({
  date: {
    type: String, // YYYY-MM-DD格式
    required: true,
    unique: true,
    index: true
  },
  totalPV: {
    type: Number,
    default: 0
  },
  byDevice: {
    desktop: { type: Number, default: 0 },
    mobile: { type: Number, default: 0 },
    tablet: { type: Number, default: 0 }
  },
  byPage: {
    type: Map,
    of: Number,
    default: new Map()
  },
  byHour: {
    type: [Number],
    default: Array(24).fill(0)
  }
}, {
  timestamps: true
});

const PageView = mongoose.model('PageView', PageViewSchema);
const DailyStats = mongoose.model('DailyStats', DailyStatsSchema);

module.exports = {
  PageView,
  DailyStats
};
