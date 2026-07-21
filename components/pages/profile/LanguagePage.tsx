'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';

const LANGUAGES: Array<{ code: 'so' | 'en' | 'ar'; label: string; native: string }> = [
  { code: 'so', label: 'Somali', native: 'Af Soomaali' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
];

export default function LanguagePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const selectLanguage = async (code: 'so' | 'en' | 'ar') => {
    if (code === user.language) return;
    setSaving(true);
    try {
      const updated = await api.put('/api/user/preferences', { language: code });
      refreshUser(updated);
      showToast('Language updated.', 'success');
    } catch {
      showToast('Could not update language.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg">
      <ProfileSubHeader title="Language" subtitle="Choose the language for navigation and key screens." />
      <div className="surface-card rounded-2xl divide-y divide-white/5">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => selectLanguage(l.code)}
            disabled={saving}
            className="w-full flex items-center justify-between px-4 py-4 hover:bg-white/5 transition disabled:opacity-60"
          >
            <div className="text-left">
              <p className="text-xs font-bold text-white">{l.label}</p>
              <p className="text-[10px] text-player-muted mt-0.5">{l.native}</p>
            </div>
            {user.language === l.code && (
              <div className="w-6 h-6 rounded-full bg-player-accent flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
