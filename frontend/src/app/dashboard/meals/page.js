'use client';

/**
 * Meal Plans Page
 * Full meal plan view with recommendation refreshing
 */

import { useState, useEffect } from 'react';
import { meals as mealsApi } from '@/lib/api';
import { FlameIcon, CheckIcon, SkipIcon, ThumbsUpIcon, ThumbsDownIcon, ZapIcon, HeartIcon, TrendingUpIcon } from '@/components/icons';

export default function MealsPage() {
  const [mealType, setMealType] = useState('breakfast');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecommendations(mealType);
  }, [mealType]);

  async function loadRecommendations(type) {
    setLoading(true);
    try {
      const data = await mealsApi.recommend(type, 4);
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(meal) {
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
  }

  async function handleSkip(meal) {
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
  }

  async function handleFeedback(meal, type) {
    try {
      await mealsApi.feedback({ meal_name: meal.name, feedback_type: type });
    } catch (err) {
      console.error('Failed:', err);
    }
  }

  const tabs = [
    { id: 'breakfast', label: 'Breakfast', icon: ZapIcon },
    { id: 'lunch', label: 'Lunch', icon: FlameIcon },
    { id: 'dinner', label: 'Dinner', icon: HeartIcon },
    { id: 'snack', label: 'Snacks', icon: TrendingUpIcon },
  ];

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
          {recommendations.map((meal, i) => {
            const total = (meal.protein || 0) + (meal.carbs || 0) + (meal.fat || 0);
            const pPct = total > 0 ? ((meal.protein / total) * 100) : 33;
            const cPct = total > 0 ? ((meal.carbs / total) * 100) : 33;
            const fPct = total > 0 ? ((meal.fat / total) * 100) : 33;

            return (
              <div key={meal.id || i} className="meal-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="meal-card-header">
                  <h3>{meal.name}</h3>
                  {i === 0 && <span className="badge badge-primary" style={{ fontSize: '10px' }}>Best Match</span>}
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
                      <span className={`badge ${meal.cost_level === 'low' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '10px', marginLeft: '4px' }}>
                        {meal.cost_level} cost
                      </span>
                    )}
                  </div>
                )}

                <div className="meal-nutrition-bar">
                  <div className="bar-segment bar-protein" style={{ width: `${pPct}%` }} />
                  <div className="bar-segment bar-carbs" style={{ width: `${cPct}%` }} />
                  <div className="bar-segment bar-fat" style={{ width: `${fPct}%` }} />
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
                  <button className="btn btn-primary btn-sm" onClick={() => handleAccept(meal)}>
                    <CheckIcon size={14} /> Accept
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleSkip(meal)}>
                    <SkipIcon size={14} /> Skip
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleFeedback(meal, 'like')} style={{ marginLeft: 'auto' }}>
                    <ThumbsUpIcon size={14} />
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleFeedback(meal, 'dislike')}>
                    <ThumbsDownIcon size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
