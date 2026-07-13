// routes/calendarRoutes.js
const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');
const { ensureAuthenticated } = require('../middleware/auth');

router.get('/', ensureAuthenticated, calendarController.index);

module.exports = router;
