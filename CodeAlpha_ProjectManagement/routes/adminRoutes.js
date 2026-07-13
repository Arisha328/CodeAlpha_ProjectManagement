// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { ensureAuthenticated, ensureAdmin } = require('../middleware/auth');

router.use(ensureAuthenticated, ensureAdmin);

router.get('/', adminController.dashboard);

router.get('/users', adminController.manageUsers);
router.patch('/users/:id/role', adminController.updateUserRole);
router.patch('/users/:id/toggle-active', adminController.toggleUserActive);
router.delete('/users/:id', adminController.deleteUser);

router.get('/projects', adminController.manageProjects);
router.delete('/projects/:id', adminController.deleteProject);

router.get('/tasks', adminController.manageTasks);
router.delete('/tasks/:id', adminController.deleteTask);

module.exports = router;
