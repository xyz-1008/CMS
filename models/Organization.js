const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, '组织名称不能为空'],
        trim: true,
        maxlength: [100, '组织名称最多100个字符']
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true
    },
    type: {
        type: String,
        enum: ['school', 'company', 'training', 'personal'],
        default: 'personal'
    },
    logo: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        maxlength: [500, '描述最多500个字符']
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    members: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['admin', 'teacher', 'student', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now }
    }],
    settings: {
        allowRegister: { type: Boolean, default: true },
        requireApproval: { type: Boolean, default: false },
        maxMembers: { type: Number, default: 100 },
        theme: { type: String, default: 'default' },
        customDomain: { type: String, default: '' }
    },
    subscription: {
        plan: { type: String, enum: ['free', 'basic', 'pro', 'enterprise'], default: 'free' },
        expiresAt: { type: Date },
        features: {
            maxArticles: { type: Number, default: 100 },
            maxMembers: { type: Number, default: 10 },
            customDomain: { type: Boolean, default: false },
            advancedAnalytics: { type: Boolean, default: false },
            prioritySupport: { type: Boolean, default: false }
        }
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

organizationSchema.pre('save', async function(next) {
    if (!this.slug) {
        const slugify = require('slugify');
        this.slug = slugify(this.name, { lower: true, strict: true }) + '-' + Date.now().toString(36);
    }
    next();
});

module.exports = mongoose.model('Organization', organizationSchema);
