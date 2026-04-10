/**
 * Smart Craving Interceptor Engine
 * Detects unhealthy cravings and provides healthier alternatives
 * with taste-profile matching and nutritional comparison
 */

const swapData = require('../data/swaps.json');
const foods = require('../data/foods.json');
const { getDb } = require('../config/database');

/**
 * Find healthy swap for a junk food craving
 */
function findSwap(cravingInput, user) {
  const craving = cravingInput.toLowerCase().trim();
  
  // Direct match in swap database
  let swap = swapData.swaps.find(s => 
    s.junk.toLowerCase() === craving ||
    craving.includes(s.junk.toLowerCase()) ||
    s.junk.toLowerCase().includes(craving)
  );

  // Fuzzy match - check for partial words
  if (!swap) {
    swap = swapData.swaps.find(s => {
      const junkWords = s.junk.toLowerCase().split(' ');
      const cravingWords = craving.split(' ');
      return junkWords.some(jw => cravingWords.some(cw => 
        cw.includes(jw) || jw.includes(cw)
      ));
    });
  }

  // Taste-based match if no direct match found
  if (!swap) {
    return findByTasteProfile(craving, user);
  }

  // Get full food details if available
  let healthyFood = null;
  if (swap.healthy_id) {
    healthyFood = foods.find(f => f.id === swap.healthy_id);
  } else {
    healthyFood = foods.find(f => 
      f.name.toLowerCase() === swap.healthy.toLowerCase() ||
      f.name.toLowerCase().includes(swap.healthy.toLowerCase().split(' ')[0])
    );
  }

  // Filter by user dietary type
  const userDiet = user?.dietary_type || 'veg';
  if (healthyFood && !healthyFood.dietary_type.includes(userDiet) && userDiet !== 'non_veg') {
    // Find alternative from same taste profile
    const alternateSwap = findDietaryAlternative(swap, userDiet);
    if (alternateSwap) {
      healthyFood = alternateSwap;
    }
  }

  const result = {
    original_craving: cravingInput,
    matched_junk: swap.junk,
    healthy_alternative: {
      name: healthyFood ? healthyFood.name : swap.healthy,
      calories: healthyFood ? healthyFood.calories : null,
      protein: healthyFood ? healthyFood.protein : null,
      carbs: healthyFood ? healthyFood.carbs : null,
      fat: healthyFood ? healthyFood.fat : null,
      fiber: healthyFood ? healthyFood.fiber : null,
      cuisine: healthyFood ? healthyFood.cuisine : 'varies',
      prep_time: healthyFood ? healthyFood.prep_time : null,
      tags: healthyFood ? healthyFood.tags : []
    },
    taste_match: swap.taste,
    calories_saved: swap.cal_saved,
    reason: swap.reason,
    explanation: generateSwapExplanation(swap, user),
    nutritional_improvement: calculateImprovement(swap, healthyFood)
  };

  // Log the swap for learning
  if (user) {
    logSwapInteraction(user.id, result);
  }

  return result;
}

/**
 * Find alternative based on taste profile
 */
function findByTasteProfile(craving, user) {
  // Determine likely taste profile from craving words
  const tasteKeywords = {
    crunchy: ['chips', 'crisps', 'crackers', 'fries', 'fried', 'crispy', 'crunchy'],
    sweet: ['chocolate', 'candy', 'sweet', 'cake', 'cookie', 'dessert', 'sugar', 'mithai', 'ice cream'],
    savory: ['burger', 'pizza', 'noodles', 'wrap', 'roll', 'tikka', 'kebab'],
    creamy: ['cream', 'milkshake', 'smoothie', 'cheese', 'butter', 'lassi'],
    spicy: ['spicy', 'hot', 'masala', 'chili', 'pepper'],
    refreshing: ['soda', 'cola', 'drink', 'juice', 'cold']
  };

  let matchedProfile = 'savory'; // default
  for (const [profile, keywords] of Object.entries(tasteKeywords)) {
    if (keywords.some(kw => craving.includes(kw))) {
      matchedProfile = profile;
      break;
    }
  }

  // Get alternatives for this taste profile
  const alternatives = swapData.taste_profiles[matchedProfile] || [];
  if (alternatives.length === 0) {
    return getGenericSwap(craving, user);
  }

  // Find the food item
  const altName = alternatives[Math.floor(Math.random() * alternatives.length)];
  const healthyFood = foods.find(f => f.name === altName);

  return {
    original_craving: craving,
    matched_junk: craving,
    healthy_alternative: {
      name: altName,
      calories: healthyFood ? healthyFood.calories : null,
      protein: healthyFood ? healthyFood.protein : null,
      carbs: healthyFood ? healthyFood.carbs : null,
      fat: healthyFood ? healthyFood.fat : null,
      fiber: healthyFood ? healthyFood.fiber : null,
      cuisine: healthyFood ? healthyFood.cuisine : 'varies',
      prep_time: healthyFood ? healthyFood.prep_time : null,
      tags: healthyFood ? healthyFood.tags : []
    },
    taste_match: matchedProfile,
    calories_saved: 100,
    reason: `This ${matchedProfile} alternative satisfies the same craving with better nutrition.`,
    explanation: `We noticed you are craving something ${matchedProfile}. This healthier option provides the same satisfaction profile while supporting your health goals.`,
    nutritional_improvement: { overall: 'moderate' }
  };
}

