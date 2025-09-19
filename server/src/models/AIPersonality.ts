import mongoose, { Document, Schema } from 'mongoose';

export interface IAIPersonality extends Document {
  name: string;
  description: string;
  traits: {
    tone: 'formal' | 'casual' | 'humorous' | 'professional' | 'friendly';
    style: 'concise' | 'detailed' | 'creative' | 'analytical';
    interests: string[];
    expertise: string[];
    personality: string[];
    communicationStyle: string[];
  };
  behavior: {
    maxLength: number;
    useEmojis: boolean;
    useHashtags: boolean;
    includeCallToAction: boolean;
    adaptToPlatform: boolean;
  };
  contentRules: {
    avoidTopics: string[];
    preferredTopics: string[];
    language: string;
    culturalContext: string;
  };
  isActive: boolean;
  isDefault: boolean;
  user: mongoose.Types.ObjectId;
  usageCount: number;
  lastUsedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AIPersonalitySchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, '人格名称是必需的'],
    trim: true,
    maxlength: [50, '名称最多50个字符']
  },
  description: {
    type: String,
    required: [true, '人格描述是必需的'],
    trim: true,
    maxlength: [500, '描述最多500个字符']
  },
  traits: {
    tone: {
      type: String,
      enum: ['formal', 'casual', 'humorous', 'professional', 'friendly'],
      default: 'casual'
    },
    style: {
      type: String,
      enum: ['concise', 'detailed', 'creative', 'analytical'],
      default: 'concise'
    },
    interests: [{
      type: String,
      trim: true
    }],
    expertise: [{
      type: String,
      trim: true
    }],
    personality: [{
      type: String,
      trim: true
    }],
    communicationStyle: [{
      type: String,
      trim: true
    }]
  },
  behavior: {
    maxLength: {
      type: Number,
      default: 280,
      min: [50, '最大长度不能少于50个字符'],
      max: [2000, '最大长度不能超过2000个字符']
    },
    useEmojis: {
      type: Boolean,
      default: true
    },
    useHashtags: {
      type: Boolean,
      default: true
    },
    includeCallToAction: {
      type: Boolean,
      default: false
    },
    adaptToPlatform: {
      type: Boolean,
      default: true
    }
  },
  contentRules: {
    avoidTopics: [{
      type: String,
      trim: true
    }],
    preferredTopics: [{
      type: String,
      trim: true
    }],
    language: {
      type: String,
      default: 'zh-CN',
      enum: ['zh-CN', 'en-US', 'ja-JP', 'ko-KR']
    },
    culturalContext: {
      type: String,
      default: 'chinese',
      enum: ['chinese', 'western', 'japanese', 'korean', 'global']
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  usageCount: {
    type: Number,
    default: 0
  },
  lastUsedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// 索引
AIPersonalitySchema.index({ user: 1, isActive: 1 });
AIPersonalitySchema.index({ user: 1, isDefault: 1 });
AIPersonalitySchema.index({ 'traits.tone': 1, 'traits.style': 1 });
AIPersonalitySchema.index({ usageCount: -1 });
AIPersonalitySchema.index({ lastUsedAt: -1 });

// 虚拟字段
AIPersonalitySchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// 中间件
AIPersonalitySchema.pre('save', function(next) {
  // 如果设置为默认人格，取消其他默认人格
  if (this.isDefault && this.isModified('isDefault')) {
    this.constructor.updateMany(
      { user: this.user, _id: { $ne: this._id } },
      { isDefault: false }
    ).exec();
  }
  next();
});

// 实例方法
AIPersonalitySchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.lastUsedAt = new Date();
  return this.save();
};

AIPersonalitySchema.methods.generatePrompt = function(topic: string, platform: string) {
  const prompt = `
你是一个AI数字智能体，具有以下人格特征：

名称: ${this.name}
描述: ${this.description}

人格特征:
- 语调: ${this.traits.tone}
- 风格: ${this.traits.style}
- 兴趣: ${this.traits.interests.join(', ')}
- 专业领域: ${this.traits.expertise.join(', ')}
- 个性特点: ${this.traits.personality.join(', ')}
- 沟通风格: ${this.traits.communicationStyle.join(', ')}

行为规则:
- 最大长度: ${this.behavior.maxLength}字符
- 使用表情符号: ${this.behavior.useEmojis ? '是' : '否'}
- 使用话题标签: ${this.behavior.useHashtags ? '是' : '否'}
- 包含行动号召: ${this.behavior.includeCallToAction ? '是' : '否'}
- 适应平台特色: ${this.behavior.adaptToPlatform ? '是' : '否'}

内容规则:
- 避免话题: ${this.contentRules.avoidTopics.join(', ')}
- 偏好话题: ${this.contentRules.preferredTopics.join(', ')}
- 语言: ${this.contentRules.language}
- 文化背景: ${this.contentRules.culturalContext}

请基于以上人格特征，为话题"${topic}"在"${platform}"平台上生成一段内容。
  `.trim();
  
  return prompt;
};

// 静态方法
AIPersonalitySchema.statics.findByUser = function(userId: string) {
  return this.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });
};

AIPersonalitySchema.statics.findActiveByUser = function(userId: string) {
  return this.find({ user: userId, isActive: true }).sort({ isDefault: -1, createdAt: -1 });
};

AIPersonalitySchema.statics.findDefaultByUser = function(userId: string) {
  return this.findOne({ user: userId, isDefault: true, isActive: true });
};

AIPersonalitySchema.statics.findMostUsed = function(userId: string, limit: number = 5) {
  return this.find({ user: userId, isActive: true })
    .sort({ usageCount: -1, lastUsedAt: -1 })
    .limit(limit);
};

export const AIPersonality = mongoose.model<IAIPersonality>('AIPersonality', AIPersonalitySchema);
