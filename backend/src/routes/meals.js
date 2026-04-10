/**
 * Meals Routes
 */
const express = require('express');
const router = express.Router();
const { getTodayPlan, getRecommend, logMeal, skipMeal, submitFeedback } = require('../controllers/mealController');
const { authenticate } = require('../middleware/auth');

router.get('/today', authenticate, getTodayPlan);
router.get('/recommend', authenticate, getRecommend);
router.post('/log', authenticate, logMeal);
router.post('/skip', authenticate, skipMeal);
router.post('/feedback', authenticate, submitFeedback);

module.exports = router;
