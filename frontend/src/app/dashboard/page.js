'use client';

/**
 * Dashboard Home Page
 * Today's meal plan, calorie tracker, quick stats, with explainable AI per meal
 */

import { useState, useEffect } from 'react';
import { meals as mealsApi, analytics } from '@/lib/api';
import { FlameIcon, HeartIcon, CalendarIcon, TrendingUpIcon, CheckIcon, SkipIcon, ThumbsUpIcon, ThumbsDownIcon, ZapIcon } from '@/components/icons';

export default function DashboardPage() {
  const [plan, setPlan] = useState(null);
  const [summary, setSummary] = useState(null);
  const [streaks, setStreaks] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [mealData, streakData] = await Promise.all([
        mealsApi.getToday(),
        analytics.streaks()
      ]);
      setPlan(mealData.plan);
      setSummary(mealData.summary);
      setStreaks(streakData);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(meal, mealType) {
    try {
      await mealsApi.log({
        meal_name: meal.name,
        meal_type: mealType,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        fiber: meal.fiber,
        cuisine: meal.cuisine,
        cost_level: meal.cost_level,
        tags: meal.tags,
        explanation: meal.explanation
      });
      await loadData();
    } catch (err) {
      console.error('Failed to log meal:', err);
    }
  }

  async function handleSkip(meal, mealType) {
    try {
      await mealsApi.skip({
        meal_name: meal.name,
        meal_type: mealType,
        cuisine: meal.cuisine,
        category: meal.category
      });
      await loadData();
    } catch (err) {
      console.error('Failed to skip meal:', err);
    }
  }

  async function handleFeedback(meal, type) {
    try {
      await mealsApi.feedback({
        meal_name: meal.name,
        feedback_type: type
      });
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <span>Preparing your personalized plan...</span>
      </div>
    );
  }

  const totalCalories = summary?.total_calories || 0;
  const targetCalories = summary?.target_calories || 2000;
  const caloriePercent = Math.min(100, (totalCalories / targetCalories) * 100);

  return (
    <div>
      <div className="page-header">
        <h1>Your Dashboard</h1>
        <p>Here is your personalized nutrition plan for today</p>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card animate-fade-in">
          <div className="stat-icon" style={{ background: 'rgba(14, 165, 160, 0.15)' }}>
            <FlameIcon size={22} color="var(--color-primary-light)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{totalCalories}</div>
            <div className="stat-label">Est. Calories Today</div>
          </div>
        </div>

        <div className="stat-card animate-fade-in delay-100">
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)' }}>
            <CalendarIcon size={22} color="var(--color-accent-light)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.current_streak || 0}</div>
            <div className="stat-label">Day Streak</div>
          </div>
        </div>

        <div className="stat-card animate-fade-in delay-200">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
            <HeartIcon size={22} color="var(--color-success)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.health_score || 50}</div>
            <div className="stat-label">Health Score</div>
          </div>
        </div>

        <div className="stat-card animate-fade-in delay-300">
          <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.15)' }}>
            <TrendingUpIcon size={22} color="#8b5cf6" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.total_meals_logged || 0}</div>
            <div className="stat-label">Meals Logged</div>
          </div>
        </div>
      </div>

      {/* Calorie Progress */}
      <div className="card" style={{ marginBottom: 'var(--space-xl)', padding: 'var(--space-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 700 }}>Daily Calorie Target</h3>
          <span className="badge badge-primary">{summary?.goal?.replace(/_/g, ' ') || 'general wellness'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)' }}>
          {/* Progress Ring SVG */}
          <div className="progress-ring-container">
            <svg width="120" height="120" className="progress-ring">
              <circle cx="60" cy="60" r="52" stroke="var(--bg-elevated)" strokeWidth="8" fill="none" />
              <circle
                cx="60" cy="60" r="52"
                stroke={caloriePercent > 100 ? 'var(--color-accent)' : 'var(--color-primary)'}
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - caloriePercent / 100)}`}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="ring-label">
              <div className="ring-value">{Math.round(caloriePercent)}%</div>
              <div className="ring-unit">of target</div>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              <strong style={{ color: 'var(--text-primary)', fontSize: 'var(--font-size-xl)' }}>{totalCalories}</strong> / {targetCalories} cal
            </div>
            <div className="nutrient-legend" style={{ marginTop: 'var(--space-sm)' }}>
              <div className="nutrient-legend-item">
                <div className="nutrient-dot" style={{ background: 'var(--color-primary)' }} />
                Protein: {summary?.total_protein || 0}g
              </div>
              <div className="nutrient-legend-item">
                <div className="nutrient-dot" style={{ background: 'var(--color-accent)' }} />
                Carbs: {summary?.total_carbs || 0}g
              </div>
              <div className="nutrient-legend-item">
                <div className="nutrient-dot" style={{ background: 'var(--color-error)' }} />
                Fat: {summary?.total_fat || 0}g
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Meal Plan Sections */}
      {['breakfast', 'lunch', 'dinner', 'snack'].map(mealType => (
        <MealSection
          key={mealType}
          type={mealType}
          meals={plan?.[mealType] || []}
          onAccept={handleAccept}
          onSkip={handleSkip}
          onFeedback={handleFeedback}
        />
      ))}
    </div>
  );
}

function MealSection({ type, meals, onAccept, onSkip, onFeedback }) {
  const labels = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snacks'
  };

  const icons = {
    breakfast: <ZapIcon size={18} color="var(--color-accent)" />,
    lunch: <FlameIcon size={18} color="var(--color-primary)" />,
    dinner: <HeartIcon size={18} color="#8b5cf6" />,
    snack: <TrendingUpIcon size={18} color="var(--color-success)" />
  };

  return (
    <div className="meals-section">
      <h2>{icons[type]} {labels[type]} Recommendations</h2>
      <div className="meal-cards-row">
        {meals.map((meal, i) => (
          <MealCard
            key={meal.id || i}
            meal={meal}
            mealType={type}
            onAccept={onAccept}
            onSkip={onSkip}
            onFeedback={onFeedback}
            index={i}
          />
        ))}
        {meals.length === 0 && (
          <div className="card" style={{ padding: 'var(--space-xl)', textAlign: 'center', color: 'var(--text-muted)' }}>
            No recommendations available for this meal type
          </div>
        )}
      </div>
    </div>
  );
}

function MealCard({ meal, mealType, onAccept, onSkip, onFeedback, index }) {
  const total = (meal.protein || 0) + (meal.carbs || 0) + (meal.fat || 0);
  const proteinPct = total > 0 ? ((meal.protein / total) * 100) : 33;
  const carbsPct = total > 0 ? ((meal.carbs / total) * 100) : 33;
  const fatPct = total > 0 ? ((meal.fat / total) * 100) : 33;

  return (
    <div className="meal-card animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="meal-card-header">
        <h3>{meal.name}</h3>
        {index === 0 && <span className="badge badge-primary" style={{ fontSize: '10px' }}>Top Pick</span>}
      </div>

      <div className="meal-meta">
        <div className="meal-meta-item">
          <FlameIcon size={14} color="var(--color-accent)" />
          <span className="meta-value">{meal.calories}</span> cal
        </div>
        <div className="meal-meta-item">
          <span className="meta-value">{meal.protein}g</span> protein
        </div>
        <div className="meal-meta-item">
          {meal.prep_time && <><span className="meta-value">{meal.prep_time}</span> min</>}
        </div>
        {meal.cost_level && (
          <div className="meal-meta-item">
            <span className={`badge ${meal.cost_level === 'low' ? 'badge-success' : 'badge-accent'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
              {meal.cost_level}
            </span>
          </div>
        )}
      </div>

      {/* Nutrition bar */}
      <div className="meal-nutrition-bar">
        <div className="bar-segment bar-protein" style={{ width: `${proteinPct}%` }} />
        <div className="bar-segment bar-carbs" style={{ width: `${carbsPct}%` }} />
        <div className="bar-segment bar-fat" style={{ width: `${fatPct}%` }} />
      </div>

      {/* Explainable AI */}
      {meal.explanation && (
        <div className="meal-explanation">
          <strong>Why this was suggested: </strong>
          {meal.explanation}
        </div>
      )}

      {/* Actions */}
      <div className="meal-actions">
        <button className="btn btn-primary btn-sm" onClick={() => onAccept(meal, mealType)} title="Accept this meal">
          <CheckIcon size={14} /> Accept
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onSkip(meal, mealType)} title="Skip this meal">
          <SkipIcon size={14} /> Skip
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onFeedback(meal, 'like')} title="I like this" style={{ marginLeft: 'auto' }}>
          <ThumbsUpIcon size={14} />
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onFeedback(meal, 'dislike')} title="I dislike this">
          <ThumbsDownIcon size={14} />
        </button>
      </div>
    </div>
  );
}
