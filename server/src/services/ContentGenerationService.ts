import { LLMService, LLMRequest } from './LLMService';
import { AIPersonality } from '../models/AIPersonality';
import { LLMProvider } from '../models/LLMProvider';
import { logger } from '../utils/logger';

export interface ContentGenerationRequest {
  topic: string;
  platform: string;
  keywords?: string[];
  tone?: string;
  style?: string;
  additionalInfo?: string;
  aiPersonalityId?: string;
  llmProviderId?: string;
  userId: string;
}

export interface ContentGenerationResponse {
  content: string;
  metadata: {
    wordCount: number;
    characterCount: number;
    readingTime: number;
    language: string;
  };
  aiPersonality: {
    id: string;
    name: string;
    traits: any;
  };
  llmProvider: {
    id: string;
    name: string;
    type: string;
    model: string;
  };
  tokens: number;
  cost: number;
}

export class ContentGenerationService {
  // 平台特定的内容规则
  private static platformRules = {
    twitter: {
      maxLength: 280,
      useHashtags: true,
      useEmojis: true,
      style: 'concise'
    },
    weibo: {
      maxLength: 140,
      useHashtags: true,
      useEmojis: true,
      style: 'concise'
    },
    xiaohongshu: {
      maxLength: 1000,
      useHashtags: true,
      useEmojis: true,
      style: 'detailed'
    },
    facebook: {
      maxLength: 2000,
      useHashtags: false,
      useEmojis: true,
      style: 'detailed'
    },
    wechat: {
      maxLength: 2000,
      useHashtags: false,
      useEmojis: true,
      style: 'detailed'
    },
    tieba: {
      maxLength: 2000,
      useHashtags: false,
      useEmojis: false,
      style: 'detailed'
    }
  };

  // 生成内容
  static async generateContent(request: ContentGenerationRequest): Promise<ContentGenerationResponse> {
    try {
      // 获取AI人格
      const aiPersonality = await this.getAIPersonality(request);
      
      // 获取LLM提供商
      const llmProvider = await this.getLLMProvider(request);
      
      // 构建提示词
      const prompt = this.buildPrompt(request, aiPersonality);
      
      // 生成内容
      const llmRequest: LLMRequest = {
        prompt,
        maxTokens: this.getMaxTokens(request.platform),
        temperature: 0.7,
        topP: 1.0
      };

      const llmResponse = await LLMService.generate(llmProvider._id.toString(), llmRequest);
      
      // 后处理内容
      const processedContent = this.postProcessContent(llmResponse.content, request.platform, aiPersonality);
      
      // 计算元数据
      const metadata = this.calculateMetadata(processedContent);
      
      // 更新AI人格使用统计
      await aiPersonality.incrementUsage();
      
      logger.info(`内容生成成功: 用户=${request.userId}, 主题=${request.topic}, 平台=${request.platform}`);
      
      return {
        content: processedContent,
        metadata,
        aiPersonality: {
          id: aiPersonality._id.toString(),
          name: aiPersonality.name,
          traits: aiPersonality.traits
        },
        llmProvider: {
          id: llmProvider._id.toString(),
          name: llmProvider.name,
          type: llmProvider.type,
          model: llmProvider.model
        },
        tokens: llmResponse.tokens,
        cost: llmResponse.cost
      };
    } catch (error) {
      logger.error('内容生成失败:', error);
      throw error;
    }
  }

  // 获取AI人格
  private static async getAIPersonality(request: ContentGenerationRequest): Promise<any> {
    if (request.aiPersonalityId) {
      const personality = await AIPersonality.findById(request.aiPersonalityId);
      if (personality && personality.user.toString() === request.userId) {
        return personality;
      }
    }

    // 获取用户默认人格
    const defaultPersonality = await AIPersonality.findDefaultByUser(request.userId);
    if (defaultPersonality) {
      return defaultPersonality;
    }

    // 获取用户最常用的人格
    const mostUsedPersonalities = await AIPersonality.findMostUsed(request.userId, 1);
    if (mostUsedPersonalities.length > 0) {
      return mostUsedPersonalities[0];
    }

    // 创建默认人格
    return await this.createDefaultPersonality(request.userId);
  }

  // 获取LLM提供商
  private static async getLLMProvider(request: ContentGenerationRequest): Promise<any> {
    if (request.llmProviderId) {
      const provider = await LLMProvider.findById(request.llmProviderId);
      if (provider && provider.user.toString() === request.userId && provider.isActive) {
        return provider;
      }
    }

    // 获取用户可用的提供商
    const availableProviders = await LLMProvider.findAvailable(request.userId);
    if (availableProviders.length === 0) {
      throw new Error('没有可用的LLM提供商');
    }

    // 返回使用最少的提供商
    return availableProviders.sort((a, b) => a.usage.totalRequests - b.usage.totalRequests)[0];
  }

