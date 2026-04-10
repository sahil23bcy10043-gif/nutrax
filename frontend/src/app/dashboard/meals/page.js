'use client';

/**
 * Meal Plans Page - OPTIMIZED
 * Full meal plan view with recommendation refreshing
 */

import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { meals as mealsApi } from '@/lib/api';
import { FlameIcon, CheckIcon, SkipIcon, ThumbsUpIcon, ThumbsDownIcon, ZapIcon, HeartIcon, TrendingUpIcon } from '@/components/icons';

// Memoized MealCard component to prevent unnecessary re-renders
const MealCard = ({ meal, index, mealType, onAccept, onSkip, onFeedback }) => {
  // Memoize nutrition calculations
  const nutrition = useMemo(() => {
    const total = (meal.protein || 0) + (meal.carbs || 0) + (meal.fat || 0);
    return {
      pPct: total > 0 ? ((meal.protein / total) * 100) : 33,
      cPct: total > 0 ? ((meal.carbs / total) * 100) : 33,
      fPct: total > 0 ? ((meal.fat / total) * 100) : 33,
    };
  }, [meal.protein, meal.carbs, meal.fat]);

  const costClass = meal.cost_level === 'low' ? 'badge-success' : 'badge-warning';

  return (
    <div className="meal-card animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="meal-card-header">
        <h3>{meal.name}</h3>
        {index === 0 && <span className="badge badge-primary" style={{ fontSize: '10px' }}>Best Match</span>}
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
          <span className="meta-value">{meal.carbs}g</span> carbs
        </div>
        <div className="meal-meta-item">
          <span className="meta-value">{meal.fat}g</span> fat
        </div>
      </div>

      {meal.cuisine && (
        <div style={{ marginBottom: 'var(--space-sm)' }}>
          <span className="badge badge-accent" style={{ fontSize: '10px' }}>{meal.cuisine}</span>
          {meal.cost_level && (
            <span className={`badge ${costClass}`} style={{ fontSize: '10px', marginLeft: '4px' }}>
              {meal.cost_level} cost
            </span>
          )}
        </div>
      )}

      <div className="meal-nutrition-bar">
        <div className="bar-segment bar-protein" style={{ width: `${nutrition.pPct}%` }} />
        <div className="bar-segment bar-carbs" style={{ width: `${nutrition.cPct}%` }} />
        <div className="bar-segment bar-fat" style={{ width: `${nutrition.fPct}%` }} />
      </div>

      <div className="nutrient-legend" style={{ marginBottom: 'var(--space-md)' }}>
        <div className="nutrient-legend-item"><div className="nutrient-dot" style={{ background: 'var(--color-primary)' }} />P</div>
        <div className="nutrient-legend-item"><div className="nutrient-dot" style={{ background: 'var(--color-accent)' }} />C</div>
        <div className="nutrient-legend-item"><div className="nutrient-dot" style={{ background: 'var(--color-error)' }} />F</div>
      </div>

      {meal.explanation && (
        <div className="meal-explanation">
          <strong>Why this was suggested: </strong>
          {meal.explanation}
        </div>
      )}

      {meal.prep_time && (
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-md)' }}>
          Prep time: {meal.prep_time} minutes
        </div>
      )}

      <div className="meal-actions">
        <button className="btn btn-primary btn-sm" onClick={() => onAccept(meal)}>
          <CheckIcon size={14} /> Accept
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onSkip(meal)}>
          <SkipIcon size={14} /> Skip
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onFeedback(meal, 'like')} style={{ marginLeft: 'auto' }}>
          <ThumbsUpIcon size={14} />
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onFeedback(meal, 'dislike')}>
          <ThumbsDownIcon size={14} />
        </button>
      </div>
    </div>
  );
};

// Memoize to prevent re-renders when props haven't changed
const MemoizedMealCard = React.memo(MealCard, (prev, next) => {
  return prev.meal === next.meal && prev.index === next.index;
});

export default function MealsPage() {
  const [mealType, setMealType] = useState('breakfast');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRecommendations = useCallback(async (type) => {
    setLoading(true);
    try {
      const data = await mealsApi.recommend(type, 4);
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecommendations(mealType);
  }, [mealType, loadRecommendations]);

  const handleAccept = useCallback(async (meal) => {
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
      loadRecommendations(mealType);
    } catch (err) {
      console.error('Failed to log meal:', err);
    }
  }, [mealType, loadRecommendations]);

  const handleSkip = useCallback(async (meal) => {
    try {
      await mealsApi.skip({
        meal_name: meal.name,
        meal_type: mealType,
        cuisine: meal.cuisine,
        category: meal.category
      });
      loadRecommendations(mealType);
    } catch (err) {
      console.error('Failed to skip meal:', err);
    }
  }, [mealType, loadRecommendations]);

  const handleFeedback = useCallback(async (meal, type) => {
    try {
      await mealsApi.feedback({ meal_name: meal.name, feedback_type: type });
    } catch (err) {
      console.error('Failed:', err);
    }
  }, []);

  const tabs = useMemo(() => [
    { id: 'breakfast', label: 'Breakfast', icon: ZapIcon },
    { id: 'lunch', label: 'Lunch', icon: FlameIcon },
    { id: 'dinner', label: 'Dinner', icon: HeartIcon },
    { id: 'snack', label: 'Snacks', icon: TrendingUpIcon },
  ], []);

  return (
    <div>
      <div className="page-header">
        <h1>Meal Recommendations</h1>
        <p>Browse and accept personalized meal suggestions for each meal type</p>
      </div>

      {/* Meal type tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-xl)', flexWrap: 'wrap' }}>
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`btn ${mealType === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMealType(tab.id)}
              id={`tab-${tab.id}`}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Refresh button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-md)' }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => loadRecommendations(mealType)}
          disabled={loading}
          id="refresh-meals"
        >
          Get New Suggestions
        </button>
      </div>

      {loading ? (
        <div className="page-loading" style={{ minHeight: '40vh' }}>
          <div className="loading-spinner" />
          <span>Finding the best meals for you...</span>
        </div>
      ) : (
        <div className="meal-cards-row">
          {recommendations.map((meal, i) => (
            <MemoizedMealCard
              key={meal.id || i}
              meal={meal}
              index={i}
              mealType={mealType}
              onAccept={handleAccept}
              onSkip={handleSkip}
              onFeedback={handleFeedback}
            />
          ))}
        </div>
      )}
    </div>
  );
}
