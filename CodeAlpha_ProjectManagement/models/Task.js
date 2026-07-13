// models/Task.js
const mongoose = require('mongoose');

const ChecklistItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    isDone: { type: Boolean, default: false },
  },
  { _id: true, timestamps: false }
);

const TaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true, maxlength: 150 },
    description: { type: String, trim: true, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    column: { type: String, required: true, default: 'To Do' },
    order: { type: Number, default: 0 },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['todo', 'in-progress', 'review', 'completed'],
      default: 'todo',
    },
    dueDate: { type: Date },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    labels: [{ type: String, trim: true }],
    checklist: [ChecklistItemSchema],
    estimatedHours: { type: Number, default: 0, min: 0 },
    attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'File' }],
    isArchived: { type: Boolean, default: false },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

TaskSchema.index({ title: 'text', description: 'text' });

TaskSchema.virtual('checklistProgress').get(function checklistProgress() {
  if (!this.checklist || this.checklist.length === 0) return 0;
  const done = this.checklist.filter((c) => c.isDone).length;
  return Math.round((done / this.checklist.length) * 100);
});

TaskSchema.set('toObject', { virtuals: true });
TaskSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Task', TaskSchema);
