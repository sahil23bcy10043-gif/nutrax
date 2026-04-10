/**
 * Recommendation Engine
 * Core AI-driven meal recommendation system
 * Uses weighted scoring based on user profile, preferences, and behavioral patterns
 */

const foods = require('../data/foods.json');
const { getDb } = require('../config/database');

/**
 * Target calorie ranges by health goal
 */
const CALORIE_TARGETS = {
  weight_loss: { breakfast: 200, lunch: 350, dinner: 300, snack: 120, daily: 1400 },
  muscle_gain: { breakfast: 350, lunch: 500, dinner: 450, snack: 250, daily: 2500 },
  maintenance: { breakfast: 280, lunch: 420, dinner: 380, snack: 180, daily: 2000 },
  energy_boost: { breakfast: 300, lunch: 450, dinner: 400, snack: 200, daily: 2200 },
  heart_health: { breakfast: 250, lunch: 380, dinner: 320, snack: 150, daily: 1800 },
  general_wellness: { breakfast: 280, lunch: 400, dinner: 350, snack: 170, daily: 1900 }
};

/**
 * Cost limit by budget level
 */
const BUDGET_LIMITS = {
  low: ['low'],
  medium: ['low', 'medium'],
  high: ['low', 'medium', 'high']
};

/**
 * Map meal type to food categories
 */
const MEAL_CATEGORY_MAP = {
  breakfast: ['breakfast'],
  lunch: ['lunch'],
  dinner: ['dinner'],
  snack: ['snack']
};

/**
 * Score a food item for a user based on their profile and preferences
 * Returns a score from 0-100
 */
function scoreFoodForUser(food, user, mealType, preferences = []) {
  let score = 50; // base score
  const goals = safeParseJSON(user.health_goals, []);
  const allergies = safeParseJSON(user.allergies, []);
  const favCuisines = safeParseJSON(user.favorite_cuisines, []);
  const userDietType = user.dietary_type || 'veg';
  const userBudget = user.budget || 'medium';
  const primaryGoal = goals[0] || 'general_wellness';

  // ── Hard Filters (disqualify) ────────────────────────────
  
  // Dietary type check
  if (!food.dietary_type.includes(userDietType) && userDietType !== 'non_veg') {
    return -1; // disqualified
  }
  if (userDietType === 'non_veg' && !food.dietary_type.includes('non_veg') && !food.dietary_type.includes('veg')) {
    return -1;
  }

  // Allergy check
  for (const allergy of allergies) {
    const allergyLower = allergy.toLowerCase();
    if (food.name.toLowerCase().includes(allergyLower) || 
        food.tags.some(t => t.toLowerCase().includes(allergyLower))) {
      return -1; // disqualified
    }
  }

  // Budget check
  const allowedCosts = BUDGET_LIMITS[userBudget] || BUDGET_LIMITS.medium;
  if (!allowedCosts.includes(food.cost_level)) {
    score -= 30; // heavy penalty but not disqualified
  }

  // Meal category check
  const validCategories = MEAL_CATEGORY_MAP[mealType] || [mealType];
  if (!validCategories.includes(food.category)) {
    return -1; // wrong meal type
  }

  // ── Positive Scoring ─────────────────────────────────────

  // Cuisine preference match
  if (favCuisines.length > 0) {
    const foodCuisine = food.cuisine.toLowerCase();
    if (favCuisines.some(c => foodCuisine.includes(c.toLowerCase()))) {
      score += 15;
    }
  }

  // Goal-based scoring
  const targets = CALORIE_TARGETS[primaryGoal] || CALORIE_TARGETS.general_wellness;
  const targetCal = targets[mealType] || targets.lunch;
  const calDiff = Math.abs(food.calories - targetCal);
  
  if (calDiff <= 30) score += 20;
  else if (calDiff <= 60) score += 12;
  else if (calDiff <= 100) score += 5;
  else score -= 10;

  // Specific goal bonuses
  if (primaryGoal === 'weight_loss') {
    if (food.calories <= targetCal) score += 10;
    if (food.fiber >= 4) score += 8;
    if (food.tags.includes('low_cal')) score += 10;
  }

  if (primaryGoal === 'muscle_gain') {
    if (food.protein >= 15) score += 15;
    if (food.tags.includes('protein_rich')) score += 10;
  }

  if (primaryGoal === 'energy_boost') {
    if (food.tags.includes('energizing') || food.tags.includes('energy')) score += 12;
    if (food.carbs >= 25) score += 5;
  }

  if (primaryGoal === 'heart_health') {
    if (food.tags.includes('heart_healthy') || food.tags.includes('omega3')) score += 15;
    if (food.fat <= 10) score += 8;
    if (food.fiber >= 4) score += 8;
  }

  // Low budget bonus
  if (userBudget === 'low' && food.cost_level === 'low') {
    score += 10;
  }

  // ── Preference-based scoring (learned behavior) ──────────
  for (const pref of preferences) {
    const key = pref.preference_key;
    const value = pref.preference_value;
    const confidence = pref.confidence_score || 0.5;

    if (key === 'liked_cuisine' && food.cuisine.toLowerCase().includes(value.toLowerCase())) {
      score += Math.round(12 * confidence);
    }
    if (key === 'liked_food' && food.name.toLowerCase() === value.toLowerCase()) {
      score += Math.round(20 * confidence);
    }
    if (key === 'disliked_food' && food.name.toLowerCase() === value.toLowerCase()) {
      score -= Math.round(30 * confidence);
    }
    if (key === 'liked_tag' && food.tags.includes(value)) {
      score += Math.round(8 * confidence);
    }
    if (key === 'disliked_tag' && food.tags.includes(value)) {
      score -= Math.round(15 * confidence);
    }
  }

  // Add small randomness for variety (±5)
  score += Math.floor(Math.random() * 10) - 5;

  return Math.max(0, Math.min(100, score));
}

