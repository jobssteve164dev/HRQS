import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { LLMProvider } from '../models/LLMProvider';
import { logger } from '../utils/logger';

export interface LLMRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
}

export interface LLMResponse {
  content: string;
  tokens: number;
  cost: number;
  model: string;
  provider: string;
}

export interface LLMError extends Error {
  provider: string;
  statusCode?: number;
  retryable: boolean;
}

// 基础LLM客户端类
abstract class BaseLLMClient {
  protected provider: LLMProvider;
  protected client: AxiosInstance;

  constructor(provider: LLMProvider) {
    this.provider = provider;
    this.client = this.createClient();
  }

  protected abstract createClient(): AxiosInstance;
  protected abstract formatRequest(request: LLMRequest): any;
  protected abstract parseResponse(response: AxiosResponse): LLMResponse;

  async generate(request: LLMRequest): Promise<LLMResponse> {
    try {
      // 检查限制
      const limitsCheck = this.provider.checkLimits();
      if (!limitsCheck.allowed) {
        throw new Error(`Provider limits exceeded: ${limitsCheck.reason}`);
      }

      // 格式化请求
      const formattedRequest = this.formatRequest(request);

      // 发送请求
      const response = await this.client.post('', formattedRequest);

      // 解析响应
      const result = this.parseResponse(response);

      // 更新使用统计
      await this.provider.incrementUsage(result.tokens, result.cost);

      logger.info(`LLM请求成功: ${this.provider.type} - ${result.tokens} tokens`);
      return result;
    } catch (error: any) {
      // 更新错误统计
      await this.provider.incrementError();

      const llmError: LLMError = {
        name: 'LLMError',
        message: error.message || 'LLM请求失败',
        provider: this.provider.type,
        statusCode: error.response?.status,
        retryable: this.isRetryableError(error)
      };

      logger.error(`LLM请求失败: ${this.provider.type}`, llmError);
      throw llmError;
    }
  }

  protected isRetryableError(error: any): boolean {
    const statusCode = error.response?.status;
    return statusCode >= 500 || statusCode === 429;
  }
}

// DeepSeek客户端
class DeepSeekClient extends BaseLLMClient {
  protected createClient(): AxiosInstance {
    return axios.create({
      baseURL: this.provider.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.provider.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: this.provider.settings.timeout
    });
  }

  protected formatRequest(request: LLMRequest): any {
    return {
      model: this.provider.model,
      messages: [
        {
          role: 'user',
          content: request.prompt
        }
      ],
      max_tokens: request.maxTokens || this.provider.settings.maxTokens,
      temperature: request.temperature || this.provider.settings.temperature,
      top_p: request.topP || this.provider.settings.topP,
      frequency_penalty: request.frequencyPenalty || this.provider.settings.frequencyPenalty,
      presence_penalty: request.presencePenalty || this.provider.settings.presencePenalty,
      stop: request.stop
    };
  }

  protected parseResponse(response: AxiosResponse): LLMResponse {
    const data = response.data;
    const content = data.choices[0]?.message?.content || '';
    const tokens = data.usage?.total_tokens || 0;
    
    // DeepSeek定价 (示例)
    const cost = tokens * 0.0001; // $0.0001 per token

    return {
      content,
      tokens,
      cost,
      model: this.provider.model,
      provider: 'deepseek'
    };
  }
}

// OpenAI客户端
class OpenAIClient extends BaseLLMClient {
  protected createClient(): AxiosInstance {
    return axios.create({
      baseURL: this.provider.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.provider.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: this.provider.settings.timeout
    });
  }

  protected formatRequest(request: LLMRequest): any {
    return {
      model: this.provider.model,
      messages: [
        {
          role: 'user',
          content: request.prompt
        }
      ],
      max_tokens: request.maxTokens || this.provider.settings.maxTokens,
      temperature: request.temperature || this.provider.settings.temperature,
      top_p: request.topP || this.provider.settings.topP,
      frequency_penalty: request.frequencyPenalty || this.provider.settings.frequencyPenalty,
      presence_penalty: request.presencePenalty || this.provider.settings.presencePenalty,
      stop: request.stop
    };
  }

  protected parseResponse(response: AxiosResponse): LLMResponse {
    const data = response.data;
    const content = data.choices[0]?.message?.content || '';
    const tokens = data.usage?.total_tokens || 0;
    
    // OpenAI定价 (示例)
    const cost = tokens * 0.0002; // $0.0002 per token

    return {
      content,
      tokens,
      cost,
      model: this.provider.model,
      provider: 'openai'
    };
  }
}

// Ollama客户端
class OllamaClient extends BaseLLMClient {
  protected createClient(): AxiosInstance {
    return axios.create({
      baseURL: this.provider.baseUrl,
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: this.provider.settings.timeout
    });
  }

