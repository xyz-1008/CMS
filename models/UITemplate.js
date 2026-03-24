const mongoose = require('mongoose');

const uiTemplateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    key: {
        type: String,
        required: true,
        unique: true
    },
    description: {
        type: String,
        default: ''
    },
    htmlContent: {
        type: String,
        required: true
    },
    isCustom: {
        type: Boolean,
        default: true
    },
    color: {
        type: String,
        default: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)'
    },
    icon: {
        type: String,
        default: 'fa-puzzle-piece'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('UITemplate', uiTemplateSchema);
