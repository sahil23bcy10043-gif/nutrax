/**
 * Learning Engine
 * Behavioral learning system that adapts recommendations based on user interactions
 * Maintains preference scores and pattern detection
 */

const { getDb } = require('../config/database');

/**
 * Record that user accepted a meal recommendation
 * Increases preference scores for matching attributes
 */
function recordAcceptance(userId, meal) {
  const db = getDb();
  
  // Boost cuisine preference
  if (meal.cuisine) {
    upsertPreference(db, userId, 'liked_cuisine', meal.cuisine, 0.1);
  }

  // Boost food preference
  if (meal.name) {
    upsertPreference(db, userId, 'liked_food', meal.name, 0.15);
  }

  // Boost tag preferences
  if (meal.tags && Array.isArray(meal.tags)) {
    for (const tag of meal.tags) {
      upsertPreference(db, userId, 'liked_tag', tag, 0.05);
    }
  }

  // Record meal time preference
  const hour = new Date().getHours();
  const timeSlot = getTimeSlot(hour);
  upsertPreference(db, userId, 'preferred_time_' + meal.category, timeSlot, 0.05);

  // Update junk frequency if user accepted a craving swap
  if (meal.was_craving_swap) {
    upsertPreference(db, userId, 'craving_swap_acceptance', 'positive', 0.1);
  }
}

/**
 * Record that user skipped/rejected a meal recommendation
 * Decreases preference scores
 */
function recordSkip(userId, meal) {
  const db = getDb();
  
  // Decrease food preference
  if (meal.name) {
    upsertPreference(db, userId, 'disliked_food', meal.name, 0.1);
  }

  // Slightly decrease cuisine preference (less aggressive)
  if (meal.cuisine) {
    upsertPreference(db, userId, 'liked_cuisine', meal.cuisine, -0.05);
  }

  // Track skip patterns
  upsertPreference(db, userId, 'skip_count_' + (meal.category || 'unknown'), 'count', 0.02);
}

/**
 * Record explicit feedback (like/dislike)
 */
