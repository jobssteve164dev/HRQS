import express from 'express';
import { 
  createContent,
  getContents,
  getContentById,
  updateContent,
  deleteContent,
  publishContent,
  scheduleContent
} from '../controllers/contentController';
import { authenticate } from '../middleware/auth';
import { validateContent } from '../middleware/validation';

const router = express.Router();

// 所有路由都需要认证
router.use(authenticate);

// 创建内容
router.post('/', validateContent, createContent);

// 获取内容列表
router.get('/', getContents);

// 获取单个内容
router.get('/:id', getContentById);

// 更新内容
router.put('/:id', validateContent, updateContent);

// 删除内容
router.delete('/:id', deleteContent);

// 发布内容
router.post('/:id/publish', publishContent);

// 定时发布内容
router.post('/:id/schedule', scheduleContent);

export default router;
