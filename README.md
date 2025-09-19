# AI数字智能体社交媒体管理系统

一个跨平台的AI数字智能体系统，能够自主管理多个社交媒体平台，理解并表达对世界的看法，作为用户与数字世界的智能桥梁。

## 🚀 核心特性

- **跨平台支持**: 基于Electron，支持Windows、macOS、Linux
- **多LLM集成**: 支持DeepSeek、OpenAI、Ollama、OpenRouter等主流AI模型
- **社交媒体管理**: 集成X(Twitter)、微博、小红书、Facebook、微信等平台
- **智能内容生成**: 基于用户设定的人格特征生成个性化内容
- **一键发布**: 支持内容一键发布到多个社交媒体平台
- **数据分析**: 提供发布效果分析和用户互动统计
- **内容审核**: 内置内容审核机制，确保发布内容合规

## 🏗️ 技术架构

### 前端
- **Electron**: 跨平台桌面应用框架
- **React**: 现代化UI开发
- **TypeScript**: 类型安全的JavaScript
- **Redux Toolkit**: 状态管理

### 后端
- **Node.js + Express**: 高性能服务器
- **MongoDB**: 灵活的文档数据库
- **JWT**: 无状态认证
- **微服务架构**: 按功能模块划分

### AI集成
- **统一接口层**: 支持多个LLM提供商
- **智能路由**: 根据内容类型选择最适合的模型
- **内容审核**: 多层审核机制

## 📦 安装与运行

### 环境要求
- Node.js >= 18.0.0
- npm >= 8.0.0
- MongoDB >= 5.0

### 安装依赖
```bash
npm run install:all
```

### 开发环境
```bash
npm run dev
```

### 构建生产版本
```bash
npm run build
```

## 🔧 配置

1. 复制环境变量模板：
```bash
cp config/.env.example config/.env
```

2. 配置API密钥和数据库连接信息

3. 启动MongoDB服务

## 📱 支持的平台

### 社交媒体平台
- X (Twitter)
- 微博
- 小红书
- Facebook
- 微信朋友圈
- 百度贴吧

### AI模型提供商
- DeepSeek
- OpenAI
- Ollama
- OpenRouter

## 🛡️ 安全与隐私

- 所有API密钥加密存储
- 严格遵守各平台API使用条款
- 用户数据隐私保护
- 内容审核机制

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request来帮助改进项目。

## 📞 支持

如有问题，请通过Issue或邮件联系。
# HRQS
