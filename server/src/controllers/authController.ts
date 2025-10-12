import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';
import { User } from '../models/User';
import { AppError } from '../middleware/errorHandler';

// 生成JWT令牌
const generateToken = (userId: string): string => {
  const secret: string = process.env.JWT_SECRET || 'fallback-secret-key-please-change-in-production';
  const expiresIn: string = process.env.JWT_EXPIRE || '7d';
  
  return jwt.sign({ userId }, secret, { expiresIn: expiresIn });
};

// 用户注册
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    // 检查用户是否已存在
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      res.status(400).json({
        success: false,
        message: '用户名或邮箱已存在'
      });
      return;
    }

    // 加密密码
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 创建用户
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // 生成令牌
    const token = generateToken(user._id);

    logger.info(`新用户注册: ${username} (${email})`);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
        },
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

// 用户登录
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 查找用户
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.status(401).json({
        success: false,
        message: '邮箱或密码错误'
      });
      return;
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: '邮箱或密码错误'
      });
      return;
    }

    // 生成令牌
    const token = generateToken(user._id);

    logger.info(`用户登录: ${user.username} (${email})`);

    res.json({
      success: true,
      message: '登录成功',
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
        },
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

// 用户登出
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // 在实际应用中，这里可以将令牌加入黑名单
    logger.info(`用户登出: ${(req as any).user.username}`);
    
    res.json({
      success: true,
      message: '登出成功'
    });
  } catch (error) {
    next(error);
  }
};

// 刷新令牌
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token } = req.body;

    if (!token) {
      res.status(401).json({
        success: false,
        message: '未提供令牌'
      });
      return;
    }

    // 验证令牌
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const user = await User.findById(decoded.userId);

    if (!user) {
      res.status(401).json({
        success: false,
        message: '用户不存在'
      });
      return;
    }

    // 生成新令牌
    const newToken = generateToken(user._id);

    res.json({
      success: true,
      message: '令牌刷新成功',
      data: {
        token: newToken
      }
    });
  } catch (error) {
    next(error);
  }
};
