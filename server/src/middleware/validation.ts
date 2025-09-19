import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { logger } from '../utils/logger';

// 通用验证中间件
export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      logger.warn('验证失败:', errorMessage);
      
      res.status(400).json({
        success: false,
        message: '请求数据验证失败',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
      return;
    }
    
    next();
  };
};

// 用户注册验证
export const validateRegister = validate(Joi.object({
  username: Joi.string()
    .alphanum()
    .min(3)
    .max(20)
    .required()
    .messages({
      'string.alphanum': '用户名只能包含字母和数字',
      'string.min': '用户名至少3个字符',
      'string.max': '用户名最多20个字符',
      'any.required': '用户名是必需的'
    }),
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': '请输入有效的邮箱地址',
      'any.required': '邮箱是必需的'
    }),
  password: Joi.string()
    .min(6)
    .max(128)
    .required()
    .messages({
      'string.min': '密码至少6个字符',
      'string.max': '密码最多128个字符',
      'any.required': '密码是必需的'
    })
}));

// 用户登录验证
export const validateLogin = validate(Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': '请输入有效的邮箱地址',
      'any.required': '邮箱是必需的'
    }),
  password: Joi.string()
    .required()
    .messages({
      'any.required': '密码是必需的'
    })
}));

// 更新用户资料验证
export const validateUpdateProfile = validate(Joi.object({
  username: Joi.string()
    .alphanum()
    .min(3)
    .max(20)
    .optional()
    .messages({
      'string.alphanum': '用户名只能包含字母和数字',
      'string.min': '用户名至少3个字符',
      'string.max': '用户名最多20个字符'
    }),
  avatar: Joi.string()
    .uri()
    .optional()
    .messages({
      'string.uri': '头像必须是有效的URL'
    }),
  preferences: Joi.object({
    language: Joi.string()
      .valid('zh-CN', 'en-US')
      .optional(),
    timezone: Joi.string()
      .optional(),
    notifications: Joi.boolean()
      .optional(),
    theme: Joi.string()
      .valid('light', 'dark', 'auto')
      .optional()
  }).optional()
}));

// 修改密码验证
export const validateChangePassword = validate(Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': '当前密码是必需的'
    }),
  newPassword: Joi.string()
    .min(6)
    .max(128)
    .required()
    .messages({
      'string.min': '新密码至少6个字符',
      'string.max': '新密码最多128个字符',
      'any.required': '新密码是必需的'
    }),
  confirmPassword: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': '确认密码与新密码不匹配',
      'any.required': '确认密码是必需的'
    })
}));

// 内容验证
export const validateContent = validate(Joi.object({
  title: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.min': '标题不能为空',
      'string.max': '标题最多200个字符',
      'any.required': '标题是必需的'
    }),
  content: Joi.string()
    .trim()
    .min(1)
    .max(10000)
    .required()
    .messages({
      'string.min': '内容不能为空',
      'string.max': '内容最多10000个字符',
      'any.required': '内容是必需的'
    }),
  type: Joi.string()
    .valid('text', 'image', 'video', 'link')
    .default('text')
    .messages({
      'any.only': '内容类型必须是: text, image, video, link'
    }),
  platforms: Joi.array()
    .items(Joi.string().valid('twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba'))
    .min(1)
    .required()
    .messages({
      'array.min': '至少选择一个发布平台',
      'any.required': '发布平台是必需的'
    }),
  scheduledTime: Joi.date()
    .greater('now')
    .optional()
    .messages({
      'date.greater': '定时发布时间必须是未来时间'
    }),
  tags: Joi.array()
    .items(Joi.string().trim().max(50))
    .max(10)
    .optional()
    .messages({
      'array.max': '最多10个标签',
      'string.max': '每个标签最多50个字符'
    }),
  aiPersonality: Joi.string()
    .hex()
    .length(24)
    .optional()
    .messages({
      'string.hex': 'AI人格ID格式无效',
      'string.length': 'AI人格ID长度无效'
    })
}));

