const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { validateReading, validateDateQuery } = require('../middleware/validateReading');
const readingsController = require('../controllers/readingsController');

const router = express.Router();

// Every reading route requires a valid JWT.
router.use(authMiddleware);

router.get('/', validateDateQuery, readingsController.listByDate);
router.post('/', validateReading, readingsController.create);
router.put('/:id', validateReading, readingsController.update);
router.delete('/:id', readingsController.remove);

module.exports = router;
