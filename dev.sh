#!/bin/bash

# AI数字智能体社交媒体管理系统 - 开发环境启动脚本
# 功能: 自动检测依赖、清理端口、启动开发环境、自动清理进程

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 项目配置
PROJECT_NAME="AI Social Agent"
CLIENT_PORT=3000
SERVER_PORT=5000
MONGODB_PORT=27017
REDIS_PORT=6379

# 日志文件
LOG_DIR="./logs"
DEV_LOG="$LOG_DIR/dev.log"
PID_FILE="$LOG_DIR/dev.pid"

# 创建日志目录
mkdir -p "$LOG_DIR"

# 日志函数
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$DEV_LOG"
}

warn() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING:${NC} $1" | tee -a "$DEV_LOG"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR:${NC} $1" | tee -a "$DEV_LOG"
}

info() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')] INFO:${NC} $1" | tee -a "$DEV_LOG"
}

# 显示横幅
show_banner() {
    echo -e "${PURPLE}"
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                    AI Social Agent                          ║"
    echo "║              数字智能体社交媒体管理系统                        ║"
    echo "║                   开发环境启动脚本                            ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# 检查系统要求
check_system_requirements() {
    log "检查系统要求..."
    
    # 检查操作系统
    if [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macOS"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="Linux"
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
        OS="Windows"
    else
        error "不支持的操作系统: $OSTYPE"
        exit 1
    fi
    
    info "检测到操作系统: $OS"
    
    # 检查Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js 未安装，请先安装 Node.js 18+ 版本"
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2)
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1)
    
    if [ "$NODE_MAJOR" -lt 18 ]; then
        error "Node.js 版本过低 ($NODE_VERSION)，需要 18+ 版本"
        exit 1
    fi
    
    info "Node.js 版本: $NODE_VERSION ✓"
    
    # 检查npm
    if ! command -v npm &> /dev/null; then
        error "npm 未安装"
        exit 1
    fi
    
    NPM_VERSION=$(npm --version)
    info "npm 版本: $NPM_VERSION ✓"
    
    # 检查MongoDB
    if ! command -v mongod &> /dev/null; then
        warn "MongoDB 未安装，将使用内存数据库模式"
        USE_MEMORY_DB=true
    else
        MONGODB_VERSION=$(mongod --version | head -n1 | cut -d' ' -f3)
        info "MongoDB 版本: $MONGODB_VERSION ✓"
        USE_MEMORY_DB=false
    fi
    
    # 检查Git
    if ! command -v git &> /dev/null; then
        warn "Git 未安装，某些功能可能不可用"
    else
        GIT_VERSION=$(git --version | cut -d' ' -f3)
        info "Git 版本: $GIT_VERSION ✓"
    fi
}

# 检查并安装依赖
check_and_install_dependencies() {
    log "检查项目依赖..."
    
    # 检查根目录依赖
    if [ ! -d "node_modules" ]; then
        info "安装根目录依赖..."
        npm install
    else
        info "根目录依赖已安装 ✓"
    fi
    
    # 检查客户端依赖
    if [ ! -d "client/node_modules" ]; then
        info "安装客户端依赖..."
        cd client && npm install && cd ..
    else
        info "客户端依赖已安装 ✓"
    fi
    
    # 检查服务端依赖
    if [ ! -d "server/node_modules" ]; then
        info "安装服务端依赖..."
        cd server && npm install && cd ..
    else
        info "服务端依赖已安装 ✓"
    fi
    
    # 检查环境变量文件
    if [ ! -f ".env" ]; then
        if [ -f ".env.example" ]; then
            info "创建环境变量文件..."
            cp .env.example .env
            warn "请编辑 .env 文件配置您的API密钥"
        else
            warn "未找到 .env.example 文件"
        fi
    else
        info "环境变量文件已存在 ✓"
    fi
}

# 清理端口占用
cleanup_ports() {
    log "检查并清理端口占用..."
    
    # 清理客户端端口
    if lsof -ti:$CLIENT_PORT > /dev/null 2>&1; then
        info "清理端口 $CLIENT_PORT 的占用进程..."
        lsof -ti:$CLIENT_PORT | xargs kill -9 2>/dev/null || true
        sleep 2
    fi
    
    # 清理服务端端口
    if lsof -ti:$SERVER_PORT > /dev/null 2>&1; then
        info "清理端口 $SERVER_PORT 的占用进程..."
        lsof -ti:$SERVER_PORT | xargs kill -9 2>/dev/null || true
        sleep 2
    fi
    
    # 清理MongoDB端口
    if lsof -ti:$MONGODB_PORT > /dev/null 2>&1; then
        info "清理端口 $MONGODB_PORT 的占用进程..."
        lsof -ti:$MONGODB_PORT | xargs kill -9 2>/dev/null || true
        sleep 2
    fi
    
    info "端口清理完成 ✓"
}

