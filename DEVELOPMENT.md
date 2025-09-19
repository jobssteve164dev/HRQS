# 开发环境指南

## 🚀 快速开始

### 一键启动
```bash
# 使用快速启动脚本
./start.sh

# 或使用完整开发脚本
./dev.sh start
```

### 环境要求
- Node.js 18+ 
- npm 8+
- MongoDB (可选，支持内存数据库模式)
- Git

## 📁 项目结构

```
HRQS/
├── client/                 # 前端应用 (Electron + React)
├── server/                 # 后端服务 (Node.js + Express)
├── shared/                 # 共享代码
├── ai-agents/              # AI智能体模块
├── social-apis/            # 社交媒体API
├── config/                 # 配置文件
├── docs/                   # 项目文档
├── logs/                   # 日志文件
├── data/                   # 数据文件
├── uploads/                # 上传文件
├── temp/                   # 临时文件
├── dev.sh                  # 开发环境启动脚本
├── dev.bat                 # Windows开发脚本
├── dev.local               # 本地开发配置
└── scripts/                # 开发工具脚本
```

## 🛠️ 开发脚本

### 主要脚本

#### `dev.sh` - 主开发脚本
```bash
./dev.sh start      # 启动开发环境
./dev.sh stop       # 停止开发环境
./dev.sh restart    # 重启开发环境
./dev.sh status     # 检查服务状态
./dev.sh clean      # 清理环境
./dev.sh help       # 显示帮助
```

#### `dev.bat` - Windows开发脚本
```bash
dev.bat start       # 启动开发环境
dev.bat stop        # 停止开发环境
dev.bat restart     # 重启开发环境
dev.bat status      # 检查服务状态
dev.bat clean       # 清理环境
dev.bat help        # 显示帮助
```

#### `scripts/dev-tools.sh` - 开发工具
```bash
./scripts/dev-tools.sh setup     # 初始化开发环境
./scripts/dev-tools.sh install   # 安装所有依赖
./scripts/dev-tools.sh clean     # 清理开发环境
./scripts/dev-tools.sh reset     # 重置开发环境
./scripts/dev-tools.sh start     # 启动所有服务
./scripts/dev-tools.sh stop      # 停止所有服务
./scripts/dev-tools.sh restart   # 重启所有服务
./scripts/dev-tools.sh status    # 检查服务状态
./scripts/dev-tools.sh lint      # 运行代码检查
./scripts/dev-tools.sh format    # 格式化代码
./scripts/dev-tools.sh test      # 运行测试
./scripts/dev-tools.sh build     # 构建项目
./scripts/dev-tools.sh logs      # 查看日志
./scripts/dev-tools.sh ports     # 检查端口占用
./scripts/dev-tools.sh deps      # 检查依赖版本
./scripts/dev-tools.sh health    # 健康检查
```

## ⚙️ 环境配置

### 环境变量
复制 `.env.example` 到 `.env` 并配置：

```bash
cp .env.example .env
```

主要配置项：
- `MONGODB_URI`: MongoDB连接字符串
- `JWT_SECRET`: JWT密钥
- `DEEPSEEK_API_KEY`: DeepSeek API密钥
- `OPENAI_API_KEY`: OpenAI API密钥
- 社交媒体API密钥

### 端口配置
- 前端: `3000`
- 后端: `5000`
- MongoDB: `27017`
- Redis: `6379` (可选)

## 🔧 开发流程

### 1. 初始化环境
```bash
# 克隆项目
git clone <repository-url>
cd HRQS

# 初始化开发环境
./scripts/dev-tools.sh setup

# 安装依赖
./scripts/dev-tools.sh install
```

### 2. 启动开发环境
```bash
# 快速启动
./start.sh

# 或分步启动
./dev.sh start
```

### 3. 开发调试
- 前端: http://localhost:3000
- 后端API: http://localhost:5000
- 健康检查: http://localhost:5000/health

### 4. 代码质量
```bash
# 代码检查
./scripts/dev-tools.sh lint

# 格式化代码
./scripts/dev-tools.sh format

# 运行测试
./scripts/dev-tools.sh test
```

### 5. 构建部署
```bash
# 构建项目
./scripts/dev-tools.sh build

# 检查构建结果
ls -la client/build/
ls -la server/dist/
```

## 📊 监控和调试

### 日志查看
```bash
# 实时查看日志
./scripts/dev-tools.sh logs --tail

# 查看特定日志
tail -f logs/server.log
tail -f logs/client.log
```

### 服务状态
```bash
# 检查服务状态
./dev.sh status

# 健康检查
./scripts/dev-tools.sh health

# 端口占用检查
./scripts/dev-tools.sh ports
```

### 性能监控
- 内存使用: 通过系统监控工具
- CPU使用: 通过系统监控工具
- 网络请求: 浏览器开发者工具
- 数据库查询: MongoDB日志

## 🐛 故障排除

### 常见问题

#### 1. 端口被占用
```bash
# 清理端口占用
./dev.sh clean

# 或手动清理
lsof -ti:3000 | xargs kill -9
lsof -ti:5000 | xargs kill -9
```

#### 2. 依赖安装失败
```bash
# 清理并重新安装
./scripts/dev-tools.sh clean --deep
./scripts/dev-tools.sh install
```

#### 3. MongoDB连接失败
```bash
# 检查MongoDB状态
./scripts/dev-tools.sh status

# 重启MongoDB
./scripts/dev-tools.sh stop
./scripts/dev-tools.sh start
```

#### 4. 环境变量问题
```bash
# 检查环境变量文件
cat .env

# 重新创建环境变量文件
cp .env.example .env
```

### 调试技巧

#### 1. 启用详细日志
```bash
# 设置环境变量
export DEBUG=true
export LOG_LEVEL=debug

# 启动服务
./dev.sh start
```

#### 2. 检查网络连接
```bash
# 测试API连接
curl http://localhost:5000/health

# 测试前端连接
curl http://localhost:3000
```

#### 3. 数据库调试
```bash
# 连接MongoDB
mongosh mongodb://localhost:27017/ai-social-agent-dev

# 查看数据库状态
show dbs
show collections
```

## 🔄 自动化流程

### 开发环境自动化
- 自动检测系统要求
- 自动安装依赖
- 自动清理端口占用
- 自动启动服务
- 自动监控日志

### 代码质量自动化
- 自动代码检查
- 自动格式化
- 自动测试运行
- 自动构建验证

### 部署自动化
- 自动环境检查
- 自动依赖安装
- 自动构建打包
- 自动服务启动

## 📚 开发规范

### 代码规范
- 使用TypeScript严格模式
- 遵循ESLint规则
- 使用Prettier格式化
- 编写单元测试

### 提交规范
- 使用语义化提交信息
- 提交前运行测试
- 提交前检查代码质量
- 使用分支管理

### 文档规范
- 更新README文档
- 编写API文档
- 记录变更日志
- 维护开发文档

## 🆘 获取帮助

### 内置帮助
```bash
# 查看脚本帮助
./dev.sh help
./scripts/dev-tools.sh help
```

### 日志分析
```bash
# 查看错误日志
grep -i error logs/*.log

# 查看警告日志
grep -i warning logs/*.log
```

### 社区支持
- 查看项目文档
- 提交Issue
- 参与讨论
- 贡献代码

---

**注意**: 开发环境配置可能会根据项目需求进行调整，请定期查看此文档的更新。
