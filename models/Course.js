const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, '课程名称不能为空'],
        trim: true,
        maxlength: [100, '课程名称最多100个字符']
    },
    slug: {
        type: String,
        unique: true
    },
    description: {
        type: String,
        maxlength: [1000, '描述最多1000个字符']
    },
    cover: {
        type: String,
        default: ''
    },
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization'
    },
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assistants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    students: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        enrolledAt: { type: Date, default: Date.now },
        progress: { type: Number, default: 0 },
        lastAccessedAt: { type: Date }
    }],
    lessons: [{
        title: { type: String, required: true },
        content: { type: String },
        videoUrl: { type: String },
        duration: { type: Number },
        order: { type: Number, default: 0 },
        isPublished: { type: Boolean, default: false }
    }],
    articles: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Article'
    }],
    category: {
        type: String,
        default: 'general'
    },
    level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'beginner'
    },
    price: {
        amount: { type: Number, default: 0 },
        currency: { type: String, default: 'CNY' },
        isFree: { type: Boolean, default: true }
    },
    settings: {
        isPublished: { type: Boolean, default: false },
        allowEnroll: { type: Boolean, default: true },
        requireApproval: { type: Boolean, default: false },
        certificateEnabled: { type: Boolean, default: false }
    },
    stats: {
        enrolledCount: { type: Number, default: 0 },
        completedCount: { type: Number, default: 0 },
        rating: { type: Number, default: 0 },
        ratingCount: { type: Number, default: 0 }
    }
}, {
    timestamps: true
});

courseSchema.pre('save', async function(next) {
    if (!this.slug) {
        const slugify = require('slugify');
        this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + Date.now().toString(36);
    }
    next();
});

module.exports = mongoose.model('Course', courseSchema);
