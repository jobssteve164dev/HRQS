import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { logger } from '../utils/logger';
import { AppError } from './errorHandler';

// 扩展Request接口以包含用户信息
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// JWT认证中间件
export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;

    // 从请求头获取token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 从cookie获取token (备选方案)
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 检查token是否存在
    if (!token) {
      res.status(401).json({
        success: false,
        message: '访问被拒绝，未提供认证令牌'
      });
      return;
    }

    try {
      // 验证token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
      
      // 查找用户
      const user = await User.findById(decoded.userId).select('-password');
      if (!user) {
        res.status(401).json({
          success: false,
          message: '用户不存在'
        });
        return;
      }

      // 检查用户是否激活
      if (!user.isActive) {
        res.status(401).json({
          success: false,
          message: '账户已被禁用'
        });
        return;
      }

      // 将用户信息添加到请求对象
      req.user = user;
      next();
    } catch (jwtError) {
      logger.error('JWT验证失败:', jwtError);
      res.status(401).json({
        success: false,
        message: '无效的认证令牌'
      });
      return;
    }
  } catch (error) {
    logger.error('认证中间件错误:', error);
    next(error);
  }
};

// 可选认证中间件 (不强制要求认证)
export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;

    // 从请求头获取token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 从cookie获取token
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
        const user = await User.findById(decoded.userId).select('-password');
        
        if (user && user.isActive) {
          req.user = user;
        }
      } catch (jwtError) {
        // 可选认证失败时不抛出错误，继续执行
        logger.warn('可选认证失败:', jwtError);
      }
    }

    next();
  } catch (error) {
    logger.error('可选认证中间件错误:', error);
    next(error);
  }
};

// 角色权限中间件
export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: '未认证的用户'
      });
      return;
    }

    // 检查用户角色
    const userRole = req.user.role || 'user';
    if (!roles.includes(userRole)) {
      res.status(403).json({
        success: false,
        message: '权限不足'
      });
      return;
    }

    next();
  };
};

// 资源所有权检查中间件
export const checkOwnership = (resourceModel: any, resourceIdParam: string = 'id') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: '未认证的用户'
        });
        return;
      }

      const resourceId = req.params[resourceIdParam];
      const resource = await resourceModel.findById(resourceId);

      if (!resource) {
        res.status(404).json({
          success: false,
          message: '资源不存在'
        });
        return;
      }

      // 检查资源所有者
      const resourceOwner = resource.user || resource.author;
      if (resourceOwner.toString() !== req.user._id.toString()) {
        res.status(403).json({
          success: false,
          message: '无权访问此资源'
        });
        return;
      }

      // 将资源添加到请求对象
      (req as any).resource = resource;
      next();
    } catch (error) {
      logger.error('所有权检查错误:', error);
      next(error);
    }
  };
};

// API限流中间件
export const rateLimit = (windowMs: number, maxRequests: number) => {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    // 清理过期的记录
    for (const [ip, data] of requests.entries()) {
      if (data.resetTime < now) {
        requests.delete(ip);
      }
    }

    // 获取或创建当前IP的记录
    let ipData = requests.get(key);
    if (!ipData || ipData.resetTime < now) {
      ipData = { count: 0, resetTime: now + windowMs };
      requests.set(key, ipData);
    }

    // 检查请求次数
    if (ipData.count >= maxRequests) {
      res.status(429).json({
        success: false,
        message: '请求过于频繁，请稍后再试',
        retryAfter: Math.ceil((ipData.resetTime - now) / 1000)
      });
      return;
    }

    // 增加请求计数
    ipData.count++;
    next();
  };
};

// 验证用户状态中间件
export const validateUserStatus = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: '未认证的用户'
    });
    return;
  }

  // 检查用户状态
  if (!req.user.isActive) {
    res.status(403).json({
      success: false,
      message: '账户已被禁用'
    });
    return;
  }

  // 检查最后登录时间 (可选)
  if (req.user.lastLoginAt) {
    const daysSinceLastLogin = (Date.now() - new Date(req.user.lastLoginAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceLastLogin > 90) {
      res.status(403).json({
        success: false,
        message: '账户长期未使用，请联系管理员'
      });
      return;
    }
  }

  next();
};

// 生成JWT令牌
export const generateToken = (userId: string): string => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'fallback-secret',
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
    }
  );
};

// 验证JWT令牌
export const verifyToken = (token: string): any => {
  return jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
};
