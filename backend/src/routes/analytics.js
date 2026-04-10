/**
 * Analytics Routes
 */
const express = require('express');
const router = express.Router();
const { getWeekly, getStreaks, getInsights } = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

router.get('/weekly', authenticate, getWeekly);
router.get('/streaks', authenticate, getStreaks);
router.get('/insights', authenticate, getInsights);

module.exports = router;
