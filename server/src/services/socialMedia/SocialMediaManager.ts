import { BaseSocialMediaService, SocialMediaPlatform, SocialMediaContent, SocialMediaPostResult, SocialMediaAccount, SocialMediaConfig } from './BaseSocialMediaService';
import { TwitterService } from './TwitterService';
import { WeiboService } from './WeiboService';
import { XiaohongshuService } from './XiaohongshuService';
import { SocialAccount } from '../../models/SocialAccount';
import { logger } from '../../utils/logger';

// 社交媒体服务配置
interface SocialMediaServiceConfig {
  platform: SocialMediaPlatform;
  config: SocialMediaConfig;
  userId: string;
}

// 批量发布结果
export interface BatchPublishResult {
  success: boolean;
  results: SocialMediaPostResult[];
  totalSuccess: number;
  totalFailed: number;
  errors: string[];
}

// 社交媒体管理器
export class SocialMediaManager {
  private services: Map<SocialMediaPlatform, BaseSocialMediaService> = new Map();
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  // 初始化服务
  async initializeServices(): Promise<void> {
    try {
      // 获取用户的社交账户配置
      const socialAccounts = await SocialAccount.find({ 
        user: this.userId, 
        isConnected: true 
      });

      for (const account of socialAccounts) {
        await this.addService(account.platform, account.credentials);
      }

      logger.info(`社交媒体服务初始化完成: 用户=${this.userId}, 服务数=${this.services.size}`);
    } catch (error) {
      logger.error('社交媒体服务初始化失败', { error, userId: this.userId });
      throw error;
    }
  }

  // 添加服务
  async addService(platform: SocialMediaPlatform, config: SocialMediaConfig): Promise<void> {
    try {
      let service: BaseSocialMediaService;

      switch (platform) {
        case 'twitter':
          service = new TwitterService(config as any);
          break;
        case 'weibo':
          service = new WeiboService(config as any);
          break;
        case 'xiaohongshu':
          service = new XiaohongshuService(config as any);
          break;
        default:
          throw new Error(`不支持的社交媒体平台: ${platform}`);
      }

      // 验证连接
      const isValid = await service.validateConnection();
      if (!isValid) {
        throw new Error(`社交媒体平台连接验证失败: ${platform}`);
      }

      this.services.set(platform, service);
      logger.info(`社交媒体服务添加成功: ${platform}`, { userId: this.userId });
    } catch (error) {
      logger.error(`添加社交媒体服务失败: ${platform}`, { error, userId: this.userId });
      throw error;
    }
  }

  // 移除服务
  removeService(platform: SocialMediaPlatform): void {
    this.services.delete(platform);
    logger.info(`社交媒体服务移除成功: ${platform}`, { userId: this.userId });
  }

  // 获取服务
  getService(platform: SocialMediaPlatform): BaseSocialMediaService | undefined {
    return this.services.get(platform);
  }

  // 获取所有服务
  getAllServices(): Map<SocialMediaPlatform, BaseSocialMediaService> {
    return new Map(this.services);
  }

  // 获取可用的平台列表
  getAvailablePlatforms(): SocialMediaPlatform[] {
    return Array.from(this.services.keys());
  }