// 社交账户验证
export const validateSocialAccount = validate(Joi.object({
  platform: Joi.string()
    .valid('twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba')
    .required()
    .messages({
      'any.only': '平台必须是: twitter, weibo, xiaohongshu, facebook, wechat, tieba',
      'any.required': '平台是必需的'
    }),
  username: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.min': '用户名不能为空',
      'string.max': '用户名最多50个字符',
      'any.required': '用户名是必需的'
    }),
  displayName: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': '显示名称不能为空',
      'string.max': '显示名称最多100个字符',
      'any.required': '显示名称是必需的'
    }),
  accessToken: Joi.string()
    .min(10)
    .required()
    .messages({
      'string.min': '访问令牌格式无效',
      'any.required': '访问令牌是必需的'
    }),
  refreshToken: Joi.string()
    .min(10)
    .optional()
    .messages({
      'string.min': '刷新令牌格式无效'
    }),
  expiresAt: Joi.date()
    .optional()
    .messages({
      'date.base': '过期时间格式无效'
    })
}));

// AI人格验证
export const validatePersonality = validate(Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.min': '人格名称不能为空',
      'string.max': '人格名称最多50个字符',
      'any.required': '人格名称是必需的'
    }),
  description: Joi.string()
    .trim()
    .min(1)
    .max(500)
    .required()
    .messages({
      'string.min': '人格描述不能为空',
      'string.max': '人格描述最多500个字符',
      'any.required': '人格描述是必需的'
    }),
  traits: Joi.object({
    tone: Joi.string()
      .valid('formal', 'casual', 'humorous', 'professional', 'friendly')
      .default('casual')
      .messages({
        'any.only': '语调必须是: formal, casual, humorous, professional, friendly'
      }),
    style: Joi.string()
      .valid('concise', 'detailed', 'creative', 'analytical')
      .default('concise')
      .messages({
        'any.only': '风格必须是: concise, detailed, creative, analytical'
      }),
    interests: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个兴趣',
        'string.max': '每个兴趣最多50个字符'
      }),
    expertise: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个专业领域',
        'string.max': '每个专业领域最多50个字符'
      }),
    personality: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个个性特点',
        'string.max': '每个个性特点最多50个字符'
      }),
    communicationStyle: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个沟通风格',
        'string.max': '每个沟通风格最多50个字符'
      })
  }).required()
    .messages({
      'any.required': '人格特征是必需的'
    }),
  behavior: Joi.object({
    maxLength: Joi.number()
      .integer()
      .min(50)
      .max(2000)
      .default(280)
      .messages({
        'number.min': '最大长度不能少于50个字符',
        'number.max': '最大长度不能超过2000个字符'
      }),
    useEmojis: Joi.boolean()
      .default(true),
    useHashtags: Joi.boolean()
      .default(true),
    includeCallToAction: Joi.boolean()
      .default(false),
    adaptToPlatform: Joi.boolean()
      .default(true)
  }).optional(),
  contentRules: Joi.object({
    avoidTopics: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个避免话题',
        'string.max': '每个话题最多50个字符'
      }),
    preferredTopics: Joi.array()
      .items(Joi.string().trim().max(50))
      .max(20)
      .optional()
      .messages({
        'array.max': '最多20个偏好话题',
        'string.max': '每个话题最多50个字符'
      }),
    language: Joi.string()
      .valid('zh-CN', 'en-US', 'ja-JP', 'ko-KR')
      .default('zh-CN')
      .messages({
        'any.only': '语言必须是: zh-CN, en-US, ja-JP, ko-KR'
      }),
    culturalContext: Joi.string()
      .valid('chinese', 'western', 'japanese', 'korean', 'global')
      .default('chinese')
      .messages({
        'any.only': '文化背景必须是: chinese, western, japanese, korean, global'
      })
  }).optional()
}));

