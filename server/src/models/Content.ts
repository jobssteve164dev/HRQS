import mongoose, { Document, Schema } from 'mongoose';

export interface IContent extends Document {
  title: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'link';
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  platforms: string[];
  scheduledTime?: Date;
  publishedAt?: Date;
  author: mongoose.Types.ObjectId;
  aiPersonality?: mongoose.Types.ObjectId;
  tags: string[];
  metadata: {
    wordCount: number;
    characterCount: number;
    readingTime: number;
    language: string;
  };
  metrics: {
    views: number;
    likes: number;
    shares: number;
    comments: number;
    engagement: number;
  };
  platformMetrics: {
    platform: string;
    postId?: string;
    url?: string;
    publishedAt?: Date;
    metrics: {
      views: number;
      likes: number;
      shares: number;
      comments: number;
    };
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const ContentSchema: Schema = new Schema({
  title: {
    type: String,
    required: [true, '内容标题是必需的'],
    trim: true,
    maxlength: [200, '标题最多200个字符']
  },
  content: {
    type: String,
    required: [true, '内容正文是必需的'],
    trim: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'link'],
    default: 'text'
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'failed'],
    default: 'draft'
  },
  platforms: [{
    type: String,
    enum: ['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']
  }],
  scheduledTime: {
    type: Date,
    default: null
  },
  publishedAt: {
    type: Date,
    default: null
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  aiPersonality: {
    type: Schema.Types.ObjectId,
    ref: 'AIPersonality',
    default: null
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    wordCount: {
      type: Number,
      default: 0
    },
    characterCount: {
      type: Number,
      default: 0
    },
    readingTime: {
      type: Number,
      default: 0
    },
    language: {
      type: String,
      default: 'zh-CN'
    }
  },
  metrics: {
    views: {
      type: Number,
      default: 0
    },
    likes: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    },
    comments: {
      type: Number,
      default: 0
    },
    engagement: {
      type: Number,
      default: 0
    }
  },
  platformMetrics: [{
    platform: {
      type: String,
      required: true
    },
    postId: {
      type: String,
      default: null
    },
    url: {
      type: String,
      default: null
    },
    publishedAt: {
      type: Date,
      default: null
    },
    metrics: {
      views: {
        type: Number,
        default: 0
      },
      likes: {
        type: Number,
        default: 0
      },
      shares: {
        type: Number,
        default: 0
      },
      comments: {
        type: Number,
        default: 0
      }
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// 索引
ContentSchema.index({ author: 1, createdAt: -1 });
ContentSchema.index({ status: 1 });
ContentSchema.index({ platforms: 1 });
ContentSchema.index({ scheduledTime: 1 });
ContentSchema.index({ tags: 1 });
ContentSchema.index({ 'metadata.language': 1 });

// 虚拟字段
ContentSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// 中间件
ContentSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // 计算字数统计
    this.metadata.characterCount = this.content.length;
    this.metadata.wordCount = this.content.split(/\s+/).length;
    this.metadata.readingTime = Math.ceil(this.metadata.wordCount / 200); // 假设每分钟200字
  }
  next();
});

// 静态方法
ContentSchema.statics.findByAuthor = function(authorId: string) {
  return this.find({ author: authorId }).sort({ createdAt: -1 });
};

ContentSchema.statics.findByStatus = function(status: string) {
  return this.find({ status }).sort({ createdAt: -1 });
};

ContentSchema.statics.findScheduled = function() {
  return this.find({ 
    status: 'scheduled', 
    scheduledTime: { $lte: new Date() } 
  });
};

export const Content = mongoose.model<IContent>('Content', ContentSchema);
