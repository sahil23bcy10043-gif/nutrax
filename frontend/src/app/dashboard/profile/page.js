'use client';

/**
 * Profile Page
 * User profile display and editing
 */

import { useState, useEffect } from 'react';
import { profile as profileApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { UserIcon, CheckIcon, LeafIcon, TargetIcon, HeartIcon } from '@/components/icons';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      const data = await profileApi.get();
      setProfileData(data.profile);
      setForm(data.profile);
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await profileApi.update({
        name: form.name,
        age: form.age,
        gender: form.gender,
        weight: form.weight,
        height: form.height,
        dietary_type: form.dietary_type,
        budget: form.budget,
        lifestyle: form.lifestyle,
        junk_frequency: form.junk_frequency
      });
      await loadProfile();
      if (updateUser && form.name !== user?.name) {
        updateUser({ ...user, name: form.name });
      }
      setEditing(false);
    } catch (err) {
      console.error('Failed to save profile:', err);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <span>Loading profile...</span>
      </div>
    );
  }

  const p = profileData || {};
  const goals = Array.isArray(p.health_goals) ? p.health_goals : [];
  const cuisines = Array.isArray(p.favorite_cuisines) ? p.favorite_cuisines : [];
  const allergies = Array.isArray(p.allergies) ? p.allergies : [];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Your Profile</h1>
          <p>Manage your personal information and preferences</p>
        </div>
        {!editing ? (
          <button className="btn btn-secondary" onClick={() => setEditing(true)} id="edit-profile">
            Edit Profile
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <button className="btn btn-ghost" onClick={() => { setEditing(false); setForm(profileData); }}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving} id="save-profile">
              <CheckIcon size={16} /> {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="card" style={{ padding: 'var(--space-xl)', marginBottom: 'var(--space-xl)', display: 'flex', alignItems: 'center', gap: 'var(--space-xl)' }}>
        <div style={{
          width: 80, height: 80,
          borderRadius: 'var(--radius-full)',
          background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 'var(--font-size-3xl)', fontWeight: 800, color: 'white', flexShrink: 0
        }}>
          {p.name?.charAt(0).toUpperCase() || 'U'}
        </div>
        <div>
          {editing ? (
            <input className="input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '4px' }} />
          ) : (
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700 }}>{p.name}</h2>
          )}
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>{p.email}</p>
          <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>
            <span className="badge badge-primary">
              <LeafIcon size={12} /> {p.dietary_type || 'veg'}
            </span>
            {goals[0] && (
              <span className="badge badge-accent">
                <TargetIcon size={12} /> {goals[0].replace(/_/g, ' ')}
              </span>
            )}
            <span className="badge badge-success">
              {p.budget || 'medium'} budget
            </span>
          </div>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="profile-grid">
        {/* Personal Info */}
        <div className="profile-section">
          <h3>Personal Information</h3>
          <div className="profile-field">
            <span className="field-label">Age</span>
            {editing ? (
              <input className="input" type="number" value={form.age || ''} onChange={(e) => setForm({ ...form, age: e.target.value })} style={{ width: '100px' }} />
            ) : (
              <span className="field-value">{p.age || 'Not set'}</span>
            )}
          </div>
          <div className="profile-field">
            <span className="field-label">Gender</span>
            {editing ? (
              <select className="input" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value })} style={{ width: '120px' }}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            ) : (
              <span className="field-value">{p.gender || 'Not set'}</span>
            )}
          </div>
          <div className="profile-field">
            <span className="field-label">Weight</span>
            {editing ? (
              <input className="input" type="number" value={form.weight || ''} onChange={(e) => setForm({ ...form, weight: e.target.value })} style={{ width: '100px' }} placeholder="kg" />
            ) : (
              <span className="field-value">{p.weight ? `${p.weight} kg` : 'Not set'}</span>
            )}
          </div>
          <div className="profile-field">
            <span className="field-label">Height</span>
            {editing ? (
              <input className="input" type="number" value={form.height || ''} onChange={(e) => setForm({ ...form, height: e.target.value })} style={{ width: '100px' }} placeholder="cm" />
            ) : (
              <span className="field-value">{p.height ? `${p.height} cm` : 'Not set'}</span>
            )}
          </div>
        </div>

        {/* Diet & Preferences */}
        <div className="profile-section">
          <h3>Diet & Preferences</h3>
          <div className="profile-field">
            <span className="field-label">Dietary Type</span>
            {editing ? (
              <select className="input" value={form.dietary_type || ''} onChange={(e) => setForm({ ...form, dietary_type: e.target.value })} style={{ width: '150px' }}>
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="jain">Jain</option>
              </select>
            ) : (
              <span className="field-value">{p.dietary_type?.replace(/_/g, ' ') || 'Vegetarian'}</span>
            )}
          </div>
          <div className="profile-field">
            <span className="field-label">Budget</span>
            {editing ? (
              <select className="input" value={form.budget || ''} onChange={(e) => setForm({ ...form, budget: e.target.value })} style={{ width: '120px' }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            ) : (
              <span className="field-value">{p.budget || 'Medium'}</span>
            )}
          </div>
          <div className="profile-field">
            <span className="field-label">Lifestyle</span>
            <span className="field-value">{p.lifestyle?.replace(/_/g, ' ') || 'Moderate'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Junk Frequency</span>
            <span className="field-value">{p.junk_frequency || 0}x per week</span>
          </div>
        </div>

        {/* Goals */}
        <div className="profile-section">
          <h3>Health Goals</h3>
          {goals.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
              {goals.map(g => (
                <span key={g} className="badge badge-primary" style={{ padding: '0.5rem 1rem' }}>
                  {g.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </span>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No goals set</p>
          )}
        </div>

        {/* Cuisines & Allergies */}
        <div className="profile-section">
          <h3>Cuisines & Allergies</h3>
          <div style={{ marginBottom: 'var(--space-md)' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', display: 'block', marginBottom: 'var(--space-xs)' }}>Favorite Cuisines</span>
            {cuisines.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                {cuisines.map(c => (
                  <span key={c} className="badge badge-accent">{c}</span>
                ))}
              </div>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>None set</span>
            )}
          </div>
          <div>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', display: 'block', marginBottom: 'var(--space-xs)' }}>Allergies</span>
            {allergies.length > 0 && allergies[0] !== 'none' ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                {allergies.map(a => (
                  <span key={a} className="badge badge-warning">{a}</span>
                ))}
              </div>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>None</span>
            )}
          </div>
        </div>
      </div>

      {/* Member since */}
      <div style={{ marginTop: 'var(--space-xl)', textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>
        Member since {p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'recently'}
      </div>
    </div>
  );
}
