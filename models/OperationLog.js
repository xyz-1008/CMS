const mongoose = require('mongoose');

const operationLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action: {
        type: String,
        required: true,
        enum: ['login', 'logout', 'create_article', 'update_article', 'delete_article', 'update_settings', 'create_user', 'enable_2fa', 'disable_2fa']
    },
    target: {
        type: String,
        default: ''
    },
    ip: {
        type: String,
        default: ''
    },
    userAgent: {
        type: String,
        default: ''
    },
    details: {
        type: Object,
        default: {}
    }
}, {
    timestamps: true
});

operationLogSchema.statics.log = async function(userId, action, target = '', req = null, details = {}) {
    return this.create({
        user: userId,
        action,
        target,
        ip: req?.ip || req?.headers?.['x-forwarded-for'] || '',
        userAgent: req?.headers?.['user-agent'] || '',
        details
    });
};

module.exports = mongoose.model('OperationLog', operationLogSchema);
