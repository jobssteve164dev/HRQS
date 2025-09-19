import { logger } from '../../utils/logger';

// 社交媒体平台类型
export type SocialMediaPlatform = 'twitter' | 'weibo' | 'xiaohongshu' | 'facebook' | 'wechat' | 'tieba';

// 社交媒体内容类型
export interface SocialMediaContent {
  text?: string;
  images?: string[];
  videos?: string[];
  hashtags?: string[];
  mentions?: string[];
  links?: string[];
  location?: {
    name: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
}

// 社交媒体发布结果
export interface SocialMediaPostResult {
  success: boolean;
  postId?: string;
  url?: string;
  error?: string;
  platform: SocialMediaPlatform;
  timestamp: Date;
  metrics?: {
    views?: number;
    likes?: number;
    shares?: number;
    comments?: number;
  };
}

// 社交媒体账户信息
export interface SocialMediaAccount {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  followers: number;
  following: number;
  posts: number;
  verified: boolean;
  isActive: boolean;
  lastSyncAt?: Date;
}

// 社交媒体API配置
export interface SocialMediaConfig {
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  webhookSecret?: string;
  baseUrl?: string;
  rateLimit?: {
    requests: number;
    window: number; // 时间窗口（秒）
  };
}

// 社交媒体API错误
export class SocialMediaError extends Error {
  constructor(
    message: string,
    public platform: SocialMediaPlatform,
    public code?: string,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'SocialMediaError';
  }
}

// 社交媒体服务基类
export abstract class BaseSocialMediaService {
  protected platform: SocialMediaPlatform;
  protected config: SocialMediaConfig;
  protected rateLimitTracker: Map<string, { count: number; resetTime: number }> = new Map();

  constructor(platform: SocialMediaPlatform, config: SocialMediaConfig) {
    this.platform = platform;
    this.config = config;
  }

  // 抽象方法：发布内容
  abstract publishContent(content: SocialMediaContent): Promise<SocialMediaPostResult>;

  // 抽象方法：获取账户信息
  abstract getAccountInfo(): Promise<SocialMediaAccount>;

  // 抽象方法：获取发布的内容
  abstract getPost(postId: string): Promise<SocialMediaContent & { metrics?: any }>;

  // 抽象方法：删除发布的内容
  abstract deletePost(postId: string): Promise<boolean>;

  // 抽象方法：获取时间线
  abstract getTimeline(limit?: number): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>>;

  // 抽象方法：搜索内容
  abstract searchContent(query: string, limit?: number): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>>;

  // 抽象方法：关注用户
  abstract followUser(username: string): Promise<boolean>;

  // 抽象方法：取消关注用户
  abstract unfollowUser(username: string): Promise<boolean>;

  // 抽象方法：获取关注列表
  abstract getFollowing(limit?: number): Promise<Array<{ username: string; displayName: string; avatar?: string }>>;

  // 抽象方法：获取粉丝列表
  abstract getFollowers(limit?: number): Promise<Array<{ username: string; displayName: string; avatar?: string }>>;

  // 抽象方法：验证连接
  abstract validateConnection(): Promise<boolean>;

  // 抽象方法：刷新令牌
  abstract refreshToken(): Promise<{ accessToken: string; refreshToken?: string }>;

  // 通用方法：检查速率限制
  protected checkRateLimit(): boolean {
    if (!this.config.rateLimit) return true;

    const now = Date.now();
    const windowStart = now - (this.config.rateLimit.window * 1000);
    const key = `${this.platform}_rate_limit`;

    const current = this.rateLimitTracker.get(key) || { count: 0, resetTime: now + (this.config.rateLimit.window * 1000) };

    // 如果时间窗口已过，重置计数器
    if (now > current.resetTime) {
      current.count = 0;
      current.resetTime = now + (this.config.rateLimit.window * 1000);
    }

    // 检查是否超过限制
    if (current.count >= this.config.rateLimit.requests) {
      logger.warn(`速率限制达到上限: ${this.platform}`, {
        platform: this.platform,
        count: current.count,
        limit: this.config.rateLimit.requests,
        resetTime: new Date(current.resetTime)
      });
      return false;
    }

    // 增加计数器
    current.count++;
    this.rateLimitTracker.set(key, current);

    return true;
  }

  // 通用方法：处理API错误
  protected handleApiError(error: any, operation: string): SocialMediaError {
    const message = error.message || '未知错误';
    const code = error.code || error.status?.toString();
    
    // 判断是否可重试
    const retryable = this.isRetryableError(error);
    
    logger.error(`社交媒体API错误: ${this.platform} - ${operation}`, {
      platform: this.platform,
      operation,
      error: message,
      code,
      retryable
    });

    return new SocialMediaError(message, this.platform, code, retryable);
  }

  // 通用方法：判断错误是否可重试
  protected isRetryableError(error: any): boolean {
    const retryableCodes = [429, 500, 502, 503, 504]; // 速率限制、服务器错误
    const retryableMessages = ['timeout', 'network', 'connection', 'rate limit'];
    
    if (error.status && retryableCodes.includes(error.status)) {
      return true;
    }
    
    if (error.message) {
      const message = error.message.toLowerCase();
      return retryableMessages.some(keyword => message.includes(keyword));
    }
    
    return false;
  }

  // 通用方法：格式化内容
  protected formatContent(content: SocialMediaContent): any {
    const formatted: any = {};
    
    if (content.text) {
      formatted.text = content.text;
    }
    
    if (content.images && content.images.length > 0) {
      formatted.media = content.images.map(url => ({ type: 'image', url }));
    }
    
    if (content.videos && content.videos.length > 0) {
      formatted.media = (formatted.media || []).concat(
        content.videos.map(url => ({ type: 'video', url }))
      );
    }
    
    if (content.hashtags && content.hashtags.length > 0) {
      formatted.hashtags = content.hashtags;
    }
    
    if (content.mentions && content.mentions.length > 0) {
      formatted.mentions = content.mentions;
    }
    
    if (content.links && content.links.length > 0) {
      formatted.links = content.links;
    }
    
    if (content.location) {
      formatted.location = content.location;
    }
    
    return formatted;
  }

  // 通用方法：解析响应
  protected parseResponse(response: any): any {
    try {
      if (typeof response === 'string') {
        return JSON.parse(response);
      }
      return response;
    } catch (error) {
      logger.error(`解析响应失败: ${this.platform}`, { response, error });
      throw new SocialMediaError('响应解析失败', this.platform);
    }
  }

  // 通用方法：等待重试
  protected async waitForRetry(attempt: number, maxAttempts: number = 3): Promise<void> {
    if (attempt >= maxAttempts) {
      throw new SocialMediaError('重试次数达到上限', this.platform);
    }
    
    const delay = Math.pow(2, attempt) * 1000; // 指数退避
    logger.info(`等待重试: ${this.platform}, 延迟: ${delay}ms, 尝试: ${attempt + 1}/${maxAttempts}`);
    
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  // 通用方法：重试机制
  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3
  ): Promise<T> {
    let lastError: SocialMediaError;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof SocialMediaError ? error : this.handleApiError(error, 'retry_operation');
        
        if (!lastError.retryable || attempt === maxAttempts - 1) {
          throw lastError;
        }
        
        await this.waitForRetry(attempt, maxAttempts);
      }
    }
    
    throw lastError!;
  }
}
