import { BaseSocialMediaService, SocialMediaContent, SocialMediaPostResult, SocialMediaAccount, SocialMediaConfig } from './BaseSocialMediaService';
import { logger } from '../../utils/logger';

// 微博API配置
interface WeiboConfig extends SocialMediaConfig {
  appKey: string;
  appSecret: string;
  accessToken: string;
  refreshToken?: string;
}

// 微博API响应类型
interface WeiboUser {
  id: string;
  screen_name: string;
  name: string;
  description: string;
  profile_image_url: string;
  followers_count: number;
  friends_count: number;
  statuses_count: number;
  verified: boolean;
  verified_type: number;
}

interface WeiboStatus {
  id: string;
  text: string;
  created_at: string;
  reposts_count: number;
  comments_count: number;
  attitudes_count: number;
  user: WeiboUser;
  pic_urls?: Array<{
    thumbnail_pic: string;
    bmiddle_pic: string;
    original_pic: string;
  }>;
  retweeted_status?: WeiboStatus;
}

interface WeiboMedia {
  media_id: string;
  type: 'image' | 'video';
  url: string;
}

export class WeiboService extends BaseSocialMediaService {
  private config: WeiboConfig;
  private baseUrl = 'https://api.weibo.com/2';

  constructor(config: WeiboConfig) {
    super('weibo', config);
    this.config = config;
  }

