#!/bin/bash

# AI数字智能体社交媒体管理系统 - 开发工具脚本
# 提供各种开发环境管理功能

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# 项目配置
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$PROJECT_ROOT/logs"

# 日志函数
log() { echo -e "${GREEN}[$(date '+%H:%M:%S')]${NC} $1"; }
warn() { echo -e "${YELLOW}[$(date '+%H:%M:%S')] WARNING:${NC} $1"; }
error() { echo -e "${RED}[$(date '+%H:%M:%S')] ERROR:${NC} $1"; }
info() { echo -e "${BLUE}[$(date '+%H:%M:%S')] INFO:${NC} $1"; }

# 显示帮助信息
show_help() {
    echo -e "${CYAN}AI Social Agent 开发工具${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}用法: $0 [命令] [选项]${NC}"
    echo ""
    echo -e "${BLUE}环境管理命令:${NC}"
    echo -e "  setup     - 初始化开发环境"
    echo -e "  install   - 安装所有依赖"
    echo -e "  clean     - 清理开发环境"
    echo -e "  reset     - 重置开发环境"
    echo ""
    echo -e "${BLUE}服务管理命令:${NC}"
    echo -e "  start     - 启动所有服务"
    echo -e "  stop      - 停止所有服务"
    echo -e "  restart   - 重启所有服务"
    echo -e "  status    - 检查服务状态"
    echo ""
    echo -e "${BLUE}代码质量命令:${NC}"
    echo -e "  lint      - 运行代码检查"
    echo -e "  format    - 格式化代码"
    echo -e "  test      - 运行测试"
    echo -e "  build     - 构建项目"
    echo ""
    echo -e "${BLUE}数据库命令:${NC}"
    echo -e "  db:start  - 启动数据库"
    echo -e "  db:stop   - 停止数据库"
    echo -e "  db:reset  - 重置数据库"
    echo -e "  db:seed   - 填充测试数据"
    echo ""
    echo -e "${BLUE}工具命令:${NC}"
    echo -e "  logs      - 查看日志"
    echo -e "  ports     - 检查端口占用"
    echo -e "  deps      - 检查依赖版本"
    echo -e "  health    - 健康检查"
    echo ""
    echo -e "${BLUE}示例:${NC}"
    echo -e "  $0 setup          # 初始化开发环境"
    echo -e "  $0 start          # 启动所有服务"
    echo -e "  $0 logs --tail    # 实时查看日志"
    echo -e "  $0 test --watch   # 监视模式运行测试"
}

# 初始化开发环境
setup_environment() {
    log "初始化开发环境..."
    
    # 创建必要的目录
    mkdir -p "$PROJECT_ROOT/logs"
    mkdir -p "$PROJECT_ROOT/data/mongodb"
    mkdir -p "$PROJECT_ROOT/uploads"
    mkdir -p "$PROJECT_ROOT/temp"
    mkdir -p "$PROJECT_ROOT/backups"
    
    # 检查环境变量文件
    if [ ! -f "$PROJECT_ROOT/.env" ]; then
        if [ -f "$PROJECT_ROOT/.env.example" ]; then
            cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
            warn "已创建 .env 文件，请配置您的API密钥"
        else
            error ".env.example 文件不存在"
            exit 1
        fi
    fi
    
    # 设置文件权限
    chmod +x "$PROJECT_ROOT/dev.sh"
    chmod +x "$PROJECT_ROOT/scripts/dev-tools.sh"
    
    info "开发环境初始化完成 ✓"
}

# 安装依赖
install_dependencies() {
    log "安装项目依赖..."
    
    # 安装根目录依赖
    cd "$PROJECT_ROOT"
    npm install
    
    # 安装客户端依赖
    cd "$PROJECT_ROOT/client"
    npm install
    
    # 安装服务端依赖
    cd "$PROJECT_ROOT/server"
    npm install
    
    cd "$PROJECT_ROOT"
    info "依赖安装完成 ✓"
}

