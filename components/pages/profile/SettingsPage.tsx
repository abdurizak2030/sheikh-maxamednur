'use client';

import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const toggleLessonReminders = async () => {
    setSaving(true);
    try {
      const updated = await api.put('/api/user/preferences', { notifyNewLessons: !user.notifyNewLessons });
      refreshUser(updated);
      showToast(updated.notifyNewLessons ? 'Lesson reminders enabled.' : 'Lesson reminders disabled.', 'success');
    } catch {
      showToast('Could not update preference.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg">
      <ProfileSubHeader title="Settings" subtitle="Manage notifications and preferences." />

      <div className="surface-card rounded-2xl divide-y divide-white/5">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-player-accent" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">New Lesson Reminders</p>
              <p className="text-[10px] text-player-muted mt-0.5">Get notified when a new Cashar is uploaded.</p>
            </div>
          </div>
          <button
            onClick={toggleLessonReminders}
            disabled={saving}
            className={`w-11 h-6 rounded-full shrink-0 transition relative ${user.notifyNewLessons ? 'bg-player-accent' : 'bg-white/10'}`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${user.notifyNewLessons ? 'left-5.5' : 'left-0.5'}`}
              style={{ left: user.notifyNewLessons ? '22px' : '2px' }}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
