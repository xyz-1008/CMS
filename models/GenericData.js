const mongoose = require('mongoose');

const GenericDataSchema = new mongoose.Schema({
    type: { type: String, required: true, index: true },
    scene: { type: String, required: true, index: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

GenericDataSchema.index({ type: 1, scene: 1 });

module.exports = mongoose.model('GenericData', GenericDataSchema);
