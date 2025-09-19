import express from 'express';
import { 
  getAccounts,
  addAccount,
  updateAccount,
  deleteAccount,
  connectAccount,
  disconnectAccount,
  syncAccount
} from '../controllers/socialController';
import { authenticate } from '../middleware/auth';
import { validateSocialAccount } from '../middleware/validation';

const router = express.Router();

// 所有路由都需要认证
router.use(authenticate);

// 获取社交账户列表
router.get('/accounts', getAccounts);

// 添加社交账户
router.post('/accounts', validateSocialAccount, addAccount);

// 更新社交账户
router.put('/accounts/:id', validateSocialAccount, updateAccount);

// 删除社交账户
router.delete('/accounts/:id', deleteAccount);

// 连接社交账户
router.post('/accounts/:id/connect', connectAccount);

// 断开社交账户
router.post('/accounts/:id/disconnect', disconnectAccount);

// 同步社交账户数据
router.post('/accounts/:id/sync', syncAccount);

export default router;
