import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Profile } from '../types';

interface AppState {
  language: 'en' | 'hi' | 'hinglish';
  setLanguage: (value: 'en' | 'hi' | 'hinglish') => void;
  profile: Profile;
  setProfile: (value: Profile) => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
  clearSaved: () => void;
  clearProfile: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<'en' | 'hi' | 'hinglish'>('en');
  const [profile, setProfile] = useState<Profile>(() => {
    try { return JSON.parse(localStorage.getItem('schemesaathi-profile') ?? '{}'); }
    catch { return {}; }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('schemesaathi-saved') ?? '[]'); }
    catch { return []; }
  });

  useEffect(() => localStorage.setItem('schemesaathi-profile', JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem('schemesaathi-saved', JSON.stringify(savedIds)), [savedIds]);
  const value = useMemo<AppState>(() => ({
    language,
    setLanguage,
    profile,
    setProfile,
    savedIds,
    toggleSaved: (id) => setSavedIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    clearSaved: () => setSavedIds([]),
    clearProfile: () => setProfile({}),
  }), [language, profile, savedIds]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
