// routes/taskRoutes.js
const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const commentController = require('../controllers/commentController');
const { ensureAuthenticated } = require('../middleware/auth');
const { uploadAttachment } = require('../middleware/upload');

router.use(ensureAuthenticated);

router.get('/:id', taskController.getOne);
router.put('/:id', taskController.update);
router.delete('/:id', taskController.remove);

router.patch('/:id/move', taskController.move);
router.patch('/:id/complete', taskController.toggleComplete);
router.post('/:id/duplicate', taskController.duplicate);
router.patch('/:id/archive', taskController.archive);

router.post('/:id/checklist', taskController.addChecklistItem);
router.patch('/:id/checklist', taskController.toggleChecklistItem);

router.post('/:id/attachments', uploadAttachment.single('attachment'), taskController.uploadAttachment);

// Comments nested under a task
router.get('/:taskId/comments', commentController.list);
router.post('/:taskId/comments', commentController.create);

module.exports = router;
