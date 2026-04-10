/**
 * Profile Routes
 */
const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, completeOnboarding } = require('../controllers/profileController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, getProfile);
router.put('/', authenticate, updateProfile);
router.post('/onboarding', authenticate, completeOnboarding);

module.exports = router;
