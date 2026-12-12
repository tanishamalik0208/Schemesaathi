import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Profile, ProfileField, ProfileStatusMap } from '../types';

interface AppState {
  language: 'en' | 'hi' | 'hinglish';
  setLanguage: (value: 'en' | 'hi' | 'hinglish') => void;
  profile: Profile;
  setProfile: (value: Profile) => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
  clearSaved: () => void;
  clearProfile: () => void;
  profileStatus: ProfileStatusMap;
  updateProfileField: (field: ProfileField, value: string | number | undefined) => void;
  mergeExtractedProfile: (profile: Profile, fields: ProfileField[]) => void;
  confirmProfileField: (field: ProfileField) => void;
  confirmAllProfileFields: () => void;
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
  const [profileStatus, setProfileStatus] = useState<ProfileStatusMap>(() => {
    try { return JSON.parse(localStorage.getItem('schemesaathi-profile-status') ?? '{}'); }
    catch { return {}; }
  });

  useEffect(() => localStorage.setItem('schemesaathi-profile', JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem('schemesaathi-saved', JSON.stringify(savedIds)), [savedIds]);
  useEffect(() => localStorage.setItem('schemesaathi-profile-status', JSON.stringify(profileStatus)), [profileStatus]);
  const value = useMemo<AppState>(() => ({
    language,
    setLanguage,
    profile,
    setProfile: (value) => setProfile((current) => {
      const next = { ...current, ...value };
      setProfileStatus((statuses) => {
        const updated = { ...statuses };
        (Object.keys(value) as Array<keyof Profile>).forEach((key) => {
          if (key !== 'confirmedFields' && key in next) {
            const field = key as ProfileField;
            if (['age', 'state', 'occupation', 'education', 'annualIncome'].includes(field)) {
              delete updated[field];
            }
          }
        });
        return updated;
      });
      return next;
    }),
    savedIds,
    toggleSaved: (id) => setSavedIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    clearSaved: () => setSavedIds([]),
    clearProfile: () => { setProfile({}); setProfileStatus({}); },
    profileStatus,
    updateProfileField: (field, value) => {
      setProfile((current) => ({ ...current, [field]: value }));
      setProfileStatus((statuses) => {
        const updated = { ...statuses };
        delete updated[field];
        return updated;
      });
    },
    mergeExtractedProfile: (extracted, fields) => {
      setProfile((current) => ({ ...current, ...extracted }));
      setProfileStatus((statuses) => {
        const updated = { ...statuses };
        fields.forEach((field) => { if (extracted[field] !== undefined) updated[field] = 'unconfirmed'; });
        return updated;
      });
    },
    confirmProfileField: (field) => setProfileStatus((statuses) => ({ ...statuses, [field]: 'confirmed' })),
    confirmAllProfileFields: () => setProfileStatus((statuses) => {
      const updated = { ...statuses };
      (['age', 'state', 'occupation', 'education', 'annualIncome'] as ProfileField[]).forEach((field) => {
        if (profile[field] !== undefined) updated[field] = 'confirmed';
      });
      return updated;
    }),
  }), [language, profile, savedIds, profileStatus]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
