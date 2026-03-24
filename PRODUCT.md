# 逍遥安全实验室 - 产品介绍文档

## 📖 产品概述

逍遥安全实验室是一套功能完整、界面美观的多场景内容管理系统，支持5种不同的UI模板，适用于个人博客、学校教育、企业管理、培训机构、开发者社区等多种场景。

---

## 🎨 UI模板展示

### 1. 个人博客模板 (Personal)

**适用场景**: 个人技术博客、知识分享、个人作品集

**界面特点**:
- 深色极简风格，专业大气
- 左侧导航栏，清晰的内容分类
- 文章列表卡片式布局
- 支持文章分类、标签、搜索功能

**功能模块**:
- 📝 文章管理 - 发布、编辑、删除文章
- 🏷️ 分类管理 - 自定义文章分类
- 💬 评论管理 - 审核和管理评论
- 👥 订阅者 - 管理邮件订阅用户
- 📬 留言板 - 访客留言管理

**后台截图位置**: `screenshots/personal-admin.png`
**前端截图位置**: `screenshots/personal-frontend.png`

---

### 2. 学校教育模板 (School)

**适用场景**: 学校官网、教育培训机构、在线教育平台

**界面特点**:
- 蓝色专业风格，教育气息浓厚
- 清晰的课程展示和管理
- 学生、教师、班级一体化管理
- 成绩和考勤数据可视化

**功能模块**:
- 📚 课程管理 - 课程创建和安排
- 👨‍🎓 学生管理 - 学生信息录入
- 👨‍🏫 教师管理 - 教师档案管理
- 🏫 班级管理 - 班级信息维护
- 📊 成绩管理 - 成绩录入和统计
- 📋 考勤记录 - 学生考勤追踪

**后台截图位置**: `screenshots/school-admin.png`
**前端截图位置**: `screenshots/school-frontend.png`

---

### 3. 企业管理模板 (Company)

**适用场景**: 企业内部管理、知识库、团队协作

**界面特点**:
- 深色知识库风格，专业稳重
- 企业组织架构清晰展示
- 项目进度可视化管理
- 文档中心便于知识沉淀

**功能模块**:
- 👔 员工管理 - 员工档案和信息
- 🏢 部门管理 - 组织架构维护
- 📈 项目管理 - 项目进度追踪
- 📢 企业公告 - 内部通知发布
- 📁 文档中心 - 文档上传和共享

**后台截图位置**: `screenshots/company-admin.png`
**前端截图位置**: `screenshots/company-frontend.png`

---

### 4. 培训机构模板 (Training)

**适用场景**: 培训机构、在线课程平台、技能培训

**界面特点**:
- 紫色活力风格，现代感强
- 课程展示突出，便于招生
- 订单和收入管理完善
- 证书发放流程清晰

**功能模块**:
- 📖 课程管理 - 课程上下架
- 👨‍🎓 学员管理 - 学员信息管理
- 👨‍🏫 讲师管理 - 讲师档案
- 🛒 订单管理 - 订单处理
- 🎓 证书管理 - 证书发放
- 📅 排课管理 - 课程安排

**后台截图位置**: `screenshots/training-admin.png`
**前端截图位置**: `screenshots/training-frontend.png`

---

### 5. 开发者社区模板 (Dev-Community)

**适用场景**: 技术社区、开源项目、开发者平台

**界面特点**:
- GitHub风格，开发者友好
- 项目展示和协作功能
- Issue和PR管理
- 技术讨论区

**功能模块**:
- 💻 项目管理 - 开源项目管理
- 📝 文章管理 - 技术文章发布
- 🐛 Issue管理 - 问题追踪
- 🔀 PR管理 - 代码合并请求
- 👥 用户管理 - 社区成员
- 💬 讨论区 - 技术交流

**后台截图位置**: `screenshots/dev-community-admin.png`
**前端截图位置**: `screenshots/dev-community-frontend.png`

---

## 🔧 核心功能

### 后台管理功能

| 功能 | 说明 |
|------|------|
| 📊 控制中心 | 数据统计、快捷操作、最近动态 |
| 📝 内容管理 | 文章、分类、评论管理 |
| 👥 用户管理 | 用户注册、权限控制 |
| ⚙️ 系统设置 | 网站配置、密码修改 |
| 🎨 UI模板 | 一键切换界面风格 |
| 🧭 导航管理 | 自定义前端导航菜单 |

### 技术特性

| 特性 | 说明 |
|------|------|
| 🔐 安全认证 | JWT Token、密码加密 |
| 🚀 速率限制 | 防止暴力攻击 |
| ✅ 输入验证 | 防止SQL注入、XSS |
| 🛡️ 安全头 | CSP、X-Frame-Options等 |
| 📦 Docker部署 | 一键Docker化部署 |
| 💾 自动备份 | 定时数据库备份 |

---

## 📱 截图指南

### 如何截图

1. **后台管理截图**
   - 访问 `http://localhost:3000/x7k9m2p4`
   - 登录后截取控制中心页面
   - 切换不同模板后截取对应的导航菜单

2. **前端页面截图**
   - 访问 `http://localhost:3000`
   - 切换不同模板后截取首页
   - 截取文章列表、详情等页面

3. **截图保存位置**
   ```
   screenshots/
   ├── personal-admin.png
   ├── personal-frontend.png
   ├── school-admin.png
   ├── school-frontend.png
   ├── company-admin.png
   ├── company-frontend.png
   ├── training-admin.png
   ├── training-frontend.png
   ├── dev-community-admin.png
   └── dev-community-frontend.png
   ```

---

## 🚀 快速开始

### 环境要求

- Node.js 18+
- MongoDB 6.0+
- Docker (可选)

### 一键部署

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

## 📞 联系我们

- **微信**: XY5431008
- **官网**: https://xiaoyao.com
- **GitHub**: https://github.com/xiaoyao-lab

---

**逍遥安全实验室** © 2026
*专注网络安全研究和内容管理*
