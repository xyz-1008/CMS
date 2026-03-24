#!/bin/bash

# ===========================================
# 逍遥安全实验室 - 上线前完整检查
# ===========================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 检查结果
PASS=0
FAIL=0
WARN=0

# 打印函数
print_header() { echo -e "\n${BLUE}=========================================="
                 echo -e "   $1"
                 echo -e "==========================================${NC}\n"; }
print_check() { echo -ne "  $1 ... "; }
print_ok() { echo -e "${GREEN}✓ 通过${NC}"; ((PASS++)); }
print_fail() { echo -e "${RED}✗ 失败${NC}"; ((FAIL++)); }
print_warn() { echo -e "${YELLOW}⚠ 警告${NC}"; ((WARN++)); }

# ===========================================
# 1. 环境配置检查
# ===========================================
print_header "1. 环境配置检查"

# 检查 .env 文件
print_check "检查 .env 文件"
if [ -f .env ]; then
    print_ok
else
    print_fail
    echo "    请复制 .env.example 为 .env 并配置"
fi

# 检查 JWT_SECRET
print_check "检查 JWT_SECRET 配置"
if [ -f .env ] && grep -q "JWT_SECRET=.*change" .env; then
    print_fail
    echo "    请修改 JWT_SECRET 为随机字符串"
elif [ -f .env ] && grep -q "JWT_SECRET=." .env; then
    print_ok
else
    print_fail
fi

# 检查 MongoDB 密码
print_check "检查 MONGO_ROOT_PASSWORD"
if [ -f .env ] && grep -q "MONGO_ROOT_PASSWORD=xiaoyao123456" .env; then
    print_warn
    echo "    建议修改默认密码"
else
    print_ok
fi

# ===========================================
# 2. Docker 环境检查
# ===========================================
print_header "2. Docker 环境检查"

# 检查 Docker
print_check "Docker 是否安装"
if command -v docker &> /dev/null; then
    print_ok
    docker --version
else
    print_fail
fi

# 检查 Docker Compose
print_check "Docker Compose 是否安装"
if command -v docker-compose &> /dev/null || docker compose version &> /dev/null; then
    print_ok
else
    print_fail
fi

# 检查 Docker 服务
print_check "Docker 服务是否运行"
if docker info &> /dev/null; then
    print_ok
else
    print_fail
fi

# ===========================================
# 3. 文件完整性检查
# ===========================================
print_header "3. 文件完整性检查"

FILES=(
    "Dockerfile"
    "docker-compose.yml"
    ".env.example"
    "server.js"
    "package.json"
    "deploy.sh"
    "deploy.bat"
)

for file in "${FILES[@]}"; do
    print_check "检查 $file"
    if [ -f "$file" ]; then
        print_ok
    else
        print_fail
    fi
done

# ===========================================
# 4. 安全配置检查
# ===========================================
print_header "4. 安全配置检查"

# 检查 node_modules 是否在 .gitignore
print_check "检查 .gitignore 配置"
if [ -f .gitignore ] && grep -q "node_modules" .gitignore; then
    print_ok
else
    print_warn
fi

# 检查 .env 是否在 .gitignore
print_check "检查 .env 是否被忽略"
if [ -f .gitignore ] && grep -q ".env" .gitignore; then
    print_ok
else
    print_warn
    echo "    .env 文件可能被提交到版本控制"
fi

# 检查端口配置
print_check "检查端口配置"
if [ -f .env ] && grep -q "PORT=" .env; then
    PORT=$(grep "PORT=" .env | cut -d'=' -f2)
    echo "端口: $PORT"
    print_ok
else
    print_warn
    echo "    使用默认端口 3000"
fi

# ===========================================
# 5. 数据库连接检查
# ===========================================
print_header "5. 数据库连接检查"

# 检查 MongoDB 连接
print_check "MongoDB 连接"
if docker ps | grep -q mongodb; then
    print_ok
else
    print_warn
    echo "    MongoDB 容器未运行，部署时会自动启动"
fi

# ===========================================
# 6. 应用健康检查
# ===========================================
print_header "6. 应用健康检查"

# 检查应用是否运行
print_check "应用服务状态"
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
    print_ok
    curl -s http://localhost:3000/api/health | head -c 100
    echo ""
else
    print_warn
    echo "    应用未运行，请先执行部署"
fi

# ===========================================
# 7. 防火墙检查
# ===========================================
print_header "7. 防火墙检查"

# 检查防火墙状态
print_check "防火墙状态"
if command -v ufw &> /dev/null && ufw status | grep -q "active"; then
    print_ok
    ufw status | head -5
elif command -v firewall-cmd &> /dev/null && firewall-cmd --state 2>/dev/null | grep -q "running"; then
    print_ok
    firewall-cmd --list-services 2>/dev/null
else
    print_warn
    echo "    建议启用防火墙"
fi

# ===========================================
# 8. SSL/HTTPS 检查
# ===========================================
print_header "8. SSL/HTTPS 检查"

# 检查 SSL 证书目录
print_check "SSL 证书配置"
if [ -d "/etc/letsencrypt/live" ]; then
    print_ok
    ls /etc/letsencrypt/live 2>/dev/null || true
else
    print_warn
    echo "    如需 HTTPS，请配置 SSL 证书"
fi

# ===========================================
# 9. 备份配置检查
# ===========================================
print_header "9. 备份配置检查"

# 检查备份脚本
print_check "备份脚本"
if [ -f "scripts/backup.sh" ]; then
    print_ok
else
    print_warn
    echo "    建议配置定时备份"
fi

# 检查备份目录
print_check "备份目录"
if [ -d "/var/backups/xiaoyao" ]; then
    print_ok
    ls -lh /var/backups/xiaoyao 2>/dev/null | head -5 || true
else
    print_warn
    echo "    备份目录不存在，首次备份时会创建"
fi

# ===========================================
# 10. 日志配置检查
# ===========================================
print_header "10. 日志配置检查"

# 检查日志目录
print_check "日志配置"
if [ -d "logs" ]; then
    print_ok
else
    print_warn
    echo "    日志将输出到 Docker 日志"
fi

# ===========================================
# 检查结果汇总
# ===========================================
print_header "检查结果汇总"

echo -e "  ${GREEN}通过: $PASS${NC}"
echo -e "  ${RED}失败: $FAIL${NC}"
echo -e "  ${YELLOW}警告: $WARN${NC}"
echo ""

if [ $FAIL -gt 0 ]; then
    echo -e "${RED}=========================================="
    echo -e "   存在失败项，请修复后再上线"
    echo -e "==========================================${NC}"
    exit 1
elif [ $WARN -gt 0 ]; then
    echo -e "${YELLOW}=========================================="
    echo -e "   检查通过，但存在警告项"
    echo -e "   建议处理警告后再上线"
    echo -e "==========================================${NC}"
    exit 0
else
    echo -e "${GREEN}=========================================="
    echo -e "   所有检查通过，可以上线！"
    echo -e "==========================================${NC}"
    exit 0
fi
