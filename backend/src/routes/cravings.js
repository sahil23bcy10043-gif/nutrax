/**
 * Cravings Routes
 */
const express = require('express');
const router = express.Router();
const { getSwap, getHistory, acceptSwap, getStats } = require('../controllers/cravingController');
const { authenticate } = require('../middleware/auth');

router.post('/swap', authenticate, getSwap);
router.get('/history', authenticate, getHistory);
router.post('/accept', authenticate, acceptSwap);
router.get('/stats', authenticate, getStats);

module.exports = router;