// LLM提供商验证
export const validateLLMProvider = validate(Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': '提供商名称不能为空',
      'string.max': '提供商名称最多100个字符',
      'any.required': '提供商名称是必需的'
    }),
  type: Joi.string()
    .valid('deepseek', 'openai', 'ollama', 'openrouter')
    .required()
    .messages({
      'any.only': '类型必须是: deepseek, openai, ollama, openrouter',
      'any.required': '类型是必需的'
    }),
  apiKey: Joi.string()
    .min(10)
    .when('type', {
      is: 'ollama',
      then: Joi.optional(),
      otherwise: Joi.required()
    })
    .messages({
      'string.min': 'API密钥格式无效',
      'any.required': 'API密钥是必需的'
    }),
  baseUrl: Joi.string()
    .uri()
    .required()
    .messages({
      'string.uri': '基础URL格式无效',
      'any.required': '基础URL是必需的'
    }),
  model: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': '模型名称不能为空',
      'string.max': '模型名称最多100个字符',
      'any.required': '模型名称是必需的'
    }),
  settings: Joi.object({
    maxTokens: Joi.number()
      .integer()
      .min(100)
      .max(4000)
      .default(1000)
      .messages({
        'number.min': '最大令牌数不能少于100',
        'number.max': '最大令牌数不能超过4000'
      }),
    temperature: Joi.number()
      .min(0)
      .max(2)
      .default(0.7)
      .messages({
        'number.min': '温度值不能小于0',
        'number.max': '温度值不能大于2'
      }),
    topP: Joi.number()
      .min(0)
      .max(1)
      .default(1.0)
      .messages({
        'number.min': 'Top P值不能小于0',
        'number.max': 'Top P值不能大于1'
      }),
    frequencyPenalty: Joi.number()
      .min(-2)
      .max(2)
      .default(0.0)
      .messages({
        'number.min': '频率惩罚不能小于-2',
        'number.max': '频率惩罚不能大于2'
      }),
    presencePenalty: Joi.number()
      .min(-2)
      .max(2)
      .default(0.0)
      .messages({
        'number.min': '存在惩罚不能小于-2',
        'number.max': '存在惩罚不能大于2'
      }),
    timeout: Joi.number()
      .integer()
      .min(5000)
      .max(120000)
      .default(30000)
      .messages({
        'number.min': '超时时间不能少于5秒',
        'number.max': '超时时间不能超过120秒'
      })
  }).optional()
}));

// 内容生成验证
export const validateContentGeneration = validate(Joi.object({
  topic: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.min': '主题不能为空',
      'string.max': '主题最多200个字符',
      'any.required': '主题是必需的'
    }),
  platform: Joi.string()
    .valid('twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba')
    .required()
    .messages({
      'any.only': '平台必须是: twitter, weibo, xiaohongshu, facebook, wechat, tieba',
      'any.required': '平台是必需的'
    }),
  keywords: Joi.array()
    .items(Joi.string().trim().max(50))
    .max(10)
    .optional()
    .messages({
      'array.max': '最多10个关键词',
      'string.max': '每个关键词最多50个字符'
    }),
  tone: Joi.string()
    .valid('formal', 'casual', 'humorous', 'professional', 'friendly')
    .optional()
    .messages({
      'any.only': '语调必须是: formal, casual, humorous, professional, friendly'
    }),
  style: Joi.string()
    .valid('concise', 'detailed', 'creative', 'analytical')
    .optional()
    .messages({
      'any.only': '风格必须是: concise, detailed, creative, analytical'
    }),
  additionalInfo: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .messages({
      'string.max': '补充信息最多1000个字符'
    }),
  aiPersonality: Joi.string()
    .hex()
    .length(24)
    .optional()
    .messages({
      'string.hex': 'AI人格ID格式无效',
      'string.length': 'AI人格ID长度无效'
    }),
  llmProvider: Joi.string()
    .hex()
    .length(24)
    .optional()
    .messages({
      'string.hex': 'LLM提供商ID格式无效',
      'string.length': 'LLM提供商ID长度无效'
    })
}));
