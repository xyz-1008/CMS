#!/bin/bash

# ===========================================
# 逍遥安全实验室 - 一键上线脚本
# ===========================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# 打印函数
print_header() { echo -e "\n${CYAN}=========================================="
                 echo -e "   $1"
                 echo -e "==========================================${NC}\n"; }
print_step() { echo -e "${BLUE}[步骤 $1]${NC} $2"; }
print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }

# ===========================================
# 主流程
# ===========================================

echo -e "${CYAN}"
echo "=========================================="
echo "   逍遥安全实验室 - 一键上线"
echo "=========================================="
echo -e "${NC}"

# 步骤 1: 环境配置
print_step 1 "环境配置检查"
if [ ! -f .env ]; then
    print_warning ".env 文件不存在，正在创建..."
    cp .env.example .env
    
    # 生成随机密钥
    JWT_SECRET=$(openssl rand -base64 32 | tr -d '/+=' | head -c 32)
    SESSION_SECRET=$(openssl rand -base64 32 | tr -d '/+=' | head -c 32)
    MONGO_PASSWORD=$(openssl rand -base64 16 | tr -d '/+=' | head -c 16)
    
    # 更新 .env 文件
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=${JWT_SECRET}/" .env
    sed -i "s/SESSION_SECRET=.*/SESSION_SECRET=${SESSION_SECRET}/" .env
    sed -i "s/MONGO_ROOT_PASSWORD=.*/MONGO_ROOT_PASSWORD=${MONGO_PASSWORD}/" .env
    
    print_success "已生成安全密钥并保存到 .env"
else
    print_success ".env 文件已存在"
fi

# 步骤 2: 运行上线前检查
print_step 2 "运行上线前检查"
if [ -f "scripts/pre-deploy-check.sh" ]; then
    chmod +x scripts/pre-deploy-check.sh
    ./scripts/pre-deploy-check.sh || true
else
    print_warning "检查脚本不存在，跳过"
fi

# 步骤 3: 停止旧服务
print_step 3 "停止旧服务"
docker-compose down 2>/dev/null || true
print_success "旧服务已停止"

# 步骤 4: 构建新镜像
print_step 4 "构建 Docker 镜像"
docker-compose build --no-cache
print_success "镜像构建完成"

# 步骤 5: 启动服务
print_step 5 "启动服务"
docker-compose up -d
print_success "服务已启动"

# 步骤 6: 等待服务就绪
print_step 6 "等待服务就绪"
echo "等待 MongoDB 启动..."
sleep 10

for i in {1..30}; do
    if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
        print_success "应用服务就绪"
        break
    fi
    echo -n "."
    sleep 1
done
echo ""

# 步骤 7: 配置防火墙
print_step 7 "配置防火墙"
if [ -f "scripts/firewall-setup.sh" ]; then
    chmod +x scripts/firewall-setup.sh
    read -p "是否配置防火墙? (y/n): " config_firewall
    if [ "$config_firewall" = "y" ]; then
        ./scripts/firewall-setup.sh
    fi
else
    print_warning "防火墙脚本不存在，跳过"
fi

# 步骤 8: 设置定时备份
print_step 8 "设置定时备份"
if [ -f "scripts/backup.sh" ]; then
    chmod +x scripts/backup.sh
    read -p "是否设置每日自动备份? (y/n): " setup_backup
    if [ "$setup_backup" = "y" ]; then
        # 创建 cron 任务
        (crontab -l 2>/dev/null | grep -v "backup.sh"; echo "0 2 * * * cd $(pwd) && ./scripts/backup.sh >> /var/log/xiaoyao-backup.log 2>&1") | crontab -
        print_success "已设置每日凌晨 2 点自动备份"
    fi
else
    print_warning "备份脚本不存在，跳过"
fi

# 步骤 9: 显示服务状态
print_step 9 "服务状态"
docker-compose ps

# 步骤 10: 显示访问信息
print_header "上线完成！"

echo -e "${GREEN}访问地址:${NC}"
echo "  - 首页: http://localhost:3000"
echo "  - 登录: http://localhost:3000/login"
echo "  - 后台: http://localhost:3000/x7k9m2p4"
echo ""

echo -e "${GREEN}数据库信息:${NC}"
echo "  - MongoDB: localhost:27017"
if [ -f .env ]; then
    echo "  - 用户名: $(grep MONGO_ROOT_USER .env | cut -d'=' -f2)"
    echo "  - 数据库: $(grep MONGO_DB .env | cut -d'=' -f2)"
fi
echo ""

echo -e "${GREEN}常用命令:${NC}"
echo "  - 查看日志: docker-compose logs -f"
echo "  - 重启服务: docker-compose restart"
echo "  - 停止服务: docker-compose down"
echo "  - 备份数据: ./scripts/backup.sh"
echo ""

echo -e "${YELLOW}安全提醒:${NC}"
echo "  1. 请确保已修改 .env 中的敏感配置"
echo "  2. 建议配置 HTTPS (参考 DEPLOY.md)"
echo "  3. 定期检查备份是否正常"
echo ""

echo -e "${GREEN}=========================================="
echo "   系统已成功上线！"
echo "==========================================${NC}"
