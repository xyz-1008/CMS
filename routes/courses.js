const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const { authMiddleware } = require('./auth');

router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const organization = req.query.org;

        let query = { 'settings.isPublished': true };
        if (organization) query.organization = organization;

        const courses = await Course.find(query)
            .populate('instructor', 'username profile.avatar')
            .populate('organization', 'name logo')
            .skip((page - 1) * limit)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Course.countDocuments(query);

        res.json({
            success: true,
            data: courses,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/:slug', async (req, res) => {
    try {
        const course = await Course.findOne({ slug: req.params.slug })
            .populate('instructor', 'username profile.avatar profile.bio')
            .populate('assistants', 'username profile.avatar')
            .populate('organization', 'name logo')
            .populate('articles', 'title slug excerpt');

        if (!course) {
            return res.status(404).json({ success: false, message: '课程不存在' });
        }

        res.json({ success: true, data: course });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        if (!req.user.hasPermission('create_course') && req.user.role !== 'admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        const { title, description, category, level, price, organization } = req.body;

        const course = new Course({
            title,
            description,
            category,
            level,
            price,
            instructor: req.user.id,
            organization: organization || req.user.organization
        });

        await course.save();

        res.status(201).json({ success: true, data: course });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ success: false, message: '课程不存在' });
        }

        if (course.instructor.toString() !== req.user.id && 
            req.user.role !== 'admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        const updates = req.body;
        Object.keys(updates).forEach(key => {
            course[key] = updates[key];
        });

        await course.save();

        res.json({ success: true, data: course });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/:id/enroll', authMiddleware, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ success: false, message: '课程不存在' });
        }

        const alreadyEnrolled = course.students.find(s => s.user.toString() === req.user.id);
        if (alreadyEnrolled) {
            return res.status(400).json({ success: false, message: '已报名该课程' });
        }

        course.students.push({ user: req.user.id });
        course.stats.enrolledCount += 1;
        await course.save();

        res.json({ success: true, message: '报名成功' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/:id/lessons', authMiddleware, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ success: false, message: '课程不存在' });
        }

        if (course.instructor.toString() !== req.user.id && 
            req.user.role !== 'admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        const lesson = req.body;
        lesson.order = course.lessons.length;
        course.lessons.push(lesson);

        await course.save();

        res.json({ success: true, data: course });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ success: false, message: '课程不存在' });
        }

        if (course.instructor.toString() !== req.user.id && 
            req.user.role !== 'admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        await course.deleteOne();

        res.json({ success: true, message: '课程已删除' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

module.exports = router;