  // 发布微博
  async publishContent(content: SocialMediaContent): Promise<SocialMediaPostResult> {
    try {
      if (!this.checkRateLimit()) {
        throw new Error('速率限制达到上限');
      }

      const statusData: any = {
        status: content.text || ''
      };

      // 处理图片
      if (content.images && content.images.length > 0) {
        const mediaIds = await this.uploadMedia(content.images);
        if (mediaIds.length > 0) {
          statusData.pic = mediaIds.join(',');
        }
      }

      // 处理视频
      if (content.videos && content.videos.length > 0) {
        const mediaIds = await this.uploadMedia(content.videos, 'video');
        if (mediaIds.length > 0) {
          statusData.video = mediaIds[0]; // 微博一次只能发布一个视频
        }
      }

      // 处理位置信息
      if (content.location) {
        const placeId = await this.findPlace(content.location);
        if (placeId) {
          statusData.lat = content.location.coordinates?.lat;
          statusData.long = content.location.coordinates?.lng;
          statusData.place_id = placeId;
        }
      }

      const response = await this.makeRequest('POST', '/statuses/update.json', statusData);
      
      if (response.id) {
        logger.info(`微博发布成功: ${response.id}`, {
          platform: 'weibo',
          statusId: response.id,
          text: content.text?.substring(0, 100)
        });

        return {
          success: true,
          postId: response.id.toString(),
          url: `https://weibo.com/${response.user.id}/${response.id}`,
          platform: 'weibo',
          timestamp: new Date()
        };
      } else {
        throw new Error('发布失败：响应数据为空');
      }
    } catch (error) {
      logger.error('微博发布失败', { error, content });
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
        platform: 'weibo',
        timestamp: new Date()
      };
    }
  }

  // 获取账户信息
  async getAccountInfo(): Promise<SocialMediaAccount> {
    try {
      const response = await this.makeRequest('GET', '/users/show.json');
      
      if (response.id) {
        const user: WeiboUser = response;
        return {
          id: user.id.toString(),
          username: user.screen_name,
          displayName: user.name,
          avatar: user.profile_image_url,
          bio: user.description,
          followers: user.followers_count,
          following: user.friends_count,
          posts: user.statuses_count,
          verified: user.verified || user.verified_type > 0,
          isActive: true,
          lastSyncAt: new Date()
        };
      } else {
        throw new Error('获取账户信息失败');
      }
    } catch (error) {
      logger.error('获取微博账户信息失败', { error });
      throw this.handleApiError(error, 'getAccountInfo');
    }
  }

  // 获取微博
  async getPost(postId: string): Promise<SocialMediaContent & { metrics?: any }> {
    try {
      const response = await this.makeRequest('GET', `/statuses/show.json?id=${postId}`);
      
      if (response.id) {
        const status: WeiboStatus = response;
        
        const content: SocialMediaContent & { metrics?: any } = {
          text: status.text,
          metrics: {
            views: 0, // 微博API不提供浏览数
            likes: status.attitudes_count,
            shares: status.reposts_count,
            comments: status.comments_count
          }
        };

        // 处理图片
        if (status.pic_urls && status.pic_urls.length > 0) {
          content.images = status.pic_urls.map(pic => pic.original_pic);
        }

        return content;
      } else {
        throw new Error('获取微博失败');
      }
    } catch (error) {
      logger.error('获取微博失败', { error, postId });
      throw this.handleApiError(error, 'getPost');
    }
  }

  // 删除微博
  async deletePost(postId: string): Promise<boolean> {
    try {
      await this.makeRequest('POST', `/statuses/destroy.json?id=${postId}`);
      logger.info(`微博删除成功: ${postId}`, { platform: 'weibo' });
      return true;
    } catch (error) {
      logger.error('删除微博失败', { error, postId });
      return false;
    }
  }

  // 获取时间线
  async getTimeline(limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/statuses/home_timeline.json?count=${limit}`);
      
      if (response.statuses) {
        const statuses: WeiboStatus[] = response.statuses;
        
        return statuses.map(status => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: status.id.toString(),
            text: status.text,
            timestamp: new Date(status.created_at),
            metrics: {
              views: 0,
              likes: status.attitudes_count,
              shares: status.reposts_count,
              comments: status.comments_count
            }
          };

          // 处理图片
          if (status.pic_urls && status.pic_urls.length > 0) {
            content.images = status.pic_urls.map(pic => pic.original_pic);
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取微博时间线失败', { error });
      throw this.handleApiError(error, 'getTimeline');
    }
  }

  // 搜索内容
  async searchContent(query: string, limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/search/topics.json?q=${encodeURIComponent(query)}&count=${limit}`);
      
      if (response.statuses) {
        const statuses: WeiboStatus[] = response.statuses;
        
        return statuses.map(status => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: status.id.toString(),
            text: status.text,
            timestamp: new Date(status.created_at),
            metrics: {
              views: 0,
              likes: status.attitudes_count,
              shares: status.reposts_count,
              comments: status.comments_count
            }
          };

          // 处理图片
          if (status.pic_urls && status.pic_urls.length > 0) {
            content.images = status.pic_urls.map(pic => pic.original_pic);
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('搜索微博内容失败', { error, query });
      throw this.handleApiError(error, 'searchContent');
    }
  }

  // 关注用户
  async followUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/users/show.json?screen_name=${username}`);
      if (!userResponse.id) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.id;
      await this.makeRequest('POST', `/friendships/create.json?uid=${userId}`);

      logger.info(`关注用户成功: ${username}`, { platform: 'weibo' });
      return true;
    } catch (error) {
      logger.error('关注微博用户失败', { error, username });
      return false;
    }
  }

  // 取消关注用户
  async unfollowUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/users/show.json?screen_name=${username}`);
      if (!userResponse.id) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.id;
      await this.makeRequest('POST', `/friendships/destroy.json?uid=${userId}`);

      logger.info(`取消关注用户成功: ${username}`, { platform: 'weibo' });
      return true;
    } catch (error) {
      logger.error('取消关注微博用户失败', { error, username });
      return false;
    }
  }

  // 获取关注列表
  async getFollowing(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/friends/friends.json?count=${limit}`);
      
      if (response.users) {
        return response.users.map((user: WeiboUser) => ({
          username: user.screen_name,
          displayName: user.name,
          avatar: user.profile_image_url
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取微博关注列表失败', { error });
      throw this.handleApiError(error, 'getFollowing');
    }
  }

  // 获取粉丝列表
  async getFollowers(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/followers/friends.json?count=${limit}`);
      
      if (response.users) {
        return response.users.map((user: WeiboUser) => ({
          username: user.screen_name,
          displayName: user.name,
          avatar: user.profile_image_url
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取微博粉丝列表失败', { error });
      throw this.handleApiError(error, 'getFollowers');
    }
  }

  // 验证连接
  async validateConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/users/show.json');
      return true;
    } catch (error) {
      logger.error('验证微博连接失败', { error });
      return false;
    }
  }

  // 刷新令牌
  async refreshToken(): Promise<{ accessToken: string; refreshToken?: string }> {
    try {
      const response = await this.makeRequest('POST', '/oauth2/access_token', {
        grant_type: 'refresh_token',
        client_id: this.config.appKey,
        client_secret: this.config.appSecret,
        refresh_token: this.config.refreshToken
      });

      if (response.access_token) {
        return {
          accessToken: response.access_token,
          refreshToken: response.refresh_token
        };
      } else {
        throw new Error('令牌刷新失败');
      }
    } catch (error) {
      logger.error('刷新微博令牌失败', { error });
      throw this.handleApiError(error, 'refreshToken');
    }
  }

  // 上传媒体文件
  private async uploadMedia(mediaUrls: string[], type: 'image' | 'video' = 'image'): Promise<string[]> {
    const mediaIds: string[] = [];
    
    for (const url of mediaUrls) {
      try {
        // 下载媒体文件
        const mediaBuffer = await this.downloadMedia(url);
        
        // 上传到微博
        const formData = new FormData();
        formData.append('pic', new Blob([mediaBuffer]), 'image.jpg');
        
        const uploadResponse = await this.makeRequest('POST', '/statuses/upload_pic.json', formData, true);
        
        if (uploadResponse.pic_id) {
          mediaIds.push(uploadResponse.pic_id);
        }
      } catch (error) {
        logger.error('上传微博媒体失败', { error, url, type });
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
      const response = await this.makeRequest('GET', `/location/pois/search.json?q=${encodeURIComponent(location.name)}`);
      
      if (response.pois && response.pois.length > 0) {
        return response.pois[0].poiid;
      }
      
      return null;
    } catch (error) {
      logger.error('查找微博地点失败', { error, location });
      return null;
    }
  }

  // 发送API请求
  private async makeRequest(method: string, endpoint: string, data?: any, isFormData: boolean = false): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.config.accessToken}`
    };

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const options: RequestInit = {
      method,
      headers
    };

    if (data) {
      if (isFormData) {
        options.body = data;
      } else if (method === 'POST' || method === 'PUT') {
        options.body = JSON.stringify(data);
      }
    }

    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`微博API错误: ${response.status} - ${errorData.error || response.statusText}`);
    }

    return await response.json();
  }
}
