const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const UITemplate = require('../models/UITemplate');
const { authMiddleware, adminMiddleware } = require('./auth');

const uploadsDir = path.join(__dirname, '../public/uploads/templates');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'template-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.html', '.htm'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('只支持 HTML 文件'));
        }
    },
    limits: { fileSize: 5 * 1024 * 1024 }
});

router.get('/list', async (req, res) => {
    try {
        const customTemplates = await UITemplate.find({}).sort({ createdAt: -1 });
        
        const builtInTemplates = [
            { key: 'personal', name: '个人博客', description: '深色极简风格', isCustom: false, color: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', icon: 'fa-user' },
            { key: 'school', name: '学校/教育机构', description: '蓝色专业风格', isCustom: false, color: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', icon: 'fa-graduation-cap' },
            { key: 'company', name: '公司/企业', description: '深色知识库风格', isCustom: false, color: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', icon: 'fa-building' },
            { key: 'training', name: '培训机构', description: '紫色活力风格', isCustom: false, color: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)', icon: 'fa-chalkboard-teacher' },
            { key: 'dev-community', name: '开发者社区', description: 'GitHub风格', isCustom: false, color: 'linear-gradient(135deg, #0d1117 0%, #161b22 100%)', icon: 'fa-code' },
            { key: 'company-dark', name: '企业官网', description: '深蓝科技风格', isCustom: false, color: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 100%)', icon: 'fa-landmark' },
            { key: 'school-green', name: '在线学堂', description: '清新绿色风格', isCustom: false, color: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', icon: 'fa-laptop' },
            { key: 'design-portfolio', name: '设计师作品集', description: '温暖珊瑚色调', isCustom: false, color: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)', icon: 'fa-palette' }
        ];
        
        res.json({ 
            success: true, 
            data: {
                builtIn: builtInTemplates,
                custom: customTemplates
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/upload', authMiddleware, adminMiddleware, upload.single('template'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: '请上传模板文件' });
        }
        
        const { name, description } = req.body;
        if (!name) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ success: false, message: '请输入模板名称' });
        }
        
        const htmlContent = fs.readFileSync(req.file.path, 'utf8');
        
        const key = 'custom-' + Date.now();
        
        const template = new UITemplate({
            name,
            key,
            description: description || '用户自定义模板',
            htmlContent,
            createdBy: req.user._id
        });
        
        await template.save();
        
        res.json({ 
            success: true, 
            data: {
                key: template.key,
                name: template.name,
                description: template.description,
                isCustom: true
            },
            message: '模板上传成功'
        });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/create', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { name, description, htmlContent, color, icon } = req.body;
        
        if (!name || !htmlContent) {
            return res.status(400).json({ success: false, message: '请填写模板名称和内容' });
        }
        
        const key = 'custom-' + Date.now();
        
        const template = new UITemplate({
            name,
            key,
            description: description || '用户自定义模板',
            htmlContent,
            color: color || 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
            icon: icon || 'fa-puzzle-piece',
            createdBy: req.user._id
        });
        
        await template.save();
        
        res.json({ 
            success: true, 
            data: {
                key: template.key,
                name: template.name,
                description: template.description,
                isCustom: true
            },
            message: '模板创建成功'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.delete('/:key', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const template = await UITemplate.findOneAndDelete({ key: req.params.key });
        
        if (!template) {
            return res.status(404).json({ success: false, message: '模板不存在' });
        }
        
        res.json({ success: true, message: '模板已删除' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/content/:key', async (req, res) => {
    try {
        const template = await UITemplate.findOne({ key: req.params.key });
        
        if (!template) {
            return res.status(404).json({ success: false, message: '模板不存在' });
        }
        
        res.json({ success: true, data: { htmlContent: template.htmlContent } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
