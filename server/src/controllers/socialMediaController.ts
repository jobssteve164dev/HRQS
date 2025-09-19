import { Request, Response, NextFunction } from 'express';
import { SocialMediaManager, BatchPublishResult } from '../services/socialMedia/SocialMediaManager';
import { SocialAccount } from '../models/SocialAccount';
import { Content } from '../models/Content';
import { AIPersonality } from '../models/AIPersonality';
import { ContentGenerationService } from '../services/ContentGenerationService';
import { logger } from '../utils/logger';
import { SocialMediaPlatform } from '../services/socialMedia/BaseSocialMediaService';

export class SocialMediaController {
  private managers: Map<string, SocialMediaManager> = new Map();

  // 获取用户的社交媒体管理器
  private async getManager(userId: string): Promise<SocialMediaManager> {
    if (!this.managers.has(userId)) {
      const manager = new SocialMediaManager(userId);
      await manager.initializeServices();
      this.managers.set(userId, manager);
    }
    return this.managers.get(userId)!;
  }

  // 获取社交媒体账户列表
  getAccounts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const manager = await this.getManager(userId);
      const accountInfoMap = await manager.getAllAccountInfo();

      const accounts = Array.from(accountInfoMap.entries()).map(([platform, accountInfo]) => ({
        platform,
        ...accountInfo
      }));

