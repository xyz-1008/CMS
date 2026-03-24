@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM ===========================================
REM 逍遥安全实验室 - 一键部署脚本 (Windows)
REM ===========================================

echo.
echo ==========================================
echo    逍遥安全实验室 - 一键部署
echo ==========================================
echo.

REM 检查 Docker 是否安装
echo [INFO] 检查 Docker 是否安装...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker 未安装，请先安装 Docker Desktop
    echo [INFO] 下载地址: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)
echo [SUCCESS] Docker 已安装

REM 检查 Docker Compose 是否安装
echo [INFO] 检查 Docker Compose 是否安装...
docker-compose --version >nul 2>&1
if errorlevel 1 (
    docker compose version >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Docker Compose 未安装
        pause
        exit /b 1
    )
)
echo [SUCCESS] Docker Compose 已安装

REM 创建环境配置文件
echo [INFO] 创建环境配置文件...
if not exist .env (
    copy .env.example .env >nul
    echo [SUCCESS] .env 文件已创建
    echo [WARNING] 请编辑 .env 文件修改配置
) else (
    echo [WARNING] .env 文件已存在，跳过创建
)

REM 停止旧容器
echo [INFO] 停止旧容器...
docker-compose down 2>nul

REM 构建镜像
echo [INFO] 构建 Docker 镜像...
docker-compose build --no-cache
if errorlevel 1 (
    echo [ERROR] 构建失败
    pause
    exit /b 1
)

REM 启动服务
echo [INFO] 启动服务...
docker-compose up -d
if errorlevel 1 (
    echo [ERROR] 启动失败
    pause
    exit /b 1
)

REM 等待服务启动
echo [INFO] 等待服务启动...
timeout /t 10 /nobreak >nul

REM 检查服务状态
echo [INFO] 检查服务状态...
docker-compose ps

echo.
echo ==========================================
echo    部署成功！
echo ==========================================
echo.
echo 访问地址:
echo   - 首页: http://localhost:3000
echo   - 登录: http://localhost:3000/login
echo   - 后台: http://localhost:3000/x7k9m2p4
echo.
echo 常用命令:
echo   - 查看日志: docker-compose logs -f
echo   - 停止服务: docker-compose down
echo   - 重启服务: docker-compose restart
echo   - 查看状态: docker-compose ps
echo.
echo ==========================================
pause
