const express = require('express');
const router = express.Router();
const Article = require('../models/Article');
const { authMiddleware, adminMiddleware } = require('./auth');

router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const search = req.query.search;
        const showAll = req.query.all === 'true';

        let query = {};
        
        if (!showAll) {
            query.status = 'published';
        }
        
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } },
                { tags: { $in: [new RegExp(search, 'i')] } }
            ];
        }

        const articles = await Article.find(query)
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Article.countDocuments(query);

        res.json({
            success: true,
            data: articles,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/:slug', async (req, res) => {
    try {
        let article = await Article.findOne({ 
            slug: req.params.slug, 
            status: 'published' 
        });

        if (!article && req.params.slug.match(/^[0-9a-fA-F]{24}$/)) {
            article = await Article.findById(req.params.slug);
        }

        if (!article) {
            return res.status(404).json({ 
                success: false, 
                message: '文章不存在' 
            });
        }

        await article.incrementViews();

        const prevArticle = await Article.findOne({
            status: 'published',
            _id: { $ne: article._id },
            createdAt: { $lt: article.createdAt }
        }).sort({ createdAt: -1 }).select('title slug');

        const nextArticle = await Article.findOne({
            status: 'published',
            _id: { $ne: article._id },
            createdAt: { $gt: article.createdAt }
        }).sort({ createdAt: 1 }).select('title slug');

        let relatedArticles = [];
        if (article.tags && article.tags.length > 0) {
            relatedArticles = await Article.find({
                status: 'published',
                _id: { $ne: article._id },
                tags: { $in: article.tags }
            }).sort({ createdAt: -1 }).limit(3).select('title slug createdAt');
        }

        if (relatedArticles.length < 3) {
            const sameCategory = await Article.find({
                status: 'published',
                _id: { $ne: article._id },
                category: article.category,
                _id: { $nin: relatedArticles.map(a => a._id) }
            }).sort({ createdAt: -1 }).limit(3 - relatedArticles.length).select('title slug createdAt');
            
            relatedArticles = [...relatedArticles, ...sameCategory];
        }

        if (relatedArticles.length < 3) {
            const recent = await Article.find({
                status: 'published',
                _id: { $ne: article._id },
                _id: { $nin: relatedArticles.map(a => a._id) }
            }).sort({ createdAt: -1 }).limit(3 - relatedArticles.length).select('title slug createdAt');
            
            relatedArticles = [...relatedArticles, ...recent];
        }

        res.json({ 
            success: true, 
            data: article,
            prev: prevArticle,
            next: nextArticle,
            related: relatedArticles
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const article = new Article({
            ...req.body,
            author: req.user.username
        });
        const savedArticle = await article.save();
        res.status(201).json({ success: true, data: savedArticle });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const article = await Article.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: Date.now() },
            { new: true, runValidators: true }
        );

        if (!article) {
            return res.status(404).json({ 
                success: false, 
                message: '文章不存在' 
            });
        }

        res.json({ success: true, data: article });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const article = await Article.findByIdAndDelete(req.params.id);

        if (!article) {
            return res.status(404).json({ 
                success: false, 
                message: '文章不存在' 
            });
        }

        res.json({ success: true, message: '文章已删除' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/category/:category', async (req, res) => {
    try {
        const articles = await Article.find({
            category: req.params.category,
            status: 'published'
        }).sort({ createdAt: -1 });

        res.json({ success: true, data: articles });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/tag/:tag', async (req, res) => {
    try {
        const articles = await Article.find({
            tags: req.params.tag,
            status: 'published'
        }).sort({ createdAt: -1 });

        res.json({ success: true, data: articles });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
