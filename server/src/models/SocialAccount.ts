import mongoose, { Document, Schema } from 'mongoose';

export interface ISocialAccount extends Document {
  platform: 'twitter' | 'weibo' | 'xiaohongshu' | 'facebook' | 'wechat' | 'tieba';
  username: string;
  displayName: string;
  avatar?: string;
  isConnected: boolean;
  isActive: boolean;
  user: mongoose.Types.ObjectId;
  credentials: {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: Date;
    scope?: string[];
  };
  profile: {
    followers: number;
    following: number;
    posts: number;
    verified: boolean;
    bio?: string;
    location?: string;
    website?: string;
  };
  lastSyncAt?: Date;
  syncStatus: 'idle' | 'syncing' | 'error';
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SocialAccountSchema: Schema = new Schema({
  platform: {
    type: String,
    required: [true, '社交平台是必需的'],
    enum: ['twitter', 'weibo', 'xiaohongshu', 'facebook', 'wechat', 'tieba']
  },
  username: {
    type: String,
    required: [true, '用户名是必需的'],
    trim: true
  },
  displayName: {
    type: String,
    required: [true, '显示名称是必需的'],
    trim: true
  },
  avatar: {
    type: String,
    default: null
  },
  isConnected: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  credentials: {
    accessToken: {
      type: String,
      default: null,
      select: false // 默认查询时不返回敏感信息
    },
    refreshToken: {
      type: String,
      default: null,
      select: false
    },
    expiresAt: {
      type: Date,
      default: null
    },
    scope: [{
      type: String
    }]
  },
  profile: {
    followers: {
      type: Number,
      default: 0
    },
    following: {
      type: Number,
      default: 0
    },
    posts: {
      type: Number,
      default: 0
    },
    verified: {
      type: Boolean,
      default: false
    },
    bio: {
      type: String,
      default: null
    },
    location: {
      type: String,
      default: null
    },
    website: {
      type: String,
      default: null
    }
  },
  lastSyncAt: {
    type: Date,
    default: null
  },
  syncStatus: {
    type: String,
    enum: ['idle', 'syncing', 'error'],
    default: 'idle'
  },
  errorMessage: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// 复合索引
SocialAccountSchema.index({ user: 1, platform: 1 }, { unique: true });
SocialAccountSchema.index({ user: 1, isActive: 1 });
SocialAccountSchema.index({ platform: 1, isConnected: 1 });
SocialAccountSchema.index({ lastSyncAt: -1 });

// 虚拟字段
SocialAccountSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// 中间件
SocialAccountSchema.pre('save', function(next) {
  // 如果连接状态改变，更新同步状态
  if (this.isModified('isConnected')) {
    if (this.isConnected) {
      this.syncStatus = 'idle';
      this.errorMessage = null;
    } else {
      this.syncStatus = 'idle';
      this.errorMessage = '账户已断开连接';
    }
  }
  next();
});

// 实例方法
SocialAccountSchema.methods.updateProfile = function(profileData: any) {
  this.profile = { ...this.profile, ...profileData };
  this.lastSyncAt = new Date();
  this.syncStatus = 'idle';
  return this.save();
};

SocialAccountSchema.methods.setSyncError = function(errorMessage: string) {
  this.syncStatus = 'error';
  this.errorMessage = errorMessage;
  return this.save();
};

SocialAccountSchema.methods.startSync = function() {
  this.syncStatus = 'syncing';
  this.errorMessage = null;
  return this.save();
};

// 静态方法
SocialAccountSchema.statics.findByUser = function(userId: string) {
  return this.find({ user: userId }).sort({ platform: 1 });
};

SocialAccountSchema.statics.findActiveByUser = function(userId: string) {
  return this.find({ user: userId, isActive: true, isConnected: true });
};

SocialAccountSchema.statics.findByPlatform = function(platform: string) {
  return this.find({ platform, isActive: true, isConnected: true });
};

SocialAccountSchema.statics.findNeedingSync = function() {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  return this.find({
    isActive: true,
    isConnected: true,
    $or: [
      { lastSyncAt: { $exists: false } },
      { lastSyncAt: { $lt: oneHourAgo } }
    ]
  });
};

export const SocialAccount = mongoose.model<ISocialAccount>('SocialAccount', SocialAccountSchema);
