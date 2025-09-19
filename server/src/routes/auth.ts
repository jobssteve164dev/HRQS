import express from 'express';
import { register, login, logout, refreshToken } from '../controllers/authController';
import { validateRegister, validateLogin } from '../middleware/validation';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// 用户注册
router.post('/register', validateRegister, register);

// 用户登录
router.post('/login', validateLogin, login);

// 用户登出
router.post('/logout', authenticate, logout);

// 刷新令牌
router.post('/refresh', refreshToken);

export default router;
