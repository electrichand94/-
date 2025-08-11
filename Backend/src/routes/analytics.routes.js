/**
 * 分析相关路由
 * 处理页面访问统计和事件追踪
 */

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

/**
 * @route   POST /api/analytics/pageview
 * @desc    记录页面访问
 * @access  Public
 */
router.post('/pageview', analyticsController.recordPageView);

/**
 * @route   POST /api/analytics/event
 * @desc    记录自定义事件
 * @access  Public
 */
router.post('/event', analyticsController.recordEvent);

/**
 * @route   GET /api/analytics/stats
 * @desc    获取统计数据
 * @access  Admin only
 */
router.get('/stats', authMiddleware, analyticsController.getStats);

/**
 * @route   GET /api/analytics/stats/test
 * @desc    获取统计数据（测试用，无需认证）
 * @access  Public
 */
router.get('/stats/test', analyticsController.getStats);

/**
 * @route   GET /api/analytics/stats/stream
 * @desc    获取实时统计数据流
 * @access  Admin only
 */
// 更改为公共访问，在控制器中处理认证
router.get('/stats/stream', analyticsController.statsStream);

module.exports = router; 