#!/bin/bash

# ===========================================
# 数据库备份脚本
# ===========================================

set -e

# 配置
BACKUP_DIR="/var/backups/xiaoyao"
MONGO_CONTAINER="xiaoyao-mongodb"
MONGO_USER="${MONGO_ROOT_USER:-admin}"
MONGO_PASSWORD="${MONGO_ROOT_PASSWORD:-xiaoyao123456}"
MONGO_DB="${MONGO_DB:-xiaoyao_blog}"
RETENTION_DAYS=30

# 颜色
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 创建备份目录
mkdir -p $BACKUP_DIR

# 生成备份文件名
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/backup_${TIMESTAMP}.archive"

echo -e "${GREEN}[INFO] 开始备份数据库...${NC}"
echo "备份文件: $BACKUP_FILE"

# 执行备份
if docker ps | grep -q $MONGO_CONTAINER; then
    docker-compose exec -T mongodb mongodump \
        --username=$MONGO_USER \
        --password=$MONGO_PASSWORD \
        --authenticationDatabase=admin \
        --db=$MONGO_DB \
        --archive=$BACKUP_FILE
    
    # 压缩备份
    gzip $BACKUP_FILE
    
    echo -e "${GREEN}[SUCCESS] 备份完成: ${BACKUP_FILE}.gz${NC}"
else
    echo -e "${YELLOW}[WARNING] MongoDB 容器未运行${NC}"
    exit 1
fi

# 清理旧备份
echo -e "${GREEN}[INFO] 清理 ${RETENTION_DAYS} 天前的备份...${NC}"
find $BACKUP_DIR -name "backup_*.gz" -type f -mtime +$RETENTION_DAYS -delete

# 显示备份列表
echo -e "${GREEN}[INFO] 当前备份列表:${NC}"
ls -lh $BACKUP_DIR/*.gz 2>/dev/null || echo "无备份文件"

# 计算备份大小
BACKUP_SIZE=$(du -sh $BACKUP_DIR | cut -f1)
echo -e "${GREEN}[INFO] 备份目录总大小: ${BACKUP_SIZE}${NC}"
