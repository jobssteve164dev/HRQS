/**
 * 内容管理API服务
 * 数据来源: GET/POST/PUT/DELETE /api/content (后端Express服务)
 * 数据流: ContentGenerator组件 -> contentApi -> /api/content -> ContentController -> MongoDB
 */

import apiClient, { ApiError } from './api';

export interface Content {
  id: string;
  userId?: string;
  title: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'mixed';
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  platforms: string[];
  scheduledTime?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  metrics?: {
    views: number;
    likes: number;
    shares: number;
    comments: number;
  };
  tags?: string[];
  aiPersonalityId?: string;
}

export interface GenerateContentRequest {
  topic: string;
  platform: string;
  tone?: string;
  style?: string;
  keywords?: string[];
  additionalInfo?: string;
  aiPersonalityId?: string;
}

export interface GenerateContentResponse {
  content: string;
  metadata: {
    characterCount: number;
    platform: string;
    tone: string;
    style: string;
    generatedAt: string;
  };
}

export interface PublishContentRequest {
  contentId: string;
  platforms: string[];
  scheduledTime?: string;
}

export interface PublishContentResponse {
  success: boolean;
  results: Array<{
    platform: string;
    success: boolean;
    postId?: string;
    url?: string;
    error?: string;
  }>;
}

/**
 * 内容API服务类
 */
class ContentApiService {
  /**
   * 获取内容列表
   */
  async getContents(params?: {
    status?: string;
    platform?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ contents: Content[]; total: number }> {
    try {
      return await apiClient.get('/content', { params });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取内容列表失败');
    }
  }

  /**
   * 获取单个内容详情
   */
  async getContent(contentId: string): Promise<Content> {
    try {
      return await apiClient.get(`/content/${contentId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取内容详情失败');
    }
  }

  /**
   * 生成AI内容
   */
  async generateContent(request: GenerateContentRequest): Promise<GenerateContentResponse> {
    try {
      return await apiClient.post('/content/generate', request);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('生成内容失败');
    }
  }

  /**
   * 创建内容草稿
   */
  async createContent(content: Partial<Content>): Promise<Content> {
    try {
      return await apiClient.post('/content', content);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('创建内容失败');
    }
  }

  /**
   * 更新内容
   */
  async updateContent(contentId: string, updates: Partial<Content>): Promise<Content> {
    try {
      return await apiClient.put(`/content/${contentId}`, updates);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('更新内容失败');
    }
  }

  /**
   * 删除内容
   */
  async deleteContent(contentId: string): Promise<void> {
    try {
      await apiClient.delete(`/content/${contentId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('删除内容失败');
    }
  }

  /**
   * 发布内容到社交媒体
   */
  async publishContent(request: PublishContentRequest): Promise<PublishContentResponse> {
    try {
      return await apiClient.post('/content/publish', request);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('发布内容失败');
    }
  }

  /**
   * 获取内容统计数据
   */
  async getContentStats(): Promise<{
    totalContents: number;
    publishedContents: number;
    scheduledContents: number;
    draftContents: number;
    totalViews: number;
    totalLikes: number;
    totalShares: number;
    totalComments: number;
  }> {
    try {
      return await apiClient.get('/content/stats');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取内容统计失败');
    }
  }
}

// 导出单例实例
export const contentApi = new ContentApiService();
export default contentApi;

