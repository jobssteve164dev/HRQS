@echo off
REM AI数字智能体社交媒体管理系统 - Windows开发环境启动脚本
REM 功能: 自动检测依赖、清理端口、启动开发环境、自动清理进程

setlocal enabledelayedexpansion

REM 项目配置
set PROJECT_NAME=AI Social Agent
set CLIENT_PORT=3000
set SERVER_PORT=5000
set MONGODB_PORT=27017
set REDIS_PORT=6379

REM 日志文件
set LOG_DIR=.\logs
set DEV_LOG=%LOG_DIR%\dev.log
set PID_FILE=%LOG_DIR%\dev.pid

REM 创建日志目录
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

REM 显示横幅
echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                    AI Social Agent                          ║
echo ║              数字智能体社交媒体管理系统                        ║
echo ║                   开发环境启动脚本                            ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

REM 检查参数
if "%1"=="start" goto start
if "%1"=="stop" goto stop
if "%1"=="restart" goto restart
if "%1"=="status" goto status
if "%1"=="clean" goto clean
if "%1"=="help" goto help
if "%1"=="" goto start
goto help

:start
echo [%date% %time%] 启动开发环境...
call :check_requirements
call :install_dependencies
call :cleanup_ports
call :start_mongodb
call :start_servers
call :show_status
goto monitor

:stop
echo [%date% %time%] 停止开发环境...
call :cleanup
goto end

:restart
call :cleanup
timeout /t 2 /nobreak >nul
goto start

:status
echo [%date% %time%] 检查服务状态...
call :check_status
goto end

:clean
echo [%date% %time%] 清理环境...
call :cleanup
goto end

:help
echo 用法: %0 [命令]
echo 命令:
echo   start    - 启动开发环境 (默认)
echo   stop     - 停止开发环境
echo   restart  - 重启开发环境
echo   status   - 检查服务状态
echo   clean    - 清理环境
echo   help     - 显示帮助信息
goto end

:check_requirements
echo [%date% %time%] 检查系统要求...

REM 检查Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js 未安装，请先安装 Node.js 18+ 版本
    exit /b 1
)

REM 检查npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm 未安装
    exit /b 1
)

REM 检查MongoDB
mongod --version >nul 2>&1
if errorlevel 1 (
    echo [WARNING] MongoDB 未安装，将使用内存数据库模式
    set USE_MEMORY_DB=true
) else (
    set USE_MEMORY_DB=false
)

echo [INFO] 系统要求检查完成 ✓
goto :eof

:install_dependencies
echo [%date% %time%] 检查项目依赖...

REM 检查根目录依赖
if not exist "node_modules" (
    echo [INFO] 安装根目录依赖...
    npm install
)

REM 检查客户端依赖
if not exist "client\node_modules" (
    echo [INFO] 安装客户端依赖...
    cd client
    npm install
    cd ..
)

REM 检查服务端依赖
if not exist "server\node_modules" (
    echo [INFO] 安装服务端依赖...
    cd server
    npm install
    cd ..
)

REM 检查环境变量文件
if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] 创建环境变量文件...
        copy .env.example .env
        echo [WARNING] 请编辑 .env 文件配置您的API密钥
    )
)

echo [INFO] 依赖检查完成 ✓
goto :eof

:cleanup_ports
echo [%date% %time%] 检查并清理端口占用...

REM 清理客户端端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%CLIENT_PORT%"') do (
    taskkill /PID %%a /F >nul 2>&1
)

REM 清理服务端端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%SERVER_PORT%"') do (
    taskkill /PID %%a /F >nul 2>&1
)

REM 清理MongoDB端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%MONGODB_PORT%"') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo [INFO] 端口清理完成 ✓
goto :eof

:start_mongodb
if "%USE_MEMORY_DB%"=="true" (
    echo [WARNING] 使用内存数据库模式，数据不会持久化
    goto :eof
)

echo [%date% %time%] 启动MongoDB...

REM 创建MongoDB数据目录
if not exist "data\mongodb" mkdir "data\mongodb"

REM 启动MongoDB
mongod --dbpath .\data\mongodb --port %MONGODB_PORT% --logpath "%LOG_DIR%\mongodb.log" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] MongoDB 启动失败
    exit /b 1
)

echo [INFO] MongoDB 启动成功 ✓
goto :eof

:start_servers
echo [%date% %time%] 启动开发服务器...

REM 启动后端服务器
echo [INFO] 启动后端服务器 (端口: %SERVER_PORT%)...
cd server
start /B npm run dev > "..\%LOG_DIR%\server.log" 2>&1
cd ..

REM 等待后端启动
timeout /t 5 /nobreak >nul

REM 启动前端服务器
echo [INFO] 启动前端服务器 (端口: %CLIENT_PORT%)...
cd client
start /B npm run dev > "..\%LOG_DIR%\client.log" 2>&1
cd ..

REM 等待前端启动
timeout /t 10 /nobreak >nul

echo [INFO] 开发服务器启动完成 ✓
goto :eof

:show_status
echo.
echo ═══════════════════════════════════════════════════════════════
echo 🚀 开发环境启动成功！
echo ═══════════════════════════════════════════════════════════════
echo 前端应用: http://localhost:%CLIENT_PORT%
echo 后端API:  http://localhost:%SERVER_PORT%
echo 健康检查: http://localhost:%SERVER_PORT%/health
echo 日志目录: %LOG_DIR%
echo ═══════════════════════════════════════════════════════════════
echo 按 Ctrl+C 退出开发环境
echo ═══════════════════════════════════════════════════════════════
echo.
goto :eof

:monitor
echo [INFO] 开始监控日志...
echo 按任意键退出...
pause >nul
call :cleanup
goto end

:cleanup
echo [%date% %time%] 清理开发环境...

REM 清理端口
call :cleanup_ports

REM 停止MongoDB
if "%USE_MEMORY_DB%"=="false" (
    taskkill /IM mongod.exe /F >nul 2>&1
)

REM 停止Node.js进程
taskkill /IM node.exe /F >nul 2>&1

echo [INFO] 开发环境清理完成
goto :eof

:check_status
curl -s http://localhost:%SERVER_PORT%/health >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 后端服务: 未运行 ✗
) else (
    echo [SUCCESS] 后端服务: 运行中 ✓
)

curl -s http://localhost:%CLIENT_PORT% >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 前端服务: 未运行 ✗
) else (
    echo [SUCCESS] 前端服务: 运行中 ✓
)
goto :eof

:end
endlocal
