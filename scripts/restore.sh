#!/bin/bash

# ===========================================
# 数据库恢复脚本
# ===========================================

set -e

BACKUP_DIR="/var/backups/xiaoyao"
MONGO_CONTAINER="xiaoyao-mongodb"
MONGO_USER="${MONGO_ROOT_USER:-admin}"
MONGO_PASSWORD="${MONGO_ROOT_PASSWORD:-xiaoyao123456}"
MONGO_DB="${MONGO_DB:-xiaoyao_blog}"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "=========================================="
echo "   数据库恢复工具"
echo "=========================================="
echo ""

# 列出可用备份
echo -e "${GREEN}[INFO] 可用备份列表:${NC}"
ls -lh $BACKUP_DIR/*.gz 2>/dev/null || echo "无备份文件"
echo ""

# 选择备份文件
read -p "请输入要恢复的备份文件名 (不含路径): " BACKUP_NAME

BACKUP_FILE="${BACKUP_DIR}/${BACKUP_NAME}"

if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${YELLOW}[ERROR] 备份文件不存在: $BACKUP_FILE${NC}"
    exit 1
fi

# 确认恢复
read -p "确定要恢复此备份吗? 这将覆盖当前数据! (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "已取消恢复"
    exit 0
fi

# 解压备份
TEMP_FILE="${BACKUP_FILE%.gz}"
gunzip -c $BACKUP_FILE > $TEMP_FILE

# 执行恢复
echo -e "${GREEN}[INFO] 开始恢复数据库...${NC}"
docker-compose exec -T mongodb mongorestore \
    --username=$MONGO_USER \
    --password=$MONGO_PASSWORD \
    --authenticationDatabase=admin \
    --db=$MONGO_DB \
    --drop \
    --archive=$TEMP_FILE

# 清理临时文件
rm $TEMP_FILE

echo -e "${GREEN}[SUCCESS] 数据库恢复完成${NC}"
