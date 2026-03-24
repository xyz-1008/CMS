@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM ===========================================
REM 逍遥安全实验室 - 上线前完整检查 (Windows)
REM ===========================================

echo.
echo ==========================================
echo    逍遥安全实验室 - 上线前完整检查
echo ==========================================
echo.

set PASS=0
set FAIL=0
set WARN=0

REM 1. 环境配置检查
echo [1] 环境配置检查
echo ----------------------------------------

REM 检查 .env 文件
echo   检查 .env 文件 ...
if exist .env (
    echo   [OK] .env 文件存在
    set /a PASS+=1
) else (
    echo   [FAIL] .env 文件不存在，请复制 .env.example 为 .env
    set /a FAIL+=1
)

REM 检查 JWT_SECRET
echo   检查 JWT_SECRET 配置 ...
if exist .env (
    findstr /C:"JWT_SECRET=" .env >nul 2>&1
    if !errorlevel! equ 0 (
        findstr /C:"change" .env >nul 2>&1
        if !errorlevel! equ 0 (
            echo   [FAIL] 请修改 JWT_SECRET 为随机字符串
            set /a FAIL+=1
        ) else (
            echo   [OK] JWT_SECRET 已配置
            set /a PASS+=1
        )
    ) else (
        echo   [FAIL] JWT_SECRET 未配置
        set /a FAIL+=1
    )
)

REM 检查 MongoDB 密码
echo   检查 MONGO_ROOT_PASSWORD ...
if exist .env (
    findstr /C:"xiaoyao123456" .env >nul 2>&1
    if !errorlevel! equ 0 (
        echo   [WARN] 建议修改默认密码
        set /a WARN+=1
    ) else (
        echo   [OK] 密码已修改
        set /a PASS+=1
    )
)

echo.

REM 2. Docker 环境检查
echo [2] Docker 环境检查
echo ----------------------------------------

REM 检查 Docker
echo   检查 Docker 是否安装 ...
docker --version >nul 2>&1
if !errorlevel! equ 0 (
    echo   [OK] Docker 已安装
    docker --version
    set /a PASS+=1
) else (
    echo   [FAIL] Docker 未安装
    set /a FAIL+=1
)

REM 检查 Docker 服务
echo   检查 Docker 服务状态 ...
docker info >nul 2>&1
if !errorlevel! equ 0 (
    echo   [OK] Docker 服务运行中
    set /a PASS+=1
) else (
    echo   [FAIL] Docker 服务未运行
    set /a FAIL+=1
)

REM 检查 Docker Compose
echo   检查 Docker Compose ...
docker-compose --version >nul 2>&1
if !errorlevel! equ 0 (
    echo   [OK] Docker Compose 已安装
    set /a PASS+=1
) else (
    docker compose version >nul 2>&1
    if !errorlevel! equ 0 (
        echo   [OK] Docker Compose 已安装
        set /a PASS+=1
    ) else (
        echo   [FAIL] Docker Compose 未安装
        set /a FAIL+=1
    )
)

echo.

REM 3. 文件完整性检查
echo [3] 文件完整性检查
echo ----------------------------------------

set FILES=Dockerfile docker-compose.yml .env.example server.js package.json deploy.bat

for %%f in (%FILES%) do (
    echo   检查 %%f ...
    if exist %%f (
        echo   [OK] %%f 存在
        set /a PASS+=1
    ) else (
        echo   [FAIL] %%f 不存在
        set /a FAIL+=1
    )
)

echo.

REM 4. 安全配置检查
echo [4] 安全配置检查
echo ----------------------------------------

REM 检查 .gitignore
echo   检查 .gitignore 配置 ...
if exist .gitignore (
    findstr /C:"node_modules" .gitignore >nul 2>&1
    if !errorlevel! equ 0 (
        echo   [OK] node_modules 已忽略
        set /a PASS+=1
    ) else (
        echo   [WARN] node_modules 未在 .gitignore 中
        set /a WARN+=1
    )
    
    findstr /C:".env" .gitignore >nul 2>&1
    if !errorlevel! equ 0 (
        echo   [OK] .env 已忽略
        set /a PASS+=1
    ) else (
        echo   [WARN] .env 未在 .gitignore 中
        set /a WARN+=1
    )
) else (
    echo   [WARN] .gitignore 不存在
    set /a WARN+=1
)

echo.

REM 5. 应用健康检查
echo [5] 应用健康检查
echo ----------------------------------------

echo   检查应用服务状态 ...
curl -s http://localhost:3000/api/health >nul 2>&1
if !errorlevel! equ 0 (
    echo   [OK] 应用运行正常
    set /a PASS+=1
) else (
    echo   [WARN] 应用未运行，请先执行部署
    set /a WARN+=1
)

echo.

REM 检查结果汇总
echo ==========================================
echo    检查结果汇总
echo ==========================================
echo.
echo   通过: %PASS%
echo   失败: %FAIL%
echo   警告: %WARN%
echo.

if %FAIL% gtr 0 (
    echo [FAIL] 存在失败项，请修复后再上线
    pause
    exit /b 1
) else if %WARN% gtr 0 (
    echo [WARN] 检查通过，但存在警告项
    echo        建议处理警告后再上线
    pause
    exit /b 0
) else (
    echo [OK] 所有检查通过，可以上线！
    pause
    exit /b 0
)
