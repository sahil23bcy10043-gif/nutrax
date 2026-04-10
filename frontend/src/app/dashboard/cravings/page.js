'use client';

/**
 * Craving Interceptor Page
 * Search for cravings, see animated swap, nutrition comparison, and history
 */

import { useState, useEffect } from 'react';
import { cravings as cravingsApi } from '@/lib/api';
import { SearchIcon, ArrowRightIcon, CheckIcon, FlameIcon, SwapIcon, HeartIcon, TrendingUpIcon } from '@/components/icons';

export default function CravingsPage() {
  const [craving, setCraving] = useState('');
  const [swap, setSwap] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadHistory();
    loadStats();
  }, []);

  async function loadHistory() {
    try {
      const data = await cravingsApi.history(15);
      setHistory(data.history || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  }

  async function loadStats() {
    try {
      const data = await cravingsApi.stats();
      setStats(data.stats);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }

  async function handleSwap(e) {
    e.preventDefault();
    if (!craving.trim()) return;
    setLoading(true);
    try {
      const data = await cravingsApi.swap(craving);
      setSwap(data.swap);
    } catch (err) {
      console.error('Failed to find swap:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAcceptSwap() {
    if (!swap) return;
    try {
      await cravingsApi.accept({
        meal_name: swap.healthy_alternative.name,
        original_craving: swap.original_craving
      });
      await loadHistory();
      await loadStats();
    } catch (err) {
      console.error('Failed to accept swap:', err);
    }
  }

  const suggestions = ['Pizza', 'Chips', 'Burger', 'Ice Cream', 'Samosa', 'Noodles', 'Soda', 'Chocolate'];

  return (
    <div>
      <div className="page-header">
        <h1>Smart Craving Interceptor</h1>
        <p>Enter what you are craving and we will find a healthier alternative that matches the taste</p>
      </div>

      {/* Stats */}
      {stats && stats.total_swaps > 0 && (
        <div className="stats-grid" style={{ marginBottom: 'var(--space-xl)' }}>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(14, 165, 160, 0.15)' }}>
              <SwapIcon size={22} color="var(--color-primary-light)" />
            </div>
            <div className="stat-info">
              <div className="stat-value">{stats.total_swaps}</div>
              <div className="stat-label">Total Swaps</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
              <CheckIcon size={22} color="var(--color-success)" />
            </div>
            <div className="stat-info">
              <div className="stat-value">{stats.acceptance_rate}%</div>
              <div className="stat-label">Acceptance Rate</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)' }}>
              <FlameIcon size={22} color="var(--color-accent)" />
            </div>
            <div className="stat-info">
              <div className="stat-value">{stats.estimated_calories_saved}</div>
              <div className="stat-label">Calories Saved</div>
            </div>
          </div>
        </div>
      )}

      {/* Craving Input */}
      <form onSubmit={handleSwap}>
        <div className="craving-input-section">
          <input
            className="input"
            placeholder="What are you craving? (e.g. pizza, chips, burger...)"
            value={craving}
            onChange={(e) => setCraving(e.target.value)}
            id="craving-input"
          />
          <button className="btn btn-primary" type="submit" disabled={loading || !craving.trim()} id="craving-submit">
            {loading ? 'Finding...' : <><SearchIcon size={16} /> Find Swap</>}
          </button>
        </div>
      </form>

      {/* Quick suggestions */}
      <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap', marginBottom: 'var(--space-xl)' }}>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginRight: '4px', paddingTop: '6px' }}>Try:</span>
        {suggestions.map(s => (
          <button
            key={s}
            className="chip"
            onClick={() => { setCraving(s); }}
            style={{ fontSize: 'var(--font-size-xs)' }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Swap Result */}
      {swap && (
        <div className="swap-result animate-fade-in-up" id="swap-result">
          <div className="swap-visual">
            <div className="swap-item junk">
              <div className="swap-label">Your Craving</div>
              <h3>{swap.matched_junk}</h3>
            </div>

            <div className="swap-arrow">
              <ArrowRightIcon size={24} />
            </div>

            <div className="swap-item healthy">
              <div className="swap-label">Healthier Choice</div>
              <h3>{swap.healthy_alternative.name}</h3>
              {swap.healthy_alternative.calories && (
                <p style={{ fontSize: 'var(--font-size-sm)', marginTop: '4px' }}>
                  {swap.healthy_alternative.calories} cal
                </p>
              )}
            </div>
          </div>

          {/* Calories saved */}
          {swap.calories_saved && (
            <div style={{ 
              textAlign: 'center', 
              padding: 'var(--space-md)',
              background: 'rgba(16, 185, 129, 0.08)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--space-lg)'
            }}>
              <span style={{ color: 'var(--color-success)', fontWeight: 700, fontSize: 'var(--font-size-lg)' }}>
                ~{swap.calories_saved} calories saved
              </span>
              <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}> per serving</span>
            </div>
          )}

          {/* Nutrition comparison */}
          {swap.healthy_alternative.calories && (
            <div style={{ marginBottom: 'var(--space-lg)' }}>
              <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, marginBottom: 'var(--space-md)' }}>Nutritional Profile</h4>
              <div className="nutrition-compare">
                <div className="compare-item">
                  <span className="compare-label">Calories</span>
                  <span className="compare-value">{swap.healthy_alternative.calories} cal</span>
                </div>
                <div className="compare-item">
                  <span className="compare-label">Protein</span>
                  <span className="compare-value">{swap.healthy_alternative.protein}g</span>
                </div>
                <div className="compare-item">
                  <span className="compare-label">Carbs</span>
                  <span className="compare-value">{swap.healthy_alternative.carbs}g</span>
                </div>
                <div className="compare-item">
                  <span className="compare-label">Fat</span>
                  <span className="compare-value">{swap.healthy_alternative.fat}g</span>
                </div>
                <div className="compare-item">
                  <span className="compare-label">Fiber</span>
                  <span className="compare-value">{swap.healthy_alternative.fiber}g</span>
                </div>
                <div className="compare-item">
                  <span className="compare-label">Prep Time</span>
                  <span className="compare-value">{swap.healthy_alternative.prep_time} min</span>
                </div>
              </div>
            </div>
          )}

          {/* Taste match */}
          {swap.taste_match && (
            <div style={{ marginBottom: 'var(--space-md)' }}>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Taste Profile: </span>
              {swap.taste_match.split(',').map(t => (
                <span key={t} className="badge badge-accent" style={{ fontSize: '10px', margin: '2px' }}>{t.trim()}</span>
              ))}
            </div>
          )}

          {/* Explanation */}
          {swap.explanation && (
            <div className="meal-explanation" style={{ marginBottom: 'var(--space-lg)' }}>
              <strong>Why this swap works: </strong>
              {swap.explanation}
            </div>
          )}

          {/* Accept swap */}
          <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={handleAcceptSwap} id="accept-swap">
              <CheckIcon size={16} /> Accept This Swap
            </button>
            <button className="btn btn-secondary" onClick={() => setSwap(null)}>
              Try Another
            </button>
          </div>
        </div>
      )}

      {/* Swap History */}
      {history.length > 0 && (
        <div style={{ marginTop: 'var(--space-2xl)' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>Swap History</h3>
          <div className="history-list">
            {history.map((item, i) => (
              <div key={i} className="history-item animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                <span className="history-craving">{item.original_craving || 'Unknown'}</span>
                <ArrowRightIcon size={14} color="var(--color-primary)" />
                <span className="history-healthy">{item.healthy_alternative}</span>
                <span className="history-cal">{item.calories} cal</span>
                <span className={`badge ${item.status === 'accepted' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
