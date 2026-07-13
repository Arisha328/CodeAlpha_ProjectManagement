// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { ensureGuest } = require('../middleware/auth');

router.get('/login', ensureGuest, authController.getLogin);
router.post('/login', ensureGuest, authController.postLogin);

router.get('/register', ensureGuest, authController.getRegister);
router.post('/register', ensureGuest, authController.postRegister);

router.get('/forgot-password', ensureGuest, authController.getForgotPassword);
router.post('/forgot-password', ensureGuest, authController.postForgotPassword);

router.post('/logout', authController.logout);
router.get('/logout', authController.logout);

module.exports = router;
