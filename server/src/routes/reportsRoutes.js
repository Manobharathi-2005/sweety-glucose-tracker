const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { validateDateQuery } = require('../middleware/validateReading');
const reportsController = require('../controllers/reportsController');

const router = express.Router();

// Every report route requires a valid JWT.
router.use(authMiddleware);

router.get('/', validateDateQuery, reportsController.getReports);

module.exports = router;
