#!/bin/bash

# ===========================================
# 逍遥安全实验室 - 一键部署脚本
# ===========================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印函数
print_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 检查 Docker 是否安装
check_docker() {
    print_info "检查 Docker 是否安装..."
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装，请先安装 Docker"
        print_info "安装指南: https://docs.docker.com/get-docker/"
        exit 1
    fi
    print_success "Docker 已安装"
}

# 检查 Docker Compose 是否安装
check_docker_compose() {
    print_info "检查 Docker Compose 是否安装..."
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "Docker Compose 未安装，请先安装 Docker Compose"
        print_info "安装指南: https://docs.docker.com/compose/install/"
        exit 1
    fi
    print_success "Docker Compose 已安装"
}

# 创建环境配置文件
create_env_file() {
    print_info "创建环境配置文件..."
    if [ ! -f .env ]; then
        cp .env.example .env
        print_success ".env 文件已创建"
        print_warning "请编辑 .env 文件修改配置（特别是 JWT_SECRET）"
    else
        print_warning ".env 文件已存在，跳过创建"
    fi
}

# 构建并启动服务
deploy() {
    print_info "开始部署..."
    
    # 停止旧容器
    print_info "停止旧容器..."
    docker-compose down 2>/dev/null || true
    
    # 构建镜像
    print_info "构建 Docker 镜像..."
    docker-compose build --no-cache
    
    # 启动服务
    print_info "启动服务..."
    docker-compose up -d
    
    # 等待服务启动
    print_info "等待服务启动..."
    sleep 10
    
    # 检查服务状态
    print_info "检查服务状态..."
    docker-compose ps
    
    print_success "部署完成！"
}

# 显示访问信息
show_info() {
    echo ""
    echo "=========================================="
    echo "   逍遥安全实验室 - 部署成功"
    echo "=========================================="
    echo ""
    echo "访问地址:"
    echo "  - 首页: http://localhost:${PORT:-3000}"
    echo "  - 登录: http://localhost:${PORT:-3000}/login"
    echo "  - 后台: http://localhost:${PORT:-3000}/x7k9m2p4"
    echo ""
    echo "数据库信息:"
    echo "  - MongoDB: localhost:27017"
    echo "  - 数据库: ${MONGO_DB:-xiaoyao_blog}"
    echo "  - 用户名: ${MONGO_ROOT_USER:-admin}"
    echo ""
    echo "常用命令:"
    echo "  - 查看日志: docker-compose logs -f"
    echo "  - 停止服务: docker-compose down"
    echo "  - 重启服务: docker-compose restart"
    echo "  - 查看状态: docker-compose ps"
    echo ""
    echo "=========================================="
}

# 主函数
main() {
    echo ""
    echo "=========================================="
    echo "   逍遥安全实验室 - 一键部署"
    echo "=========================================="
    echo ""
    
    check_docker
    check_docker_compose
    create_env_file
    deploy
    show_info
}

# 运行主函数
main "$@"
