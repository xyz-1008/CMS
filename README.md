# 逍遥安全实验室 CMS

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-green.svg" alt="Node.js">
  <img src="https://img.shields.io/badge/MongoDB-6.0+-green.svg" alt="MongoDB">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License">
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Linux%20%7C%20Mac-lightgrey.svg" alt="Platform">
</p>

<p align="center">
  <b>一套系统，五种场景</b><br>
  <sub>个人博客 | 学校教育 | 企业管理 | 培训机构 | 开发者社区</sub>
</p>

---

## ✨ 特性

- 🎨 **5种UI模板** - 一键切换不同业务场景
- 🔐 **企业级安全** - JWT认证、速率限制、输入验证
- 📦 **Docker部署** - 一键容器化部署
- 🚀 **高性能** - 全链路优化，毫秒级响应
- 💾 **自动备份** - 定时数据库备份
- 🛠️ **统一后台** - 一个后台管理所有场景

---

## 📸 预览

### 个人博客模板
深色极简风格，适合技术博主

### 学校教育模板
蓝色专业风格，适合学校和教育机构

### 企业管理模板
深色知识库风格，适合企业内部管理

### 培训机构模板
紫色活力风格，适合培训课程管理

### 开发者社区模板
GitHub风格，适合技术社区

---

## 🚀 快速开始

### 环境要求

- Node.js 18+
- MongoDB 6.0+
- Docker (可选)

### 方式一：本地运行

```bash
# 克隆项目
git clone https://github.com/xiaoyao-lab/cms.git

# 进入目录
cd cms

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，修改 JWT_SECRET 等配置

# 启动服务
npm start
```

### 方式二：Docker部署

```bash
# Windows
deploy.bat

# Linux/Mac
chmod +x deploy.sh
./deploy.sh
```

### 访问地址

| 页面 | 地址 |
|------|------|
| 首页 | http://localhost:3000 |
| 登录 | http://localhost:3000/login |
| 后台 | http://localhost:3000/x7k9m2p4 |

---

## 📖 文档

- [部署文档](DEPLOY.md) - 详细的部署指南
- [产品介绍](PRODUCT.md) - 功能特性说明

---

## 🏗️ 项目结构

```
├── public/              # 静态文件
│   ├── admin.html       # 后台管理页面
│   ├── login.html       # 登录页面
│   ├── templates/       # UI模板
│   └── ...
├── routes/              # API路由
│   ├── articles.js      # 文章接口
│   ├── auth.js          # 认证接口
│   ├── generic.js       # 通用数据接口
│   └── ...
├── models/              # 数据模型
│   ├── Article.js
│   ├── User.js
│   └── ...
├── scripts/             # 脚本文件
│   ├── backup.sh        # 备份脚本
│   ├── firewall-setup.sh
│   └── ...
├── nginx/               # Nginx配置
├── docker-compose.yml   # Docker编排
├── Dockerfile           # Docker镜像
├── server.js            # 入口文件
└── package.json
```

---

## 🔧 配置说明

### 环境变量

创建 `.env` 文件：

```env
# 应用配置
NODE_ENV=production
PORT=3000

# MongoDB配置
MONGO_ROOT_USER=admin
MONGO_ROOT_PASSWORD=your-password
MONGO_DB=xiaoyao_blog

# JWT配置 (必须修改)
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRES_IN=7d
```

---

## 🛡️ 安全特性

| 特性 | 说明 |
|------|------|
| JWT认证 | 安全的用户身份验证 |
| 密码加密 | bcrypt加密存储 |
| 速率限制 | 防止暴力破解 |
| 输入验证 | 防止SQL注入、XSS |
| 安全头 | X-Frame-Options、CSP等 |
| CORS配置 | 跨域访问控制 |

---

## 📊 技术栈

**前端**
- HTML5 / CSS3 / JavaScript
- Font Awesome 图标

**后端**
- Node.js + Express
- MongoDB + Mongoose
- JWT 认证

**部署**
- Docker + Docker Compose
- Nginx 反向代理

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

---

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 📞 联系方式

- 微信：XY5431008
- 公众号：逍遥安全实验室
- GitHub：[@xiaoyao-lab](https://github.com/xiaoyao-lab)

---

<p align="center">
  <b>逍遥安全实验室</b> © 2026<br>
  <sub>专注网络安全研究和内容管理</sub>
</p>