/**
 * Find dietary alternative when primary swap doesn't match user's diet
 */
function findDietaryAlternative(swap, dietType) {
  const tasteTags = swap.taste.split(',').map(t => t.trim());
  
  return foods.find(f => 
    f.dietary_type.includes(dietType) &&
    f.tags.some(tag => tasteTags.some(tt => tag.includes(tt) || tt.includes(tag)))
  );
}

/**
 * Generate generic swap when no match found
 */
function getGenericSwap(craving, user) {
  const userDiet = user?.dietary_type || 'veg';
  const healthySnacks = foods.filter(f => 
    f.category === 'snack' && 
    f.dietary_type.includes(userDiet) &&
    f.calories <= 200
  );

  const pick = healthySnacks[Math.floor(Math.random() * healthySnacks.length)] || foods[46]; // makhana fallback

  return {
    original_craving: craving,
    matched_junk: craving,
    healthy_alternative: {
      name: pick.name,
      calories: pick.calories,
      protein: pick.protein,
      carbs: pick.carbs,
      fat: pick.fat,
      fiber: pick.fiber,
      cuisine: pick.cuisine,
      prep_time: pick.prep_time,
      tags: pick.tags
    },
    taste_match: 'balanced',
    calories_saved: 80,
    reason: `A nutritious alternative that helps satisfy cravings while keeping you on track with your health goals.`,
    explanation: `While we could not find an exact match for "${craving}", this healthy option provides good nutrition and helps manage cravings.`,
    nutritional_improvement: { overall: 'moderate' }
  };
}

/**
 * Generate detailed swap explanation
 */
function generateSwapExplanation(swap, user) {
  const parts = [swap.reason];
  
  if (user) {
    const goals = safeParseJSON(user.health_goals, []);
    if (goals.includes('weight_loss')) {
      parts.push(`Saves approximately ${swap.cal_saved} calories, supporting your weight loss goal.`);
    }
    if (user.budget === 'low') {
      parts.push('This alternative is budget-friendly too.');
    }
  }

  parts.push(`Taste profile: ${swap.taste} - designed to satisfy the same craving type.`);

  return parts.join(' ');
}

/**
 * Calculate nutritional improvement percentage
 */
function calculateImprovement(swap, healthyFood) {
  if (!healthyFood) return { overall: 'significant' };

  return {
    calories_saved: swap.cal_saved,
    overall: swap.cal_saved >= 180 ? 'significant' : swap.cal_saved >= 100 ? 'moderate' : 'mild',
    protein_bonus: healthyFood.protein >= 8 ? 'high' : 'normal',
    fiber_bonus: healthyFood.fiber >= 3 ? 'high' : 'normal'
  };
}

/**
 * Log swap interaction for learning
 */
function logSwapInteraction(userId, swapResult) {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO meal_logs (user_id, meal_type, meal_name, calories, category, was_craving_swap, original_craving, status, explanation)
      VALUES (?, 'snack', ?, ?, 'swap', 1, ?, 'suggested', ?)
    `).run(
      userId,
      swapResult.healthy_alternative.name,
      swapResult.healthy_alternative.calories || 0,
      swapResult.original_craving,
      swapResult.explanation
    );
  } catch (err) {
    console.error('Error logging swap:', err.message);
  }
}

/**
 * Get user's swap history
 */
function getSwapHistory(userId, limit = 20) {
  const db = getDb();
  return db.prepare(`
    SELECT meal_name as healthy_alternative, original_craving, calories, status, logged_at, explanation
    FROM meal_logs
    WHERE user_id = ? AND was_craving_swap = 1
    ORDER BY logged_at DESC
    LIMIT ?
  `).all(userId, limit);
}

/**
 * Get swap statistics for a user
 */
function getSwapStats(userId) {
  const db = getDb();
  
  const totalSwaps = db.prepare(
    'SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1'
  ).get(userId);

  const acceptedSwaps = db.prepare(
    "SELECT COUNT(*) as count FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1 AND status = 'accepted'"
  ).get(userId);

  const totalCalSaved = db.prepare(
    "SELECT SUM(calories) as total FROM meal_logs WHERE user_id = ? AND was_craving_swap = 1 AND status = 'accepted'"
  ).get(userId);

  return {
    total_swaps: totalSwaps.count,
    accepted_swaps: acceptedSwaps.count,
    acceptance_rate: totalSwaps.count > 0 ? Math.round((acceptedSwaps.count / totalSwaps.count) * 100) : 0,
    estimated_calories_saved: totalCalSaved.total || 0
  };
}

function safeParseJSON(str, fallback = []) {
  if (Array.isArray(str)) return str;
  try { return JSON.parse(str); } catch { return fallback; }
}

module.exports = { findSwap, getSwapHistory, getSwapStats };
