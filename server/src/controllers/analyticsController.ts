import { Request, Response, NextFunction } from 'express';
import { Content } from '../models/Content';
import { SocialAccount } from '../models/SocialAccount';
import { AIPersonality } from '../models/AIPersonality';
import { LLMProvider } from '../models/LLMProvider';
import { logger } from '../utils/logger';

// 获取总体分析数据
export const getAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 获取内容统计
    const contentStats = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalContents: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      }
    ]);

    // 获取社交账户统计
    const socialStats = await SocialAccount.aggregate([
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

    // 获取AI使用统计
    const aiStats = await LLMProvider.aggregate([
      {
        $match: {
          user: userId,
          'usage.lastUsedAt': { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: '$usage.totalRequests' },
          totalTokens: { $sum: '$usage.totalTokens' },
          totalCost: { $sum: '$usage.totalCost' }
        }
      }
    ]);

    const result = {
      period,
      content: contentStats[0] || {
        totalContents: 0,
        totalViews: 0,
        totalLikes: 0,
        totalShares: 0,
        totalComments: 0,
        avgEngagement: 0
      },
      social: socialStats[0] || {
        totalAccounts: 0,
        connectedAccounts: 0,
        activeAccounts: 0,
        totalFollowers: 0,
        totalFollowing: 0,
        totalPosts: 0
      },
      ai: aiStats[0] || {
        totalRequests: 0,
        totalTokens: 0,
        totalCost: 0
      }
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// 获取内容分析数据
export const getContentAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d', platform, sortBy = 'views' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 构建查询条件
    const matchQuery: any = {
      author: userId,
      createdAt: { $gte: startDate }
    };

    if (platform) {
      matchQuery.platforms = platform;
    }

    // 获取热门内容
    const sortField = `metrics.${sortBy}`;
    const topContents = await Content.find(matchQuery)
      .populate('aiPersonality', 'name')
      .sort({ [sortField]: -1 })
      .limit(10)
      .select('title content platforms metrics createdAt aiPersonality');

    // 按状态统计
    const statusStats = await Content.aggregate([
      {
        $match: matchQuery
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' }
        }
      }
    ]);

    // 按平台统计
    const platformStats = await Content.aggregate([
      {
        $match: matchQuery
      },
      {
        $unwind: '$platforms'
      },
      {
        $group: {
          _id: '$platforms',
          count: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      }
    ]);

    // 按日期统计（每日发布数量）
    const dailyStats = await Content.aggregate([
      {
        $match: matchQuery
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    const result = {
      period,
      topContents,
      statusBreakdown: statusStats,
      platformBreakdown: platformStats,
      dailyStats
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// 获取平台分析数据
export const getPlatformAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 获取社交账户数据
    const socialAccounts = await SocialAccount.find({ user: userId });

    // 获取平台内容统计
    const platformContentStats = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $unwind: '$platforms'
      },
      {
        $group: {
          _id: '$platforms',
          contentCount: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      }
    ]);

    // 合并社交账户和内容数据
    const platformAnalytics = socialAccounts.map(account => {
      const contentStats = platformContentStats.find(stat => stat._id === account.platform);
      
      return {
        platform: account.platform,
        account: {
          username: account.username,
          displayName: account.displayName,
          isConnected: account.isConnected,
          isActive: account.isActive,
          followers: account.profile.followers,
          following: account.profile.following,
          posts: account.profile.posts,
          verified: account.profile.verified,
          lastSyncAt: account.lastSyncAt
        },
        content: contentStats || {
          contentCount: 0,
          totalViews: 0,
          totalLikes: 0,
          totalShares: 0,
          totalComments: 0,
          avgEngagement: 0
        }
      };
    });

    // 计算总体表现
    const totalStats = platformAnalytics.reduce((acc, platform) => {
      acc.totalFollowers += platform.account.followers;
      acc.totalFollowing += platform.account.following;
      acc.totalPosts += platform.account.posts;
      acc.totalContentCount += platform.content.contentCount;
      acc.totalViews += platform.content.totalViews;
      acc.totalLikes += platform.content.totalLikes;
      acc.totalShares += platform.content.totalShares;
      acc.totalComments += platform.content.totalComments;
      return acc;
    }, {
      totalFollowers: 0,
      totalFollowing: 0,
      totalPosts: 0,
      totalContentCount: 0,
      totalViews: 0,
      totalLikes: 0,
      totalShares: 0,
      totalComments: 0
    });

    const result = {
      period,
      platforms: platformAnalytics,
      totalStats
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// 获取互动指标
export const getEngagementMetrics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 获取互动数据
    const engagementData = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate },
          status: 'published'
        }
      },
      {
        $group: {
          _id: null,
          totalContents: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgViews: { $avg: '$metrics.views' },
          avgLikes: { $avg: '$metrics.likes' },
          avgShares: { $avg: '$metrics.shares' },
          avgComments: { $avg: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      }
    ]);

    // 计算互动率
    const engagement = engagementData[0];
    let engagementRate = 0;
    if (engagement && engagement.totalViews > 0) {
      const totalInteractions = engagement.totalLikes + engagement.totalShares + engagement.totalComments;
      engagementRate = (totalInteractions / engagement.totalViews) * 100;
    }

    // 按平台获取互动数据
    const platformEngagement = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate },
          status: 'published'
        }
      },
      {
        $unwind: '$platforms'
      },
      {
        $group: {
          _id: '$platforms',
          contentCount: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      },
      {
        $addFields: {
          engagementRate: {
            $cond: [
              { $gt: ['$totalViews', 0] },
              {
                $multiply: [
                  {
                    $divide: [
                      { $add: ['$totalLikes', '$totalShares', '$totalComments'] },
                      '$totalViews'
                    ]
                  },
                  100
                ]
              },
              0
            ]
          }
        }
      }
    ]);

    // 获取最佳表现内容
    const topPerformingContent = await Content.find({
      author: userId,
      createdAt: { $gte: startDate },
      status: 'published'
    })
      .sort({ 'metrics.engagement': -1 })
      .limit(5)
      .select('title platforms metrics createdAt')
      .populate('aiPersonality', 'name');

    const result = {
      period,
      overall: {
        ...engagement,
        engagementRate: Math.round(engagementRate * 100) / 100
      },
      byPlatform: platformEngagement,
      topPerformingContent
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// 导出分析数据
export const exportAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d', format = 'json' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 获取详细数据
    const contents = await Content.find({
      author: userId,
      createdAt: { $gte: startDate }
    })
      .populate('aiPersonality', 'name')
      .select('-__v');

    const socialAccounts = await SocialAccount.find({ user: userId })
      .select('-credentials -__v');

    const exportData = {
      exportInfo: {
        userId,
        period,
        exportDate: new Date(),
        totalContents: contents.length,
        totalAccounts: socialAccounts.length
      },
      contents,
      socialAccounts
    };

    if (format === 'csv') {
      // 这里可以实现CSV导出逻辑
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="analytics_${period}_${Date.now()}.csv"`);
      res.send('CSV export not implemented yet');
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="analytics_${period}_${Date.now()}.json"`);
      res.json(exportData);
    }

    logger.info(`分析数据导出成功: 用户=${userId}, 期间=${period}, 格式=${format}`);
  } catch (error) {
    next(error);
  }
};
