import { BaseSocialMediaService, SocialMediaContent, SocialMediaPostResult, SocialMediaAccount, SocialMediaConfig } from './BaseSocialMediaService';
import { logger } from '../../utils/logger';

// Twitter API v2 配置
interface TwitterConfig extends SocialMediaConfig {
  bearerToken: string;
  clientId: string;
  clientSecret: string;
  accessToken: string;
  accessTokenSecret: string;
}

// Twitter API 响应类型
interface TwitterUser {
  id: string;
  username: string;
  name: string;
  description?: string;
  profile_image_url?: string;
  public_metrics: {
    followers_count: number;
    following_count: number;
    tweet_count: number;
  };
  verified: boolean;
}

interface TwitterTweet {
  id: string;
  text: string;
  created_at: string;
  public_metrics: {
    retweet_count: number;
    like_count: number;
    reply_count: number;
    quote_count: number;
  };
  author_id: string;
  attachments?: {
    media_keys: string[];
  };
}

interface TwitterMedia {
  media_key: string;
  type: 'photo' | 'video' | 'animated_gif';
  url?: string;
  preview_image_url?: string;
}

export class TwitterService extends BaseSocialMediaService {
  private config: TwitterConfig;
  private baseUrl = 'https://api.twitter.com/2';

  constructor(config: TwitterConfig) {
    super('twitter', config);
    this.config = config;
  }

