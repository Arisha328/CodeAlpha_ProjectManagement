// routes/searchRoutes.js
const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { ensureAuthenticated } = require('../middleware/auth');

router.get('/', ensureAuthenticated, searchController.search);

module.exports = router;
