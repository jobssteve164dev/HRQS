import mongoose from 'mongoose';
import { logger } from '../utils/logger';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-social-agent';

export const connectDatabase = async (): Promise<void> => {
  try {
    const options = {
      maxPoolSize: 10, // 维护最多10个socket连接
      serverSelectionTimeoutMS: 5000, // 5秒内选择服务器
      socketTimeoutMS: 45000, // 45秒后关闭socket
      bufferMaxEntries: 0, // 禁用mongoose缓冲
      bufferCommands: false, // 禁用mongoose缓冲
    };

    await mongoose.connect(MONGODB_URI, options);
    
    logger.info('✅ MongoDB连接成功');
    
    // 监听连接事件
    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB连接错误:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB连接断开');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB重新连接成功');
    });

  } catch (error) {
    logger.error('MongoDB连接失败:', error);
    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB连接已关闭');
  } catch (error) {
    logger.error('关闭MongoDB连接时出错:', error);
    throw error;
  }
};
