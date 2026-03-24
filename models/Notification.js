const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    type: {
        type: String,
        enum: ['system', 'article', 'course', 'comment', 'mention', 'payment', 'warning'],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    content: {
        type: String
    },
    link: {
        type: String
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: {
        type: Date
    },
    metadata: {
        type: Object,
        default: {}
    }
}, {
    timestamps: true
});

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

notificationSchema.statics.send = async function(recipientId, type, title, content, link = '', metadata = {}) {
    return this.create({
        recipient: recipientId,
        type,
        title,
        content,
        link,
        metadata
    });
};

notificationSchema.statics.markAsRead = async function(notificationId) {
    return this.findByIdAndUpdate(notificationId, { isRead: true, readAt: new Date() });
};

module.exports = mongoose.model('Notification', notificationSchema);
