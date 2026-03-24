# 逍遥安全实验室 - 部署文档

## 📦 一键部署

### 前置要求

- Docker 20.10+
- Docker Compose 2.0+
- 2GB+ 内存
- 10GB+ 磁盘空间

### 快速部署

#### Windows 用户

```bash
# 双击运行 deploy.bat 或在命令行执行
deploy.bat
```

#### Linux/Mac 用户

```bash
# 添加执行权限
chmod +x deploy.sh

# 执行部署
./deploy.sh
```

### 手动部署

```bash
# 1. 复制环境配置文件
cp .env.example .env

# 2. 编辑配置文件（重要！）
# 修改 JWT_SECRET 为随机字符串
vim .env

# 3. 构建并启动
docker-compose up -d --build

# 4. 查看日志
docker-compose logs -f
```

## 🔧 配置说明

### 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| NODE_ENV | 运行环境 | production |
| PORT | 应用端口 | 3000 |
| MONGO_ROOT_USER | MongoDB 用户名 | admin |
| MONGO_ROOT_PASSWORD | MongoDB 密码 | xiaoyao123456 |
| MONGO_DB | 数据库名称 | xiaoyao_blog |
| JWT_SECRET | JWT 密钥 | ⚠️ 必须修改 |
| JWT_EXPIRES_IN | Token 有效期 | 7d |

### 安全建议

1. **修改默认密码**: 修改 `MONGO_ROOT_PASSWORD`
2. **修改 JWT 密钥**: 使用随机字符串作为 `JWT_SECRET`
3. **配置防火墙**: 只开放必要端口
4. **启用 HTTPS**: 配置反向代理 (Nginx/Caddy)

## 🌐 访问地址

| 页面 | 地址 |
|------|------|
| 首页 | http://localhost:3000 |
| 登录 | http://localhost:3000/login |
| 后台 | http://localhost:3000/x7k9m2p4 |
| 健康检查 | http://localhost:3000/api/health |

## 📋 常用命令

```bash
# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart

# 停止服务
docker-compose down

# 停止并删除数据
docker-compose down -v

# 进入容器
docker-compose exec app sh

# 备份数据库
docker-compose exec mongodb mongodump --archive=/data/db/backup.archive

# 恢复数据库
docker-compose exec mongodb mongorestore --archive=/data/db/backup.archive
```

## 🔄 更新部署

```bash
# 拉取最新代码
git pull

# 重新构建并部署
docker-compose up -d --build
```

## 🏭 生产环境部署

### 使用 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 使用 Caddy (推荐)

```caddyfile
your-domain.com {
    reverse_proxy localhost:3000
}
```

## 📊 监控

### 健康检查

```bash
curl http://localhost:3000/api/health
```

### 查看资源使用

```bash
docker stats
```

## 🆘 故障排除

### 常见问题

1. **端口被占用**
   ```bash
   # 修改 .env 中的 PORT
   PORT=3001
   ```

2. **MongoDB 连接失败**
   ```bash
   # 检查 MongoDB 状态
   docker-compose logs mongodb
   
   # 重启 MongoDB
   docker-compose restart mongodb
   ```

3. **内存不足**
   ```bash
   # 增加 Docker 内存限制
   # 在 docker-compose.yml 中添加
   deploy:
     resources:
       limits:
         memory: 1G
   ```

## 📞 技术支持

- GitHub Issues: [提交问题](https://github.com/your-repo/issues)
- 微信: XY5431008

---

**逍遥安全实验室** © 2026