/**
 * Generate meal explanation - "Why this was suggested"
 */
function generateExplanation(food, user, mealType) {
  const goals = safeParseJSON(user.health_goals, []);
  const favCuisines = safeParseJSON(user.favorite_cuisines, []);
  const primaryGoal = goals[0] || 'general_wellness';
  const reasons = [];

  // Dietary alignment
  const dietLabel = {
    'veg': 'vegetarian',
    'non_veg': 'non-vegetarian',
    'vegan': 'vegan',
    'jain': 'Jain dietary'
  };
  reasons.push(`Aligns with your ${dietLabel[user.dietary_type] || 'dietary'} preference`);

  // Goal alignment
  const goalLabel = {
    'weight_loss': 'weight loss goal with controlled calories',
    'muscle_gain': 'muscle gain goal with adequate protein',
    'maintenance': 'maintenance goal with balanced nutrition',
    'energy_boost': 'energy needs with sustained fuel',
    'heart_health': 'heart health goal with healthy nutrients',
    'general_wellness': 'overall wellness with balanced nutrition'
  };
  if (primaryGoal && goalLabel[primaryGoal]) {
    reasons.push(`Supports your ${goalLabel[primaryGoal]}`);
  }

  // Calorie info
  const targets = CALORIE_TARGETS[primaryGoal] || CALORIE_TARGETS.general_wellness;
  reasons.push(`${food.calories} cal fits your ${mealType} target of ~${targets[mealType]} cal`);

  // Budget
  if (user.budget === 'low' && food.cost_level === 'low') {
    reasons.push('Budget-friendly option that keeps costs low');
  }

  // Cuisine match
  if (favCuisines.length > 0 && favCuisines.some(c => food.cuisine.toLowerCase().includes(c.toLowerCase()))) {
    reasons.push(`Matches your preferred ${food.cuisine} cuisine`);
  }

  // Nutritional highlights
  if (food.protein >= 15) reasons.push(`High protein (${food.protein}g) for muscle support`);
  if (food.fiber >= 5) reasons.push(`Rich in fiber (${food.fiber}g) for digestion`);
  if (food.fat <= 5) reasons.push('Low in fat for a lighter option');

  return reasons.slice(0, 4).join('. ') + '.';
}

