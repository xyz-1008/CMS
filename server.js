require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const articleRoutes = require('./routes/articles');
const { router: authRoutes, authMiddleware, adminMiddleware } = require('./routes/auth');
const { router: commonRoutes } = require('./routes/common');
const courseRoutes = require('./routes/courses');
const organizationRoutes = require('./routes/organizations');
const notificationRoutes = require('./routes/notifications');
const uiTemplateRoutes = require('./routes/ui-templates');
const genericRoutes = require('./routes/generic');
const uploadRoutes = require('./routes/upload');

const app = express();

// 安全配置
const allowedOrigins = process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
            callback(null, true);
        } else {
            callback(new Error('不允许的来源'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// 安全头
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.removeHeader('X-Powered-By');
    next();
});

// 速率限制
const rateLimit = require('express-rate-limit');
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { success: false, message: '请求过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: '请求过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/', apiLimiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/articles', articleRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/common', commonRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ui-templates', uiTemplateRoutes);
app.use('/api/data', genericRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/comments', require('./routes/comments'));
app.use('/api/navigation', require('./routes/navigation'));

app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: '服务正常运行',
        mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

app.get('/api/stats', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const Article = require('./models/Article');
        const User = require('./models/User');
        const Course = require('./models/Course');
        const Organization = require('./models/Organization');

        const [articleCount, userCount, courseCount, orgCount, publishedArticles, totalViews] = await Promise.all([
            Article.countDocuments(),
            User.countDocuments(),
            Course.countDocuments(),
            Organization.countDocuments(),
            Article.countDocuments({ status: 'published' }),
            Article.aggregate([{ $group: { _id: null, total: { $sum: '$views' } } }])
        ]);

        res.json({
            success: true,
            data: {
                articles: articleCount,
                users: userCount,
                courses: courseCount,
                organizations: orgCount,
                publishedArticles,
                totalViews: totalViews[0]?.total || 0
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/docs', (req, res) => {
    res.json({
        name: '逍遥安全实验室 API',
        version: '2.0.0',
        description: '逍遥安全实验室博客系统 API 文档 - 支持多租户、课程管理、支付集成',
        copyright: 'Copyright © 逍遥安全实验室团队. All Rights Reserved.',
        baseUrl: '/api',
        endpoints: {
            auth: {
                'POST /api/auth/register': { description: '用户注册', body: { username: 'string', email: 'string', password: 'string' } },
                'POST /api/auth/login': { description: '用户登录', body: { username: 'string', password: 'string', twoFactorToken: 'string (可选)' } },
                'POST /api/auth/setup-admin': { description: '创建管理员', body: { secret: 'string', username: 'string', email: 'string', password: 'string' } },
                'GET /api/auth/me': { description: '获取当前用户信息', auth: true },
                'PUT /api/auth/profile': { description: '更新个人资料', auth: true, body: { bio: 'string', avatar: 'string' } },
                'PUT /api/auth/password': { description: '修改密码', auth: true, body: { currentPassword: 'string', newPassword: 'string' } },
                'POST /api/auth/2fa/setup': { description: '设置双因素认证', auth: true },
                'POST /api/auth/2fa/enable': { description: '启用双因素认证', auth: true, body: { secret: 'string', token: 'string' } },
                'POST /api/auth/2fa/disable': { description: '禁用双因素认证', auth: true, body: { password: 'string' } },
                'GET /api/auth/logs': { description: '获取操作日志', auth: true, admin: true },
                'POST /api/auth/logout': { description: '登出', auth: true }
            },
            articles: {
                'GET /api/articles': { description: '获取文章列表', query: { page: 'number', limit: 'number', search: 'string' } },
                'GET /api/articles/:slug': { description: '获取文章详情' },
                'POST /api/articles': { description: '创建文章', auth: true, body: { title: 'string', content: 'string', category: 'string', tags: 'array', status: 'string' } },
                'PUT /api/articles/:id': { description: '更新文章', auth: true, body: { title: 'string', content: 'string', category: 'string', tags: 'array', status: 'string' } },
                'DELETE /api/articles/:id': { description: '删除文章', auth: true }
            },
            courses: {
                'GET /api/courses': { description: '获取课程列表', query: { page: 'number', limit: 'number', org: 'string' } },
                'GET /api/courses/:slug': { description: '获取课程详情' },
                'POST /api/courses': { description: '创建课程', auth: true, body: { title: 'string', description: 'string', category: 'string', level: 'string' } },
                'PUT /api/courses/:id': { description: '更新课程', auth: true },
                'POST /api/courses/:id/enroll': { description: '报名课程', auth: true },
                'POST /api/courses/:id/lessons': { description: '添加课时', auth: true },
                'DELETE /api/courses/:id': { description: '删除课程', auth: true }
            },
            organizations: {
                'GET /api/organizations': { description: '获取组织列表', query: { page: 'number', limit: 'number', type: 'string' } },
                'GET /api/organizations/:slug': { description: '获取组织详情' },
                'POST /api/organizations': { description: '创建组织', auth: true, body: { name: 'string', type: 'string', description: 'string' } },
                'PUT /api/organizations/:id': { description: '更新组织', auth: true },
                'POST /api/organizations/:id/join': { description: '加入组织', auth: true },
                'POST /api/organizations/:id/members/:userId/role': { description: '修改成员角色', auth: true },
                'DELETE /api/organizations/:id/members/:userId': { description: '移除成员', auth: true }
            },
            notifications: {
                'GET /api/notifications': { description: '获取通知列表', auth: true },
                'GET /api/notifications/unread-count': { description: '获取未读数量', auth: true },
                'PUT /api/notifications/:id/read': { description: '标记已读', auth: true },
                'PUT /api/notifications/read-all': { description: '全部已读', auth: true },
                'DELETE /api/notifications/:id': { description: '删除通知', auth: true }
            },
            common: {
                'GET /api/common/captcha': { description: '获取验证码' },
                'POST /api/common/captcha/verify': { description: '验证验证码', body: { captchaId: 'string', captcha: 'string' } },
                'POST /api/common/subscribe': { description: '订阅邮件', body: { email: 'string' } },
                'POST /api/common/unsubscribe': { description: '取消订阅', body: { email: 'string' } }
            },
            stats: {
                'GET /api/stats': { description: '获取统计数据', auth: true, admin: true },
                'GET /api/health': { description: '健康检查' }
            }
        }
    });
});

app.get('/', async (req, res) => {
    try {
        const Setting = require('./models/Setting');
        const templateSetting = await Setting.findOne({ key: 'selectedTemplate' });
        const template = templateSetting?.value || 'personal';
        
        const templateFiles = {
            'personal': 'templates/personal.html',
            'school': 'templates/school.html',
            'company': 'templates/company.html',
            'training': 'templates/training.html',
            'dev-community': 'templates/dev-community.html',
            'company-dark': 'templates/company-dark.html',
            'school-green': 'templates/school-green.html',
            'design-portfolio': 'templates/design-portfolio.html'
        };
        
        const templateFile = templateFiles[template] || templateFiles['personal'];
        res.sendFile(path.join(__dirname, 'public', templateFile));
    } catch (error) {
        res.sendFile(path.join(__dirname, 'public', 'blog-index.html'));
    }
});

app.get('/api/template', async (req, res) => {
    try {
        const Setting = require('./models/Setting');
        const templateSetting = await Setting.findOne({ key: 'selectedTemplate' });
        res.json({ 
            success: true, 
            data: { template: templateSetting?.value || 'personal' }
        });
    } catch (error) {
        res.json({ success: true, data: { template: 'personal' } });
    }
});

app.post('/api/template', async (req, res) => {
    try {
        const { template } = req.body;
        const validTemplates = ['personal', 'school', 'company', 'training', 'dev-community', 'company-dark', 'school-green', 'design-portfolio'];
        
        const UITemplate = require('./models/UITemplate');
        const customTemplate = await UITemplate.findOne({ key: template });
        
        if (customTemplate) {
            validTemplates.push(template);
        }
        
        const Setting = require('./models/Setting');
        await Setting.findOneAndUpdate(
            { key: 'selectedTemplate' },
            { key: 'selectedTemplate', value: template },
            { upsert: true, new: true }
        );
        
        res.json({ success: true, data: { template } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/settings', async (req, res) => {
    try {
        const Setting = require('./models/Setting');
        const settings = await Setting.find({});
        const settingsObj = {};
        settings.forEach(s => {
            settingsObj[s.key] = s.value;
        });
        res.json({ success: true, data: settingsObj });
    } catch (error) {
        res.json({ success: true, data: {} });
    }
});

app.post('/api/settings', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const Setting = require('./models/Setting');
        const updates = req.body;
        
        for (const [key, value] of Object.entries(updates)) {
            await Setting.findOneAndUpdate(
                { key },
                { key, value },
                { upsert: true, new: true }
            );
        }
        
        res.json({ success: true, message: '设置已保存' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/settings/avatar', authMiddleware, async (req, res) => {
    try {
        const { avatar } = req.body;
        const Setting = require('./models/Setting');
        
        await Setting.findOneAndUpdate(
            { key: 'adminAvatar' },
            { key: 'adminAvatar', value: avatar },
            { upsert: true, new: true }
        );
        
        res.json({ success: true, message: '头像已更新' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/settings/logo', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { logo } = req.body;
        const Setting = require('./models/Setting');
        
        await Setting.findOneAndUpdate(
            { key: 'siteLogo' },
            { key: 'siteLogo', value: logo },
            { upsert: true, new: true }
        );
        
        res.json({ success: true, message: 'LOGO已更新' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/settings/logo', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const Setting = require('./models/Setting');
        await Setting.findOneAndDelete({ key: 'siteLogo' });
        res.json({ success: true, message: 'LOGO已恢复默认' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

const customAdminPaths = new Map();
const defaultAdminPath = 'x7k9m2p4';

app.get('/api/admin/path', (req, res) => {
    const paths = Array.from(customAdminPaths.keys());
    const currentPath = paths.length > 0 ? paths[paths.length - 1] : defaultAdminPath;
    res.json({ success: true, data: { path: currentPath, defaultPath: defaultAdminPath } });
});

app.post('/api/admin/set-path', (req, res) => {
    const { path } = req.body;
    
    if (!path || !/^[a-zA-Z0-9\-]{3,30}$/.test(path)) {
        return res.status(400).json({ success: false, message: '路径格式不正确' });
    }
    
    const reservedPaths = ['api', 'public', 'login', 'install', 'about', 'article', 'course', 'org', 'rss', 'sitemap', 'robots', 'templates'];
    if (reservedPaths.includes(path.toLowerCase())) {
        return res.status(400).json({ success: false, message: '该路径已被系统保留' });
    }
    
    customAdminPaths.set(path, true);
    
    res.json({ success: true, data: { path } });
});

app.get('/api/admin/paths', (req, res) => {
    res.json({ success: true, data: Array.from(customAdminPaths.keys()) });
});

app.use((req, res, next) => {
    const reqPath = req.path.slice(1);
    
    if (customAdminPaths.has(reqPath)) {
        return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
    }
    
    if (reqPath === defaultAdminPath) {
        return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
    }
    
    next();
});

app.get('/install', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'install.html'));
});

app.get('/course/:slug', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'course.html'));
});

app.get('/org/:slug', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'organization.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/article/:slug', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'article.html'));
});

app.get('/blog-index', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'blog-index.html'));
});

app.get('/rss.xml', async (req, res) => {
    try {
        const Article = require('./models/Article');
        const articles = await Article.find({ status: 'published' })
            .sort({ createdAt: -1 })
            .limit(20);

        const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
        
        const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
    <title>逍遥安全实验室</title>
    <link>${baseUrl}</link>
    <description>逍遥安全实验室 - 技术博客</description>
    <copyright>Copyright © 逍遥安全实验室团队. All Rights Reserved.</copyright>
    <language>zh-CN</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    ${articles.map(article => `
    <item>
        <title><![CDATA[${article.title}]]></title>
        <link>${baseUrl}/article/${article.slug}</link>
        <guid isPermaLink="true">${baseUrl}/article/${article.slug}</guid>
        <description><![CDATA[${article.excerpt || ''}]]></description>
        <pubDate>${article.createdAt.toRFC822()}</pubDate>
        <category>${article.category}</category>
    </item>
    `).join('')}
</channel>
</rss>`;

        res.set('Content-Type', 'application/xml');
        res.send(rss);
    } catch (error) {
        res.status(500).send('生成RSS失败');
    }
});

app.get('/sitemap.xml', async (req, res) => {
    try {
        const Article = require('./models/Article');
        const articles = await Article.find({ status: 'published' }).select('slug updatedAt');
        
        const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
        
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>${baseUrl}/</loc>
        <changefreq>daily</changefreq>
        <priority>1.0</priority>
    </url>
    <url>
        <loc>${baseUrl}/about</loc>
        <changefreq>monthly</changefreq>
        <priority>0.5</priority>
    </url>
    ${articles.map(article => `
    <url>
        <loc>${baseUrl}/article/${article.slug}</loc>
        <lastmod>${article.updatedAt.toISOString()}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
    </url>
    `).join('')}
</urlset>`;

        res.set('Content-Type', 'application/xml');
        res.send(sitemap);
    } catch (error) {
        res.status(500).send('生成Sitemap失败');
    }
});

app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    res.set('Content-Type', 'text/plain');
    res.send(`User-agent: *
Allow: /
Disallow: /x7k9m2p4
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml
`);
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: '服务器内部错误', error: err.message });
});

const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('MongoDB 连接成功');
        app.listen(PORT, () => {
            console.log(`服务器运行在 http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB 连接失败:', err.message);
    });
