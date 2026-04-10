'use client';

/**
 * Auth Context Provider
 * Manages authentication state, login/logout, and protected route redirects
 */

import { createContext, useContext, useState, useEffect } from 'react';
import { auth as authApi } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const token = localStorage.getItem('nutrax_token');
    const savedUser = localStorage.getItem('nutrax_user');

    if (token && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        // Refresh user data from server (non-blocking)
        try {
          const data = await authApi.getMe();
          if (data.user) {
            setUser(data.user);
            localStorage.setItem('nutrax_user', JSON.stringify(data.user));
          }
        } catch (refreshErr) {
          // Token might be expired or server unreachable, but user data exists
          // Don't logout user immediately - let the app handle 401 errors when making actual API calls
          console.warn('Could not refresh user data:', refreshErr.message);
        }
      } catch (err) {
        console.error('Auth check failed:', err);
        localStorage.removeItem('nutrax_token');
        localStorage.removeItem('nutrax_user');
        setUser(null);
      }
    }
    setLoading(false);
  }

  async function login(email, password) {
    const data = await authApi.login({ email, password });
    localStorage.setItem('nutrax_token', data.token);
    localStorage.setItem('nutrax_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  async function signup(email, password, name) {
    const data = await authApi.signup({ email, password, name });
    localStorage.setItem('nutrax_token', data.token);
    localStorage.setItem('nutrax_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  function logout() {
    localStorage.removeItem('nutrax_token');
    localStorage.removeItem('nutrax_user');
    setUser(null);
    window.location.href = '/login';
  }

  function updateUser(updatedUser) {
    setUser(updatedUser);
    localStorage.setItem('nutrax_user', JSON.stringify(updatedUser));
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
