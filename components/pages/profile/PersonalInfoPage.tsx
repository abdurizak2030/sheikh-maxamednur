'use client';

import React, { useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import AvatarEditor from '@/components/profile/AvatarEditor';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';
import { formatDate } from '@/lib/format';

export default function PersonalInfoPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.put('/api/user/profile', { name: name.trim(), phone: phone.trim() });
      refreshUser(updated);
      showToast('Personal information updated.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Could not save changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg">
      <ProfileSubHeader title="Personal Information" subtitle="Manage your profile photo and account details." />

      <div className="flex flex-col items-center mb-6">
        <button onClick={() => setShowAvatarEditor(true)} className="relative group">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-player-accent to-player-accent-pink p-0.5">
            <div className="w-full h-full rounded-full overflow-hidden bg-[color:var(--color-surface-1)] flex items-center justify-center text-white font-black text-xl">
              {user.avatarUrl ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" /> : user.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-player-accent flex items-center justify-center border-2 border-[color:var(--color-surface-0)] group-hover:scale-110 transition">
            <Camera className="w-4 h-4 text-white" />
          </span>
        </button>
        <button onClick={() => setShowAvatarEditor(true)} className="text-[11px] font-bold text-player-accent mt-2.5 hover:underline">
          Change Photo
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-3.5 surface-card rounded-2xl p-5">
        <div>
          <label className="text-[10px] uppercase tracking-widest text-player-muted font-bold">Full Name</label>
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full mt-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-player-accent transition"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-widest text-player-muted font-bold">Phone Number</label>
          <input
            type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
            className="w-full mt-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-player-accent transition"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-widest text-player-muted font-bold">Email Address</label>
          <input type="email" value={user.email} disabled className="w-full mt-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-player-muted cursor-not-allowed" />
        </div>
        <div className="flex items-center justify-between text-[10px] text-player-muted font-semibold pt-1">
          <span>Member since {formatDate(user.createdAt)}</span>
          <span className="uppercase font-black tracking-wider text-player-accent">{user.role.replace('_', ' ')}</span>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white font-bold py-3 rounded-xl text-xs disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </form>

      {showAvatarEditor && <AvatarEditor onClose={() => setShowAvatarEditor(false)} />}
    </div>
  );
}
