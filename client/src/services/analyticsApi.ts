/**
 * 数据分析API服务
 * 数据来源: GET /api/analytics (后端Express服务)
 * 数据流: Analytics/Dashboard组件 -> analyticsApi -> /api/analytics -> AnalyticsController -> MongoDB
 */

import apiClient, { ApiError } from './api';

export interface DashboardStats {
  totalViews: number;
  totalLikes: number;
  totalShares: number;
  totalComments: number;
  totalFollowers: number;
  totalContents: number;
  publishedContents: number;
  scheduledContents: number;
  activeAccounts: number;
  connectedAccounts: number;
}

export interface ContentMetrics {
  contentId: string;
  platform: string;
  views: number;
  likes: number;
  shares: number;
  comments: number;
  engagementRate: number;
  timestamp: string;
}

export interface PlatformPerformance {
  platform: string;
  totalPosts: number;
  totalViews: number;
  totalEngagement: number;
  averageEngagementRate: number;
  followerGrowth: number;
  topPerformingContent: {
    contentId: string;
    title: string;
    views: number;
    engagement: number;
  }[];
}

export interface TimeSeriesData {
  date: string;
  views: number;
  likes: number;
  shares: number;
  comments: number;
  followers: number;
}

export interface AnalyticsQuery {
  startDate?: string;
  endDate?: string;
  platform?: string;
  contentId?: string;
  groupBy?: 'day' | 'week' | 'month';
}

/**
 * 数据分析API服务类
 */
class AnalyticsApiService {
  /**
   * 获取仪表盘统计数据
   */
  async getDashboardStats(): Promise<DashboardStats> {
    try {
      return await apiClient.get('/analytics/dashboard');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取仪表盘统计失败');
    }
  }

  /**
   * 获取内容指标数据
   */
  async getContentMetrics(query?: AnalyticsQuery): Promise<ContentMetrics[]> {
    try {
      return await apiClient.get('/analytics/content-metrics', { params: query });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取内容指标失败');
    }
  }

  /**
   * 获取平台表现数据
   */
  async getPlatformPerformance(query?: AnalyticsQuery): Promise<PlatformPerformance[]> {
    try {
      return await apiClient.get('/analytics/platform-performance', { params: query });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取平台表现数据失败');
    }
  }

  /**
   * 获取时间序列数据
   */
  async getTimeSeriesData(query?: AnalyticsQuery): Promise<TimeSeriesData[]> {
    try {
      return await apiClient.get('/analytics/time-series', { params: query });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取时间序列数据失败');
    }
  }

  /**
   * 获取增长趋势
   */
  async getGrowthTrends(query?: AnalyticsQuery): Promise<{
    followerGrowth: number;
    engagementGrowth: number;
    contentGrowth: number;
    trends: Array<{
      metric: string;
      change: number;
      changePercent: number;
    }>;
  }> {
    try {
      return await apiClient.get('/analytics/growth-trends', { params: query });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取增长趋势失败');
    }
  }

  /**
   * 获取最佳发布时间分析
   */
  async getBestPublishTimes(): Promise<{
    daily: Array<{ hour: number; engagement: number }>;
    weekly: Array<{ dayOfWeek: number; engagement: number }>;
  }> {
    try {
      return await apiClient.get('/analytics/best-publish-times');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取最佳发布时间失败');
    }
  }

  /**
   * 获取内容效果预测
   */
  async getContentPrediction(contentId: string): Promise<{
    predictedViews: number;
    predictedEngagement: number;
    confidence: number;
  }> {
    try {
      return await apiClient.get(`/analytics/content-prediction/${contentId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取内容效果预测失败');
    }
  }
}

// 导出单例实例
export const analyticsApi = new AnalyticsApiService();
export default analyticsApi;

