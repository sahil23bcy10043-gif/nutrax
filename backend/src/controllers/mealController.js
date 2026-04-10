/**
 * Meal Controller
 * Handles meal recommendations, logging, and feedback
 */

const { getDb } = require('../config/database');
const { generateDailyPlan, getRecommendations } = require('../services/recommendationEngine');
const { recordAcceptance, recordSkip, recordFeedback } = require('../services/learningEngine');

/**
 * GET /api/meals/today
 * Get today's meal plan
 */
function getTodayPlan(req, res, next) {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const today = new Date().toISOString().split('T')[0];

    // Check if we have a cached plan for today
    const cachedPlan = db.prepare(
      "SELECT meal_type, meal_data FROM daily_meal_plans WHERE user_id = ? AND plan_date = ?"
    ).all(req.user.id, today);

    if (cachedPlan.length >= 4) {
      const plan = {};
      for (const item of cachedPlan) {
        plan[item.meal_type] = JSON.parse(item.meal_data);
      }
      return res.json({ plan, cached: true, date: today });
    }

    // Generate fresh plan
    const plan = generateDailyPlan(user);

    // Cache the plan
    const insertPlan = db.prepare(
      'INSERT OR REPLACE INTO daily_meal_plans (user_id, plan_date, meal_type, meal_data) VALUES (?, ?, ?, ?)'
    );

    for (const mealType of ['breakfast', 'lunch', 'dinner', 'snack']) {
      if (plan.meals[mealType]) {
        insertPlan.run(req.user.id, today, mealType, JSON.stringify(plan.meals[mealType]));
      }
    }

    res.json({ plan: plan.meals, summary: plan.summary, date: today });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/meals/recommend
 * Get recommendations for a specific meal type
 */
function getRecommend(req, res, next) {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const mealType = req.query.type || 'lunch';
    const count = parseInt(req.query.count) || 3;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const recommendations = getRecommendations(user, mealType, count);
    res.json({ recommendations, meal_type: mealType });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/meals/log
 * Log (accept) a meal
 */
function logMeal(req, res, next) {
  try {
    const db = getDb();
    const { meal_name, meal_type, calories, protein, carbs, fat, fiber, cuisine, cost_level, tags, explanation } = req.body;

    if (!meal_name || !meal_type) {
      return res.status(400).json({ error: 'meal_name and meal_type are required' });
    }

    const result = db.prepare(`
      INSERT INTO meal_logs (user_id, meal_type, meal_name, calories, protein, carbs, fat, fiber, cuisine, cost_level, status, explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'accepted', ?)
    `).run(
      req.user.id, meal_type, meal_name,
      calories || 0, protein || 0, carbs || 0, fat || 0, fiber || 0,
      cuisine || '', cost_level || 'medium', explanation || ''
    );

    // Record for learning
    recordAcceptance(req.user.id, {
      name: meal_name,
      category: meal_type,
      cuisine,
      tags: tags || [],
      was_craving_swap: false
    });

    res.json({ success: true, meal_id: result.lastInsertRowid, message: 'Meal logged successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/meals/skip
 * Skip a recommended meal
 */
function skipMeal(req, res, next) {
  try {
    const db = getDb();
    const { meal_name, meal_type, cuisine, category } = req.body;

    if (!meal_name) {
      return res.status(400).json({ error: 'meal_name is required' });
    }

    db.prepare(`
      INSERT INTO meal_logs (user_id, meal_type, meal_name, status)
      VALUES (?, ?, ?, 'skipped')
    `).run(req.user.id, meal_type || 'unknown', meal_name);

    // Record skip for learning
    recordSkip(req.user.id, { name: meal_name, cuisine, category });

    res.json({ success: true, message: 'Meal skipped, preferences updated' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/meals/feedback
 * Submit feedback for a meal
 */
function submitFeedback(req, res, next) {
  try {
    const db = getDb();
    const { meal_log_id, feedback_type, meal_name, comment } = req.body;

    if (!feedback_type || !meal_name) {
      return res.status(400).json({ error: 'feedback_type and meal_name are required' });
    }

    db.prepare(`
      INSERT INTO feedback_logs (user_id, meal_log_id, feedback_type, meal_name, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(req.user.id, meal_log_id || null, feedback_type, meal_name, comment || '');

    // Record feedback for learning
    recordFeedback(req.user.id, { feedback_type, meal_name });

    res.json({ success: true, message: 'Feedback recorded' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTodayPlan, getRecommend, logMeal, skipMeal, submitFeedback };
