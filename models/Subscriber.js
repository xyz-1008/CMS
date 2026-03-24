const mongoose = require('mongoose');

const subscriberSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, '邮箱不能为空'],
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, '请输入有效的邮箱地址']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    subscribedAt: {
        type: Date,
        default: Date.now
    },
    unsubscribedAt: {
        type: Date
    },
    preferences: {
        newArticle: { type: Boolean, default: true },
        weekly: { type: Boolean, default: false }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Subscriber', subscriberSchema);
