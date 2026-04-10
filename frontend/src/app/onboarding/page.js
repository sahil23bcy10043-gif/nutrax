'use client';

/**
 * Interactive Onboarding Wizard
 * 6-step conversational flow that dynamically adapts based on answers
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { profile } from '@/lib/api';
import { NutraXLogo, LeafIcon, ArrowRightIcon, ArrowLeftIcon, CheckIcon, UtensilsIcon, HeartIcon, TargetIcon, FlameIcon, ClockIcon } from '@/components/icons';

const STEPS = [
  { id: 'dietary', title: 'What describes your diet?', desc: 'This helps us filter meals that match your dietary preferences' },
  { id: 'cuisines', title: 'Favorite cuisines?', desc: 'Select all the cuisines you enjoy - we will prioritize these in your meal plans' },
  { id: 'goals', title: 'What are your health goals?', desc: 'Your goals shape every recommendation - from calorie targets to nutrient balance' },
  { id: 'budget', title: 'Budget and lifestyle', desc: 'We will tailor suggestions to your budget and activity level' },
  { id: 'cravings', title: 'About your eating habits', desc: 'Understanding your cravings helps our Smart Interceptor work better for you' },
  { id: 'details', title: 'A few more details', desc: 'Optional personal information to fine-tune calorie calculations' }
];

const DIETARY_OPTIONS = [
  { value: 'veg', label: 'Vegetarian', icon: <LeafIcon size={24} color="var(--color-success)" /> },
  { value: 'non_veg', label: 'Non-Vegetarian', icon: <UtensilsIcon size={24} color="var(--color-accent)" /> },
  { value: 'vegan', label: 'Vegan', icon: <LeafIcon size={24} color="var(--color-primary)" /> },
  { value: 'jain', label: 'Jain', icon: <LeafIcon size={24} color="#8b5cf6" /> }
];

const CUISINE_OPTIONS = ['Indian', 'South Indian', 'North Indian', 'Gujarati', 'Continental', 'Asian', 'Mediterranean', 'Italian', 'Mexican'];

const GOAL_OPTIONS = [
  { value: 'weight_loss', label: 'Weight Loss', icon: <FlameIcon size={20} /> },
  { value: 'muscle_gain', label: 'Muscle Gain', icon: <TargetIcon size={20} /> },
  { value: 'maintenance', label: 'Maintenance', icon: <HeartIcon size={20} /> },
  { value: 'energy_boost', label: 'Energy Boost', icon: <FlameIcon size={20} /> },
  { value: 'heart_health', label: 'Heart Health', icon: <HeartIcon size={20} /> },
  { value: 'general_wellness', label: 'General Wellness', icon: <LeafIcon size={20} /> }
];

const ALLERGY_OPTIONS = ['Dairy', 'Gluten', 'Nuts', 'Soy', 'Egg', 'Seafood', 'None'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    dietary_type: '',
    favorite_cuisines: [],
    health_goals: [],
    budget: 'medium',
    lifestyle: 'moderate',
    junk_frequency: 3,
    daily_routine: 'regular',
    allergies: [],
    age: '',
    gender: '',
    weight: '',
    height: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('nutrax_token');
    if (!token) { router.push('/login'); }
  }, [router]);

  function updateData(field, value) {
    setData(prev => ({ ...prev, [field]: value }));
  }

  function toggleArrayItem(field, value) {
    setData(prev => {
      const arr = prev[field];
      if (value === 'None' && field === 'allergies') {
        return { ...prev, [field]: arr.includes('None') ? [] : ['None'] };
      }
      const filtered = arr.filter(v => v !== 'None');
      return {
        ...prev,
        [field]: filtered.includes(value) ? filtered.filter(v => v !== value) : [...filtered, value]
      };
    });
  }

  function canProceed() {
    switch (step) {
      case 0: return data.dietary_type !== '';
      case 1: return data.favorite_cuisines.length > 0;
      case 2: return data.health_goals.length > 0;
      case 3: return true;
      case 4: return true;
      case 5: return true;
      default: return false;
    }
  }

  async function handleComplete() {
    setLoading(true);
    try {
      await profile.completeOnboarding({
        ...data,
        age: data.age ? parseInt(data.age) : null,
        weight: data.weight ? parseFloat(data.weight) : null,
        height: data.height ? parseFloat(data.height) : null,
        junk_frequency: parseInt(data.junk_frequency)
      });
      const user = JSON.parse(localStorage.getItem('nutrax_user') || '{}');
      user.onboarding_complete = true;
      localStorage.setItem('nutrax_user', JSON.stringify(user));
      router.push('/dashboard');
    } catch (err) {
      console.error('Onboarding failed:', err);
      alert('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function renderStep() {
    switch (step) {
      case 0: // Dietary Type
        return (
          <div className="option-grid">
            {DIETARY_OPTIONS.map(opt => (
              <div
                key={opt.value}
                className={`option-card ${data.dietary_type === opt.value ? 'selected' : ''}`}
                onClick={() => updateData('dietary_type', opt.value)}
                id={`diet-${opt.value}`}
              >
                <div className="option-icon">{opt.icon}</div>
                <div className="option-label">{opt.label}</div>
              </div>
            ))}
          </div>
        );

      case 1: // Cuisines
        return (
          <div className="chip-grid">
            {CUISINE_OPTIONS.map(c => (
              <div
                key={c}
                className={`chip ${data.favorite_cuisines.includes(c.toLowerCase()) ? 'selected' : ''}`}
                onClick={() => toggleArrayItem('favorite_cuisines', c.toLowerCase())}
                id={`cuisine-${c.toLowerCase().replace(/\s/g, '-')}`}
              >
                {c}
              </div>
            ))}
          </div>
        );

      case 2: // Goals
        return (
          <div className="option-grid">
            {GOAL_OPTIONS.map(g => (
              <div
                key={g.value}
                className={`option-card ${data.health_goals.includes(g.value) ? 'selected' : ''}`}
                onClick={() => toggleArrayItem('health_goals', g.value)}
                id={`goal-${g.value}`}
              >
                <div className="option-icon" style={{ display: 'flex', justifyContent: 'center' }}>{g.icon}</div>
                <div className="option-label">{g.label}</div>
              </div>
            ))}
          </div>
        );

      case 3: // Budget & Lifestyle
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                Monthly food budget
              </label>
              <div className="chip-grid">
                {['low', 'medium', 'high'].map(b => (
                  <div
                    key={b}
                    className={`chip ${data.budget === b ? 'selected' : ''}`}
                    onClick={() => updateData('budget', b)}
                    id={`budget-${b}`}
                    style={{ flex: 1, textAlign: 'center' }}
                  >
                    {b === 'low' ? 'Budget-Friendly' : b === 'medium' ? 'Moderate' : 'Premium'}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                Activity level
              </label>
              <div className="chip-grid">
                {['sedentary', 'moderate', 'active', 'very_active'].map(l => (
                  <div
                    key={l}
                    className={`chip ${data.lifestyle === l ? 'selected' : ''}`}
                    onClick={() => updateData('lifestyle', l)}
                    id={`lifestyle-${l}`}
                  >
                    {l.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 4: // Cravings & Habits
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                How often do you eat junk food per week?
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                <input
                  type="range"
                  min="0"
                  max="7"
                  value={data.junk_frequency}
                  onChange={(e) => updateData('junk_frequency', e.target.value)}
                  id="junk-frequency"
                  style={{ flex: 1, accentColor: 'var(--color-primary)' }}
                />
                <span style={{ fontWeight: 700, fontSize: 'var(--font-size-xl)', color: 'var(--color-primary-light)', minWidth: '60px', textAlign: 'center' }}>
                  {data.junk_frequency}x
                </span>
              </div>
              <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginTop: '4px' }}>
                {data.junk_frequency <= 1 ? 'Great self-control! We will help you maintain it.' :
                 data.junk_frequency <= 3 ? 'Moderate. Our Craving Interceptor will help reduce this.' :
                 'Our Smart Craving Interceptor will be your best friend.'}
              </p>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                Daily routine
              </label>
              <div className="chip-grid">
                {[
                  { value: 'early_riser', label: 'Early Riser (5-7 AM)' },
                  { value: 'regular', label: 'Regular (7-9 AM)' },
                  { value: 'late_riser', label: 'Late Riser (9+ AM)' },
                  { value: 'shift_work', label: 'Shift Work' }
                ].map(r => (
                  <div
                    key={r.value}
                    className={`chip ${data.daily_routine === r.value ? 'selected' : ''}`}
                    onClick={() => updateData('daily_routine', r.value)}
                    id={`routine-${r.value}`}
                  >
                    {r.label}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                Any allergies?
              </label>
              <div className="chip-grid">
                {ALLERGY_OPTIONS.map(a => (
                  <div
                    key={a}
                    className={`chip ${data.allergies.includes(a.toLowerCase()) ? 'selected' : ''}`}
                    onClick={() => toggleArrayItem('allergies', a.toLowerCase())}
                    id={`allergy-${a.toLowerCase()}`}
                  >
                    {a}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 5: // Personal Details (optional)
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
              These details help calculate your recommended daily calorie intake more accurately. All fields are optional.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
              <div className="input-group">
                <label>Age</label>
                <input className="input" type="number" placeholder="e.g. 25" value={data.age} onChange={(e) => updateData('age', e.target.value)} id="input-age" />
              </div>
              <div className="input-group">
                <label>Gender</label>
                <select className="input" value={data.gender} onChange={(e) => updateData('gender', e.target.value)} id="input-gender">
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="input-group">
                <label>Weight (kg)</label>
                <input className="input" type="number" placeholder="e.g. 65" value={data.weight} onChange={(e) => updateData('weight', e.target.value)} id="input-weight" />
              </div>
              <div className="input-group">
                <label>Height (cm)</label>
                <input className="input" type="number" placeholder="e.g. 170" value={data.height} onChange={(e) => updateData('height', e.target.value)} id="input-height" />
              </div>
            </div>
          </div>
        );
    }
  }

  return (
    <div className="onboarding-page">
      <div style={{ marginBottom: 'var(--space-xl)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <NutraXLogo size={28} />
        <span className="text-gradient" style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800 }}>NutraX</span>
      </div>

      <div className="onboarding-card" id="onboarding-card">
        {/* Progress bar */}
        <div className="onboarding-progress" id="onboarding-progress">
          {STEPS.map((s, i) => (
            <div key={s.id} className={`progress-dot ${i === step ? 'active' : i < step ? 'completed' : ''}`} />
          ))}
        </div>

        {/* Step content */}
        <div className="onboarding-step" key={step}>
          <h2>{STEPS[step].title}</h2>
          <p className="step-description">{STEPS[step].desc}</p>
          {renderStep()}
        </div>

        {/* Actions */}
        <div className="onboarding-actions">
          <button
            className="btn btn-ghost"
            onClick={() => setStep(s => s - 1)}
            disabled={step === 0}
            id="onboarding-back"
          >
            <ArrowLeftIcon size={16} /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              className="btn btn-primary"
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
              id="onboarding-next"
            >
              Continue <ArrowRightIcon size={16} />
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={handleComplete}
              disabled={loading}
              id="onboarding-complete"
            >
              {loading ? 'Setting up...' : 'Complete Setup'} <CheckIcon size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