  // 构建提示词
  private static buildPrompt(request: ContentGenerationRequest, aiPersonality: any): string {
    const platformRules = this.platformRules[request.platform as keyof typeof this.platformRules];
    
    let prompt = aiPersonality.generatePrompt(request.topic, request.platform);
    
    // 添加平台特定规则
    prompt += `\n\n平台特定要求:
- 最大长度: ${platformRules.maxLength}字符
- 使用话题标签: ${platformRules.useHashtags ? '是' : '否'}
- 使用表情符号: ${platformRules.useEmojis ? '是' : '否'}
- 内容风格: ${platformRules.style}`;

    // 添加关键词
    if (request.keywords && request.keywords.length > 0) {
      prompt += `\n- 关键词: ${request.keywords.join(', ')}`;
    }

    // 添加补充信息
    if (request.additionalInfo) {
      prompt += `\n- 补充信息: ${request.additionalInfo}`;
    }

    // 添加特定要求
    if (request.tone) {
      prompt += `\n- 语调要求: ${request.tone}`;
    }

    if (request.style) {
      prompt += `\n- 风格要求: ${request.style}`;
    }

    prompt += `\n\n请生成符合以上要求的内容，确保内容质量高、符合平台特色，并且长度不超过${platformRules.maxLength}字符。`;

    return prompt;
  }

  // 获取最大令牌数
  private static getMaxTokens(platform: string): number {
    const platformRules = this.platformRules[platform as keyof typeof this.platformRules];
    // 根据平台最大长度估算令牌数 (中文约1.5字符/令牌，英文约4字符/令牌)
    return Math.ceil(platformRules.maxLength / 2) + 100; // 额外100令牌用于提示词
  }

  // 后处理内容
  private static postProcessContent(content: string, platform: string, aiPersonality: any): string {
    const platformRules = this.platformRules[platform as keyof typeof this.platformRules];
    
    // 清理内容
    let processedContent = content.trim();
    
    // 移除多余的换行
    processedContent = processedContent.replace(/\n{3,}/g, '\n\n');
    
    // 确保长度限制
    if (processedContent.length > platformRules.maxLength) {
      processedContent = processedContent.substring(0, platformRules.maxLength - 3) + '...';
    }
    
    // 根据AI人格设置调整表情符号和话题标签
    if (!aiPersonality.behavior.useEmojis) {
      // 移除表情符号
      processedContent = processedContent.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '');
    }
    
    if (!aiPersonality.behavior.useHashtags) {
      // 移除话题标签
      processedContent = processedContent.replace(/#\w+/g, '');
    }
    
    // 清理多余空格
    processedContent = processedContent.replace(/\s+/g, ' ').trim();
    
    return processedContent;
  }

  // 计算元数据
  private static calculateMetadata(content: string) {
    const characterCount = content.length;
    const wordCount = content.split(/\s+/).length;
    const readingTime = Math.ceil(wordCount / 200); // 假设每分钟200字
    
    return {
      wordCount,
      characterCount,
      readingTime,
      language: 'zh-CN'
    };
  }

  // 创建默认AI人格
  private static async createDefaultPersonality(userId: string): Promise<any> {
    const defaultPersonality = new AIPersonality({
      name: '通用助手',
      description: '一个通用的AI助手，能够适应各种内容创作需求',
      traits: {
        tone: 'casual',
        style: 'concise',
        interests: ['科技', '生活', '娱乐'],
        expertise: ['内容创作', '社交媒体'],
        personality: ['友好', '专业'],
        communicationStyle: ['清晰', '简洁']
      },
      behavior: {
        maxLength: 280,
        useEmojis: true,
        useHashtags: true,
        includeCallToAction: false,
        adaptToPlatform: true
      },
      contentRules: {
        avoidTopics: [],
        preferredTopics: [],
        language: 'zh-CN',
        culturalContext: 'chinese'
      },
      isActive: true,
      isDefault: true,
      user: userId
    });

    return await defaultPersonality.save();
  }

  // 批量生成内容
  static async generateBatch(
    requests: ContentGenerationRequest[]
  ): Promise<ContentGenerationResponse[]> {
    const results: ContentGenerationResponse[] = [];
    
    for (const request of requests) {
      try {
        const result = await this.generateContent(request);
        results.push(result);
      } catch (error) {
        logger.error(`批量生成失败: ${request.topic}`, error);
        // 继续处理其他请求
      }
    }
    
    return results;
  }

  // 优化内容
  static async optimizeContent(
    content: string,
    platform: string,
    aiPersonalityId: string
  ): Promise<string> {
    const aiPersonality = await AIPersonality.findById(aiPersonalityId);
    if (!aiPersonality) {
      throw new Error('AI人格不存在');
    }

    const optimizationPrompt = `
请优化以下内容，使其更符合${platform}平台的特色和用户习惯：

原始内容: ${content}

优化要求:
- 保持原意不变
- 提高可读性
- 增加互动性
- 符合平台特色
- 长度控制在合理范围内

请直接返回优化后的内容，不要添加其他说明。
    `.trim();

    // 这里可以调用LLM服务进行内容优化
    // 暂时返回原内容
    return content;
  }
}
