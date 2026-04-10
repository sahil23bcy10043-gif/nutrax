'use client';

/**
 * Analytics Page
 * Weekly calorie chart, insights, streaks - all pure CSS/SVG charts
 */

import { useState, useEffect } from 'react';
import { analytics } from '@/lib/api';
import { FlameIcon, HeartIcon, CalendarIcon, TrendingUpIcon, SwapIcon, InfoIcon, AlertIcon, StarIcon } from '@/components/icons';

export default function AnalyticsPage() {
  const [weekly, setWeekly] = useState(null);
  const [streaks, setStreaks] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [weeklyData, streakData, insightData] = await Promise.all([
        analytics.weekly(),
        analytics.streaks(),
        analytics.insights()
      ]);
      setWeekly(weeklyData);
      setStreaks(streakData);
      setInsights(insightData);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <span>Analyzing your patterns...</span>
      </div>
    );
  }

  const maxCal = Math.max(
    ...(weekly?.daily?.map(d => d.calories) || [0]),
    weekly?.daily_target || 2000
  );

  return (
    <div>
      <div className="page-header">
        <h1>Analytics & Insights</h1>
        <p>Track your progress and discover eating patterns</p>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card animate-fade-in">
          <div className="stat-icon" style={{ background: 'rgba(14, 165, 160, 0.15)' }}>
            <CalendarIcon size={22} color="var(--color-primary-light)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.current_streak || 0}</div>
            <div className="stat-label">Day Streak</div>
          </div>
        </div>
        <div className="stat-card animate-fade-in delay-100">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
            <HeartIcon size={22} color="var(--color-success)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.health_score || 50}</div>
            <div className="stat-label">Health Score</div>
          </div>
        </div>
        <div className="stat-card animate-fade-in delay-200">
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)' }}>
            <TrendingUpIcon size={22} color="var(--color-accent)" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.total_meals_logged || 0}</div>
            <div className="stat-label">Total Meals</div>
          </div>
        </div>
        <div className="stat-card animate-fade-in delay-300">
          <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.15)' }}>
            <SwapIcon size={22} color="#8b5cf6" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{streaks?.total_swaps_accepted || 0}</div>
            <div className="stat-label">Healthy Swaps</div>
          </div>
        </div>
      </div>

      {/* Weekly Calorie Chart */}
      <div className="chart-container animate-fade-in-up">
        <div className="chart-header">
          <h3>Weekly Calorie Intake</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <div className="nutrient-legend-item">
              <div className="nutrient-dot" style={{ background: 'var(--color-primary)' }} />
              <span style={{ fontSize: 'var(--font-size-xs)' }}>Under target</span>
            </div>
            <div className="nutrient-legend-item">
              <div className="nutrient-dot" style={{ background: 'var(--color-accent)' }} />
              <span style={{ fontSize: 'var(--font-size-xs)' }}>Over target</span>
            </div>
          </div>
        </div>

        {weekly?.daily && weekly.daily.length > 0 ? (
          <div>
            {/* Target line reference */}
            <div style={{ textAlign: 'right', fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Target: {weekly.daily_target} cal/day
            </div>
            <div className="bar-chart">
              {weekly.daily.map((d, i) => {
                const height = maxCal > 0 ? (d.calories / maxCal) * 100 : 0;
                const overTarget = d.calories > (weekly.daily_target || 2000);
                return (
                  <div key={i} className="bar-column">
                    <div className="bar-value">{d.calories || '-'}</div>
                    <div
                      className={`bar-fill ${overTarget ? 'over-target' : ''}`}
                      style={{ height: `${Math.max(2, height)}%` }}
                    />
                    <div className="bar-label">{d.day}</div>
                  </div>
                );
              })}
            </div>

            {/* Weekly summary */}
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              marginTop: 'var(--space-lg)', paddingTop: 'var(--space-md)',
              borderTop: '1px solid var(--border-subtle)', fontSize: 'var(--font-size-sm)'
            }}>
              <span style={{ color: 'var(--text-secondary)' }}>
                Weekly total: <strong style={{ color: 'var(--text-primary)' }}>{weekly.weekly_total?.calories || 0} cal</strong>
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                Avg protein: <strong style={{ color: 'var(--text-primary)' }}>{Math.round((weekly.weekly_total?.protein || 0) / 7)}g/day</strong>
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                Meals tracked: <strong style={{ color: 'var(--text-primary)' }}>{weekly.weekly_total?.meals || 0}</strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <FlameIcon size={48} color="var(--text-muted)" />
            <h3>No data yet</h3>
            <p>Start logging meals to see your weekly calorie trends here</p>
          </div>
        )}
      </div>

      {/* Macro Distribution (Past Week Pie/Bar) */}
      {weekly?.daily && weekly.weekly_total?.calories > 0 && (
        <div className="chart-container animate-fade-in-up delay-100">
          <div className="chart-header">
            <h3>Weekly Macro Breakdown</h3>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-xl)', flexWrap: 'wrap' }}>
            {[
              { label: 'Protein', value: weekly.weekly_total.protein, color: 'var(--color-primary)', target: 'Builds muscle' },
              { label: 'Carbs & Calories', value: weekly.weekly_total.calories, color: 'var(--color-accent)', target: 'Energy source' },
            ].map((macro) => (
              <div key={macro.label} style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{macro.label}</span>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>{macro.value}g</span>
                </div>
                <div style={{ height: '8px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.min(100, (macro.value / (macro.value * 1.3)) * 100)}%`,
                    background: macro.color,
                    borderRadius: 'var(--radius-full)',
                    transition: 'width 1s ease'
                  }} />
                </div>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>{macro.target}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Insights */}
      {insights?.insights && insights.insights.length > 0 && (
        <div style={{ marginTop: 'var(--space-xl)' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>AI Insights</h3>
          <div className="insights-grid">
            {insights.insights.map((insight, i) => {
              const iconMap = {
                heart: HeartIcon,
                calendar: CalendarIcon,
                flame: FlameIcon,
                swap: SwapIcon,
                alert: AlertIcon,
                info: InfoIcon,
                trending: TrendingUpIcon
              };
              const Icon = iconMap[insight.icon] || StarIcon;

              const bgColors = {
                health_score: 'rgba(16, 185, 129, 0.12)',
                consistency: 'rgba(245, 158, 11, 0.12)',
                calories: 'rgba(14, 165, 160, 0.12)',
                cravings: 'rgba(139, 92, 246, 0.12)',
                meal_skipping: 'rgba(239, 68, 68, 0.12)',
                cuisine_preference: 'rgba(59, 130, 246, 0.12)',
                craving_pattern: 'rgba(245, 158, 11, 0.12)',
                low_meal_count: 'rgba(239, 68, 68, 0.12)'
              };

              return (
                <div key={i} className="insight-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="insight-icon" style={{ background: bgColors[insight.type] || 'rgba(14, 165, 160, 0.12)' }}>
                    <Icon size={20} color={insight.severity === 'warning' ? 'var(--color-warning)' : 'var(--color-primary-light)'} />
                  </div>
                  <div>
                    <h4>{insight.title}</h4>
                    {insight.value && <div className="insight-value">{insight.value}</div>}
                    <p>{insight.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
