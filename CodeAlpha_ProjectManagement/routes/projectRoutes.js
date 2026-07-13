// routes/projectRoutes.js
const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');
const teamController = require('../controllers/teamController');
const { ensureAuthenticated } = require('../middleware/auth');

router.use(ensureAuthenticated);

// Projects
router.get('/', projectController.list);
router.get('/new', projectController.newForm);
router.post('/', projectController.create);
router.get('/:id', projectController.show);
router.get('/:id/edit', projectController.editForm);
router.put('/:id', projectController.update);
router.delete('/:id', projectController.remove);

// Team (per project)
router.get('/:id/team', projectController.teamPage);
router.post('/:id/invite', projectController.inviteMember);
router.delete('/:id/members/:userId', projectController.removeMember);
router.patch('/:id/members/:userId/role', teamController.updateRole);

// Tasks nested under a project
router.post('/:projectId/tasks', taskController.create);

module.exports = router;
