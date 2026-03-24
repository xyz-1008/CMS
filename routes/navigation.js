const express = require('express');
const router = express.Router();
const Navigation = require('../models/Navigation');
const { authMiddleware, adminMiddleware } = require('./auth');

// 获取导航配置
router.get('/:type', async (req, res) => {
    try {
        const { type } = req.params;
        const navigation = await Navigation.findOne({ type });
        
        if (!navigation) {
            // 返回默认导航配置
            const defaultNavigation = getDefaultNavigation(type);
            return res.json({ success: true, data: defaultNavigation });
        }
        
        res.json({ success: true, data: navigation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 获取所有导航配置
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const navigations = await Navigation.find();
        res.json({ success: true, data: navigations });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 创建或更新导航配置
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { name, type, categories, items } = req.body;
        
        const navigation = await Navigation.findOneAndUpdate(
            { type },
            { name, type, categories, items },
            { upsert: true, new: true }
        );
        
        res.json({ success: true, data: navigation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 删除导航配置
router.delete('/:type', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { type } = req.params;
        await Navigation.findOneAndDelete({ type });
        res.json({ success: true, message: '导航配置已删除' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 默认导航配置
function getDefaultNavigation(type) {
    switch (type) {
        case 'main':
            return {
                name: '主导航',
                type: 'main',
                items: [
                    {
                        id: 'home',
                        label: '首页',
                        url: '/',
                        icon: 'fas fa-home',
                        order: 0
                    },
                    {
                        id: 'courses',
                        label: '全部课程',
                        url: '/courses',
                        icon: 'fas fa-graduation-cap',
                        order: 1
                    },
                    {
                        id: 'learning-paths',
                        label: '学习路径',
                        url: '/learning-paths',
                        icon: 'fas fa-road',
                        order: 2
                    },
                    {
                        id: 'live-classes',
                        label: '直播课堂',
                        url: '/live-classes',
                        icon: 'fas fa-video',
                        order: 3
                    },
                    {
                        id: 'certification',
                        label: '认证考试',
                        url: '/certification',
                        icon: 'fas fa-certificate',
                        order: 4
                    },
                    {
                        id: 'corporate-training',
                        label: '企业培训',
                        url: '/corporate-training',
                        icon: 'fas fa-building',
                        order: 5
                    },
                    {
                        id: 'about',
                        label: '关于我们',
                        url: '/about',
                        icon: 'fas fa-info-circle',
                        order: 6
                    },
                    {
                        id: 'blog',
                        label: '技术博客',
                        url: '/blog-index',
                        icon: 'fas fa-blog',
                        order: 7
                    },
                    {
                        id: 'knowledge',
                        label: '企业知识库',
                        url: '/templates/company.html',
                        icon: 'fas fa-book',
                        order: 8
                    }
                ]
            };
        case 'footer':
            return {
                name: '页脚导航',
                type: 'footer',
                items: [
                    {
                        id: 'company',
                        label: '公司',
                        children: [
                            { id: 'footer-about', label: '关于我们', url: '/about' },
                            { id: 'footer-contact', label: '联系我们', url: '/contact' },
                            { id: 'footer-careers', label: '加入我们', url: '/careers' }
                        ]
                    },
                    {
                        id: 'services',
                        label: '服务',
                        children: [
                            { id: 'footer-cloud', label: '云计算服务', url: '/services/cloud' },
                            { id: 'footer-ai', label: '人工智能', url: '/services/ai' },
                            { id: 'footer-digital', label: '数字化转型', url: '/services/digital' }
                        ]
                    },
                    {
                        id: 'resources',
                        label: '资源',
                        children: [
                            { id: 'footer-blog', label: '技术博客', url: '/blog-index' },
                            { id: 'footer-docs', label: '文档中心', url: '/docs' },
                            { id: 'footer-support', label: '支持中心', url: '/support' }
                        ]
                    }
                ]
            };
        case 'admin':
            return {
                name: '后台导航',
                type: 'admin',
                items: [
                    {
                        id: 'dashboard',
                        label: '数据概览',
                        url: '#dashboard',
                        icon: 'fas fa-chart-line',
                        order: 0
                    },
                    {
                        id: 'articles',
                        label: '文章管理',
                        url: '#articles',
                        icon: 'fas fa-newspaper',
                        order: 1
                    },
                    {
                        id: 'users',
                        label: '用户管理',
                        url: '#users',
                        icon: 'fas fa-users',
                        order: 2
                    },
                    {
                        id: 'comments',
                        label: '评论管理',
                        url: '#comments',
                        icon: 'fas fa-comments',
                        order: 3
                    },
                    {
                        id: 'settings',
                        label: '系统设置',
                        url: '#settings',
                        icon: 'fas fa-cog',
                        order: 4
                    }
                ]
            };
        default:
            return {
                name: '导航',
                type: type,
                items: []
            };
    }
}

module.exports = router;