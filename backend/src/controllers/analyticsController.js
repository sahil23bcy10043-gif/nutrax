/**
 * Analytics Controller
 * Handles weekly data, streaks, and AI-generated insights
 */

const { getDb } = require('../config/database');
const { detectPatterns, calculateHealthScore, calculateStreak } = require('../services/learningEngine');
const { CALORIE_TARGETS } = require('../services/recommendationEngine');

/**
 * GET /api/analytics/weekly
 * Get weekly analytics data
 */
function getWeekly(req, res) {
  const db = getDb();
  const userId = req.user.id;

  // Get daily calorie data for last 7 days
  const dailyData = [];
  for (let i = 6; i >= 0; i--) {
    const dateOffset = i;
    const row = db.prepare(`
      SELECT 
        DATE('now', '-${dateOffset} days') as date,
        COALESCE(SUM(calories), 0) as total_calories,
        COALESCE(SUM(protein), 0) as total_protein,
        COALESCE(SUM(carbs), 0) as total_carbs,
        COALESCE(SUM(fat), 0) as total_fat,
        COUNT(*) as meal_count
      FROM meal_logs
      WHERE user_id = ? 
        AND DATE(logged_at) = DATE('now', '-${dateOffset} days')
        AND status = 'accepted'
    `).get(userId);

    dailyData.push({
      date: row.date,
      day: getDayName(new Date(row.date)),
      calories: row.total_calories,
      protein: Math.round(row.total_protein),
      carbs: Math.round(row.total_carbs),
      fat: Math.round(row.total_fat),
      meals: row.meal_count
    });
  }

  // Get user's goal for target line
  const user = db.prepare('SELECT health_goals FROM users WHERE id = ?').get(userId);
  const goals = safeParseJSON(user?.health_goals, []);
  const primaryGoal = goals[0] || 'general_wellness';
  const target = CALORIE_TARGETS[primaryGoal] || CALORIE_TARGETS.general_wellness;

  // Weekly totals
  const weeklyTotal = dailyData.reduce((acc, d) => ({
    calories: acc.calories + d.calories,
    protein: acc.protein + d.protein,
    meals: acc.meals + d.meals
  }), { calories: 0, protein: 0, meals: 0 });

  res.json({
    daily: dailyData,
    weekly_total: weeklyTotal,
    daily_target: target.daily,
    goal: primaryGoal
  });
}

/**
 * GET /api/analytics/streaks
 * Get habit streaks and consistency data
 */
function getStreaks(req, res) {
  const userId = req.user.id;
  const streak = calculateStreak(userId);
  const healthScore = calculateHealthScore(userId);

  const db = getDb();

  // Total meals logged
  const totalMeals = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND status = 'accepted'"
  ).get(userId);

  // Total swaps accepted
  const totalSwaps = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1 AND status = 'accepted'"
  ).get(userId);

  // Days active
  const daysActive = db.prepare(
    "SELECT COUNT(DISTINCT DATE(logged_at)) as count FROM meal_logs WHERE user_id = ? AND status = 'accepted'"
  ).get(userId);

  res.json({
    current_streak: streak,
    health_score: healthScore,
    total_meals_logged: totalMeals.count,
    total_swaps_accepted: totalSwaps.count,
    days_active: daysActive.count
  });
}

/**
 * GET /api/analytics/insights
 * Get AI-generated insights based on behavior
 */
function getInsights(req, res) {
  const userId = req.user.id;
  const db = getDb();

  // Detect behavioral patterns
  const patterns = detectPatterns(userId);

  // Generate contextual insights
  const insights = [];

  // Calculate health score
  const healthScore = calculateHealthScore(userId);
  insights.push({
    type: 'health_score',
    title: 'Your Health Score',
    value: healthScore,
    message: healthScore >= 70 ? 'Excellent! You are making great choices.' :
             healthScore >= 50 ? 'Good progress! Keep building healthy habits.' :
             'Getting started. Every healthy choice counts!',
    icon: 'heart'
  });

  // Meal consistency insight
  const weeklyMeals = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND logged_at > datetime('now', '-7 days') AND status = 'accepted'"
  ).get(userId);

  insights.push({
    type: 'consistency',
    title: 'Weekly Meal Tracking',
    value: weeklyMeals.count,
    message: weeklyMeals.count >= 21 ? 'Perfect consistency! All meals tracked this week.' :
             weeklyMeals.count >= 14 ? 'Good tracking! Try to log all 3 daily meals.' :
             weeklyMeals.count >= 7 ? 'Moderate tracking. Try to be more consistent.' :
             'Start tracking meals to see your patterns improve.',
    icon: 'calendar'
  });

  // Calorie trend insight
  const avgCalories = db.prepare(`
    SELECT AVG(daily_cal) as avg_cal FROM (
      SELECT DATE(logged_at) as d, SUM(calories) as daily_cal
      FROM meal_logs WHERE user_id = ? AND status = 'accepted' AND logged_at > datetime('now', '-7 days')
      GROUP BY d
    )
  `).get(userId);

  const user = db.prepare('SELECT health_goals FROM users WHERE id = ?').get(userId);
  const goals = safeParseJSON(user?.health_goals, []);
  const primaryGoal = goals[0] || 'general_wellness';
  const target = CALORIE_TARGETS[primaryGoal] || CALORIE_TARGETS.general_wellness;

  if (avgCalories.avg_cal) {
    const avgCal = Math.round(avgCalories.avg_cal);
    const diff = avgCal - target.daily;
    insights.push({
      type: 'calories',
      title: 'Average Daily Calories',
      value: avgCal,
      target: target.daily,
      message: Math.abs(diff) <= 100 ? 'Right on target! Great calorie management.' :
               diff > 100 ? `${diff} cal over your target. Consider lighter options.` :
               `${Math.abs(diff)} cal under target. Make sure you are eating enough.`,
      icon: 'flame'
    });
  }

  // Craving management insight
  const { getSwapStats } = require('../services/cravingInterceptor');
  const swapStats = getSwapStats(userId);
  
  if (swapStats.total_swaps > 0) {
    insights.push({
      type: 'cravings',
      title: 'Craving Management',
      value: `${swapStats.acceptance_rate}%`,
      message: swapStats.acceptance_rate >= 70 ? 'Excellent craving control! You are choosing healthier alternatives.' :
               swapStats.acceptance_rate >= 40 ? 'Good progress on managing cravings. Keep it up!' :
               'Try accepting more healthy swaps to improve your habits.',
      icon: 'swap'
    });
  }

  // Add behavioral patterns
  for (const pattern of patterns) {
    insights.push({
      type: pattern.type,
      title: pattern.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      message: pattern.detail,
      severity: pattern.severity,
      icon: pattern.type === 'meal_skipping' ? 'alert' : 'info'
    });
  }

  res.json({ insights, patterns });
}

function getDayName(date) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
}

function safeParseJSON(str, fallback = []) {
  if (Array.isArray(str)) return str;
  try { return JSON.parse(str); } catch { return fallback; }
}

module.exports = { getWeekly, getStreaks, getInsights };