  // 发布推文
  async publishContent(content: SocialMediaContent): Promise<SocialMediaPostResult> {
    try {
      if (!this.checkRateLimit()) {
        throw new Error('速率限制达到上限');
      }

      const tweetData: any = {
        text: content.text || ''
      };

      // 处理媒体文件
      if (content.images && content.images.length > 0) {
        const mediaIds = await this.uploadMedia(content.images);
        if (mediaIds.length > 0) {
          tweetData.media = {
            media_ids: mediaIds
          };
        }
      }

      // 处理视频文件
      if (content.videos && content.videos.length > 0) {
        const mediaIds = await this.uploadMedia(content.videos, 'video');
        if (mediaIds.length > 0) {
          tweetData.media = {
            media_ids: mediaIds
          };
        }
      }

      // 处理位置信息
      if (content.location) {
        const placeId = await this.findPlace(content.location);
        if (placeId) {
          tweetData.geo = {
            place_id: placeId
          };
        }
      }

      const response = await this.makeRequest('POST', '/tweets', tweetData);
      
      if (response.data) {
        logger.info(`推文发布成功: ${response.data.id}`, {
          platform: 'twitter',
          tweetId: response.data.id,
          text: content.text?.substring(0, 100)
        });

        return {
          success: true,
          postId: response.data.id,
          url: `https://twitter.com/user/status/${response.data.id}`,
          platform: 'twitter',
          timestamp: new Date()
        };
      } else {
        throw new Error('发布失败：响应数据为空');
      }
    } catch (error) {
      logger.error('推文发布失败', { error, content });
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
        platform: 'twitter',
        timestamp: new Date()
      };
    }
  }

  // 获取账户信息
  async getAccountInfo(): Promise<SocialMediaAccount> {
    try {
      const response = await this.makeRequest('GET', '/users/me?user.fields=public_metrics,verified,profile_image_url,description');
      
      if (response.data) {
        const user: TwitterUser = response.data;
        return {
          id: user.id,
          username: user.username,
          displayName: user.name,
          avatar: user.profile_image_url,
          bio: user.description,
          followers: user.public_metrics.followers_count,
          following: user.public_metrics.following_count,
          posts: user.public_metrics.tweet_count,
          verified: user.verified,
          isActive: true,
          lastSyncAt: new Date()
        };
      } else {
        throw new Error('获取账户信息失败');
      }
    } catch (error) {
      logger.error('获取Twitter账户信息失败', { error });
      throw this.handleApiError(error, 'getAccountInfo');
    }
  }

  // 获取推文
  async getPost(postId: string): Promise<SocialMediaContent & { metrics?: any }> {
    try {
      const response = await this.makeRequest('GET', `/tweets/${postId}?tweet.fields=public_metrics,created_at,attachments&media.fields=url,preview_image_url&expansions=attachments.media_keys`);
      
      if (response.data) {
        const tweet: TwitterTweet = response.data;
        const media = response.includes?.media || [];
        
        const content: SocialMediaContent & { metrics?: any } = {
          text: tweet.text,
          metrics: {
            views: 0, // Twitter API v2 不提供浏览数
            likes: tweet.public_metrics.like_count,
            shares: tweet.public_metrics.retweet_count,
            comments: tweet.public_metrics.reply_count
          }
        };

        // 处理媒体文件
        if (tweet.attachments?.media_keys) {
          const images: string[] = [];
          const videos: string[] = [];
          
          tweet.attachments.media_keys.forEach(mediaKey => {
            const mediaItem = media.find((m: TwitterMedia) => m.media_key === mediaKey);
            if (mediaItem) {
              if (mediaItem.type === 'photo' && mediaItem.url) {
                images.push(mediaItem.url);
              } else if (mediaItem.type === 'video' && mediaItem.preview_image_url) {
                videos.push(mediaItem.preview_image_url);
              }
            }
          });
          
          if (images.length > 0) content.images = images;
          if (videos.length > 0) content.videos = videos;
        }

        return content;
      } else {
        throw new Error('获取推文失败');
      }
    } catch (error) {
      logger.error('获取Twitter推文失败', { error, postId });
      throw this.handleApiError(error, 'getPost');
    }
  }

  // 删除推文
  async deletePost(postId: string): Promise<boolean> {
    try {
      await this.makeRequest('DELETE', `/tweets/${postId}`);
      logger.info(`推文删除成功: ${postId}`, { platform: 'twitter' });
      return true;
    } catch (error) {
      logger.error('删除Twitter推文失败', { error, postId });
      return false;
    }
  }

  // 获取时间线
  async getTimeline(limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/users/me/tweets?max_results=${limit}&tweet.fields=public_metrics,created_at,attachments&media.fields=url,preview_image_url&expansions=attachments.media_keys`);
      
      if (response.data) {
        const tweets: TwitterTweet[] = response.data;
        const media = response.includes?.media || [];
        
        return tweets.map(tweet => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: tweet.id,
            text: tweet.text,
            timestamp: new Date(tweet.created_at),
            metrics: {
              views: 0,
              likes: tweet.public_metrics.like_count,
              shares: tweet.public_metrics.retweet_count,
              comments: tweet.public_metrics.reply_count
            }
          };

          // 处理媒体文件
          if (tweet.attachments?.media_keys) {
            const images: string[] = [];
            const videos: string[] = [];
            
            tweet.attachments.media_keys.forEach(mediaKey => {
              const mediaItem = media.find((m: TwitterMedia) => m.media_key === mediaKey);
              if (mediaItem) {
                if (mediaItem.type === 'photo' && mediaItem.url) {
                  images.push(mediaItem.url);
                } else if (mediaItem.type === 'video' && mediaItem.preview_image_url) {
                  videos.push(mediaItem.preview_image_url);
                }
              }
            });
            
            if (images.length > 0) content.images = images;
            if (videos.length > 0) content.videos = videos;
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取Twitter时间线失败', { error });
      throw this.handleApiError(error, 'getTimeline');
    }
  }

  // 搜索内容
  async searchContent(query: string, limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/tweets/search/recent?query=${encodeURIComponent(query)}&max_results=${limit}&tweet.fields=public_metrics,created_at,attachments&media.fields=url,preview_image_url&expansions=attachments.media_keys`);
      
      if (response.data) {
        const tweets: TwitterTweet[] = response.data;
        const media = response.includes?.media || [];
        
        return tweets.map(tweet => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: tweet.id,
            text: tweet.text,
            timestamp: new Date(tweet.created_at),
            metrics: {
              views: 0,
              likes: tweet.public_metrics.like_count,
              shares: tweet.public_metrics.retweet_count,
              comments: tweet.public_metrics.reply_count
            }
          };

          // 处理媒体文件
          if (tweet.attachments?.media_keys) {
            const images: string[] = [];
            const videos: string[] = [];
            
            tweet.attachments.media_keys.forEach(mediaKey => {
              const mediaItem = media.find((m: TwitterMedia) => m.media_key === mediaKey);
              if (mediaItem) {
                if (mediaItem.type === 'photo' && mediaItem.url) {
                  images.push(mediaItem.url);
                } else if (mediaItem.type === 'video' && mediaItem.preview_image_url) {
                  videos.push(mediaItem.preview_image_url);
                }
              }
            });
            
            if (images.length > 0) content.images = images;
            if (videos.length > 0) content.videos = videos;
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('搜索Twitter内容失败', { error, query });
      throw this.handleApiError(error, 'searchContent');
    }
  }

  // 关注用户
  async followUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/users/by/username/${username}`);
      if (!userResponse.data) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.data.id;
      await this.makeRequest('POST', `/users/me/following`, {
        target_user_id: userId
      });

      logger.info(`关注用户成功: ${username}`, { platform: 'twitter' });
      return true;
    } catch (error) {
      logger.error('关注Twitter用户失败', { error, username });
      return false;
    }
  }

  // 取消关注用户
  async unfollowUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/users/by/username/${username}`);
      if (!userResponse.data) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.data.id;
      await this.makeRequest('DELETE', `/users/me/following/${userId}`);

      logger.info(`取消关注用户成功: ${username}`, { platform: 'twitter' });
      return true;
    } catch (error) {
      logger.error('取消关注Twitter用户失败', { error, username });
      return false;
    }
  }

  // 获取关注列表
  async getFollowing(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/users/me/following?max_results=${limit}&user.fields=profile_image_url`);
      
      if (response.data) {
        return response.data.map((user: TwitterUser) => ({
          username: user.username,
          displayName: user.name,
          avatar: user.profile_image_url
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取Twitter关注列表失败', { error });
      throw this.handleApiError(error, 'getFollowing');
    }
  }

  // 获取粉丝列表
  async getFollowers(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/users/me/followers?max_results=${limit}&user.fields=profile_image_url`);
      
      if (response.data) {
        return response.data.map((user: TwitterUser) => ({
          username: user.username,
          displayName: user.name,
          avatar: user.profile_image_url
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取Twitter粉丝列表失败', { error });
      throw this.handleApiError(error, 'getFollowers');
    }
  }

  // 验证连接
  async validateConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/users/me');
      return true;
    } catch (error) {
      logger.error('验证Twitter连接失败', { error });
      return false;
    }
  }

  // 刷新令牌
  async refreshToken(): Promise<{ accessToken: string; refreshToken?: string }> {
    // Twitter API v2 使用Bearer Token，不需要刷新
    throw new Error('Twitter API v2 不支持令牌刷新');
  }

  // 上传媒体文件
  private async uploadMedia(mediaUrls: string[], type: 'image' | 'video' = 'image'): Promise<string[]> {
    const mediaIds: string[] = [];
    
    for (const url of mediaUrls) {
      try {
        // 下载媒体文件
        const mediaBuffer = await this.downloadMedia(url);
        
        // 上传到Twitter
        const uploadResponse = await this.makeRequest('POST', '/media/upload', {
          media_data: mediaBuffer.toString('base64'),
          media_category: type === 'video' ? 'tweet_video' : 'tweet_image'
        });
        
        if (uploadResponse.media_id_string) {
          mediaIds.push(uploadResponse.media_id_string);
        }
      } catch (error) {
        logger.error('上传Twitter媒体失败', { error, url, type });
      }
    }
    
    return mediaIds;
  }

  // 下载媒体文件
  private async downloadMedia(url: string): Promise<Buffer> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`下载媒体文件失败: ${response.statusText}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  // 查找地点
  private async findPlace(location: { name: string; coordinates?: { lat: number; lng: number } }): Promise<string | null> {
    try {
      const query = location.coordinates 
        ? `${location.coordinates.lat},${location.coordinates.lng}`
        : location.name;
        
      const response = await this.makeRequest('GET', `/geo/search?query=${encodeURIComponent(query)}`);
      
      if (response.result && response.result.places && response.result.places.length > 0) {
        return response.result.places[0].id;
      }
      
      return null;
    } catch (error) {
      logger.error('查找Twitter地点失败', { error, location });
      return null;
    }
  }

  // 发送API请求
  private async makeRequest(method: string, endpoint: string, data?: any): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.config.bearerToken}`,
      'Content-Type': 'application/json'
    };

    const options: RequestInit = {
      method,
      headers
    };

    if (data && (method === 'POST' || method === 'PUT')) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Twitter API错误: ${response.status} - ${errorData.detail || response.statusText}`);
    }

    return await response.json();
  }
}
