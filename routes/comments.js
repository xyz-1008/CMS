const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const { authMiddleware, adminMiddleware } = require('./auth');

// 获取文章评论
router.get('/:slug', async (req, res) => {
    try {
        const { slug } = req.params;
        const comments = await Comment.find({
            articleSlug: slug,
            status: 'approved',
            parentId: null
        }).populate('author', 'username avatar').sort({ createdAt: -1 });

        res.json({ success: true, data: comments });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 创建评论
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { articleId, articleSlug, content, parentId } = req.body;
        const user = req.user;

        const comment = new Comment({
            articleId,
            articleSlug,
            author: user._id,
            authorName: user.username,
            authorEmail: user.email,
            content,
            parentId
        });

        await comment.save();

        if (parentId) {
            await Comment.findByIdAndUpdate(parentId, {
                $push: { replies: comment._id }
            });
        }

        res.json({ success: true, data: comment });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 点赞评论
router.post('/:id/like', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const comment = await Comment.findById(id);
        if (!comment) {
            return res.status(404).json({ success: false, message: '评论不存在' });
        }

        if (comment.likedBy.includes(userId)) {
            // 取消点赞
            await Comment.findByIdAndUpdate(id, {
                $pull: { likedBy: userId },
                $inc: { likes: -1 }
            });
            res.json({ success: true, data: { liked: false, likes: comment.likes - 1 } });
        } else {
            // 添加点赞
            await Comment.findByIdAndUpdate(id, {
                $push: { likedBy: userId },
                $inc: { likes: 1 }
            });
            res.json({ success: true, data: { liked: true, likes: comment.likes + 1 } });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 删除评论
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const comment = await Comment.findById(id);
        if (!comment) {
            return res.status(404).json({ success: false, message: '评论不存在' });
        }

        // 只有作者或管理员可以删除评论
        if (comment.author.toString() !== userId.toString() && !req.user.isAdmin) {
            return res.status(403).json({ success: false, message: '无权限删除此评论' });
        }

        // 删除回复
        if (comment.replies.length > 0) {
            await Comment.deleteMany({ _id: { $in: comment.replies } });
        }

        // 从父评论中移除
        if (comment.parentId) {
            await Comment.findByIdAndUpdate(comment.parentId, {
                $pull: { replies: id }
            });
        }

        await Comment.findByIdAndDelete(id);
        res.json({ success: true, message: '评论已删除' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 管理员操作
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        const query = status ? { status } : {};

        const comments = await Comment.find(query)
            .populate('author', 'username')
            .populate('articleId', 'title slug')
            .skip((page - 1) * limit)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Comment.countDocuments(query);

        res.json({ 
            success: true, 
            data: comments,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 更新评论状态
router.put('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const comment = await Comment.findByIdAndUpdate(id, { status }, { new: true });
        if (!comment) {
            return res.status(404).json({ success: false, message: '评论不存在' });
        }

        res.json({ success: true, data: comment });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 获取评论回复
router.get('/replies/:commentId', async (req, res) => {
    try {
        const { commentId } = req.params;
        const replies = await Comment.find({
            parentId: commentId,
            status: 'approved'
        }).populate('author', 'username avatar').sort({ createdAt: 1 });

        res.json({ success: true, data: replies });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;