# 清理环境
clean_environment() {
    log "清理开发环境..."
    
    # 停止所有服务
    pkill -f "node.*dev" 2>/dev/null || true
    pkill -f "mongod" 2>/dev/null || true
    
    # 清理端口
    for port in 3000 5000 27017; do
        if lsof -ti:$port > /dev/null 2>&1; then
            lsof -ti:$port | xargs kill -9 2>/dev/null || true
        fi
    done
    
    # 清理临时文件
    rm -rf "$PROJECT_ROOT/temp/*"
    rm -rf "$PROJECT_ROOT/logs/*.log"
    
    # 清理node_modules (可选)
    if [ "$1" = "--deep" ]; then
        warn "深度清理：删除所有 node_modules"
        rm -rf "$PROJECT_ROOT/node_modules"
        rm -rf "$PROJECT_ROOT/client/node_modules"
        rm -rf "$PROJECT_ROOT/server/node_modules"
    fi
    
    info "环境清理完成 ✓"
}

# 重置环境
reset_environment() {
    log "重置开发环境..."
    clean_environment --deep
    install_dependencies
    info "环境重置完成 ✓"
}

# 启动服务
start_services() {
    log "启动开发服务..."
    
    # 启动MongoDB
    if ! lsof -ti:27017 > /dev/null 2>&1; then
        info "启动MongoDB..."
        mongod --dbpath "$PROJECT_ROOT/data/mongodb" --port 27017 --logpath "$LOG_DIR/mongodb.log" --fork 2>/dev/null || {
            error "MongoDB启动失败"
            exit 1
        }
    fi
    
    # 启动后端服务
    if ! lsof -ti:5000 > /dev/null 2>&1; then
        info "启动后端服务..."
        cd "$PROJECT_ROOT/server"
        npm run dev > "$LOG_DIR/server.log" 2>&1 &
        cd "$PROJECT_ROOT"
    fi
    
    # 启动前端服务
    if ! lsof -ti:3000 > /dev/null 2>&1; then
        info "启动前端服务..."
        cd "$PROJECT_ROOT/client"
        npm run dev > "$LOG_DIR/client.log" 2>&1 &
        cd "$PROJECT_ROOT"
    fi
    
    # 等待服务启动
    sleep 5
    
    info "服务启动完成 ✓"
}

# 停止服务
stop_services() {
    log "停止开发服务..."
    
    # 停止Node.js进程
    pkill -f "node.*dev" 2>/dev/null || true
    
    # 停止MongoDB
    pkill -f "mongod" 2>/dev/null || true
    
    # 清理端口
    for port in 3000 5000 27017; do
        if lsof -ti:$port > /dev/null 2>&1; then
            lsof -ti:$port | xargs kill -9 2>/dev/null || true
        fi
    done
    
    info "服务停止完成 ✓"
}

# 检查服务状态
check_status() {
    log "检查服务状态..."
    
    # 检查前端服务
    if curl -s http://localhost:3000 > /dev/null 2>&1; then
        echo -e "${GREEN}前端服务: 运行中 ✓${NC}"
    else
        echo -e "${RED}前端服务: 未运行 ✗${NC}"
    fi
    
    # 检查后端服务
    if curl -s http://localhost:5000/health > /dev/null 2>&1; then
        echo -e "${GREEN}后端服务: 运行中 ✓${NC}"
    else
        echo -e "${RED}后端服务: 未运行 ✗${NC}"
    fi
    
    # 检查MongoDB
    if lsof -ti:27017 > /dev/null 2>&1; then
        echo -e "${GREEN}MongoDB: 运行中 ✓${NC}"
    else
        echo -e "${RED}MongoDB: 未运行 ✗${NC}"
    fi
}

# 运行代码检查
run_lint() {
    log "运行代码检查..."
    
    # 检查客户端代码
    cd "$PROJECT_ROOT/client"
    npm run lint
    
    # 检查服务端代码
    cd "$PROJECT_ROOT/server"
    npm run lint
    
    cd "$PROJECT_ROOT"
    info "代码检查完成 ✓"
}

