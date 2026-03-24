const express = require('express');
const router = express.Router();
const User = require('../models/User');
const OperationLog = require('../models/OperationLog');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { body, validationResult } = require('express-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'admin-setup-secret';

// 输入验证中间件
const validateRegistration = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('用户名长度必须在3-30个字符之间')
        .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
        .withMessage('用户名只能包含字母、数字、下划线和中文'),
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('请输入有效的邮箱地址'),
    body('password')
        .isLength({ min: 6, max: 100 })
        .withMessage('密码长度必须在6-100个字符之间')
        .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
        .withMessage('密码必须包含字母和数字'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                success: false, 
                message: errors.array()[0].msg 
            });
        }
        next();
    }
];

const validateLogin = [
    body('username').trim().notEmpty().withMessage('请输入用户名'),
    body('password').notEmpty().withMessage('请输入密码'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                success: false, 
                message: errors.array()[0].msg 
            });
        }
        next();
    }
];

const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ success: false, message: '请先登录' });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: '无效的令牌' });
    }
};

const adminMiddleware = (req, res, next) => {
    if (req.user.role !== 'admin' && req.user.role !== 'editor') {
        return res.status(403).json({ success: false, message: '权限不足' });
    }
    next();
};

router.post('/register', validateRegistration, async (req, res) => {
    try {
        const { username, email, password, captchaId, captcha } = req.body;
        
        // 检查是否是第一个用户，如果是则设为管理员
        const userCount = await User.countDocuments();
        const isFirstUser = userCount === 0;
        
        const user = new User({ 
            username, 
            email, 
            password,
            role: isFirstUser ? 'admin' : 'user' // 第一个用户自动成为管理员
        });
        await user.save();
        
        await OperationLog.log(user._id, 'create_user', username, req);
        
        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({ 
            success: true, 
            data: { user: user.toJSON(), token } 
        });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/login', validateLogin, async (req, res) => {
    try {
        const { username, password, twoFactorToken } = req.body;
        
        const user = await User.findOne({ 
            $or: [{ email: username }, { username }] 
        });
        
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ 
                success: false, 
                message: '用户名或密码错误' 
            });
        }
        
        if (!user.isActive) {
            return res.status(401).json({ 
                success: false, 
                message: '账户已被禁用' 
            });
        }
        
        if (user.twoFactorEnabled) {
            if (!twoFactorToken) {
                return res.json({ 
                    success: true, 
                    require2FA: true,
                    message: '请输入双因素认证码' 
                });
            }
            
            if (!user.verify2FA(twoFactorToken)) {
                return res.status(401).json({ 
                    success: false, 
                    message: '双因素认证码错误' 
                });
            }
        }
        
        user.lastLogin = new Date();
        await user.save();
        
        await OperationLog.log(user._id, 'login', '', req);
        
        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role, twoFactorEnabled: user.twoFactorEnabled },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({ 
            success: true, 
            data: { user: user.toJSON(), token } 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/setup-admin', async (req, res) => {
    try {
        const { secret, username, email, password } = req.body;
        
        if (secret !== ADMIN_SECRET) {
            return res.status(403).json({ 
                success: false, 
                message: '无效的管理员设置密钥' 
            });
        }
        
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (existingAdmin) {
            return res.status(400).json({ 
                success: false, 
                message: '管理员账户已存在' 
            });
        }
        
        const user = new User({ 
            username, 
            email, 
            password, 
            role: 'admin' 
        });
        await user.save();
        
        await OperationLog.log(user._id, 'create_user', username, req);
        
        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({ 
            success: true, 
            data: { user: user.toJSON(), token } 
        });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: '用户不存在' 
            });
        }
        res.json({ success: true, data: user.toJSON() });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { bio, avatar } = req.body;
        const user = await User.findByIdAndUpdate(
            req.user.id,
            { bio, avatar },
            { new: true, runValidators: true }
        );
        res.json({ success: true, data: user.toJSON() });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.put('/password', authMiddleware, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user.id);
        
        if (!(await user.comparePassword(currentPassword))) {
            return res.status(400).json({ 
                success: false, 
                message: '当前密码错误' 
            });
        }
        
        user.password = newPassword;
        await user.save();
        
        res.json({ success: true, message: '密码已更新' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/2fa/setup', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        
        const secret = speakeasy.generateSecret({
            name: `TechBlog (${user.email})`,
            length: 20
        });
        
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
        
        res.json({ 
            success: true, 
            data: { 
                secret: secret.base32,
                qrCode: qrCodeUrl 
            } 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/2fa/enable', authMiddleware, async (req, res) => {
    try {
        const { secret, token } = req.body;
        
        const verified = speakeasy.totp.verify({
            secret: secret,
            encoding: 'base32',
            token: token
        });
        
        if (!verified) {
            return res.status(400).json({ 
                success: false, 
                message: '验证码错误' 
            });
        }
        
        const user = await User.findById(req.user.id);
        user.twoFactorEnabled = true;
        user.twoFactorSecret = secret;
        await user.save();
        
        await OperationLog.log(user._id, 'enable_2fa', '', req);
        
        res.json({ success: true, message: '双因素认证已启用' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/2fa/disable', authMiddleware, async (req, res) => {
    try {
        const { password } = req.body;
        const user = await User.findById(req.user.id);
        
        if (!(await user.comparePassword(password))) {
            return res.status(400).json({ 
                success: false, 
                message: '密码错误' 
            });
        }
        
        user.twoFactorEnabled = false;
        user.twoFactorSecret = '';
        await user.save();
        
        await OperationLog.log(user._id, 'disable_2fa', '', req);
        
        res.json({ success: true, message: '双因素认证已禁用' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.get('/logs', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        
        const logs = await OperationLog.find()
            .populate('user', 'username email')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);
        
        const total = await OperationLog.countDocuments();
        
        res.json({
            success: true,
            data: logs,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        
        const users = await User.find()
            .select('-password -twoFactorSecret -twoFactorBackupCodes')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);
        
        const total = await User.countDocuments();
        
        res.json({
            success: true,
            data: users,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.delete('/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: '用户不存在' });
        }
        res.json({ success: true, message: '用户已删除' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/logout', authMiddleware, async (req, res) => {
    try {
        await OperationLog.log(req.user.id, 'logout', '', req);
        res.json({ success: true, message: '已登出' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = { router, authMiddleware, adminMiddleware };
