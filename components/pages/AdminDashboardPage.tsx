'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard, BookMarked, BookOpen, Headphones, Images, Bell, MessageSquare, Users, ShieldCheck, LogOut, ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Logo from '@/components/Logo';
import OverviewSection from '@/components/admin/sections/OverviewSection';
import SciencesSection from '@/components/admin/sections/SciencesSection';
import BooksSection from '@/components/admin/sections/BooksSection';
import LessonsSection from '@/components/admin/sections/LessonsSection';
import AlbumsSection from '@/components/admin/sections/AlbumsSection';
import NotificationsSection from '@/components/admin/sections/NotificationsSection';
import MessagesSection from '@/components/admin/sections/MessagesSection';
import UsersSection from '@/components/admin/sections/UsersSection';
import AdminsSection from '@/components/admin/sections/AdminsSection';

type TabId = 'overview' | 'sciences' | 'books' | 'lessons' | 'albums' | 'notifications' | 'messages' | 'users' | 'admins';

const TABS: { id: TabId; label: string; icon: typeof LayoutDashboard; superAdminOnly?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sciences', label: 'Sciences', icon: BookMarked },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'lessons', label: 'Lessons', icon: Headphones },
  { id: 'albums', label: 'Gallery', icon: Images },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'admins', label: 'Admins', icon: ShieldCheck, superAdminOnly: true },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<TabId>('overview');
  const isSuperAdmin = user?.role === 'super_admin';
  const visibleTabs = TABS.filter((t) => !t.superAdminOnly || isSuperAdmin);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-surface-0)' }}>
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[var(--color-surface-0)]/90 backdrop-blur-xl safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-3">
          <Logo size="sm" />
          <div className="min-w-0">
            <h1 className="text-sm font-serif font-bold text-white leading-tight">Admin Panel</h1>
            <p className="text-[11px] text-player-muted truncate">{user?.name} · {isSuperAdmin ? 'Super Admin' : 'Admin'}</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-player-muted hover:text-slate-200 px-2.5 py-2 rounded-lg hover:bg-white/5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Back to app</span>
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-player-muted hover:text-red-400 px-2.5 py-2 rounded-lg hover:bg-red-500/10 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto pb-2 no-scrollbar">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  active ? 'accent-gradient text-white' : 'text-player-muted hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 safe-bottom">
        {tab === 'overview' && <OverviewSection />}
        {tab === 'sciences' && <SciencesSection />}
        {tab === 'books' && <BooksSection />}
        {tab === 'lessons' && <LessonsSection />}
        {tab === 'albums' && <AlbumsSection />}
        {tab === 'notifications' && <NotificationsSection />}
        {tab === 'messages' && <MessagesSection />}
        {tab === 'users' && <UsersSection />}
        {tab === 'admins' && isSuperAdmin && <AdminsSection />}
      </main>
    </div>
  );
}
