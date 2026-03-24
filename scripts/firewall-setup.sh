#!/bin/bash

# ===========================================
# 防火墙配置脚本
# ===========================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "=========================================="
echo "   逍遥安全实验室 - 防火墙配置"
echo "=========================================="
echo ""

# 检查是否为 root 用户
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}[ERROR] 请使用 root 权限运行此脚本${NC}"
    exit 1
fi

# 检测系统类型
if [ -f /etc/debian_version ]; then
    OS="debian"
    FIREWALL="ufw"
elif [ -f /etc/redhat-release ]; then
    OS="redhat"
    FIREWALL="firewalld"
else
    echo -e "${YELLOW}[WARNING] 未知系统类型，使用 iptables${NC}"
    FIREWALL="iptables"
fi

echo -e "${GREEN}[INFO] 检测到系统类型: $OS${NC}"
echo -e "${GREEN}[INFO] 使用防火墙: $FIREWALL${NC}"
echo ""

# 配置 UFW (Debian/Ubuntu)
configure_ufw() {
    echo "[INFO] 配置 UFW 防火墙..."
    
    # 重置 UFW
    ufw --force reset
    
    # 默认策略
    ufw default deny incoming
    ufw default allow outgoing
    
    # 允许 SSH
    ufw allow 22/tcp comment 'SSH'
    
    # 允许 HTTP 和 HTTPS
    ufw allow 80/tcp comment 'HTTP'
    ufw allow 443/tcp comment 'HTTPS'
    
    # 允许应用端口 (如果不用反向代理)
    # ufw allow 3000/tcp comment 'Node.js App'
    
    # 启用 UFW
    ufw --force enable
    
    echo "[SUCCESS] UFW 配置完成"
    ufw status verbose
}

# 配置 Firewalld (CentOS/RHEL)
configure_firewalld() {
    echo "[INFO] 配置 Firewalld 防火墙..."
    
    # 启动服务
    systemctl start firewalld
    systemctl enable firewalld
    
    # 默认区域
    firewall-cmd --set-default-zone=public
    
    # 允许服务
    firewall-cmd --permanent --add-service=ssh
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    
    # 允许端口
    # firewall-cmd --permanent --add-port=3000/tcp
    
    # 重载配置
    firewall-cmd --reload
    
    echo "[SUCCESS] Firewalld 配置完成"
    firewall-cmd --list-all
}

# 配置 iptables (通用)
configure_iptables() {
    echo "[INFO] 配置 iptables 防火墙..."
    
    # 清空规则
    iptables -F
    iptables -X
    
    # 默认策略
    iptables -P INPUT DROP
    iptables -P FORWARD DROP
    iptables -P OUTPUT ACCEPT
    
    # 允许本地回环
    iptables -A INPUT -i lo -j ACCEPT
    
    # 允许已建立的连接
    iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
    
    # 允许 SSH
    iptables -A INPUT -p tcp --dport 22 -j ACCEPT
    
    # 允许 HTTP 和 HTTPS
    iptables -A INPUT -p tcp --dport 80 -j ACCEPT
    iptables -A INPUT -p tcp --dport 443 -j ACCEPT
    
    # 允许应用端口
    # iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
    
    # 保存规则
    if [ -f /etc/debian_version ]; then
        iptables-save > /etc/iptables/rules.v4
    else
        iptables-save > /etc/sysconfig/iptables
    fi
    
    echo "[SUCCESS] iptables 配置完成"
    iptables -L -n
}

# 执行配置
case $FIREWALL in
    ufw)
        configure_ufw
        ;;
    firewalld)
        configure_firewalld
        ;;
    iptables)
        configure_iptables
        ;;
esac

echo ""
echo "=========================================="
echo "   防火墙配置完成"
echo "=========================================="
echo ""
echo "开放的端口:"
echo "  - 22: SSH"
echo "  - 80: HTTP"
echo "  - 443: HTTPS"
echo ""
echo "如需开放其他端口，请手动配置"
echo "=========================================="
