const mongoose = require('mongoose');

const NavigationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    type: {
        type: String,
        enum: ['main', 'footer', 'admin'],
        default: 'main'
    },
    categories: [{
        id: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true
        },
        order: {
            type: Number,
            default: 0
        }
    }],
    items: [{
        id: {
            type: String,
            required: true
        },
        label: {
            type: String,
            required: true
        },
        url: {
            type: String,
            required: true
        },
        icon: {
            type: String
        },
        target: {
            type: String,
            enum: ['_self', '_blank'],
            default: '_self'
        },
        categoryId: {
            type: String
        },
        children: [{
            id: {
                type: String,
                required: true
            },
            label: {
                type: String,
                required: true
            },
            url: {
                type: String,
                required: true
            },
            icon: {
                type: String
            },
            target: {
                type: String,
                enum: ['_self', '_blank'],
                default: '_self'
            }
        }],
        order: {
            type: Number,
            default: 0
        },
        status: {
            type: String,
            enum: ['enabled', 'disabled'],
            default: 'enabled'
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

NavigationSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model('Navigation', NavigationSchema);