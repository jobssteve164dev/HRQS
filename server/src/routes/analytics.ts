import express from 'express';
import { 
  getAnalytics,
  getContentAnalytics,
  getPlatformAnalytics,
  getEngagementMetrics,
  exportAnalytics
} from '../controllers/analyticsController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// 所有路由都需要认证
router.use(authenticate);

// 获取总体分析数据
router.get('/', getAnalytics);

// 获取内容分析数据
router.get('/content', getContentAnalytics);

// 获取平台分析数据
router.get('/platforms', getPlatformAnalytics);

// 获取互动指标
router.get('/engagement', getEngagementMetrics);

// 导出分析数据
router.get('/export', exportAnalytics);

export default router;
