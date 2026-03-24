const mongoose = require('mongoose');
const slugify = require('slugify');

const articleSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, '标题不能为空'],
        trim: true,
        maxlength: [200, '标题不能超过200个字符']
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true
    },
    content: {
        type: String,
        required: [true, '内容不能为空']
    },
    excerpt: {
        type: String,
        maxlength: [500, '摘要不能超过500个字符']
    },
    category: {
        type: String,
        required: [true, '分类不能为空']
    },
    tags: [{
        type: String,
        trim: true
    }],
    coverImage: {
        type: String,
        default: ''
    },
    author: {
        type: String,
        default: 'Admin'
    },
    status: {
        type: String,
        enum: ['draft', 'published'],
        default: 'draft'
    },
    views: {
        type: Number,
        default: 0
    },
    readTime: {
        type: Number,
        default: 5
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

articleSchema.pre('save', async function(next) {
    if (this.isModified('title')) {
        let baseSlug = slugify(this.title, { 
            lower: true, 
            strict: true,
            locale: 'zh'
        });
        
        if (!baseSlug || baseSlug.length === 0) {
            baseSlug = 'article';
        }
        
        let slug = baseSlug;
        let counter = 1;
        
        const Article = this.constructor;
        const existingArticle = await Article.findOne({ slug, _id: { $ne: this._id } });
        
        while (existingArticle) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }
        
        this.slug = slug;
    }
    if (this.isModified('content')) {
        const wordCount = this.content.replace(/\s/g, '').length;
        this.readTime = Math.ceil(wordCount / 500) || 1;
    }
    if (!this.excerpt && this.content) {
        this.excerpt = this.content.replace(/<[^>]*>/g, '').substring(0, 200) + '...';
    }
    next();
});

articleSchema.statics.findPublished = function() {
    return this.find({ status: 'published' }).sort({ createdAt: -1 });
};

articleSchema.methods.incrementViews = function() {
    this.views += 1;
    return this.save();
};

module.exports = mongoose.model('Article', articleSchema);
