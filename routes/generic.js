const express = require('express');
const router = express.Router();
const GenericData = require('../models/GenericData');
const { authMiddleware } = require('./auth');

router.get('/:type/:scene?', async (req, res) => {
    try {
        const { type, scene } = req.params;
        const { page = 1, limit = 20 } = req.query;
        
        const query = { type };
        if (scene) query.scene = scene;
        
        const data = await GenericData.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));
        
        const total = await GenericData.countDocuments(query);
        
        const items = data.map(item => ({
            _id: item._id,
            ...item.data,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
        }));
        
        res.json({
            success: true,
            data: {
                items,
                total,
                page: parseInt(page),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/:type/:scene', authMiddleware, async (req, res) => {
    try {
        const { type, scene } = req.params;
        const data = req.body;
        
        const genericData = new GenericData({
            type,
            scene,
            data,
            createdBy: req.user.id
        });
        
        await genericData.save();
        
        res.json({ 
            success: true, 
            data: {
                _id: genericData._id,
                ...data,
                createdAt: genericData.createdAt
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.put('/:type/:scene/:id', authMiddleware, async (req, res) => {
    try {
        const { type, scene, id } = req.params;
        const data = req.body;
        
        const genericData = await GenericData.findOneAndUpdate(
            { _id: id, type, scene },
            { data, updatedAt: Date.now() },
            { new: true }
        );
        
        if (!genericData) {
            return res.status(404).json({ success: false, message: '数据不存在' });
        }
        
        res.json({ 
            success: true, 
            data: {
                _id: genericData._id,
                ...data,
                updatedAt: genericData.updatedAt
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.delete('/:type/:scene/:id', authMiddleware, async (req, res) => {
    try {
        const { type, scene, id } = req.params;
        
        const genericData = await GenericData.findOneAndDelete({ 
            _id: id, 
            type, 
            scene 
        });
        
        if (!genericData) {
            return res.status(404).json({ success: false, message: '数据不存在' });
        }
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