/**
 * Get recommendations for a specific meal type
 */
function getRecommendations(user, mealType, count = 3) {
  const db = getDb();
  
  // Get user's learned preferences
  const preferences = db.prepare(
    'SELECT preference_key, preference_value, confidence_score FROM user_preferences WHERE user_id = ?'
  ).all(user.id);

  // Get recently eaten meals (last 3 days) to avoid repetition
  const recentMeals = db.prepare(
    `SELECT meal_name FROM meal_logs 
     WHERE user_id = ? AND meal_type = ? AND logged_at > datetime('now', '-3 days')
     ORDER BY logged_at DESC`
  ).all(user.id, mealType).map(m => m.meal_name.toLowerCase());

  // Score all foods
  const scoredFoods = foods
    .map(food => ({
      ...food,
      score: scoreFoodForUser(food, user, mealType, preferences),
      explanation: generateExplanation(food, user, mealType)
    }))
    .filter(f => f.score > 0) // Remove disqualified
    .map(f => ({
      ...f,
      // Penalize recently eaten
      score: recentMeals.includes(f.name.toLowerCase()) ? f.score - 25 : f.score
    }))
    .sort((a, b) => b.score - a.score);

  return scoredFoods.slice(0, count).map(f => ({
    id: f.id,
    name: f.name,
    category: f.category,
    calories: f.calories,
    protein: f.protein,
    carbs: f.carbs,
    fat: f.fat,
    fiber: f.fiber,
    cuisine: f.cuisine,
    cost_level: f.cost_level,
    prep_time: f.prep_time,
    tags: f.tags,
    score: f.score,
    explanation: f.explanation,
    dietary_type: f.dietary_type
  }));
}

/**
 * Generate a complete daily meal plan
 */
function generateDailyPlan(user) {
  const plan = {
    breakfast: getRecommendations(user, 'breakfast', 2),
    lunch: getRecommendations(user, 'lunch', 2),
    dinner: getRecommendations(user, 'dinner', 2),
    snack: getRecommendations(user, 'snack', 3)
  };

  // Calculate total estimated calories
  const topPicks = [
    plan.breakfast[0],
    plan.lunch[0],
    plan.dinner[0],
    plan.snack[0]
  ].filter(Boolean);

  const totalCalories = topPicks.reduce((sum, m) => sum + (m?.calories || 0), 0);
  const totalProtein = topPicks.reduce((sum, m) => sum + (m?.protein || 0), 0);
  const totalCarbs = topPicks.reduce((sum, m) => sum + (m?.carbs || 0), 0);
  const totalFat = topPicks.reduce((sum, m) => sum + (m?.fat || 0), 0);

  const goals = safeParseJSON(user.health_goals, []);
  const primaryGoal = goals[0] || 'general_wellness';
  const target = CALORIE_TARGETS[primaryGoal] || CALORIE_TARGETS.general_wellness;

  return {
    date: new Date().toISOString().split('T')[0],
    meals: plan,
    summary: {
      total_calories: totalCalories,
      target_calories: target.daily,
      total_protein: Math.round(totalProtein),
      total_carbs: Math.round(totalCarbs),
      total_fat: Math.round(totalFat),
      calorie_status: totalCalories <= target.daily ? 'on_track' : 'over',
      goal: primaryGoal
    }
  };
}

/**
 * Safely parse JSON with fallback
 */
function safeParseJSON(str, fallback = []) {
  if (Array.isArray(str)) return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

module.exports = { 
  getRecommendations, 
  generateDailyPlan, 
  generateExplanation,
  CALORIE_TARGETS 
};
