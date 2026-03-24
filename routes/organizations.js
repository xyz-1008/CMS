const express = require('express');
const router = express.Router();
const Organization = require('../models/Organization');
const User = require('../models/User');
const { authMiddleware } = require('./auth');

router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const type = req.query.type;

        let query = { isActive: true };
        if (type) query.type = type;

        const orgs = await Organization.find(query)
            .populate('owner', 'username profile.avatar')
            .skip((page - 1) * limit)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Organization.countDocuments(query);

        res.json({
            success: true,
            data: orgs,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/:slug', async (req, res) => {
    try {
        const org = await Organization.findOne({ slug: req.params.slug })
            .populate('owner', 'username profile.avatar')
            .populate('members.user', 'username profile.avatar');

        if (!org) {
            return res.status(404).json({ success: false, message: '组织不存在' });
        }

        res.json({ success: true, data: org });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, type, description } = req.body;

        const existingOrg = await Organization.findOne({ owner: req.user.id });
        if (existingOrg) {
            return res.status(400).json({ success: false, message: '您已创建过组织' });
        }

        const org = new Organization({
            name,
            type,
            description,
            owner: req.user.id,
            members: [{ user: req.user.id, role: 'admin' }]
        });

        await org.save();

        await User.findByIdAndUpdate(req.user.id, { 
            organization: org._id,
            role: 'admin'
        });

        res.status(201).json({ success: true, data: org });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const org = await Organization.findById(req.params.id);

        if (!org) {
            return res.status(404).json({ success: false, message: '组织不存在' });
        }

        if (org.owner.toString() !== req.user.id && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        const updates = req.body;
        Object.keys(updates).forEach(key => {
            if (key !== 'owner' && key !== 'members') {
                org[key] = updates[key];
            }
        });

        await org.save();

        res.json({ success: true, data: org });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/:id/join', authMiddleware, async (req, res) => {
    try {
        const org = await Organization.findById(req.params.id);

        if (!org) {
            return res.status(404).json({ success: false, message: '组织不存在' });
        }

        if (!org.settings.allowRegister) {
            return res.status(400).json({ success: false, message: '该组织不允许自由加入' });
        }

        const alreadyMember = org.members.find(m => m.user.toString() === req.user.id);
        if (alreadyMember) {
            return res.status(400).json({ success: false, message: '已是组织成员' });
        }

        const role = req.body.role || 'member';

        org.members.push({ user: req.user.id, role });

        if (org.settings.requireApproval) {
            await org.save();
            return res.json({ success: true, message: '申请已提交，等待审核' });
        }

        await org.save();

        await User.findByIdAndUpdate(req.user.id, { organization: org._id });

        res.json({ success: true, message: '加入成功' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/:id/members/:userId/role', authMiddleware, async (req, res) => {
    try {
        const org = await Organization.findById(req.params.id);

        if (!org) {
            return res.status(404).json({ success: false, message: '组织不存在' });
        }

        if (org.owner.toString() !== req.user.id && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        const member = org.members.find(m => m.user.toString() === req.params.userId);
        if (!member) {
            return res.status(404).json({ success: false, message: '成员不存在' });
        }

        member.role = req.body.role;
        await org.save();

        res.json({ success: true, message: '角色已更新' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.delete('/:id/members/:userId', authMiddleware, async (req, res) => {
    try {
        const org = await Organization.findById(req.params.id);

        if (!org) {
            return res.status(404).json({ success: false, message: '组织不存在' });
        }

        if (org.owner.toString() !== req.user.id && req.user.role !== 'super_admin' && req.params.userId !== req.user.id) {
            return res.status(403).json({ success: false, message: '权限不足' });
        }

        org.members = org.members.filter(m => m.user.toString() !== req.params.userId);
        await org.save();

        await User.findByIdAndUpdate(req.params.userId, { $unset: { organization: 1 } });

        res.json({ success: true, message: '已移除成员' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

module.exports = router;
