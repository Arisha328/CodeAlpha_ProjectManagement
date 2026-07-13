// routes/profileRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { ensureAuthenticated } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

router.use(ensureAuthenticated);

router.get('/', userController.myProfile);
router.put('/', uploadAvatar.single('avatar'), userController.updateProfile);
router.patch('/theme', userController.toggleTheme);

module.exports = router;
