#!/bin/bash

# AI数字智能体社交媒体管理系统 - 快速启动脚本
# 一键启动开发环境

set -e

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

# 显示横幅
echo -e "${PURPLE}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    AI Social Agent                          ║"
echo "║              数字智能体社交媒体管理系统                        ║"
echo "║                   快速启动脚本                                ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# 检查是否在项目根目录
if [ ! -f "package.json" ] || [ ! -d "client" ] || [ ! -d "server" ]; then
    echo -e "${RED}错误: 请在项目根目录下运行此脚本${NC}"
    exit 1
fi

# 检查开发脚本是否存在
if [ ! -f "dev.sh" ]; then
    echo -e "${RED}错误: 未找到 dev.sh 脚本${NC}"
    exit 1
fi

echo -e "${BLUE}正在启动开发环境...${NC}"

# 执行开发脚本
./dev.sh start
