import { Router } from 'express';
import { SocialMediaController } from '../controllers/socialMediaController';
import { auth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { body, param, query } from 'express-validator';

const router = Router();
const socialMediaController = new SocialMediaController();

// 社交媒体账户管理路由
router.get('/accounts', auth, socialMediaController.getAccounts);
router.get('/accounts/:platform', auth, socialMediaController.getAccount);
router.post('/accounts/:platform/connect', auth, socialMediaController.connectAccount);
router.delete('/accounts/:platform/disconnect', auth, socialMediaController.disconnectAccount);
router.put('/accounts/:platform/sync', auth, socialMediaController.syncAccount);

// 内容发布路由
router.post('/publish', auth, [
  body('content.text').optional().isString().isLength({ min: 1, max: 2000 }),
  body('content.images').optional().isArray(),
  body('content.videos').optional().isArray(),
  body('content.hashtags').optional().isArray(),
  body('content.mentions').optional().isArray(),
  body('content.links').optional().isArray(),
  body('content.location.name').optional().isString(),
  body('content.location.coordinates.lat').optional().isFloat(),
  body('content.location.coordinates.lng').optional().isFloat(),
  body('platforms').isArray().isLength({ min: 1 }),
  body('platforms.*').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  body('scheduleAt').optional().isISO8601(),
  body('aiPersonalityId').optional().isMongoId()
], validateRequest, socialMediaController.publishContent);

router.post('/publish/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  body('content.text').optional().isString().isLength({ min: 1, max: 2000 }),
  body('content.images').optional().isArray(),
  body('content.videos').optional().isArray(),
  body('content.hashtags').optional().isArray(),
  body('content.mentions').optional().isArray(),
  body('content.links').optional().isArray(),
  body('content.location.name').optional().isString(),
  body('content.location.coordinates.lat').optional().isFloat(),
  body('content.location.coordinates.lng').optional().isFloat(),
  body('scheduleAt').optional().isISO8601(),
  body('aiPersonalityId').optional().isMongoId()
], validateRequest, socialMediaController.publishToPlatform);

// 内容管理路由
router.get('/posts', auth, [
  query('platform').optional().isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 })
], validateRequest, socialMediaController.getPosts);

router.get('/posts/:platform/:postId', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  param('postId').isString()
], validateRequest, socialMediaController.getPost);

router.delete('/posts/:platform/:postId', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  param('postId').isString()
], validateRequest, socialMediaController.deletePost);

// 时间线路由
router.get('/timeline/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('limit').optional().isInt({ min: 1, max: 100 })
], validateRequest, socialMediaController.getTimeline);

// 搜索路由
router.get('/search/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('q').isString().isLength({ min: 1, max: 100 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], validateRequest, socialMediaController.searchContent);

// 关注管理路由
router.post('/follow/:platform/:username', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  param('username').isString().isLength({ min: 1, max: 50 })
], validateRequest, socialMediaController.followUser);

router.delete('/follow/:platform/:username', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  param('username').isString().isLength({ min: 1, max: 50 })
], validateRequest, socialMediaController.unfollowUser);

router.get('/following/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('limit').optional().isInt({ min: 1, max: 100 })
], validateRequest, socialMediaController.getFollowing);

router.get('/followers/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('limit').optional().isInt({ min: 1, max: 100 })
], validateRequest, socialMediaController.getFollowers);

// 服务状态路由
router.get('/status', auth, socialMediaController.getServiceStatus);
router.post('/validate', auth, socialMediaController.validateConnections);
router.post('/refresh-tokens', auth, socialMediaController.refreshTokens);

// 批量操作路由
router.post('/batch/publish', auth, [
  body('content.text').optional().isString().isLength({ min: 1, max: 2000 }),
  body('content.images').optional().isArray(),
  body('content.videos').optional().isArray(),
  body('content.hashtags').optional().isArray(),
  body('content.mentions').optional().isArray(),
  body('content.links').optional().isArray(),
  body('content.location.name').optional().isString(),
  body('content.location.coordinates.lat').optional().isFloat(),
  body('content.location.coordinates.lng').optional().isFloat(),
  body('platforms').isArray().isLength({ min: 1 }),
  body('platforms.*').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  body('scheduleAt').optional().isISO8601(),
  body('aiPersonalityId').optional().isMongoId()
], validateRequest, socialMediaController.batchPublish);

router.post('/batch/sync', auth, [
  body('platforms').optional().isArray(),
  body('platforms.*').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba'])
], validateRequest, socialMediaController.batchSync);

// 统计和分析路由
router.get('/analytics/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('period').optional().isIn(['7d', '30d', '90d']),
  query('metric').optional().isIn(['posts', 'engagement', 'followers', 'reach'])
], validateRequest, socialMediaController.getPlatformAnalytics);

router.get('/analytics/overview', auth, [
  query('period').optional().isIn(['7d', '30d', '90d']),
  query('platforms').optional().isArray(),
  query('platforms.*').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba'])
], validateRequest, socialMediaController.getAnalyticsOverview);

// 内容建议路由
router.get('/suggestions/:platform', auth, [
  param('platform').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('type').optional().isIn(['trending', 'hashtags', 'users', 'content']),
  query('limit').optional().isInt({ min: 1, max: 50 })
], validateRequest, socialMediaController.getSuggestions);

// 内容审核路由
router.post('/moderate', auth, [
  body('content.text').optional().isString().isLength({ min: 1, max: 2000 }),
  body('content.images').optional().isArray(),
  body('content.videos').optional().isArray(),
  body('platforms').isArray().isLength({ min: 1 }),
  body('platforms.*').isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba'])
], validateRequest, socialMediaController.moderateContent);

// 定时发布路由
router.get('/scheduled', auth, [
  query('platform').optional().isIn(['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']),
  query('status').optional().isIn(['pending', 'published', 'failed']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 })
], validateRequest, socialMediaController.getScheduledPosts);

router.put('/scheduled/:id', auth, [
  param('id').isMongoId(),
  body('scheduleAt').optional().isISO8601(),
  body('content.text').optional().isString().isLength({ min: 1, max: 2000 }),
  body('content.images').optional().isArray(),
  body('content.videos').optional().isArray(),
  body('content.hashtags').optional().isArray(),
  body('content.mentions').optional().isArray(),
  body('content.links').optional().isArray(),
  body('content.location.name').optional().isString(),
  body('content.location.coordinates.lat').optional().isFloat(),
  body('content.location.coordinates.lng').optional().isFloat()
], validateRequest, socialMediaController.updateScheduledPost);

router.delete('/scheduled/:id', auth, [
  param('id').isMongoId()
], validateRequest, socialMediaController.deleteScheduledPost);

export default router;
