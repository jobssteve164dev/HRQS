import express from 'express';
import { 
  getProfile, 
  updateProfile, 
  changePassword, 
  deleteAccount 
} from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { validateUpdateProfile, validateChangePassword } from '../middleware/validation';

const router = express.Router();

// 所有路由都需要认证
router.use(authenticate);

// 获取用户资料
router.get('/profile', getProfile);

// 更新用户资料
router.put('/profile', validateUpdateProfile, updateProfile);

// 修改密码
router.put('/password', validateChangePassword, changePassword);

// 删除账户
router.delete('/account', deleteAccount);

export default router;
