import mongoose, { Document, Schema } from 'mongoose';

export interface ILLMProvider extends Document {
  name: string;
  type: 'deepseek' | 'openai' | 'ollama' | 'openrouter';
  apiKey?: string;
  baseUrl: string;
  model: string;
  isActive: boolean;
  isAvailable: boolean;
  user: mongoose.Types.ObjectId;
  settings: {
    maxTokens: number;
    temperature: number;
    topP: number;
    frequencyPenalty: number;
    presencePenalty: number;
    timeout: number;
  };
  usage: {
    totalRequests: number;
    totalTokens: number;
    totalCost: number;
    lastUsedAt?: Date;
    errorCount: number;
  };
  limits: {
    maxRequestsPerMinute: number;
    maxTokensPerRequest: number;
    maxCostPerDay: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const LLMProviderSchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, '提供商名称是必需的'],
    trim: true
  },
  type: {
    type: String,
    required: [true, '提供商类型是必需的'],
    enum: ['deepseek', 'openai', 'ollama', 'openrouter']
  },
  apiKey: {
    type: String,
    default: null,
    select: false // 默认查询时不返回API密钥
  },
  baseUrl: {
    type: String,
    required: [true, '基础URL是必需的'],
    trim: true
  },
  model: {
    type: String,
    required: [true, '模型名称是必需的'],
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  settings: {
    maxTokens: {
      type: Number,
      default: 1000,
      min: [100, '最大令牌数不能少于100'],
      max: [4000, '最大令牌数不能超过4000']
    },
    temperature: {
      type: Number,
      default: 0.7,
      min: [0, '温度值不能小于0'],
      max: [2, '温度值不能大于2']
    },
    topP: {
      type: Number,
      default: 1.0,
      min: [0, 'Top P值不能小于0'],
      max: [1, 'Top P值不能大于1']
    },
    frequencyPenalty: {
      type: Number,
      default: 0.0,
      min: [-2, '频率惩罚不能小于-2'],
      max: [2, '频率惩罚不能大于2']
    },
    presencePenalty: {
      type: Number,
      default: 0.0,
      min: [-2, '存在惩罚不能小于-2'],
      max: [2, '存在惩罚不能大于2']
    },
    timeout: {
      type: Number,
      default: 30000,
      min: [5000, '超时时间不能少于5秒'],
      max: [120000, '超时时间不能超过120秒']
    }
  },
  usage: {
    totalRequests: {
      type: Number,
      default: 0
    },
    totalTokens: {
      type: Number,
      default: 0
    },
    totalCost: {
      type: Number,
      default: 0
    },
    lastUsedAt: {
      type: Date,
      default: null
    },
    errorCount: {
      type: Number,
      default: 0
    }
  },
  limits: {
    maxRequestsPerMinute: {
      type: Number,
      default: 60
    },
    maxTokensPerRequest: {
      type: Number,
      default: 4000
    },
    maxCostPerDay: {
      type: Number,
      default: 10.0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// 索引
LLMProviderSchema.index({ user: 1, type: 1 });
LLMProviderSchema.index({ user: 1, isActive: 1 });
LLMProviderSchema.index({ type: 1, isAvailable: 1 });
LLMProviderSchema.index({ 'usage.lastUsedAt': -1 });

// 虚拟字段
LLMProviderSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// 中间件
LLMProviderSchema.pre('save', function(next) {
  // 验证API密钥格式
  if (this.apiKey && this.type !== 'ollama') {
    if (this.apiKey.length < 10) {
      return next(new Error('API密钥格式无效'));
    }
  }
  next();
});

// 实例方法
LLMProviderSchema.methods.incrementUsage = function(tokens: number, cost: number = 0) {
  this.usage.totalRequests += 1;
  this.usage.totalTokens += tokens;
  this.usage.totalCost += cost;
  this.usage.lastUsedAt = new Date();
  return this.save();
};

LLMProviderSchema.methods.incrementError = function() {
  this.usage.errorCount += 1;
  return this.save();
};

LLMProviderSchema.methods.checkLimits = function() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // 检查每日成本限制
  if (this.usage.totalCost >= this.limits.maxCostPerDay) {
    return { allowed: false, reason: '已达到每日成本限制' };
  }
  
  // 检查令牌限制
  if (this.settings.maxTokens > this.limits.maxTokensPerRequest) {
    return { allowed: false, reason: '请求令牌数超过限制' };
  }
  
  return { allowed: true };
};

LLMProviderSchema.methods.getRequestConfig = function() {
  return {
    baseURL: this.baseUrl,
    headers: {
      'Authorization': this.apiKey ? `Bearer ${this.apiKey}` : undefined,
      'Content-Type': 'application/json'
    },
    timeout: this.settings.timeout,
    data: {
      model: this.model,
      max_tokens: this.settings.maxTokens,
      temperature: this.settings.temperature,
      top_p: this.settings.topP,
      frequency_penalty: this.settings.frequencyPenalty,
      presence_penalty: this.settings.presencePenalty
    }
  };
};

// 静态方法
LLMProviderSchema.statics.findByUser = function(userId: string) {
  return this.find({ user: userId }).sort({ isActive: -1, createdAt: -1 });
};

LLMProviderSchema.statics.findActiveByUser = function(userId: string) {
  return this.find({ user: userId, isActive: true, isAvailable: true });
};

LLMProviderSchema.statics.findByType = function(type: string) {
  return this.find({ type, isActive: true, isAvailable: true });
};

LLMProviderSchema.statics.findMostUsed = function(userId: string, limit: number = 3) {
  return this.find({ user: userId, isActive: true, isAvailable: true })
    .sort({ 'usage.totalRequests': -1, 'usage.lastUsedAt': -1 })
    .limit(limit);
};

LLMProviderSchema.statics.findAvailable = function(userId: string) {
  return this.find({ 
    user: userId, 
    isActive: true, 
    isAvailable: true,
    $expr: {
      $lt: ['$usage.totalCost', '$limits.maxCostPerDay']
    }
  });
};

export const LLMProvider = mongoose.model<ILLMProvider>('LLMProvider', LLMProviderSchema);
