const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const speakeasy = require('speakeasy');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, '用户名不能为空'],
        unique: true,
        trim: true,
        minlength: [3, '用户名至少3个字符'],
        maxlength: [30, '用户名最多30个字符']
    },
    email: {
        type: String,
        required: [true, '邮箱不能为空'],
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, '请输入有效的邮箱地址']
    },
    password: {
        type: String,
        required: [true, '密码不能为空'],
        minlength: [6, '密码至少6个字符']
    },
    role: {
        type: String,
        enum: ['super_admin', 'admin', 'teacher', 'student', 'member', 'user'],
        default: 'user'
    },
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization'
    },
    profile: {
        realName: { type: String, default: '' },
        avatar: { type: String, default: '' },
        bio: { type: String, maxlength: [200, '个人简介最多200个字符'] },
        phone: { type: String, default: '' },
        school: { type: String, default: '' },
        grade: { type: String, default: '' },
        company: { type: String, default: '' },
        position: { type: String, default: '' }
    },
    settings: {
        language: { type: String, default: 'zh-CN' },
        theme: { type: String, default: 'dark' },
        emailNotifications: { type: Boolean, default: true },
        articleNotifications: { type: Boolean, default: true }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    lastLogin: {
        type: Date
    },
    twoFactorEnabled: {
        type: Boolean,
        default: false
    },
    twoFactorSecret: {
        type: String,
        default: ''
    },
    twoFactorBackupCodes: [{
        type: String
    }],
    emailVerifyToken: {
        type: String
    },
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpires: {
        type: Date
    }
}, {
    timestamps: true
});

userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.verify2FA = function(token) {
    return speakeasy.totp.verify({
        secret: this.twoFactorSecret,
        encoding: 'base32',
        token: token
    });
};

userSchema.methods.hasPermission = function(permission) {
    const permissions = {
        super_admin: ['all'],
        admin: ['manage_users', 'manage_articles', 'manage_courses', 'manage_settings', 'view_analytics'],
        teacher: ['create_article', 'edit_own_article', 'create_course', 'manage_own_course', 'grade_students'],
        student: ['view_courses', 'submit_assignments', 'comment'],
        member: ['view_articles', 'comment'],
        user: ['view_articles']
    };
    
    const userPerms = permissions[this.role] || [];
    return userPerms.includes('all') || userPerms.includes(permission);
};

userSchema.methods.toJSON = function() {
    const user = this.toObject();
    delete user.password;
    delete user.twoFactorSecret;
    delete user.twoFactorBackupCodes;
    delete user.emailVerifyToken;
    delete user.resetPasswordToken;
    return user;
};

module.exports = mongoose.model('User', userSchema);