function recordFeedback(userId, mealLogId, feedbackType, mealName, comment = '') {
  const db = getDb();

  // Store feedback log
  db.prepare(`
    INSERT INTO feedback_logs (user_id, meal_log_id, feedback_type, meal_name, comment)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, mealLogId, feedbackType, mealName, comment);

  if (feedbackType === 'like') {
    // Strong positive signal
    upsertPreference(db, userId, 'liked_food', mealName, 0.2);
  } else if (feedbackType === 'dislike') {
    // Strong negative signal
    upsertPreference(db, userId, 'disliked_food', mealName, 0.2);
  }
}

/**
 * Upsert a preference with confidence score adjustment
 */
function upsertPreference(db, userId, key, value, delta) {
  const existing = db.prepare(
    'SELECT id, confidence_score FROM user_preferences WHERE user_id = ? AND preference_key = ? AND preference_value = ?'
  ).get(userId, key, value);

  if (existing) {
    // Update confidence score, clamped between 0 and 1
    const newScore = Math.max(0, Math.min(1, existing.confidence_score + delta));
    db.prepare(
      'UPDATE user_preferences SET confidence_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(newScore, existing.id);
  } else {
    // Insert new preference with initial confidence
    const initialScore = Math.max(0, Math.min(1, 0.5 + delta));
    db.prepare(
      'INSERT INTO user_preferences (user_id, preference_key, preference_value, confidence_score) VALUES (?, ?, ?, ?)'
    ).run(userId, key, value, initialScore);
  }
}

/**
 * Detect eating patterns for a user
 */
function detectPatterns(userId) {
  const db = getDb();
  const patterns = [];

  // 1. Check meal skipping pattern
  const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
  for (const type of mealTypes) {
    const skipPref = db.prepare(
      "SELECT confidence_score FROM user_preferences WHERE user_id = ? AND preference_key = ? AND preference_value = 'count'"
    ).get(userId, `skip_count_${type}`);

    if (skipPref && skipPref.confidence_score > 0.7) {
      patterns.push({
        type: 'meal_skipping',
        detail: `You tend to skip ${type}. Consider lighter options to maintain energy.`,
        severity: 'warning',
        meal_type: type
      });
    }
  }

  // 2. Check cuisine preferences
  const cuisinePrefs = db.prepare(
    "SELECT preference_value, confidence_score FROM user_preferences WHERE user_id = ? AND preference_key = 'liked_cuisine' ORDER BY confidence_score DESC LIMIT 3"
  ).all(userId);
  
  if (cuisinePrefs.length > 0) {
    patterns.push({
      type: 'cuisine_preference',
      detail: `Your top cuisines: ${cuisinePrefs.map(c => c.preference_value).join(', ')}`,
      severity: 'info',
      data: cuisinePrefs
    });
  }

  // 3. Check craving patterns
  const cravingLogs = db.prepare(
    "SELECT original_craving, COUNT(*) as freq FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1 GROUP BY original_craving ORDER BY freq DESC LIMIT 5"
  ).all(userId);

  if (cravingLogs.length > 0) {
    patterns.push({
      type: 'craving_pattern',
      detail: `Most frequent cravings: ${cravingLogs.map(c => c.original_craving).join(', ')}`,
      severity: 'info',
      data: cravingLogs
    });
  }

  // 4. Check eating consistency
  const recentLogs = db.prepare(
    "SELECT DATE(logged_at) as log_date, COUNT(*) as meals FROM meal_logs WHERE user_id = ? AND logged_at > datetime('now', '-7 days') AND status = 'accepted' GROUP BY log_date"
  ).all(userId);

  const avgMeals = recentLogs.length > 0 
    ? recentLogs.reduce((sum, d) => sum + d.meals, 0) / recentLogs.length 
    : 0;

  if (avgMeals < 3 && recentLogs.length > 0) {
    patterns.push({
      type: 'low_meal_count',
      detail: 'You are logging fewer than 3 meals per day. Try to maintain regular meal timing.',
      severity: 'warning'
    });
  }

  return patterns;
}

/**
 * Get user's health score (0-100) based on behavior
 */
function calculateHealthScore(userId) {
  const db = getDb();
  let score = 50; // base

  // Positive: consistent meal logging
  const weeklyLogs = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND logged_at > datetime('now', '-7 days') AND status = 'accepted'"
  ).get(userId);
  if (weeklyLogs.count >= 21) score += 20; // 3 meals/day
  else if (weeklyLogs.count >= 14) score += 15;
  else if (weeklyLogs.count >= 7) score += 10;
  else score += weeklyLogs.count;

  // Positive: accepting craving swaps
  const swapAcceptance = db.prepare(
    "SELECT COUNT(*) as accepted FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1 AND status = 'accepted'"
  ).get(userId);
  score += Math.min(15, swapAcceptance.accepted * 3);

  // Positive: positive feedback
  const likes = db.prepare(
    "SELECT COUNT(*) as count FROM feedback_logs WHERE user_id = ? AND feedback_type = 'like'"
  ).get(userId);
  score += Math.min(10, likes.count * 2);

  // Negative: many skips
  const skips = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND status = 'skipped'"
  ).get(userId);
  score -= Math.min(15, skips.count);

  return Math.max(0, Math.min(100, score));
}

/**
 * Calculate streak (consecutive days with at least 1 logged meal)
 */
function calculateStreak(userId) {
  const db = getDb();
  const logs = db.prepare(
    "SELECT DISTINCT DATE(logged_at) as log_date FROM meal_logs WHERE user_id = ? AND status = 'accepted' ORDER BY log_date DESC"
  ).all(userId);

  if (logs.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < logs.length; i++) {
    const logDate = new Date(logs[i].log_date);
    logDate.setHours(0, 0, 0, 0);
    
    const expectedDate = new Date(today);
    expectedDate.setDate(expectedDate.getDate() - i);
    expectedDate.setHours(0, 0, 0, 0);

    if (logDate.getTime() === expectedDate.getTime()) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Get time slot from hour
 */
function getTimeSlot(hour) {
  if (hour >= 6 && hour < 10) return 'early_morning';
  if (hour >= 10 && hour < 12) return 'late_morning';
  if (hour >= 12 && hour < 15) return 'afternoon';
  if (hour >= 15 && hour < 18) return 'evening';
  if (hour >= 18 && hour < 21) return 'dinner_time';
  return 'late_night';
}

module.exports = {
  recordAcceptance,
  recordSkip,
  recordFeedback,
  detectPatterns,
  calculateHealthScore,
  calculateStreak
};
