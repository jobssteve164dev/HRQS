import { Request, Response, NextFunction } from 'express';
import { SocialAccount } from '../models/SocialAccount';
import { logger } from '../utils/logger';

// 获取社交账户列表
export const getAccounts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { platform, isActive, isConnected } = req.query;

    // 构建查询条件
    const query: any = { user: userId };

    if (platform) {
      query.platform = platform;
    }

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    if (isConnected !== undefined) {
      query.isConnected = isConnected === 'true';
    }

    const accounts = await SocialAccount.find(query)
      .select('-credentials.accessToken -credentials.refreshToken')
      .sort({ platform: 1 });

    res.json({
      success: true,
      data: accounts
    });
  } catch (error) {
    next(error);
  }
};

// 添加社交账户
export const addAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { platform, username, displayName, accessToken, refreshToken, expiresAt } = req.body;

    // 检查是否已存在相同平台的账户
    const existingAccount = await SocialAccount.findOne({
      user: userId,
      platform
    });

    if (existingAccount) {
      res.status(400).json({
        success: false,
        message: '该平台的账户已存在'
      });
      return;
    }

    const newAccount = new SocialAccount({
      platform,
      username,
      displayName,
      user: userId,
      credentials: {
        accessToken,
        refreshToken,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined
      },
      isConnected: true,
      isActive: true
    });

    await newAccount.save();

    logger.info(`社交账户添加成功: ${platform} for user ${userId}`);

    res.status(201).json({
      success: true,
      message: '社交账户添加成功',
      data: newAccount
    });
  } catch (error) {
    next(error);
  }
};

// 更新社交账户
export const updateAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;
    const updateData = req.body;

    // 移除不允许更新的字段
    delete updateData.user;
    delete updateData.platform;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const account = await SocialAccount.findOneAndUpdate(
      { _id: id, user: userId },
      updateData,
      { new: true, runValidators: true }
    ).select('-credentials.accessToken -credentials.refreshToken');

    if (!account) {
      res.status(404).json({
        success: false,
        message: '社交账户不存在'
      });
      return;
    }

    logger.info(`社交账户更新成功: ${account._id} for user ${userId}`);

    res.json({
      success: true,
      message: '社交账户更新成功',
      data: account
    });
  } catch (error) {
    next(error);
  }
};

// 删除社交账户
export const deleteAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const account = await SocialAccount.findOneAndDelete({ _id: id, user: userId });

    if (!account) {
      res.status(404).json({
        success: false,
        message: '社交账户不存在'
      });
      return;
    }

    logger.info(`社交账户删除成功: ${account._id} for user ${userId}`);

    res.json({
      success: true,
      message: '社交账户删除成功'
    });
  } catch (error) {
    next(error);
  }
};

// 连接社交账户
export const connectAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;
    const { accessToken, refreshToken, expiresAt } = req.body;

    const account = await SocialAccount.findOne({ _id: id, user: userId });

    if (!account) {
      res.status(404).json({
        success: false,
        message: '社交账户不存在'
      });
      return;
    }

    // 更新认证信息
    account.credentials.accessToken = accessToken;
    account.credentials.refreshToken = refreshToken;
    account.credentials.expiresAt = expiresAt ? new Date(expiresAt) : undefined;
    account.isConnected = true;
    account.syncStatus = 'idle';
    account.errorMessage = null;

    await account.save();

    logger.info(`社交账户连接成功: ${account._id} for user ${userId}`);

    res.json({
      success: true,
      message: '社交账户连接成功',
      data: account
    });
  } catch (error) {
    next(error);
  }
};

// 断开社交账户
export const disconnectAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const account = await SocialAccount.findOne({ _id: id, user: userId });

    if (!account) {
      res.status(404).json({
        success: false,
        message: '社交账户不存在'
      });
      return;
    }

    // 清除认证信息
    account.credentials.accessToken = undefined;
    account.credentials.refreshToken = undefined;
    account.credentials.expiresAt = undefined;
    account.isConnected = false;
    account.syncStatus = 'idle';
    account.errorMessage = '账户已断开连接';

    await account.save();

    logger.info(`社交账户断开成功: ${account._id} for user ${userId}`);

    res.json({
      success: true,
      message: '社交账户断开成功',
      data: account
    });
  } catch (error) {
    next(error);
  }
};

// 同步社交账户数据
export const syncAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const account = await SocialAccount.findOne({ _id: id, user: userId });

    if (!account) {
      res.status(404).json({
        success: false,
        message: '社交账户不存在'
      });
      return;
    }

    if (!account.isConnected) {
      res.status(400).json({
        success: false,
        message: '账户未连接'
      });
      return;
    }

    // 开始同步
    account.startSync();

    // 这里应该调用实际的社交媒体API来同步数据
    // 暂时模拟同步过程
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 模拟更新账户信息
      const mockProfileData = {
        followers: Math.floor(Math.random() * 10000) + 1000,
        following: Math.floor(Math.random() * 5000) + 500,
        posts: Math.floor(Math.random() * 1000) + 100,
        verified: Math.random() > 0.8,
        bio: `这是${account.displayName}的简介`,
        location: '中国',
        website: 'https://example.com'
      };

      await account.updateProfile(mockProfileData);

      logger.info(`社交账户同步成功: ${account._id} for user ${userId}`);

      res.json({
        success: true,
        message: '账户数据同步成功',
        data: account
      });
    } catch (syncError) {
      await account.setSyncError('同步失败: ' + (syncError as Error).message);

      res.status(500).json({
        success: false,
        message: '账户数据同步失败',
        error: (syncError as Error).message
      });
    }
  } catch (error) {
    next(error);
  }
};

// 获取账户统计
export const getAccountStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;

    const stats = await SocialAccount.aggregate([
      {
        $match: { user: userId }
      },
      {
        $group: {
          _id: null,
          totalAccounts: { $sum: 1 },
          connectedAccounts: {
            $sum: { $cond: ['$isConnected', 1, 0] }
          },
          activeAccounts: {
            $sum: { $cond: ['$isActive', 1, 0] }
          },
          totalFollowers: { $sum: '$profile.followers' },
          totalFollowing: { $sum: '$profile.following' },
          totalPosts: { $sum: '$profile.posts' }
        }
      }
    ]);

    // 按平台统计
    const platformStats = await SocialAccount.aggregate([
      {
        $match: { user: userId }
      },
      {
        $group: {
          _id: '$platform',
          count: { $sum: 1 },
          connected: {
            $sum: { $cond: ['$isConnected', 1, 0] }
          },
          active: {
            $sum: { $cond: ['$isActive', 1, 0] }
          },
          followers: { $sum: '$profile.followers' },
          following: { $sum: '$profile.following' },
          posts: { $sum: '$profile.posts' }
        }
      }
    ]);

    const result = {
      overview: stats[0] || {
        totalAccounts: 0,
        connectedAccounts: 0,
        activeAccounts: 0,
        totalFollowers: 0,
        totalFollowing: 0,
        totalPosts: 0
      },
      platformBreakdown: platformStats
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
