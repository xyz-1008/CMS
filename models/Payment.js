const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization'
    },
    orderNo: {
        type: String,
        unique: true
    },
    type: {
        type: String,
        enum: ['subscription', 'course', 'donation'],
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        default: 'CNY'
    },
    status: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['alipay', 'wechat', 'stripe', 'paypal']
    },
    paymentId: {
        type: String
    },
    paidAt: {
        type: Date
    },
    description: {
        type: String
    },
    metadata: {
        type: Object,
        default: {}
    }
}, {
    timestamps: true
});

paymentSchema.pre('save', function(next) {
    if (!this.orderNo) {
        this.orderNo = 'PAY' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();
    }
    next();
});

module.exports = mongoose.model('Payment', paymentSchema);
