/**
 * 社交媒体API服务
 * 数据来源: GET/POST/PUT/DELETE /api/social-media (后端Express服务)
 * 数据流: SocialAccounts组件 -> socialApi -> /api/social-media -> SocialMediaController -> MongoDB
 */

import apiClient, { ApiError } from './api';

export type SocialPlatform = 'twitter' | 'weibo' | 'xiaohongshu' | 'facebook' | 'wechat' | 'tieba';

export interface SocialAccount {
  id: string;
  userId?: string;
  platform: SocialPlatform;
  username: string;
  displayName: string;
  isConnected: boolean;
  isActive: boolean;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  followers?: number;
  following?: number;
  posts?: number;
  avatar?: string;
  bio?: string;
  lastSyncAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConnectAccountRequest {
  platform: SocialPlatform;
  username: string;
  displayName: string;
  accessToken: string;
  refreshToken?: string;
}

export interface AccountStats {
  accountId: string;
  platform: SocialPlatform;
  followers: number;
  following: number;
  posts: number;
  engagement: {
    likes: number;
    comments: number;
    shares: number;
  };
  growth: {
    followersGrowth: number;
    engagementRate: number;
  };
}

/**
 * 社交媒体API服务类
 */
class SocialApiService {
  /**
   * 获取社交账户列表
   */
  async getAccounts(): Promise<SocialAccount[]> {
    try {
      return await apiClient.get('/social-media/accounts');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取社交账户列表失败');
    }
  }

  /**
   * 获取单个账户详情
   */
  async getAccount(accountId: string): Promise<SocialAccount> {
    try {
      return await apiClient.get(`/social-media/accounts/${accountId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取账户详情失败');
    }
  }

  /**
   * 连接新的社交账户
   */
  async connectAccount(request: ConnectAccountRequest): Promise<SocialAccount> {
    try {
      return await apiClient.post('/social-media/accounts/connect', request);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('连接账户失败');
    }
  }

  /**
   * 断开社交账户连接
   */
  async disconnectAccount(accountId: string): Promise<void> {
    try {
      await apiClient.post(`/social-media/accounts/${accountId}/disconnect`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('断开账户连接失败');
    }
  }

  /**
   * 切换账户启用/禁用状态
   */
  async toggleAccountActive(accountId: string, isActive: boolean): Promise<SocialAccount> {
    try {
      return await apiClient.patch(`/social-media/accounts/${accountId}`, { isActive });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('更新账户状态失败');
    }
  }

  /**
   * 删除社交账户
   */
  async deleteAccount(accountId: string): Promise<void> {
    try {
      await apiClient.delete(`/social-media/accounts/${accountId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('删除账户失败');
    }
  }

  /**
   * 同步账户数据
   */
  async syncAccount(accountId: string): Promise<SocialAccount> {
    try {
      return await apiClient.post(`/social-media/accounts/${accountId}/sync`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('同步账户数据失败');
    }
  }

  /**
   * 验证账户连接状态
   */
  async verifyAccount(accountId: string): Promise<{ isValid: boolean; message?: string }> {
    try {
      return await apiClient.post(`/social-media/accounts/${accountId}/verify`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('验证账户失败');
    }
  }

  /**
   * 获取账户统计数据
   */
  async getAccountStats(accountId: string): Promise<AccountStats> {
    try {
      return await apiClient.get(`/social-media/accounts/${accountId}/stats`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取账户统计失败');
    }
  }

  /**
   * 获取所有账户的汇总统计
   */
  async getAllAccountsStats(): Promise<{
    totalAccounts: number;
    connectedAccounts: number;
    activeAccounts: number;
    totalFollowers: number;
    totalPosts: number;
    platforms: Record<SocialPlatform, number>;
  }> {
    try {
      return await apiClient.get('/social-media/accounts/stats/summary');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取账户汇总统计失败');
    }
  }
}

// 导出单例实例
export const socialApi = new SocialApiService();
export default socialApi;

