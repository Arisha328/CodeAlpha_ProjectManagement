// routes/commentRoutes.js
const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { ensureAuthenticated } = require('../middleware/auth');

router.use(ensureAuthenticated);

router.put('/:id', commentController.update);
router.delete('/:id', commentController.remove);

module.exports = router;