  // 发布内容到单个平台
  async publishToPlatform(platform: SocialMediaPlatform, content: SocialMediaContent): Promise<SocialMediaPostResult> {
    const service = this.services.get(platform);
    if (!service) {
      return {
        success: false,
        error: `平台服务不可用: ${platform}`,
        platform,
        timestamp: new Date()
      };
    }

    try {
      const result = await service.publishContent(content);
      
      // 记录发布结果
      if (result.success) {
        logger.info(`内容发布成功: ${platform}`, {
          userId: this.userId,
          platform,
          postId: result.postId,
          url: result.url
        });
      } else {
        logger.warn(`内容发布失败: ${platform}`, {
          userId: this.userId,
          platform,
          error: result.error
        });
      }

      return result;
    } catch (error) {
      logger.error(`发布内容到平台失败: ${platform}`, { error, userId: this.userId });
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
        platform,
        timestamp: new Date()
      };
    }
  }

  // 批量发布内容到多个平台
  async publishToMultiplePlatforms(platforms: SocialMediaPlatform[], content: SocialMediaContent): Promise<BatchPublishResult> {
    const results: SocialMediaPostResult[] = [];
    const errors: string[] = [];
    let totalSuccess = 0;
    let totalFailed = 0;

    // 并发发布到所有平台
    const publishPromises = platforms.map(async (platform) => {
      try {
        const result = await this.publishToPlatform(platform, content);
        results.push(result);
        
        if (result.success) {
          totalSuccess++;
        } else {
          totalFailed++;
          errors.push(`${platform}: ${result.error}`);
        }
      } catch (error) {
        totalFailed++;
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        errors.push(`${platform}: ${errorMessage}`);
        results.push({
          success: false,
          error: errorMessage,
          platform,
          timestamp: new Date()
        });
      }
    });

    await Promise.allSettled(publishPromises);

    const batchResult: BatchPublishResult = {
      success: totalSuccess > 0,
      results,
      totalSuccess,
      totalFailed,
      errors
    };

    logger.info(`批量发布完成`, {
      userId: this.userId,
      totalSuccess,
      totalFailed,
      platforms: platforms.join(',')
    });

    return batchResult;
  }

  // 发布到所有可用平台
  async publishToAllPlatforms(content: SocialMediaContent): Promise<BatchPublishResult> {
    const platforms = this.getAvailablePlatforms();
    return await this.publishToMultiplePlatforms(platforms, content);
  }

  // 获取账户信息
  async getAccountInfo(platform: SocialMediaPlatform): Promise<SocialMediaAccount | null> {
    const service = this.services.get(platform);
    if (!service) {
      return null;
    }

    try {
      return await service.getAccountInfo();
    } catch (error) {
      logger.error(`获取账户信息失败: ${platform}`, { error, userId: this.userId });
      return null;
    }
  }

  // 获取所有账户信息
  async getAllAccountInfo(): Promise<Map<SocialMediaPlatform, SocialMediaAccount>> {
    const accountInfoMap = new Map<SocialMediaPlatform, SocialMediaAccount>();

    for (const [platform, service] of this.services) {
      try {
        const accountInfo = await service.getAccountInfo();
        if (accountInfo) {
          accountInfoMap.set(platform, accountInfo);
        }
      } catch (error) {
        logger.error(`获取账户信息失败: ${platform}`, { error, userId: this.userId });
      }
    }

    return accountInfoMap;
  }

  // 获取时间线
  async getTimeline(platform: SocialMediaPlatform, limit?: number): Promise<any[]> {
    const service = this.services.get(platform);
    if (!service) {
      return [];
    }

    try {
      return await service.getTimeline(limit);
    } catch (error) {
      logger.error(`获取时间线失败: ${platform}`, { error, userId: this.userId });
      return [];
    }
  }

  // 搜索内容
  async searchContent(platform: SocialMediaPlatform, query: string, limit?: number): Promise<any[]> {
    const service = this.services.get(platform);
    if (!service) {
      return [];
    }

    try {
      return await service.searchContent(query, limit);
    } catch (error) {
      logger.error(`搜索内容失败: ${platform}`, { error, userId: this.userId, query });
      return [];
    }
  }

  // 关注用户
  async followUser(platform: SocialMediaPlatform, username: string): Promise<boolean> {
    const service = this.services.get(platform);
    if (!service) {
      return false;
    }

    try {
      return await service.followUser(username);
    } catch (error) {
      logger.error(`关注用户失败: ${platform}`, { error, userId: this.userId, username });
      return false;
    }
  }

  // 取消关注用户
  async unfollowUser(platform: SocialMediaPlatform, username: string): Promise<boolean> {
    const service = this.services.get(platform);
    if (!service) {
      return false;
    }

    try {
      return await service.unfollowUser(username);
    } catch (error) {
      logger.error(`取消关注用户失败: ${platform}`, { error, userId: this.userId, username });
      return false;
    }
  }

  // 获取关注列表
  async getFollowing(platform: SocialMediaPlatform, limit?: number): Promise<any[]> {
    const service = this.services.get(platform);
    if (!service) {
      return [];
    }

    try {
      return await service.getFollowing(limit);
    } catch (error) {
      logger.error(`获取关注列表失败: ${platform}`, { error, userId: this.userId });
      return [];
    }
  }

  // 获取粉丝列表
  async getFollowers(platform: SocialMediaPlatform, limit?: number): Promise<any[]> {
    const service = this.services.get(platform);
    if (!service) {
      return [];
    }

    try {
      return await service.getFollowers(limit);
    } catch (error) {
      logger.error(`获取粉丝列表失败: ${platform}`, { error, userId: this.userId });
      return [];
    }
  }

  // 验证所有连接
  async validateAllConnections(): Promise<Map<SocialMediaPlatform, boolean>> {
    const validationResults = new Map<SocialMediaPlatform, boolean>();

    for (const [platform, service] of this.services) {
      try {
        const isValid = await service.validateConnection();
        validationResults.set(platform, isValid);
      } catch (error) {
        logger.error(`验证连接失败: ${platform}`, { error, userId: this.userId });
        validationResults.set(platform, false);
      }
    }

    return validationResults;
  }

  // 刷新所有令牌
  async refreshAllTokens(): Promise<Map<SocialMediaPlatform, { success: boolean; error?: string }>> {
    const refreshResults = new Map<SocialMediaPlatform, { success: boolean; error?: string }>();

    for (const [platform, service] of this.services) {
      try {
        await service.refreshToken();
        refreshResults.set(platform, { success: true });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        refreshResults.set(platform, { success: false, error: errorMessage });
        logger.error(`刷新令牌失败: ${platform}`, { error, userId: this.userId });
      }
    }

    return refreshResults;
  }

  // 获取服务状态
  getServiceStatus(): Map<SocialMediaPlatform, { available: boolean; lastCheck?: Date }> {
    const statusMap = new Map<SocialMediaPlatform, { available: boolean; lastCheck?: Date }>();

    for (const platform of this.services.keys()) {
      statusMap.set(platform, {
        available: true,
        lastCheck: new Date()
      });
    }

    return statusMap;
  }

  // 清理资源
  cleanup(): void {
    this.services.clear();
    logger.info(`社交媒体管理器清理完成: 用户=${this.userId}`);
  }
}
