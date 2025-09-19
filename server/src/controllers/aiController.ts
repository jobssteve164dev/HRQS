import { Request, Response, NextFunction } from 'express';
import { AIPersonality } from '../models/AIPersonality';
import { LLMProvider } from '../models/LLMProvider';
import { ContentGenerationService } from '../services/ContentGenerationService';
import { LLMService } from '../services/LLMService';
import { logger } from '../utils/logger';

// 获取AI人格列表
export const getPersonalities = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { isActive } = req.query;

    const query: any = { user: userId };
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const personalities = await AIPersonality.find(query).sort({ isDefault: -1, createdAt: -1 });

    res.json({
      success: true,
      data: personalities
    });
  } catch (error) {
    next(error);
  }
};

// 创建AI人格
export const createPersonality = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const personalityData = { ...req.body, user: userId };

    const newPersonality = new AIPersonality(personalityData);
    await newPersonality.save();

    logger.info(`AI人格创建成功: ${newPersonality._id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'AI人格创建成功',
      data: newPersonality
    });
  } catch (error) {
    next(error);
  }
};

// 更新AI人格
export const updatePersonality = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;
    const updateData = req.body;

    // 移除不允许更新的字段
    delete updateData.user;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const personality = await AIPersonality.findOneAndUpdate(
      { _id: id, user: userId },
      updateData,
      { new: true, runValidators: true }
    );

    if (!personality) {
      res.status(404).json({
        success: false,
        message: 'AI人格不存在'
      });
      return;
    }

    logger.info(`AI人格更新成功: ${personality._id} by user ${userId}`);

    res.json({
      success: true,
      message: 'AI人格更新成功',
      data: personality
    });
  } catch (error) {
    next(error);
  }
};

// 删除AI人格
export const deletePersonality = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const personality = await AIPersonality.findOneAndDelete({ _id: id, user: userId });

    if (!personality) {
      res.status(404).json({
        success: false,
        message: 'AI人格不存在'
      });
      return;
    }

    logger.info(`AI人格删除成功: ${personality._id} by user ${userId}`);

    res.json({
      success: true,
      message: 'AI人格删除成功'
    });
  } catch (error) {
    next(error);
  }
};

// 设置激活的AI人格
export const setActivePersonality = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const personality = await AIPersonality.findOne({ _id: id, user: userId });

    if (!personality) {
      res.status(404).json({
        success: false,
        message: 'AI人格不存在'
      });
      return;
    }

    // 设置为默认人格
    personality.isDefault = true;
    await personality.save();

    logger.info(`AI人格激活成功: ${personality._id} by user ${userId}`);

    res.json({
      success: true,
      message: 'AI人格激活成功',
      data: personality
    });
  } catch (error) {
    next(error);
  }
};

// 生成内容
export const generateContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      topic,
      platform,
      keywords,
      tone,
      style,
      additionalInfo,
      aiPersonality,
      llmProvider
    } = req.body;
    const userId = (req as any).user._id;

    const generationRequest = {
      topic,
      platform,
      keywords,
      tone,
      style,
      additionalInfo,
      aiPersonalityId: aiPersonality,
      llmProviderId: llmProvider,
      userId
    };

    const result = await ContentGenerationService.generateContent(generationRequest);

    logger.info(`AI内容生成成功: 主题=${topic}, 平台=${platform}, 用户=${userId}`);

    res.json({
      success: true,
      message: '内容生成成功',
      data: result
    });
  } catch (error) {
    logger.error('AI内容生成失败:', error);
    next(error);
  }
};

// 获取LLM提供商列表
export const getLLMProviders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { isActive, type } = req.query;

    const query: any = { user: userId };
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    if (type) {
      query.type = type;
    }

    const providers = await LLMProvider.find(query)
      .select('-apiKey')
      .sort({ isActive: -1, createdAt: -1 });

    res.json({
      success: true,
      data: providers
    });
  } catch (error) {
    next(error);
  }
};

// 添加LLM提供商
export const addLLMProvider = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const providerData = { ...req.body, user: userId };

    const newProvider = new LLMProvider(providerData);
    await newProvider.save();

    logger.info(`LLM提供商添加成功: ${newProvider._id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'LLM提供商添加成功',
      data: newProvider
    });
  } catch (error) {
    next(error);
  }
};

