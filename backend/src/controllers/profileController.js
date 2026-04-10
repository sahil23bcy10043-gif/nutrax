/**
 * Profile Controller
 * Handles user profile management and onboarding
 */

const { getDb } = require('../config/database');

/**
 * GET /api/profile
 */
function getProfile(req, res) {
  const db = getDb();
  const user = db.prepare(
    'SELECT id, email, name, age, gender, weight, height, dietary_type, allergies, health_goals, budget, lifestyle, favorite_cuisines, junk_frequency, daily_routine, onboarding_complete, created_at FROM users WHERE id = ?'
  ).get(req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Parse JSON fields
  user.allergies = safeParseJSON(user.allergies, []);
  user.health_goals = safeParseJSON(user.health_goals, []);
  user.favorite_cuisines = safeParseJSON(user.favorite_cuisines, []);
  user.onboarding_complete = !!user.onboarding_complete;

  res.json({ profile: user });
}

/**
 * PUT /api/profile
 */
function updateProfile(req, res) {
  const db = getDb();
  const {
    name, age, gender, weight, height, dietary_type,
    allergies, health_goals, budget, lifestyle,
    favorite_cuisines, junk_frequency, daily_routine
  } = req.body;

  const updates = [];
  const params = [];

  if (name !== undefined) { updates.push('name = ?'); params.push(name); }
  if (age !== undefined) { updates.push('age = ?'); params.push(age); }
  if (gender !== undefined) { updates.push('gender = ?'); params.push(gender); }
  if (weight !== undefined) { updates.push('weight = ?'); params.push(weight); }
  if (height !== undefined) { updates.push('height = ?'); params.push(height); }
  if (dietary_type !== undefined) { updates.push('dietary_type = ?'); params.push(dietary_type); }
  if (allergies !== undefined) { updates.push('allergies = ?'); params.push(JSON.stringify(allergies)); }
  if (health_goals !== undefined) { updates.push('health_goals = ?'); params.push(JSON.stringify(health_goals)); }
  if (budget !== undefined) { updates.push('budget = ?'); params.push(budget); }
  if (lifestyle !== undefined) { updates.push('lifestyle = ?'); params.push(lifestyle); }
  if (favorite_cuisines !== undefined) { updates.push('favorite_cuisines = ?'); params.push(JSON.stringify(favorite_cuisines)); }
  if (junk_frequency !== undefined) { updates.push('junk_frequency = ?'); params.push(junk_frequency); }
  if (daily_routine !== undefined) { updates.push('daily_routine = ?'); params.push(daily_routine); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(req.user.id);

  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  res.json({ message: 'Profile updated successfully' });
}

/**
 * POST /api/profile/onboarding
 * Complete the onboarding process with all user data
 */
function completeOnboarding(req, res) {
  const db = getDb();
  const {
    dietary_type, favorite_cuisines, health_goals, budget,
    lifestyle, junk_frequency, daily_routine, allergies,
    age, gender, weight, height
  } = req.body;

  db.prepare(`
    UPDATE users SET
      dietary_type = ?,
      favorite_cuisines = ?,
      health_goals = ?,
      budget = ?,
      lifestyle = ?,
      junk_frequency = ?,
      daily_routine = ?,
      allergies = ?,
      age = ?,
      gender = ?,
      weight = ?,
      height = ?,
      onboarding_complete = 1,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    dietary_type || 'veg',
    JSON.stringify(favorite_cuisines || []),
    JSON.stringify(health_goals || []),
    budget || 'medium',
    lifestyle || 'moderate',
    junk_frequency || 3,
    daily_routine || 'regular',
    JSON.stringify(allergies || []),
    age || null,
    gender || null,
    weight || null,
    height || null,
    req.user.id
  );

  // Initialize some baseline preferences from onboarding
  const prefs = [];
  if (favorite_cuisines) {
    for (const cuisine of favorite_cuisines) {
      prefs.push({ key: 'liked_cuisine', value: cuisine, score: 0.7 });
    }
  }
  if (dietary_type) {
    prefs.push({ key: 'diet_type', value: dietary_type, score: 1.0 });
  }

  const insertPref = db.prepare(
    'INSERT OR REPLACE INTO user_preferences (user_id, preference_key, preference_value, confidence_score) VALUES (?, ?, ?, ?)'
  );

  for (const pref of prefs) {
    insertPref.run(req.user.id, pref.key, pref.value, pref.score);
  }

  res.json({ message: 'Onboarding completed successfully', onboarding_complete: true });
}

function safeParseJSON(str, fallback = []) {
  if (Array.isArray(str)) return str;
  try { return JSON.parse(str); } catch { return fallback; }
}

module.exports = { getProfile, updateProfile, completeOnboarding };