# 启动MongoDB
start_mongodb() {
    if [ "$USE_MEMORY_DB" = true ]; then
        warn "使用内存数据库模式，数据不会持久化"
        return 0
    fi
    
    log "启动MongoDB..."
    
    # 检查MongoDB是否已在运行
    if lsof -ti:$MONGODB_PORT > /dev/null 2>&1; then
        info "MongoDB 已在运行 ✓"
        return 0
    fi
    
    # 创建MongoDB数据目录
    mkdir -p ./data/mongodb
    
    # 启动MongoDB
    mongod --dbpath ./data/mongodb --port $MONGODB_PORT --logpath "$LOG_DIR/mongodb.log" --fork 2>/dev/null || {
        error "MongoDB 启动失败"
        return 1
    }
    
    info "MongoDB 启动成功 ✓"
}

# 启动开发服务器
start_dev_servers() {
    log "启动开发服务器..."
    
    # 启动后端服务器
    info "启动后端服务器 (端口: $SERVER_PORT)..."
    cd server
    npm run dev > "../$LOG_DIR/server.log" 2>&1 &
    SERVER_PID=$!
    cd ..
    
    # 等待后端启动
    sleep 5
    
    # 检查后端是否启动成功
    if ! curl -s http://localhost:$SERVER_PORT/health > /dev/null; then
        error "后端服务器启动失败"
        return 1
    fi
    
    info "后端服务器启动成功 ✓"
    
    # 启动前端服务器
    info "启动前端服务器 (端口: $CLIENT_PORT)..."
    cd client
    npm run dev > "../$LOG_DIR/client.log" 2>&1 &
    CLIENT_PID=$!
    cd ..
    
    # 等待前端启动
    sleep 10
    
    # 检查前端是否启动成功
    if ! curl -s http://localhost:$CLIENT_PORT > /dev/null; then
        error "前端服务器启动失败"
        return 1
    fi
    
    info "前端服务器启动成功 ✓"
    
    # 保存进程ID
    echo "$SERVER_PID $CLIENT_PID" > "$PID_FILE"
    
    return 0
}

# 清理函数
cleanup() {
    log "清理开发环境..."
    
    # 读取进程ID
    if [ -f "$PID_FILE" ]; then
        PIDS=$(cat "$PID_FILE")
        for PID in $PIDS; do
            if kill -0 $PID 2>/dev/null; then
                info "终止进程 $PID"
                kill -TERM $PID 2>/dev/null || true
            fi
        done
        rm -f "$PID_FILE"
    fi
    
    # 清理端口
    cleanup_ports
    
    # 停止MongoDB (如果不是系统服务)
    if [ "$USE_MEMORY_DB" = false ] && [ -f "$LOG_DIR/mongodb.log" ]; then
        info "停止MongoDB..."
        pkill -f "mongod.*$MONGODB_PORT" 2>/dev/null || true
    fi
    
    info "开发环境清理完成"
}

# 信号处理
trap cleanup EXIT INT TERM

# 显示状态
show_status() {
    echo -e "\n${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}🚀 开发环境启动成功！${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}前端应用:${NC} http://localhost:$CLIENT_PORT"
    echo -e "${BLUE}后端API:${NC}  http://localhost:$SERVER_PORT"
    echo -e "${BLUE}健康检查:${NC} http://localhost:$SERVER_PORT/health"
    echo -e "${BLUE}日志目录:${NC} $LOG_DIR"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}按 Ctrl+C 退出开发环境${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}\n"
}

# 监控日志
monitor_logs() {
    info "开始监控日志..."
    
    # 使用tail监控日志文件
    tail -f "$LOG_DIR/server.log" "$LOG_DIR/client.log" 2>/dev/null &
    TAIL_PID=$!
    
    # 等待用户中断
    wait $TAIL_PID
}

# 主函数
main() {
    show_banner
    
    # 检查参数
    case "${1:-start}" in
        "start")
            check_system_requirements
            check_and_install_dependencies
            cleanup_ports
            start_mongodb
            start_dev_servers
            show_status
            monitor_logs
            ;;
        "stop")
            cleanup
            ;;
        "restart")
            cleanup
            sleep 2
            main start
            ;;
        "status")
            echo -e "${BLUE}检查服务状态...${NC}"
            if curl -s http://localhost:$SERVER_PORT/health > /dev/null; then
                echo -e "${GREEN}后端服务: 运行中 ✓${NC}"
            else
                echo -e "${RED}后端服务: 未运行 ✗${NC}"
            fi
            
            if curl -s http://localhost:$CLIENT_PORT > /dev/null; then
                echo -e "${GREEN}前端服务: 运行中 ✓${NC}"
            else
                echo -e "${RED}前端服务: 未运行 ✗${NC}"
            fi
            ;;
        "clean")
            cleanup
            ;;
        "help"|"-h"|"--help")
            echo -e "${BLUE}用法: $0 [命令]${NC}"
            echo -e "${YELLOW}命令:${NC}"
            echo -e "  start    - 启动开发环境 (默认)"
            echo -e "  stop     - 停止开发环境"
            echo -e "  restart  - 重启开发环境"
            echo -e "  status   - 检查服务状态"
            echo -e "  clean    - 清理环境"
            echo -e "  help     - 显示帮助信息"
            ;;
        *)
            error "未知命令: $1"
            echo -e "使用 '$0 help' 查看可用命令"
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@"