// 更新LLM提供商
export const updateLLMProvider = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;
    const updateData = req.body;

    // 移除不允许更新的字段
    delete updateData.user;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const provider = await LLMProvider.findOneAndUpdate(
      { _id: id, user: userId },
      updateData,
      { new: true, runValidators: true }
    ).select('-apiKey');

    if (!provider) {
      res.status(404).json({
        success: false,
        message: 'LLM提供商不存在'
      });
      return;
    }

    logger.info(`LLM提供商更新成功: ${provider._id} by user ${userId}`);

    res.json({
      success: true,
      message: 'LLM提供商更新成功',
      data: provider
    });
  } catch (error) {
    next(error);
  }
};

// 删除LLM提供商
export const deleteLLMProvider = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const provider = await LLMProvider.findOneAndDelete({ _id: id, user: userId });

    if (!provider) {
      res.status(404).json({
        success: false,
        message: 'LLM提供商不存在'
      });
      return;
    }

    logger.info(`LLM提供商删除成功: ${provider._id} by user ${userId}`);

    res.json({
      success: true,
      message: 'LLM提供商删除成功'
    });
  } catch (error) {
    next(error);
  }
};

// 测试LLM提供商
export const testLLMProvider = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const provider = await LLMProvider.findOne({ _id: id, user: userId });

    if (!provider) {
      res.status(404).json({
        success: false,
        message: 'LLM提供商不存在'
      });
      return;
    }

    const isAvailable = await LLMService.testProvider(provider._id.toString());

    res.json({
      success: true,
      data: {
        providerId: provider._id,
        isAvailable,
        message: isAvailable ? '提供商连接正常' : '提供商连接失败'
      }
    });
  } catch (error) {
    logger.error('LLM提供商测试失败:', error);
    next(error);
  }
};

// 获取AI使用统计
export const getAIStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { period = '30d' } = req.query;

    // 计算时间范围
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 获取AI人格使用统计
    const personalityStats = await AIPersonality.aggregate([
      {
        $match: {
          user: userId,
          lastUsedAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalPersonalities: { $sum: 1 },
          totalUsage: { $sum: '$usageCount' },
          avgUsage: { $avg: '$usageCount' }
        }
      }
    ]);

    // 获取LLM提供商使用统计
    const providerStats = await LLMProvider.aggregate([
      {
        $match: {
          user: userId,
          'usage.lastUsedAt': { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalProviders: { $sum: 1 },
          totalRequests: { $sum: '$usage.totalRequests' },
          totalTokens: { $sum: '$usage.totalTokens' },
          totalCost: { $sum: '$usage.totalCost' },
          totalErrors: { $sum: '$usage.errorCount' }
        }
      }
    ]);

    // 按类型统计LLM提供商
    const providerTypeStats = await LLMProvider.aggregate([
      {
        $match: {
          user: userId,
          'usage.lastUsedAt': { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          requests: { $sum: '$usage.totalRequests' },
          tokens: { $sum: '$usage.totalTokens' },
          cost: { $sum: '$usage.totalCost' }
        }
      }
    ]);

    const result = {
      period,
      personalityOverview: personalityStats[0] || {
        totalPersonalities: 0,
        totalUsage: 0,
        avgUsage: 0
      },
      providerOverview: providerStats[0] || {
        totalProviders: 0,
        totalRequests: 0,
        totalTokens: 0,
        totalCost: 0,
        totalErrors: 0
      },
      providerTypeBreakdown: providerTypeStats
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
