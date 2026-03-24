@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM ===========================================
REM 逍遥安全实验室 - 一键上线脚本 (Windows)
REM ===========================================

echo.
echo ==========================================
echo    逍遥安全实验室 - 一键上线
echo ==========================================
echo.

REM 步骤 1: 环境配置
echo [步骤 1] 环境配置检查...
if not exist .env (
    echo [INFO] 创建生产环境配置文件...
    copy .env.example .env
    
    REM 生成随机密钥
    echo [INFO] 生成安全密钥...
    powershell -Command "$bytes = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $bytes.GetBytes(32); [Convert]::ToBase64String($bytes)" > temp_key.txt 2>nul
    set /p JWT_SECRET=<nul && set /p SESSION_SECRET=<nul
    
    REM 更新 .env 文件
    for /f "delims==" %%i in ('JWT_SECRET=' 'SESSION_SECRET=') do (
        findstr /v /c /c:"%%i" .env >nul
        if !errorlevel! equ 0 (
            powershell -Command "(Get-Content .env) -replace '%%i[^\r\n]*', '%%i' + (Get-Content temp_key.txt | Select-Object -First 1)" | Set-Content .env"
        )
    )
    del temp_key.txt 2>nul
    
    echo [OK] 安全密钥已生成
)

REM 步骤 2: 运行预检查
echo.
echo [步骤 2] 运行上线前检查...
call scripts\pre-deploy-check.bat

if !errorlevel! equ 0 (
    echo [FAIL] 预检查失败，请修复问题后重试
    pause
    exit /b 1
)

REM 步骤 3: 停止旧服务
echo.
echo [步骤 3] 停止旧服务...
docker-compose down 2>nul

REM 步骤 4: 构建镜像
echo.
echo [步骤 4] 构建 Docker 镜像...
docker-compose build --no-cache

if !errorlevel! equ 0 (
    echo [FAIL] 镜像构建失败
    pause
    exit /b 1
)

REM 步骤 5: 启动服务
echo.
echo [步骤 5] 启动服务...
docker-compose up -d

if !errorlevel! equ 0 (
    echo [FAIL] 服务启动失败
    pause
    exit /b 1
)

REM 步骤 6: 等待服务就绪
echo.
echo [步骤 6] 等待服务就绪...
timeout /t 15 /nobreak >nul

REM 步骤 7: 健康检查
echo.
echo [步骤 7] 健康检查...
curl -s http://localhost:3000/api/health > health.json 2>nul
if exist health.json (
    echo [OK] 服务健康检查通过
    type health.json
    del health.json
) else (
    echo [WARN] 健康检查失败，请手动检查
)

REM 步骤 8: 设置定时备份
echo.
echo [步骤 8] 配置定时备份...
schtasks /create /tn "XiaoyaoBackup" /tr daily 02:00:00 /sc "cmd /c docker-compose exec mongodb mongodump --archive=/data/backup.archive" /ru system 2>nul
if !errorlevel! equ 0 (
    echo [INFO] 定时备份任务已创建
) else (
    echo [WARN] 定时备份配置失败，请手动配置
)

REM 完成
echo.
echo ==========================================
echo    系统上线完成！
echo ==========================================
echo.
echo 访问地址:
echo   - 首页: http://localhost:3000
echo   - 登录: http://localhost:3000/login
echo   - 后台: http://localhost:3000/x7k9m2p4
echo.
echo 常用命令
echo   - 查看日志: docker-compose logs -f
echo   - 重启服务: docker-compose restart
echo   - 停止服务: docker-compose down
echo   - 备份数据: scripts\backup.bat
echo.
echo ==========================================
echo    安全提醒
echo ==========================================
echo.
echo  1. 请确保已修改 .env 中的敏感配置
echo  2. 建议配置 HTTPS ^(参考 DEPLOY.md^)
echo  3. 定期检查备份是否正常
echo.
pause
