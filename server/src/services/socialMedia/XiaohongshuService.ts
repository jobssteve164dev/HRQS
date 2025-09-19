import { BaseSocialMediaService, SocialMediaContent, SocialMediaPostResult, SocialMediaAccount, SocialMediaConfig } from './BaseSocialMediaService';
import { logger } from '../../utils/logger';

// 小红书API配置
interface XiaohongshuConfig extends SocialMediaConfig {
  appId: string;
  appSecret: string;
  accessToken: string;
  refreshToken?: string;
}

// 小红书API响应类型
interface XiaohongshuUser {
  user_id: string;
  nickname: string;
  desc: string;
  avatar: string;
  follows: number;
  fans: number;
  interaction: number;
  gender: number;
  birthday: string;
  school: string;
  location: string;
  profession: string;
  verify_info: {
    verified: boolean;
    verified_type: number;
    verified_reason: string;
  };
}

interface XiaohongshuNote {
  note_id: string;
  title: string;
  desc: string;
  type: 'normal' | 'video';
  user: XiaohongshuUser;
  time: number;
  last_update_time: number;
  interact_info: {
    liked_count: number;
    collected_count: number;
    comment_count: number;
    share_count: number;
  };
  image_list: Array<{
    url: string;
    width: number;
    height: number;
  }>;
  video: {
    media: {
      stream: {
        h264: Array<{
          master_url: string;
          backup_url: string;
        }>;
      };
    };
    cover: {
      url: string;
      width: number;
      height: number;
    };
  };
}

interface XiaohongshuMedia {
  media_id: string;
  type: 'image' | 'video';
  url: string;
}

export class XiaohongshuService extends BaseSocialMediaService {
  private config: XiaohongshuConfig;
  private baseUrl = 'https://edith.xiaohongshu.com/api/sns/web/v1';

  constructor(config: XiaohongshuConfig) {
    super('xiaohongshu', config);
    this.config = config;
  }

