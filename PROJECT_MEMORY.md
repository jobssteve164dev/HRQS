# 项目长期记忆 (PROJECT_MEMORY.md)

*最后更新: 2025-09-19 20:31:51*

---

## 1. 项目概述 (Project Overview)

### a. 核心目标 (High-Level Goal)
构建一个跨平台的AI数字智能体系统，能够自主管理多个社交媒体平台，理解并表达对世界的看法，作为用户与数字世界的智能桥梁。

### b. 技术栈 (Tech Stack)
*   **前端**: React + TypeScript + Electron (跨平台桌面应用)
*   **后端**: Node.js + Express + TypeScript
*   **数据库**: MongoDB (存储用户配置、AI人格、历史记录)
*   **AI集成**: 支持 DeepSeek、OpenAI、Ollama、OpenRouter 等LLM API
*   **社交媒体API**: X(Twitter)、Facebook、微信、微博、小红书、百度贴吧
*   **部署环境**: 本地运行 + 云端备份

---

## 2. 核心架构决策 (Key Architectural Decisions)

*   **[2025-09-19]**: 选择Electron作为跨平台解决方案。**原因**: 需要访问本地文件系统和系统级API，同时保持跨平台兼容性。
*   **[2025-09-19]**: 采用微服务架构设计后端。**原因**: 不同社交媒体API的认证和调用逻辑差异较大，需要独立管理。
*   **[2025-09-19]**: 使用MongoDB存储非结构化数据。**原因**: AI人格特征、社交媒体内容等数据格式灵活多变。

---

## 3. 模块职责表 (Codebase Map)

*   `client/`: Electron主进程和渲染进程代码
*   `server/`: Node.js后端服务
*   `shared/`: 前后端共享的类型定义和工具函数
*   `ai-agents/`: AI智能体核心逻辑
*   `social-apis/`: 各社交媒体平台API封装
*   `config/`: 配置文件和环境变量
*   `docs/`: 项目文档

---

## 4. 标准工作流与命令 (Standard Workflows & Commands)

*   **启动开发环境**: `npm run dev`
*   **构建生产版本**: `npm run build`
*   **运行测试**: `npm test`
*   **代码风格检查**: `npm run lint`
*   **启动后端服务**: `npm run server:dev`

---

## 5. 用户特定偏好与规范 (User-Specific Conventions)

*   **代码风格**: 使用TypeScript严格模式，遵循ESLint + Prettier配置
*   **组件设计**: 优先使用函数式组件和React Hooks
*   **API设计**: RESTful API + GraphQL (复杂查询)
*   **安全原则**: 所有API密钥和敏感信息必须加密存储

---

## 6. 重要提醒 (Critical Reminders)

*   **API密钥安全**: 所有社交媒体API密钥必须使用环境变量存储，严禁硬编码
*   **用户隐私**: 严格遵守各平台API使用条款，保护用户数据隐私
*   **AI伦理**: 确保AI生成内容符合各平台社区准则，避免有害内容
*   **跨平台兼容**: 确保在Windows、macOS、Linux上都能正常运行
*   **实时性要求**: 社交媒体内容需要实时或准实时处理，考虑使用WebSocket或轮询机制

---

## 7. 项目特色功能 (Key Features)

*   **多LLM支持**: 可配置使用不同的AI模型，支持本地和云端部署
*   **智能内容生成**: 基于用户人格特征和当前热点生成个性化内容
*   **跨平台发布**: 一键发布到多个社交媒体平台
*   **内容审核**: 内置内容审核机制，确保发布内容合规
*   **数据分析**: 提供发布效果分析和用户互动统计
*   **人格定制**: 用户可自定义AI智能体的人格特征和行为模式
