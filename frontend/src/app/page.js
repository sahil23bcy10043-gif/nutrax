'use client';

/**
 * NutraX Landing Page
 * Premium dark-mode landing with animated hero, features, how-it-works, and CTA
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { NutraXLogo, LeafIcon, BrainIcon, SwapIcon, ChartIcon, ShieldIcon, ZapIcon, ArrowRightIcon } from '@/components/icons';

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div>
      {/* Navigation */}
      <nav className={`landing-nav ${scrolled ? 'scrolled' : ''}`} id="landing-nav">
        <div className="nav-container">
          <Link href="/" className="nav-logo" id="nav-logo">
            <NutraXLogo size={32} />
            <span className="text-gradient">NutraX</span>
          </Link>
          <div className="nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <Link href="/login" className="btn btn-secondary btn-sm" id="nav-login">Log In</Link>
            <Link href="/signup" className="btn btn-primary btn-sm" id="nav-signup">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="landing-hero" id="hero">
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: '4rem' }}>
          <div className="hero-content animate-fade-in-up">
            <div className="badge badge-primary" style={{ marginBottom: '1rem' }}>
              <LeafIcon size={14} /> Intelligent Nutrition
            </div>
            <h1>
              Nutrition that <span className="text-gradient">learns</span> and{' '}
              <span className="text-gradient">adapts</span> with you
            </h1>
            <p>
              NutraX uses intelligent algorithms to understand your eating patterns, intercept unhealthy cravings, and continuously refine personalized meal recommendations.
            </p>
            <div className="hero-actions">
              <Link href="/signup" className="btn btn-primary btn-lg" id="hero-cta">
                Start Your Journey <ArrowRightIcon size={18} />
              </Link>
              <a href="#features" className="btn btn-ghost btn-lg">Learn More</a>
            </div>
          </div>
          <div className="hero-visual animate-float" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Animated Hero Illustration - Meal Cards Stack */}
            <div className="glass-card" style={{ minWidth: '300px', animation: 'fadeIn 0.6s ease 0.3s both' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>BREAKFAST SUGGESTION</span>
                <span className="badge badge-success" style={{ fontSize: '10px' }}>AI Pick</span>
              </div>
              <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 700 }}>Moong Dal Chilla</h3>
              <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: '4px' }}>150 cal | 10g protein | 20g carbs</p>
              <div style={{ marginTop: '0.75rem', fontSize: 'var(--font-size-xs)', color: 'var(--color-primary-light)', borderLeft: '2px solid var(--color-primary)', paddingLeft: '8px' }}>
                Suggested for your weight loss goal with high protein
              </div>
            </div>
            <div className="glass-card" style={{ minWidth: '300px', marginLeft: '2rem', animation: 'fadeIn 0.6s ease 0.6s both' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-error)' }}>CRAVING DETECTED</span>
                <SwapIcon size={16} style={{ color: 'var(--color-accent)' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>Pizza</span>
                <ArrowRightIcon size={16} style={{ color: 'var(--color-primary)' }} />
                <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>Whole Wheat Veggie Pizza</span>
              </div>
              <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: '4px' }}>200 cal saved per serving</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-header animate-fade-in-up">
            <h2>Built for <span className="text-gradient">smarter</span> eating</h2>
            <p>Every feature is designed to make healthy eating effortless, personalized, and sustainable</p>
          </div>

          <div className="features-grid">
            <div className="feature-card animate-fade-in-up delay-100">
              <div className="feature-icon">
                <BrainIcon size={24} color="var(--color-primary-light)" />
              </div>
              <h3>Adaptive Intelligence</h3>
              <p>NutraX learns from every interaction. Accept a meal, skip one, or give feedback - the system continuously refines its understanding of your preferences.</p>
            </div>

            <div className="feature-card animate-fade-in-up delay-200">
              <div className="feature-icon" style={{ background: 'rgba(245, 158, 11, 0.15)' }}>
                <SwapIcon size={24} color="var(--color-accent-light)" />
              </div>
              <h3>Smart Craving Interceptor</h3>
              <p>Craving junk food? NutraX instantly suggests healthier alternatives that match the same taste profile - crunchy, sweet, savory, or creamy.</p>
            </div>

            <div className="feature-card animate-fade-in-up delay-300">
              <div className="feature-icon" style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
                <ChartIcon size={24} color="var(--color-success)" />
              </div>
              <h3>Detailed Analytics</h3>
              <p>Track your weekly calorie intake, eating patterns, habit streaks, and health improvements with beautiful visual dashboards.</p>
            </div>

            <div className="feature-card animate-fade-in-up delay-100">
              <div className="feature-icon" style={{ background: 'rgba(239, 68, 68, 0.15)' }}>
                <ShieldIcon size={24} color="#ef4444" />
              </div>
              <h3>Explainable Suggestions</h3>
              <p>Every meal recommendation comes with a clear explanation of why it was chosen - based on your goals, preferences, budget, and patterns.</p>
            </div>

            <div className="feature-card animate-fade-in-up delay-200">
              <div className="feature-icon" style={{ background: 'rgba(139, 92, 246, 0.15)' }}>
                <LeafIcon size={24} color="#8b5cf6" />
              </div>
              <h3>Personalized Plans</h3>
              <p>From dietary preferences to budget constraints, NutraX crafts daily meal plans that fit your lifestyle - veg, non-veg, vegan, or Jain.</p>
            </div>

            <div className="feature-card animate-fade-in-up delay-300">
              <div className="feature-icon" style={{ background: 'rgba(59, 130, 246, 0.15)' }}>
                <ZapIcon size={24} color="#3b82f6" />
              </div>
              <h3>Goal-Driven Nutrition</h3>
              <p>Whether weight loss, muscle gain, or general wellness - every recommendation is calibrated to your target daily intake.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="section" id="how-it-works" style={{ background: 'rgba(14, 165, 160, 0.02)' }}>
        <div className="container">
          <div className="section-header">
            <h2>Get started in <span className="text-gradient">3 steps</span></h2>
            <p>From sign up to personalized nutrition in under 5 minutes</p>
          </div>

          <div className="how-it-works">
            <div className="step-card animate-fade-in-up delay-100">
              <div className="step-number">1</div>
              <h3>Tell us about you</h3>
              <p>Complete a quick onboarding that adapts to your answers. Share your diet, goals, budget, and lifestyle.</p>
            </div>
            <div className="step-card animate-fade-in-up delay-200">
              <div className="step-number">2</div>
              <h3>Get smart recommendations</h3>
              <p>Receive AI-crafted daily meal plans with breakfast, lunch, dinner, and snacks tailored specifically to you.</p>
            </div>
            <div className="step-card animate-fade-in-up delay-300">
              <div className="step-number">3</div>
              <h3>Watch it learn</h3>
              <p>As you interact - accept, skip, or rate meals - NutraX learns your preferences and gets smarter over time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section">
        <div className="container">
          <div className="cta-section animate-fade-in-up">
            <h2>Ready to transform your <span className="text-gradient">eating habits</span>?</h2>
            <p>Join NutraX and let intelligent nutrition guide every meal</p>
            <Link href="/signup" className="btn btn-primary btn-lg" id="cta-signup">
              Get Started Free <ArrowRightIcon size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container">
          <p>NutraX - An intelligent nutrition system that learns, adapts, and evolves with you.</p>
        </div>
      </footer>
    </div>
  );
}