  // 发布笔记
  async publishContent(content: SocialMediaContent): Promise<SocialMediaPostResult> {
    try {
      if (!this.checkRateLimit()) {
        throw new Error('速率限制达到上限');
      }

      const noteData: any = {
        title: content.text?.substring(0, 20) || '分享',
        desc: content.text || '',
        type: 'normal'
      };

      // 处理图片
      if (content.images && content.images.length > 0) {
        const mediaIds = await this.uploadMedia(content.images);
        if (mediaIds.length > 0) {
          noteData.image_list = mediaIds.map(id => ({ media_id: id }));
        }
      }

      // 处理视频
      if (content.videos && content.videos.length > 0) {
        const mediaIds = await this.uploadMedia(content.videos, 'video');
        if (mediaIds.length > 0) {
          noteData.type = 'video';
          noteData.video = { media_id: mediaIds[0] }; // 小红书一次只能发布一个视频
        }
      }

      // 处理话题标签
      if (content.hashtags && content.hashtags.length > 0) {
        noteData.tag_list = content.hashtags.map(tag => ({ name: tag }));
      }

      // 处理位置信息
      if (content.location) {
        const placeId = await this.findPlace(content.location);
        if (placeId) {
          noteData.location = {
            place_id: placeId,
            name: content.location.name
          };
        }
      }

      const response = await this.makeRequest('POST', '/note/post', noteData);
      
      if (response.note_id) {
        logger.info(`小红书笔记发布成功: ${response.note_id}`, {
          platform: 'xiaohongshu',
          noteId: response.note_id,
          title: noteData.title
        });

        return {
          success: true,
          postId: response.note_id,
          url: `https://www.xiaohongshu.com/explore/${response.note_id}`,
          platform: 'xiaohongshu',
          timestamp: new Date()
        };
      } else {
        throw new Error('发布失败：响应数据为空');
      }
    } catch (error) {
      logger.error('小红书笔记发布失败', { error, content });
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
        platform: 'xiaohongshu',
        timestamp: new Date()
      };
    }
  }

  // 获取账户信息
  async getAccountInfo(): Promise<SocialMediaAccount> {
    try {
      const response = await this.makeRequest('GET', '/user/selfinfo');
      
      if (response.user_id) {
        const user: XiaohongshuUser = response;
        return {
          id: user.user_id,
          username: user.nickname,
          displayName: user.nickname,
          avatar: user.avatar,
          bio: user.desc,
          followers: user.fans,
          following: user.follows,
          posts: user.interaction,
          verified: user.verify_info.verified,
          isActive: true,
          lastSyncAt: new Date()
        };
      } else {
        throw new Error('获取账户信息失败');
      }
    } catch (error) {
      logger.error('获取小红书账户信息失败', { error });
      throw this.handleApiError(error, 'getAccountInfo');
    }
  }

  // 获取笔记
  async getPost(postId: string): Promise<SocialMediaContent & { metrics?: any }> {
    try {
      const response = await this.makeRequest('GET', `/note/detail?note_id=${postId}`);
      
      if (response.note_id) {
        const note: XiaohongshuNote = response;
        
        const content: SocialMediaContent & { metrics?: any } = {
          text: note.desc,
          metrics: {
            views: 0, // 小红书API不提供浏览数
            likes: note.interact_info.liked_count,
            shares: note.interact_info.share_count,
            comments: note.interact_info.comment_count
          }
        };

        // 处理图片
        if (note.image_list && note.image_list.length > 0) {
          content.images = note.image_list.map(img => img.url);
        }

        // 处理视频
        if (note.type === 'video' && note.video) {
          content.videos = [note.video.cover.url];
        }

        return content;
      } else {
        throw new Error('获取笔记失败');
      }
    } catch (error) {
      logger.error('获取小红书笔记失败', { error, postId });
      throw this.handleApiError(error, 'getPost');
    }
  }

  // 删除笔记
  async deletePost(postId: string): Promise<boolean> {
    try {
      await this.makeRequest('POST', `/note/delete?note_id=${postId}`);
      logger.info(`小红书笔记删除成功: ${postId}`, { platform: 'xiaohongshu' });
      return true;
    } catch (error) {
      logger.error('删除小红书笔记失败', { error, postId });
      return false;
    }
  }

  // 获取时间线
  async getTimeline(limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/note/user_posted?user_id=me&cursor=&num=${limit}`);
      
      if (response.notes) {
        const notes: XiaohongshuNote[] = response.notes;
        
        return notes.map(note => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: note.note_id,
            text: note.desc,
            timestamp: new Date(note.time * 1000),
            metrics: {
              views: 0,
              likes: note.interact_info.liked_count,
              shares: note.interact_info.share_count,
              comments: note.interact_info.comment_count
            }
          };

          // 处理图片
          if (note.image_list && note.image_list.length > 0) {
            content.images = note.image_list.map(img => img.url);
          }

          // 处理视频
          if (note.type === 'video' && note.video) {
            content.videos = [note.video.cover.url];
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取小红书时间线失败', { error });
      throw this.handleApiError(error, 'getTimeline');
    }
  }

  // 搜索内容
  async searchContent(query: string, limit: number = 20): Promise<Array<SocialMediaContent & { postId: string; timestamp: Date; metrics?: any }>> {
    try {
      const response = await this.makeRequest('GET', `/search/notes?keyword=${encodeURIComponent(query)}&page=1&page_size=${limit}`);
      
      if (response.items) {
        const notes: XiaohongshuNote[] = response.items;
        
        return notes.map(note => {
          const content: SocialMediaContent & { postId: string; timestamp: Date; metrics?: any } = {
            postId: note.note_id,
            text: note.desc,
            timestamp: new Date(note.time * 1000),
            metrics: {
              views: 0,
              likes: note.interact_info.liked_count,
              shares: note.interact_info.share_count,
              comments: note.interact_info.comment_count
            }
          };

          // 处理图片
          if (note.image_list && note.image_list.length > 0) {
            content.images = note.image_list.map(img => img.url);
          }

          // 处理视频
          if (note.type === 'video' && note.video) {
            content.videos = [note.video.cover.url];
          }

          return content;
        });
      } else {
        return [];
      }
    } catch (error) {
      logger.error('搜索小红书内容失败', { error, query });
      throw this.handleApiError(error, 'searchContent');
    }
  }

  // 关注用户
  async followUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/user/otherinfo?target_user_id=${username}`);
      if (!userResponse.user_id) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.user_id;
      await this.makeRequest('POST', `/user/follow?target_user_id=${userId}`);

      logger.info(`关注用户成功: ${username}`, { platform: 'xiaohongshu' });
      return true;
    } catch (error) {
      logger.error('关注小红书用户失败', { error, username });
      return false;
    }
  }

  // 取消关注用户
  async unfollowUser(username: string): Promise<boolean> {
    try {
      // 首先获取用户ID
      const userResponse = await this.makeRequest('GET', `/user/otherinfo?target_user_id=${username}`);
      if (!userResponse.user_id) {
        throw new Error('用户不存在');
      }

      const userId = userResponse.user_id;
      await this.makeRequest('POST', `/user/unfollow?target_user_id=${userId}`);

      logger.info(`取消关注用户成功: ${username}`, { platform: 'xiaohongshu' });
      return true;
    } catch (error) {
      logger.error('取消关注小红书用户失败', { error, username });
      return false;
    }
  }

  // 获取关注列表
  async getFollowing(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/user/following?cursor=&num=${limit}`);
      
      if (response.users) {
        return response.users.map((user: XiaohongshuUser) => ({
          username: user.nickname,
          displayName: user.nickname,
          avatar: user.avatar
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取小红书关注列表失败', { error });
      throw this.handleApiError(error, 'getFollowing');
    }
  }

  // 获取粉丝列表
  async getFollowers(limit: number = 20): Promise<Array<{ username: string; displayName: string; avatar?: string }>> {
    try {
      const response = await this.makeRequest('GET', `/user/followers?cursor=&num=${limit}`);
      
      if (response.users) {
        return response.users.map((user: XiaohongshuUser) => ({
          username: user.nickname,
          displayName: user.nickname,
          avatar: user.avatar
        }));
      } else {
        return [];
      }
    } catch (error) {
      logger.error('获取小红书粉丝列表失败', { error });
      throw this.handleApiError(error, 'getFollowers');
    }
  }

  // 验证连接
  async validateConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/user/selfinfo');
      return true;
    } catch (error) {
      logger.error('验证小红书连接失败', { error });
      return false;
    }
  }

  // 刷新令牌
  async refreshToken(): Promise<{ accessToken: string; refreshToken?: string }> {
    try {
      const response = await this.makeRequest('POST', '/oauth/refresh_token', {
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
      logger.error('刷新小红书令牌失败', { error });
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
        
        // 上传到小红书
        const formData = new FormData();
        formData.append('file', new Blob([mediaBuffer]), 'media.jpg');
        
        const uploadResponse = await this.makeRequest('POST', '/media/upload', formData, true);
        
        if (uploadResponse.media_id) {
          mediaIds.push(uploadResponse.media_id);
        }
      } catch (error) {
        logger.error('上传小红书媒体失败', { error, url, type });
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
      const response = await this.makeRequest('GET', `/location/search?keyword=${encodeURIComponent(location.name)}`);
      
      if (response.places && response.places.length > 0) {
        return response.places[0].place_id;
      }
      
      return null;
    } catch (error) {
      logger.error('查找小红书地点失败', { error, location });
      return null;
    }
  }

  // 发送API请求
  private async makeRequest(method: string, endpoint: string, data?: any, isFormData: boolean = false): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.config.accessToken}`,
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'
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
      throw new Error(`小红书API错误: ${response.status} - ${errorData.msg || response.statusText}`);
    }

    return await response.json();
  }
}