      res.json({
        success: true,
        data: accounts
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取特定平台的账户信息
  getAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const manager = await this.getManager(userId);

      const accountInfo = await manager.getAccountInfo(platform as SocialMediaPlatform);
      if (!accountInfo) {
        res.status(404).json({
          success: false,
          error: '账户不存在或未连接'
        });
        return;
      }

      res.json({
        success: true,
        data: {
          platform,
          ...accountInfo
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // 连接社交媒体账户
  connectAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { credentials } = req.body;

      // 验证平台支持
      const supportedPlatforms = ['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba'];
      if (!supportedPlatforms.includes(platform)) {
        res.status(400).json({
          success: false,
          error: '不支持的社交媒体平台'
        });
        return;
      }

      // 创建或更新社交账户记录
      const socialAccount = await SocialAccount.findOneAndUpdate(
        { user: userId, platform },
        {
          user: userId,
          platform,
          credentials,
          isConnected: true,
          isActive: true,
          lastSyncAt: new Date()
        },
        { upsert: true, new: true }
      );

      // 初始化管理器并添加服务
      const manager = await this.getManager(userId);
      await manager.addService(platform as SocialMediaPlatform, credentials);

      // 获取账户信息并更新
      const accountInfo = await manager.getAccountInfo(platform as SocialMediaPlatform);
      if (accountInfo) {
        await SocialAccount.findByIdAndUpdate(socialAccount._id, {
          username: accountInfo.username,
          displayName: accountInfo.displayName,
          profile: {
            followers: accountInfo.followers,
            following: accountInfo.following,
            posts: accountInfo.posts,
            verified: accountInfo.verified
          }
        });
      }

      res.json({
        success: true,
        data: {
          id: socialAccount._id,
          platform,
          isConnected: true,
          accountInfo
        }
      });

      logger.info(`社交媒体账户连接成功: 用户=${userId}, 平台=${platform}`);
    } catch (error) {
      next(error);
    }
  };

  // 断开社交媒体账户
  disconnectAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;

      // 更新数据库记录
      await SocialAccount.findOneAndUpdate(
        { user: userId, platform },
        { isConnected: false, isActive: false }
      );

      // 从管理器中移除服务
      const manager = await this.getManager(userId);
      manager.removeService(platform as SocialMediaPlatform);

      res.json({
        success: true,
        message: '账户断开连接成功'
      });

      logger.info(`社交媒体账户断开连接: 用户=${userId}, 平台=${platform}`);
    } catch (error) {
      next(error);
    }
  };

  // 同步账户信息
  syncAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const manager = await this.getManager(userId);

      // 获取最新账户信息
      const accountInfo = await manager.getAccountInfo(platform as SocialMediaPlatform);
      if (!accountInfo) {
        res.status(404).json({
          success: false,
          error: '账户不存在或未连接'
        });
        return;
      }

      // 更新数据库记录
      await SocialAccount.findOneAndUpdate(
        { user: userId, platform },
        {
          username: accountInfo.username,
          displayName: accountInfo.displayName,
          profile: {
            followers: accountInfo.followers,
            following: accountInfo.following,
            posts: accountInfo.posts,
            verified: accountInfo.verified
          },
          lastSyncAt: new Date()
        }
      );

      res.json({
        success: true,
        data: accountInfo
      });

      logger.info(`社交媒体账户同步成功: 用户=${userId}, 平台=${platform}`);
    } catch (error) {
      next(error);
    }
  };

  // 发布内容到多个平台
  publishContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { content, platforms, scheduleAt, aiPersonalityId } = req.body;
      const manager = await this.getManager(userId);

      let finalContent = content;

      // 如果指定了AI人格，使用AI生成内容
      if (aiPersonalityId) {
        const aiPersonality = await AIPersonality.findOne({ _id: aiPersonalityId, user: userId });
        if (!aiPersonality) {
          res.status(404).json({
            success: false,
            error: 'AI人格不存在'
          });
          return;
        }

        const generationRequest = {
          prompt: content.text || '生成社交媒体内容',
          platform: platforms[0], // 使用第一个平台作为主要平台
          aiPersonalityId,
          context: {
            hashtags: content.hashtags,
            mentions: content.mentions,
            location: content.location
          }
        };

        const generatedContent = await ContentGenerationService.generateContent(generationRequest);
        finalContent = {
          ...content,
          text: generatedContent.content.text,
          hashtags: generatedContent.content.hashtags || content.hashtags,
          mentions: generatedContent.content.mentions || content.mentions
        };
      }

      // 如果指定了发布时间，保存为定时发布
      if (scheduleAt) {
        const scheduledContent = new Content({
          author: userId,
          content: finalContent,
          platforms,
          status: 'scheduled',
          scheduledAt: new Date(scheduleAt),
          aiPersonality: aiPersonalityId
        });

        await scheduledContent.save();

        res.json({
          success: true,
          data: {
            id: scheduledContent._id,
            status: 'scheduled',
            scheduledAt: scheduledContent.scheduledAt
          }
        });
        return;
      }

      // 立即发布
      const result = await manager.publishToMultiplePlatforms(platforms, finalContent);

      // 保存发布记录
      const contentRecord = new Content({
        author: userId,
        content: finalContent,
        platforms,
        status: result.success ? 'published' : 'failed',
        publishedAt: new Date(),
        aiPersonality: aiPersonalityId,
        metrics: {
          views: 0,
          likes: 0,
          shares: 0,
          comments: 0,
          engagement: 0
        }
      });

      await contentRecord.save();

      res.json({
        success: result.success,
        data: {
          id: contentRecord._id,
          status: contentRecord.status,
          results: result.results,
          totalSuccess: result.totalSuccess,
          totalFailed: result.totalFailed,
          errors: result.errors
        }
      });

      logger.info(`内容发布完成: 用户=${userId}, 成功=${result.totalSuccess}, 失败=${result.totalFailed}`);
    } catch (error) {
      next(error);
    }
  };

  // 发布内容到单个平台
  publishToPlatform = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { content, scheduleAt, aiPersonalityId } = req.body;
      const manager = await this.getManager(userId);

      let finalContent = content;

      // 如果指定了AI人格，使用AI生成内容
      if (aiPersonalityId) {
        const aiPersonality = await AIPersonality.findOne({ _id: aiPersonalityId, user: userId });
        if (!aiPersonality) {
          res.status(404).json({
            success: false,
            error: 'AI人格不存在'
          });
          return;
        }

        const generationRequest = {
          prompt: content.text || '生成社交媒体内容',
          platform,
          aiPersonalityId,
          context: {
            hashtags: content.hashtags,
            mentions: content.mentions,
            location: content.location
          }
        };

        const generatedContent = await ContentGenerationService.generateContent(generationRequest);
        finalContent = {
          ...content,
          text: generatedContent.content.text,
          hashtags: generatedContent.content.hashtags || content.hashtags,
          mentions: generatedContent.content.mentions || content.mentions
        };
      }

      // 如果指定了发布时间，保存为定时发布
      if (scheduleAt) {
        const scheduledContent = new Content({
          author: userId,
          content: finalContent,
          platforms: [platform],
          status: 'scheduled',
          scheduledAt: new Date(scheduleAt),
          aiPersonality: aiPersonalityId
        });

        await scheduledContent.save();

        res.json({
          success: true,
          data: {
            id: scheduledContent._id,
            status: 'scheduled',
            scheduledAt: scheduledContent.scheduledAt
          }
        });
        return;
      }

      // 立即发布
      const result = await manager.publishToPlatform(platform as SocialMediaPlatform, finalContent);

      // 保存发布记录
      const contentRecord = new Content({
        author: userId,
        content: finalContent,
        platforms: [platform],
        status: result.success ? 'published' : 'failed',
        publishedAt: new Date(),
        aiPersonality: aiPersonalityId,
        metrics: {
          views: 0,
          likes: 0,
          shares: 0,
          comments: 0,
          engagement: 0
        }
      });

      await contentRecord.save();

      res.json({
        success: result.success,
        data: {
          id: contentRecord._id,
          status: contentRecord.status,
          result
        }
      });

      logger.info(`单平台内容发布完成: 用户=${userId}, 平台=${platform}, 成功=${result.success}`);
    } catch (error) {
      next(error);
    }
  };

  // 获取发布的内容列表
  getPosts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, limit = 20, offset = 0 } = req.query;

      const query: any = { author: userId };
      if (platform) {
        query.platforms = platform;
      }

      const posts = await Content.find(query)
        .populate('aiPersonality', 'name')
        .sort({ createdAt: -1 })
        .limit(Number(limit))
        .skip(Number(offset))
        .select('-__v');

      const total = await Content.countDocuments(query);

      res.json({
        success: true,
        data: {
          posts,
          total,
          limit: Number(limit),
          offset: Number(offset)
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取特定内容
  getPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, postId } = req.params;
      const manager = await this.getManager(userId);

      const post = await manager.getService(platform as SocialMediaPlatform)?.getPost(postId);
      if (!post) {
        res.status(404).json({
          success: false,
          error: '内容不存在'
        });
        return;
      }

      res.json({
        success: true,
        data: post
      });
    } catch (error) {
      next(error);
    }
  };

  // 删除内容
  deletePost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, postId } = req.params;
      const manager = await this.getManager(userId);

      const success = await manager.getService(platform as SocialMediaPlatform)?.deletePost(postId);
      if (!success) {
        res.status(404).json({
          success: false,
          error: '删除失败'
        });
        return;
      }

      res.json({
        success: true,
        message: '内容删除成功'
      });

      logger.info(`内容删除成功: 用户=${userId}, 平台=${platform}, 内容ID=${postId}`);
    } catch (error) {
      next(error);
    }
  };

  // 获取时间线
  getTimeline = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { limit = 20 } = req.query;
      const manager = await this.getManager(userId);

      const timeline = await manager.getTimeline(platform as SocialMediaPlatform, Number(limit));

      res.json({
        success: true,
        data: timeline
      });
    } catch (error) {
      next(error);
    }
  };

  // 搜索内容
  searchContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { q, limit = 20 } = req.query;
      const manager = await this.getManager(userId);

      const results = await manager.searchContent(platform as SocialMediaPlatform, q as string, Number(limit));

      res.json({
        success: true,
        data: results
      });
    } catch (error) {
      next(error);
    }
  };

  // 关注用户
  followUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, username } = req.params;
      const manager = await this.getManager(userId);

      const success = await manager.followUser(platform as SocialMediaPlatform, username);
      if (!success) {
        res.status(400).json({
          success: false,
          error: '关注失败'
        });
        return;
      }

      res.json({
        success: true,
        message: '关注成功'
      });

      logger.info(`关注用户成功: 用户=${userId}, 平台=${platform}, 用户名=${username}`);
    } catch (error) {
      next(error);
    }
  };

  // 取消关注用户
  unfollowUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, username } = req.params;
      const manager = await this.getManager(userId);

      const success = await manager.unfollowUser(platform as SocialMediaPlatform, username);
      if (!success) {
        res.status(400).json({
          success: false,
          error: '取消关注失败'
        });
        return;
      }

      res.json({
        success: true,
        message: '取消关注成功'
      });

      logger.info(`取消关注用户成功: 用户=${userId}, 平台=${platform}, 用户名=${username}`);
    } catch (error) {
      next(error);
    }
  };

  // 获取关注列表
  getFollowing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { limit = 20 } = req.query;
      const manager = await this.getManager(userId);

      const following = await manager.getFollowing(platform as SocialMediaPlatform, Number(limit));

      res.json({
        success: true,
        data: following
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取粉丝列表
  getFollowers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { limit = 20 } = req.query;
      const manager = await this.getManager(userId);

      const followers = await manager.getFollowers(platform as SocialMediaPlatform, Number(limit));

      res.json({
        success: true,
        data: followers
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取服务状态
  getServiceStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const manager = await this.getManager(userId);

      const status = manager.getServiceStatus();
      const validationResults = await manager.validateAllConnections();

      const serviceStatus = Array.from(status.entries()).map(([platform, statusInfo]) => ({
        platform,
        ...statusInfo,
        isValid: validationResults.get(platform) || false
      }));

      res.json({
        success: true,
        data: serviceStatus
      });
    } catch (error) {
      next(error);
    }
  };

  // 验证所有连接
  validateConnections = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const manager = await this.getManager(userId);

      const validationResults = await manager.validateAllConnections();

      res.json({
        success: true,
        data: validationResults
      });
    } catch (error) {
      next(error);
    }
  };

  // 刷新所有令牌
  refreshTokens = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const manager = await this.getManager(userId);

      const refreshResults = await manager.refreshAllTokens();

      res.json({
        success: true,
        data: refreshResults
      });
    } catch (error) {
      next(error);
    }
  };

  // 批量发布
  batchPublish = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { content, platforms, scheduleAt, aiPersonalityId } = req.body;
      const manager = await this.getManager(userId);

      let finalContent = content;

      // 如果指定了AI人格，使用AI生成内容
      if (aiPersonalityId) {
        const aiPersonality = await AIPersonality.findOne({ _id: aiPersonalityId, user: userId });
        if (!aiPersonality) {
          res.status(404).json({
            success: false,
            error: 'AI人格不存在'
          });
          return;
        }

        const generationRequest = {
          prompt: content.text || '生成社交媒体内容',
          platform: platforms[0],
          aiPersonalityId,
          context: {
            hashtags: content.hashtags,
            mentions: content.mentions,
            location: content.location
          }
        };

        const generatedContent = await ContentGenerationService.generateContent(generationRequest);
        finalContent = {
          ...content,
          text: generatedContent.content.text,
          hashtags: generatedContent.content.hashtags || content.hashtags,
          mentions: generatedContent.content.mentions || content.mentions
        };
      }

      // 如果指定了发布时间，保存为定时发布
      if (scheduleAt) {
        const scheduledContent = new Content({
          author: userId,
          content: finalContent,
          platforms,
          status: 'scheduled',
          scheduledAt: new Date(scheduleAt),
          aiPersonality: aiPersonalityId
        });

        await scheduledContent.save();

        res.json({
          success: true,
          data: {
            id: scheduledContent._id,
            status: 'scheduled',
            scheduledAt: scheduledContent.scheduledAt
          }
        });
        return;
      }

      // 立即批量发布
      const result = await manager.publishToMultiplePlatforms(platforms, finalContent);

      // 保存发布记录
      const contentRecord = new Content({
        author: userId,
        content: finalContent,
        platforms,
        status: result.success ? 'published' : 'failed',
        publishedAt: new Date(),
        aiPersonality: aiPersonalityId,
        metrics: {
          views: 0,
          likes: 0,
          shares: 0,
          comments: 0,
          engagement: 0
        }
      });

      await contentRecord.save();

      res.json({
        success: result.success,
        data: {
          id: contentRecord._id,
          status: contentRecord.status,
          results: result.results,
          totalSuccess: result.totalSuccess,
          totalFailed: result.totalFailed,
          errors: result.errors
        }
      });

      logger.info(`批量发布完成: 用户=${userId}, 成功=${result.totalSuccess}, 失败=${result.totalFailed}`);
    } catch (error) {
      next(error);
    }
  };

  // 批量同步
  batchSync = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platforms } = req.body;
      const manager = await this.getManager(userId);

      const syncResults: any[] = [];

      for (const platform of platforms) {
        try {
          const accountInfo = await manager.getAccountInfo(platform as SocialMediaPlatform);
          if (accountInfo) {
            await SocialAccount.findOneAndUpdate(
              { user: userId, platform },
              {
                username: accountInfo.username,
                displayName: accountInfo.displayName,
                profile: {
                  followers: accountInfo.followers,
                  following: accountInfo.following,
                  posts: accountInfo.posts,
                  verified: accountInfo.verified
                },
                lastSyncAt: new Date()
              }
            );

            syncResults.push({
              platform,
              success: true,
              accountInfo
            });
          } else {
            syncResults.push({
              platform,
              success: false,
              error: '账户不存在或未连接'
            });
          }
        } catch (error) {
          syncResults.push({
            platform,
            success: false,
            error: error instanceof Error ? error.message : '同步失败'
          });
        }
      }

      res.json({
        success: true,
        data: syncResults
      });

      logger.info(`批量同步完成: 用户=${userId}, 平台数=${platforms.length}`);
    } catch (error) {
      next(error);
    }
  };

  // 获取平台分析数据
  getPlatformAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { period = '30d', metric = 'posts' } = req.query;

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

      // 获取平台内容统计
      const platformStats = await Content.aggregate([
        {
          $match: {
            author: userId,
            platforms: platform,
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalViews: { $sum: '$metrics.views' },
            totalLikes: { $sum: '$metrics.likes' },
            totalShares: { $sum: '$metrics.shares' },
            totalComments: { $sum: '$metrics.comments' },
            avgEngagement: { $avg: '$metrics.engagement' }
          }
        }
      ]);

      // 获取社交账户信息
      const socialAccount = await SocialAccount.findOne({ user: userId, platform });

      const result = {
        platform,
        period,
        metric,
        stats: platformStats[0] || {
          totalPosts: 0,
          totalViews: 0,
          totalLikes: 0,
          totalShares: 0,
          totalComments: 0,
          avgEngagement: 0
        },
        account: socialAccount ? {
          username: socialAccount.username,
          displayName: socialAccount.displayName,
          followers: socialAccount.profile.followers,
          following: socialAccount.profile.following,
          posts: socialAccount.profile.posts,
          verified: socialAccount.profile.verified,
          lastSyncAt: socialAccount.lastSyncAt
        } : null
      };

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取分析概览
  getAnalyticsOverview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { period = '30d', platforms } = req.query;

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

      if (platforms && Array.isArray(platforms)) {
        matchQuery.platforms = { $in: platforms };
      }

      // 获取总体统计
      const overallStats = await Content.aggregate([
        {
          $match: matchQuery
        },
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalViews: { $sum: '$metrics.views' },
            totalLikes: { $sum: '$metrics.likes' },
            totalShares: { $sum: '$metrics.shares' },
            totalComments: { $sum: '$metrics.comments' },
            avgEngagement: { $avg: '$metrics.engagement' }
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
            totalPosts: { $sum: 1 },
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

      const result = {
        period,
        overall: overallStats[0] || {
          totalPosts: 0,
          totalViews: 0,
          totalLikes: 0,
          totalShares: 0,
          totalComments: 0,
          avgEngagement: 0
        },
        byPlatform: platformStats,
        social: socialStats[0] || {
          totalAccounts: 0,
          connectedAccounts: 0,
          activeAccounts: 0,
          totalFollowers: 0,
          totalFollowing: 0,
          totalPosts: 0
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

  // 获取内容建议
  getSuggestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform } = req.params;
      const { type = 'trending', limit = 10 } = req.query;
      const manager = await this.getManager(userId);

      // 这里可以实现获取平台建议的逻辑
      // 例如：热门话题、推荐用户、内容建议等
      const suggestions = {
        trending: [],
        hashtags: [],
        users: [],
        content: []
      };

      res.json({
        success: true,
        data: suggestions
      });
    } catch (error) {
      next(error);
    }
  };

  // 内容审核
  moderateContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { content, platforms } = req.body;

      // 这里可以实现内容审核逻辑
      // 例如：敏感词检测、图片审核、合规性检查等
      const moderationResult = {
        approved: true,
        warnings: [],
        suggestions: []
      };

      res.json({
        success: true,
        data: moderationResult
      });
    } catch (error) {
      next(error);
    }
  };

  // 获取定时发布列表
  getScheduledPosts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { platform, status, limit = 20, offset = 0 } = req.query;

      const query: any = { 
        author: userId, 
        status: 'scheduled' 
      };
      
      if (platform) {
        query.platforms = platform;
      }

      const scheduledPosts = await Content.find(query)
        .populate('aiPersonality', 'name')
        .sort({ scheduledAt: 1 })
        .limit(Number(limit))
        .skip(Number(offset))
        .select('-__v');

      const total = await Content.countDocuments(query);

      res.json({
        success: true,
        data: {
          posts: scheduledPosts,
          total,
          limit: Number(limit),
          offset: Number(offset)
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // 更新定时发布
  updateScheduledPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { id } = req.params;
      const updateData = req.body;

      const scheduledPost = await Content.findOneAndUpdate(
        { _id: id, author: userId, status: 'scheduled' },
        updateData,
        { new: true }
      );

      if (!scheduledPost) {
        res.status(404).json({
          success: false,
          error: '定时发布不存在'
        });
        return;
      }

      res.json({
        success: true,
        data: scheduledPost
      });
    } catch (error) {
      next(error);
    }
  };

  // 删除定时发布
  deleteScheduledPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user._id;
      const { id } = req.params;

      const deletedPost = await Content.findOneAndDelete({
        _id: id,
        author: userId,
        status: 'scheduled'
      });

      if (!deletedPost) {
        res.status(404).json({
          success: false,
          error: '定时发布不存在'
        });
        return;
      }

      res.json({
        success: true,
        message: '定时发布删除成功'
      });
    } catch (error) {
      next(error);
    }
  };
}
