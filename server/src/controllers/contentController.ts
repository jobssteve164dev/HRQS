import { Request, Response, NextFunction } from 'express';
import { Content } from '../models/Content';
import { ContentGenerationService } from '../services/ContentGenerationService';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/errorHandler';

// 创建内容
export const createContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, content, type, platforms, scheduledTime, tags, aiPersonality } = req.body;
    const userId = (req as any).user._id;

    const newContent = new Content({
      title,
      content,
      type: type || 'text',
      platforms,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : undefined,
      author: userId,
      aiPersonality: aiPersonality || undefined,
      tags: tags || []
    });

    await newContent.save();

    logger.info(`内容创建成功: ${newContent._id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: '内容创建成功',
      data: newContent
    });
  } catch (error) {
    next(error);
  }
};

// 获取内容列表
export const getContents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user._id;
    const { 
      page = 1, 
      limit = 10, 
      status, 
      platform, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // 构建查询条件
    const query: any = { author: userId };

    if (status) {
      query.status = status;
    }

    if (platform) {
      query.platforms = platform;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // 构建排序条件
    const sort: any = {};
    sort[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

    // 分页
    const skip = (Number(page) - 1) * Number(limit);

    const contents = await Content.find(query)
      .populate('aiPersonality', 'name traits')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    const total = await Content.countDocuments(query);

    res.json({
      success: true,
      data: {
        contents,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// 获取单个内容
export const getContentById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const content = await Content.findOne({ _id: id, author: userId })
      .populate('aiPersonality', 'name traits');

    if (!content) {
      res.status(404).json({
        success: false,
        message: '内容不存在'
      });
      return;
    }

    res.json({
      success: true,
      data: content
    });
  } catch (error) {
    next(error);
  }
};

// 更新内容
export const updateContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;
    const updateData = req.body;

    // 移除不允许更新的字段
    delete updateData.author;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const content = await Content.findOneAndUpdate(
      { _id: id, author: userId },
      updateData,
      { new: true, runValidators: true }
    ).populate('aiPersonality', 'name traits');

    if (!content) {
      res.status(404).json({
        success: false,
        message: '内容不存在'
      });
      return;
    }

    logger.info(`内容更新成功: ${content._id} by user ${userId}`);

    res.json({
      success: true,
      message: '内容更新成功',
      data: content
    });
  } catch (error) {
    next(error);
  }
};

// 删除内容
export const deleteContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const content = await Content.findOneAndDelete({ _id: id, author: userId });

    if (!content) {
      res.status(404).json({
        success: false,
        message: '内容不存在'
      });
      return;
    }

    logger.info(`内容删除成功: ${content._id} by user ${userId}`);

    res.json({
      success: true,
      message: '内容删除成功'
    });
  } catch (error) {
    next(error);
  }
};

// 发布内容
export const publishContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user._id;

    const content = await Content.findOne({ _id: id, author: userId });

    if (!content) {
      res.status(404).json({
        success: false,
        message: '内容不存在'
      });
      return;
    }

    if (content.status === 'published') {
      res.status(400).json({
        success: false,
        message: '内容已经发布'
      });
      return;
    }

    // 这里应该调用社交媒体发布服务
    // 暂时模拟发布成功
    content.status = 'published';
    content.publishedAt = new Date();
    await content.save();

    logger.info(`内容发布成功: ${content._id} by user ${userId}`);

    res.json({
      success: true,
      message: '内容发布成功',
      data: content
    });
  } catch (error) {
    next(error);
  }
};

// 定时发布内容
export const scheduleContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { scheduledTime } = req.body;
    const userId = (req as any).user._id;

    if (!scheduledTime) {
      res.status(400).json({
        success: false,
        message: '定时发布时间是必需的'
      });
      return;
    }

    const scheduleDate = new Date(scheduledTime);
    if (scheduleDate <= new Date()) {
      res.status(400).json({
        success: false,
        message: '定时发布时间必须是未来时间'
      });
      return;
    }

    const content = await Content.findOne({ _id: id, author: userId });

    if (!content) {
      res.status(404).json({
        success: false,
        message: '内容不存在'
      });
      return;
    }

    content.scheduledTime = scheduleDate;
    content.status = 'scheduled';
    await content.save();

    logger.info(`内容定时发布设置成功: ${content._id} at ${scheduleDate} by user ${userId}`);

    res.json({
      success: true,
      message: '定时发布设置成功',
      data: content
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

// 批量生成内容
export const generateBatchContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { requests } = req.body;
    const userId = (req as any).user._id;

    if (!Array.isArray(requests) || requests.length === 0) {
      res.status(400).json({
        success: false,
        message: '请求数据格式错误'
      });
      return;
    }

    // 为每个请求添加用户ID
    const generationRequests = requests.map((request: any) => ({
      ...request,
      userId
    }));

    const results = await ContentGenerationService.generateBatch(generationRequests);

    logger.info(`批量内容生成完成: ${results.length}个内容, 用户=${userId}`);

    res.json({
      success: true,
      message: '批量内容生成完成',
      data: results
    });
  } catch (error) {
    logger.error('批量内容生成失败:', error);
    next(error);
  }
};

// 优化内容
export const optimizeContent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { content, platform, aiPersonalityId } = req.body;

    if (!content || !platform) {
      res.status(400).json({
        success: false,
        message: '内容和平台是必需的'
      });
      return;
    }

    const optimizedContent = await ContentGenerationService.optimizeContent(
      content,
      platform,
      aiPersonalityId
    );

    res.json({
      success: true,
      message: '内容优化成功',
      data: {
        originalContent: content,
        optimizedContent,
        platform
      }
    });
  } catch (error) {
    logger.error('内容优化失败:', error);
    next(error);
  }
};

// 获取内容统计
export const getContentStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

    // 获取统计数据
    const stats = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalContents: { $sum: 1 },
          totalViews: { $sum: '$metrics.views' },
          totalLikes: { $sum: '$metrics.likes' },
          totalShares: { $sum: '$metrics.shares' },
          totalComments: { $sum: '$metrics.comments' },
          avgEngagement: { $avg: '$metrics.engagement' }
        }
      }
    ]);

    // 按状态统计
    const statusStats = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // 按平台统计
    const platformStats = await Content.aggregate([
      {
        $match: {
          author: userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $unwind: '$platforms'
      },
      {
        $group: {
          _id: '$platforms',
          count: { $sum: 1 }
        }
      }
    ]);

    const result = {
      period,
      overview: stats[0] || {
        totalContents: 0,
        totalViews: 0,
        totalLikes: 0,
        totalShares: 0,
        totalComments: 0,
        avgEngagement: 0
      },
      statusBreakdown: statusStats,
      platformBreakdown: platformStats
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
