/**
 * AI人格API服务
 * 数据来源: GET/POST/PUT/DELETE /api/ai (后端Express服务)
 * 数据流: AIPersonality组件 -> aiApi -> /api/ai -> AIController -> MongoDB
 */

import apiClient, { ApiError } from './api';

export interface AIPersonality {
  id: string;
  userId?: string;
  name: string;
  description: string;
  traits: {
    tone: string;
    style: string;
    vocabulary: string;
    formality: string;
    creativity: string;
  };
  preferences: {
    topics: string[];
    hashtagUsage: 'frequent' | 'moderate' | 'rare';
    emojiUsage: 'frequent' | 'moderate' | 'rare';
    contentLength: 'short' | 'medium' | 'long';
  };
  llmConfig: {
    provider: 'deepseek' | 'openai' | 'ollama' | 'openrouter';
    model: string;
    temperature: number;
    maxTokens: number;
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePersonalityRequest {
  name: string;
  description: string;
  traits: AIPersonality['traits'];
  preferences: AIPersonality['preferences'];
  llmConfig: AIPersonality['llmConfig'];
}

export interface LLMProvider {
  id: string;
  name: string;
  provider: 'deepseek' | 'openai' | 'ollama' | 'openrouter';
  apiKey?: string;
  baseUrl?: string;
  availableModels: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * AI API服务类
 */
class AIApiService {
  /**
   * 获取AI人格列表
   */
  async getPersonalities(): Promise<AIPersonality[]> {
    try {
      return await apiClient.get('/ai/personalities');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取AI人格列表失败');
    }
  }

  /**
   * 获取单个AI人格详情
   */
  async getPersonality(personalityId: string): Promise<AIPersonality> {
    try {
      return await apiClient.get(`/ai/personalities/${personalityId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取AI人格详情失败');
    }
  }

  /**
   * 创建AI人格
   */
  async createPersonality(request: CreatePersonalityRequest): Promise<AIPersonality> {
    try {
      return await apiClient.post('/ai/personalities', request);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('创建AI人格失败');
    }
  }

  /**
   * 更新AI人格
   */
  async updatePersonality(
    personalityId: string,
    updates: Partial<CreatePersonalityRequest>
  ): Promise<AIPersonality> {
    try {
      return await apiClient.put(`/ai/personalities/${personalityId}`, updates);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('更新AI人格失败');
    }
  }

  /**
   * 删除AI人格
   */
  async deletePersonality(personalityId: string): Promise<void> {
    try {
      await apiClient.delete(`/ai/personalities/${personalityId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('删除AI人格失败');
    }
  }

  /**
   * 切换AI人格启用状态
   */
  async togglePersonalityActive(personalityId: string, isActive: boolean): Promise<AIPersonality> {
    try {
      return await apiClient.patch(`/ai/personalities/${personalityId}`, { isActive });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('更新AI人格状态失败');
    }
  }

  /**
   * 获取LLM提供商列表
   */
  async getLLMProviders(): Promise<LLMProvider[]> {
    try {
      return await apiClient.get('/ai/llm-providers');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('获取LLM提供商列表失败');
    }
  }

  /**
   * 配置LLM提供商
   */
  async configureLLMProvider(
    provider: string,
    config: {
      apiKey?: string;
      baseUrl?: string;
    }
  ): Promise<LLMProvider> {
    try {
      return await apiClient.post(`/ai/llm-providers/${provider}/configure`, config);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('配置LLM提供商失败');
    }
  }

  /**
   * 测试LLM提供商连接
   */
  async testLLMProvider(provider: string): Promise<{ success: boolean; message: string }> {
    try {
      return await apiClient.post(`/ai/llm-providers/${provider}/test`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('测试LLM提供商失败');
    }
  }
}

// 导出单例实例
export const aiApi = new AIApiService();
export default aiApi;

