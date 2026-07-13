// models/Project.js
const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    icon: { type: String, default: '📁' },
    color: { type: String, default: '#4361ee' }, // royal blue default
    status: {
      type: String,
      enum: ['active', 'on-hold', 'completed', 'archived'],
      default: 'active',
    },
    deadline: { type: Date },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['owner', 'manager', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    columns: {
      type: [String],
      default: ['To Do', 'In Progress', 'Review', 'Completed'],
    },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ProjectSchema.index({ name: 'text', description: 'text' });

ProjectSchema.virtual('progress').get(function getProgress() {
  return this._progress || 0;
});

ProjectSchema.methods.isMember = function isMember(userId) {
  return (
    this.owner.toString() === userId.toString() ||
    this.members.some((m) => m.user.toString() === userId.toString())
  );
};

ProjectSchema.methods.memberRole = function memberRole(userId) {
  if (this.owner.toString() === userId.toString()) return 'owner';
  const m = this.members.find((mm) => mm.user.toString() === userId.toString());
  return m ? m.role : null;
};

module.exports = mongoose.model('Project', ProjectSchema);
