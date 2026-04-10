/**
 * Craving Controller
 * Handles craving swap requests, history, and acceptance tracking
 */

const { getDb } = require('../config/database');
const { findSwap, getSwapHistory, getSwapStats } = require('../services/cravingInterceptor');

/**
 * POST /api/cravings/swap
 * Find a healthy swap for a craving
 */
function getSwap(req, res) {
  const { craving } = req.body;

  if (!craving) {
    return res.status(400).json({ error: 'craving is required' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const swap = findSwap(craving, user);

  res.json({ swap });
}

/**
 * GET /api/cravings/history
 * Get user's craving swap history
 */
function getHistory(req, res) {
  const limit = parseInt(req.query.limit) || 20;
  const history = getSwapHistory(req.user.id, limit);
  res.json({ history });
}

/**
 * POST /api/cravings/accept
 * Accept a craving swap (update log status)
 */
function acceptSwap(req, res) {
  const { meal_name, original_craving } = req.body;
  const db = getDb();

  // Update the most recent matching swap log to accepted
  db.prepare(`
    UPDATE meal_logs SET status = 'accepted'
    WHERE user_id = ? AND meal_name = ? AND was_craving_swap = 1 AND status = 'suggested'
    ORDER BY logged_at DESC LIMIT 1
  `).run(req.user.id, meal_name);

  // Also record positive learning signal
  const { recordAcceptance } = require('../services/learningEngine');
  recordAcceptance(req.user.id, {
    name: meal_name,
    category: 'snack',
    was_craving_swap: true
  });

  res.json({ message: 'Swap accepted, great choice!' });
}

/**
 * GET /api/cravings/stats
 * Get craving swap statistics
 */
function getStats(req, res) {
  const stats = getSwapStats(req.user.id);
  res.json({ stats });
}

module.exports = { getSwap, getHistory, acceptSwap, getStats };