  protected formatRequest(request: LLMRequest): any {
    return {
      model: this.provider.model,
      prompt: request.prompt,
      options: {
        num_predict: request.maxTokens || this.provider.settings.maxTokens,
        temperature: request.temperature || this.provider.settings.temperature,
        top_p: request.topP || this.provider.settings.topP,
        repeat_penalty: 1.0 + (request.frequencyPenalty || this.provider.settings.frequencyPenalty),
        stop: request.stop
      }
    };
  }

  protected parseResponse(response: AxiosResponse): LLMResponse {
    const data = response.data;
    const content = data.response || '';
    const tokens = data.eval_count || 0;
    
    // Ollama本地运行，成本为0
    const cost = 0;

    return {
      content,
      tokens,
      cost,
      model: this.provider.model,
      provider: 'ollama'
    };
  }
}

// OpenRouter客户端
class OpenRouterClient extends BaseLLMClient {
  protected createClient(): AxiosInstance {
    return axios.create({
      baseURL: this.provider.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.provider.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://ai-social-agent.com',
        'X-Title': 'AI Social Agent'
      },
      timeout: this.provider.settings.timeout
    });
  }

  protected formatRequest(request: LLMRequest): any {
    return {
      model: this.provider.model,
      messages: [
        {
          role: 'user',
          content: request.prompt
        }
      ],
      max_tokens: request.maxTokens || this.provider.settings.maxTokens,
      temperature: request.temperature || this.provider.settings.temperature,
      top_p: request.topP || this.provider.settings.topP,
      frequency_penalty: request.frequencyPenalty || this.provider.settings.frequencyPenalty,
      presence_penalty: request.presencePenalty || this.provider.settings.presencePenalty,
      stop: request.stop
    };
  }

  protected parseResponse(response: AxiosResponse): LLMResponse {
    const data = response.data;
    const content = data.choices[0]?.message?.content || '';
    const tokens = data.usage?.total_tokens || 0;
    
    // OpenRouter定价 (示例)
    const cost = tokens * 0.00015; // $0.00015 per token

    return {
      content,
      tokens,
      cost,
      model: this.provider.model,
      provider: 'openrouter'
    };
  }
}

// LLM服务管理器
export class LLMService {
  private static clients: Map<string, BaseLLMClient> = new Map();

  // 创建客户端
  private static createClient(provider: LLMProvider): BaseLLMClient {
    switch (provider.type) {
      case 'deepseek':
        return new DeepSeekClient(provider);
      case 'openai':
        return new OpenAIClient(provider);
      case 'ollama':
        return new OllamaClient(provider);
      case 'openrouter':
        return new OpenRouterClient(provider);
      default:
        throw new Error(`不支持的LLM提供商类型: ${provider.type}`);
    }
  }

  // 获取客户端
  private static getClient(provider: LLMProvider): BaseLLMClient {
    const key = `${provider._id}`;
    
    if (!this.clients.has(key)) {
      this.clients.set(key, this.createClient(provider));
    }
    
    return this.clients.get(key)!;
  }

  // 生成内容
  static async generate(
    providerId: string, 
    request: LLMRequest
  ): Promise<LLMResponse> {
    const provider = await LLMProvider.findById(providerId);
    if (!provider) {
      throw new Error('LLM提供商不存在');
    }

    if (!provider.isActive || !provider.isAvailable) {
      throw new Error('LLM提供商不可用');
    }

    const client = this.getClient(provider);
    return await client.generate(request);
  }

  // 使用最佳可用提供商生成内容
  static async generateWithBestProvider(
    userId: string, 
    request: LLMRequest
  ): Promise<LLMResponse> {
    const providers = await LLMProvider.findAvailable(userId);
    
    if (providers.length === 0) {
      throw new Error('没有可用的LLM提供商');
    }

    // 按使用次数排序，优先使用使用较少的提供商
    providers.sort((a, b) => a.usage.totalRequests - b.usage.totalRequests);

    let lastError: LLMError | null = null;

    for (const provider of providers) {
      try {
        const client = this.getClient(provider);
        return await client.generate(request);
      } catch (error: any) {
        lastError = error;
        
        // 如果是可重试错误，尝试下一个提供商
        if (error.retryable) {
          logger.warn(`提供商 ${provider.type} 失败，尝试下一个`, error);
          continue;
        }
        
        // 如果是不可重试错误，直接抛出
        throw error;
      }
    }

    // 所有提供商都失败了
    throw lastError || new Error('所有LLM提供商都不可用');
  }

  // 测试提供商连接
  static async testProvider(providerId: string): Promise<boolean> {
    try {
      const provider = await LLMProvider.findById(providerId);
      if (!provider) {
        return false;
      }

      const testRequest: LLMRequest = {
        prompt: 'Hello, this is a test message.',
        maxTokens: 10
      };

      await this.generate(providerId, testRequest);
      return true;
    } catch (error) {
      logger.error(`提供商测试失败: ${providerId}`, error);
      return false;
    }
  }

  // 清理客户端缓存
  static clearCache(): void {
    this.clients.clear();
  }
}
