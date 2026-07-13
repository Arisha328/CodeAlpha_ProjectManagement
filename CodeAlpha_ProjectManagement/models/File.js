// models/File.js
const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    path: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  },
  { timestamps: true }
);

FileSchema.virtual('isImage').get(function isImage() {
  return /^image\//.test(this.mimeType);
});

FileSchema.set('toObject', { virtuals: true });
FileSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('File', FileSchema);
