'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  User as UserIcon, Heart, Clock, Download, Settings as SettingsIcon, Bell, Globe,
  Info, MessageCircle, LogOut, ShieldCheck, ChevronRight, Camera,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { formatListeningTime } from '@/lib/format';
import AvatarEditor from '@/components/profile/AvatarEditor';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);

  if (!user) return null;
  const stats = user.stats || { totalListeningTime: 0, playedItems: {}, completedBooks: [] };

  const sections = [
    { to: '/profile/personal', icon: UserIcon, label: 'Personal Information', desc: 'Name, phone, and account details' },
    { to: '/profile/saved', icon: Heart, label: 'Saved Content', desc: `${user.favorites.length} bookmarked` },
    { to: '/profile/history', icon: Clock, label: 'Listening History', desc: formatListeningTime(stats.totalListeningTime) },
    { to: '/downloads', icon: Download, label: 'Downloads', desc: `${user.downloads.length} saved offline` },
    { to: '/profile/settings', icon: SettingsIcon, label: 'Settings', desc: 'Preferences and account' },
    { to: '/profile/notifications', icon: Bell, label: 'Notifications', desc: 'Lesson and announcement alerts' },
    { to: '/profile/language', icon: Globe, label: 'Language', desc: user.language === 'ar' ? 'العربية' : user.language === 'en' ? 'English' : 'Somali' },
    { to: '/profile/about', icon: Info, label: 'About', desc: 'App info, mission, and version' },
    { to: '/profile/contact', icon: MessageCircle, label: 'Contact Admin', desc: 'Send a message to the team' },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center space-x-4">
        <button onClick={() => setShowAvatarEditor(true)} className="relative shrink-0 group">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-player-accent to-player-accent-pink p-0.5">
            <div className="w-full h-full rounded-full overflow-hidden bg-[color:var(--color-surface-1)] flex items-center justify-center text-white font-black text-lg">
              {user.avatarUrl ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" /> : user.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-player-accent flex items-center justify-center border-2 border-[color:var(--color-surface-0)] group-hover:scale-110 transition">
            <Camera className="w-3.5 h-3.5 text-white" />
          </span>
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-white truncate">{user.name}</h1>
          <p className="text-xs text-player-muted truncate">{user.email}</p>
          {(user.role === 'admin' || user.role === 'super_admin') && (
            <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-player-accent/20 text-player-accent">
              {user.role === 'super_admin' ? 'Super Admin' : 'Admin'}
            </span>
          )}
        </div>
      </div>

      {(user.role === 'admin' || user.role === 'super_admin') && (
        <Link href="/admin" className="flex items-center justify-between px-4 py-3.5 rounded-2xl surface-card hover:bg-white/5 transition">
          <span className="flex items-center space-x-2.5 text-xs font-bold text-white">
            <ShieldCheck className="w-4 h-4 text-player-accent" />
            <span>Open Admin Panel</span>
          </span>
          <ChevronRight className="w-4 h-4 text-player-muted" />
        </Link>
      )}

      <div className="rounded-2xl surface-card overflow-hidden divide-y divide-white/5">
        {sections.map((s) => (
          <Link key={s.to} href={s.to} className="flex items-center space-x-3.5 px-4 py-3.5 hover:bg-white/5 transition">
            <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
              <s.icon className="w-4 h-4 text-player-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white">{s.label}</p>
              <p className="text-[10px] text-player-muted truncate">{s.desc}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-player-muted shrink-0" />
          </Link>
        ))}
      </div>

      <button
        onClick={logout}
        className="w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl border border-red-500/20 bg-red-500/5 text-red-400 text-xs font-bold hover:bg-red-500/10 transition"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out</span>
      </button>

      {showAvatarEditor && <AvatarEditor onClose={() => setShowAvatarEditor(false)} />}
    </div>
  );
}
