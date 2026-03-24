const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Subscriber = require('../models/Subscriber');

const captchaStore = new Map();

router.get('/captcha', (req, res) => {
    const captcha = crypto.randomInt(100000, 999999).toString();
    const captchaId = crypto.randomBytes(16).toString('hex');
    
    captchaStore.set(captchaId, { captcha, expires: Date.now() + 5 * 60 * 1000 });
    
    const width = 120;
    const height = 40;
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <rect width="100%" height="100%" fill="#1a1a2e"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
              font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#00d9ff">
            ${captcha.split('').join(' ')}
        </text>
        <line x1="0" y1="${Math.random() * height}" x2="${width}" y2="${Math.random() * height}" 
              stroke="#0f3460" stroke-width="1"/>
        <line x1="0" y1="${Math.random() * height}" x2="${width}" y2="${Math.random() * height}" 
              stroke="#0f3460" stroke-width="1"/>
    </svg>`;
    
    res.json({ success: true, data: { captchaId, svg } });
});

router.post('/captcha/verify', (req, res) => {
    const { captchaId, captcha } = req.body;
    const stored = captchaStore.get(captchaId);
    
    if (!stored) {
        return res.status(400).json({ success: false, message: '验证码已过期' });
    }
    
    if (Date.now() > stored.expires) {
        captchaStore.delete(captchaId);
        return res.status(400).json({ success: false, message: '验证码已过期' });
    }
    
    if (stored.captcha !== captcha) {
        return res.status(400).json({ success: false, message: '验证码错误' });
    }
    
    captchaStore.delete(captchaId);
    res.json({ success: true, message: '验证码正确' });
});

const emailTransporter = process.env.SMTP_HOST ? nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
}) : null;

router.post('/subscribe', async (req, res) => {
    try {
        const { email } = req.body;
        
        const existing = await Subscriber.findOne({ email });
        if (existing) {
            if (existing.isActive) {
                return res.status(400).json({ success: false, message: '该邮箱已订阅' });
            }
            existing.isActive = true;
            existing.unsubscribedAt = null;
            await existing.save();
            return res.json({ success: true, message: '订阅成功' });
        }
        
        const subscriber = new Subscriber({ email });
        await subscriber.save();
        
        res.json({ success: true, message: '订阅成功' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

router.post('/unsubscribe', async (req, res) => {
    try {
        const { email } = req.body;
        
        const subscriber = await Subscriber.findOne({ email });
        if (!subscriber) {
            return res.status(404).json({ success: false, message: '订阅记录不存在' });
        }
        
        subscriber.isActive = false;
        subscriber.unsubscribedAt = new Date();
        await subscriber.save();
        
        res.json({ success: true, message: '已取消订阅' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

async function sendNewArticleNotification(article) {
    if (!emailTransporter) return;
    
    const subscribers = await Subscriber.find({ isActive: true, 'preferences.newArticle': true });
    
    for (const subscriber of subscribers) {
        await emailTransporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: subscriber.email,
            subject: `新文章发布：${article.title}`,
            html: `
                <h2>${article.title}</h2>
                <p>${article.excerpt}</p>
                <a href="${process.env.BASE_URL}/article/${article.slug}">阅读全文</a>
                <hr>
                <p><a href="${process.env.BASE_URL}/unsubscribe?email=${subscriber.email}">取消订阅</a></p>
            `
        });
    }
}

module.exports = { router, captchaStore, sendNewArticleNotification };