# 格式化代码
format_code() {
    log "格式化代码..."
    
    # 格式化客户端代码
    cd "$PROJECT_ROOT/client"
    npm run format 2>/dev/null || true
    
    # 格式化服务端代码
    cd "$PROJECT_ROOT/server"
    npm run format 2>/dev/null || true
    
    cd "$PROJECT_ROOT"
    info "代码格式化完成 ✓"
}

# 运行测试
run_tests() {
    log "运行测试..."
    
    # 运行客户端测试
    cd "$PROJECT_ROOT/client"
    npm test
    
    # 运行服务端测试
    cd "$PROJECT_ROOT/server"
    npm test
    
    cd "$PROJECT_ROOT"
    info "测试完成 ✓"
}

# 构建项目
build_project() {
    log "构建项目..."
    
    # 构建客户端
    cd "$PROJECT_ROOT/client"
    npm run build
    
    # 构建服务端
    cd "$PROJECT_ROOT/server"
    npm run build
    
    cd "$PROJECT_ROOT"
    info "项目构建完成 ✓"
}

# 查看日志
view_logs() {
    if [ "$1" = "--tail" ]; then
        log "实时查看日志..."
        tail -f "$LOG_DIR/server.log" "$LOG_DIR/client.log" 2>/dev/null
    else
        log "查看日志文件..."
        echo -e "${BLUE}=== 服务端日志 ===${NC}"
        cat "$LOG_DIR/server.log" 2>/dev/null || echo "服务端日志文件不存在"
        echo -e "\n${BLUE}=== 客户端日志 ===${NC}"
        cat "$LOG_DIR/client.log" 2>/dev/null || echo "客户端日志文件不存在"
    fi
}

# 检查端口占用
check_ports() {
    log "检查端口占用..."
    
    for port in 3000 5000 27017 6379; do
        if lsof -ti:$port > /dev/null 2>&1; then
            echo -e "${YELLOW}端口 $port: 被占用${NC}"
            lsof -ti:$port | xargs ps -p 2>/dev/null || true
        else
            echo -e "${GREEN}端口 $port: 空闲${NC}"
        fi
    done
}

# 检查依赖版本
check_dependencies() {
    log "检查依赖版本..."
    
    echo -e "${BLUE}=== Node.js 版本 ===${NC}"
    node --version
    
    echo -e "\n${BLUE}=== npm 版本 ===${NC}"
    npm --version
    
    echo -e "\n${BLUE}=== 项目依赖 ===${NC}"
    cd "$PROJECT_ROOT"
    npm list --depth=0 2>/dev/null || true
}

# 健康检查
health_check() {
    log "执行健康检查..."
    
    # 检查服务状态
    check_status
    
    # 检查端口
    check_ports
    
    # 检查磁盘空间
    echo -e "\n${BLUE}=== 磁盘空间 ===${NC}"
    df -h "$PROJECT_ROOT"
    
    # 检查内存使用
    echo -e "\n${BLUE}=== 内存使用 ===${NC}"
    free -h 2>/dev/null || vm_stat 2>/dev/null || echo "无法获取内存信息"
}

# 主函数
main() {
    case "${1:-help}" in
        "setup")
            setup_environment
            ;;
        "install")
            install_dependencies
            ;;
        "clean")
            clean_environment "$2"
            ;;
        "reset")
            reset_environment
            ;;
        "start")
            start_services
            ;;
        "stop")
            stop_services
            ;;
        "restart")
            stop_services
            sleep 2
            start_services
            ;;
        "status")
            check_status
            ;;
        "lint")
            run_lint
            ;;
        "format")
            format_code
            ;;
        "test")
            run_tests
            ;;
        "build")
            build_project
            ;;
        "logs")
            view_logs "$2"
            ;;
        "ports")
            check_ports
            ;;
        "deps")
            check_dependencies
            ;;
        "health")
            health_check
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            error "未知命令: $1"
            show_help
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@"
