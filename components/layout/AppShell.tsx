'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, BookOpen, Images, Download, User as UserIcon, Search, LogOut, Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import MiniPlayer from '@/components/player/MiniPlayer';
import NowPlayingSheet from '@/components/player/NowPlayingSheet';
import { usePlayer } from '@/contexts/PlayerContext';
import { useI18n } from '@/lib/i18n';
import { useNotifications } from '@/lib/useNotifications';
import Logo from '@/components/Logo';

const NAV_ITEMS = [
  { to: '/', key: 'home' as const, icon: Home, end: true },
  { to: '/funuun', key: 'playlists' as const, icon: BookOpen, end: false },
  { to: '/gallery', key: 'gallery' as const, icon: Images, end: false },
  { to: '/downloads', key: 'downloads' as const, icon: Download, end: false },
];

function isActivePath(pathname: string, to: string, end: boolean) {
  if (end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { track } = usePlayer();
  const { t } = useI18n();
  const { unreadCount } = useNotifications();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen text-slate-100 flex" style={{ background: 'var(--color-surface-0)' }}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/5 p-5 sticky top-0 h-screen">
        <div className="flex items-center space-x-2.5 px-1 mb-8">
          <Logo size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white leading-tight truncate">Sh. Maxamednur</p>
            <p className="text-[10px] text-player-muted truncate">Sh. Maxamednur Ibrahim</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.to, item.end);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#8b5cf6]/20 to-[#ec4899]/10 text-white border border-[#8b5cf6]/30'
                    : 'text-player-muted hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <item.icon className="w-4.5 h-4.5" />
                <span>{t(item.key)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/5 space-y-1">
          {user ? (
            <>
              <Link
                href="/profile"
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  isActivePath(pathname, '/profile', false)
                    ? 'bg-white/10 text-white'
                    : 'text-player-muted hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <div className="w-6 h-6 rounded-full overflow-hidden bg-gradient-to-tr from-player-accent to-player-accent-pink flex items-center justify-center text-[9px] font-black shrink-0">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    user.name?.slice(0, 2).toUpperCase()
                  )}
                </div>
                <span className="truncate">{user.name}</span>
              </Link>
              <button
                onClick={logout}
                className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-player-muted hover:bg-red-500/10 hover:text-red-400 transition"
              >
                <LogOut className="w-4.5 h-4.5" />
                <span>{t('signOut')}</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => router.push('/login')}
              className="w-full flex items-center justify-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white transition"
            >
              <UserIcon className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 safe-top backdrop-blur-xl bg-[color:var(--color-surface-0)]/80 border-b border-white/5">
          <div className="flex items-center justify-between px-4 lg:px-8 py-3.5">
            <div className="lg:hidden flex items-center space-x-2">
              <Logo size="xs" />
              <span className="text-sm font-extrabold text-white">Sh. Maxamednur</span>
            </div>
            <div className="hidden lg:block" />
            <div className="flex items-center space-x-2">
              <button
                onClick={() => router.push('/search')}
                aria-label="Search"
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition"
              >
                <Search className="w-4 h-4 text-slate-300" />
              </button>
              <button
                onClick={() => router.push('/profile/notifications')}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition"
              >
                <Bell className="w-4 h-4 text-slate-300" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-player-accent-pink ring-2 ring-[color:var(--color-surface-0)]" />
                )}
              </button>
              <div className="relative lg:hidden">
                <button
                  onClick={() => (user ? setMenuOpen((v) => !v) : router.push('/login'))}
                  className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-tr from-player-accent to-player-accent-pink flex items-center justify-center text-[10px] font-black"
                >
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : user ? (
                    user.name?.slice(0, 2).toUpperCase()
                  ) : (
                    <UserIcon className="w-4 h-4 text-white" />
                  )}
                </button>
                {menuOpen && user && (
                  <div className="absolute right-0 top-11 w-44 surface-card rounded-xl shadow-xl overflow-hidden z-40">
                    <button
                      onClick={() => { setMenuOpen(false); router.push('/profile'); }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 flex items-center space-x-2"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>{t('profile')}</span>
                    </button>
                    <button
                      onClick={logout}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 flex items-center space-x-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('signOut')}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className={`flex-1 px-4 lg:px-8 py-5 ${track ? 'pb-40 lg:pb-28' : 'pb-24 lg:pb-8'}`}>
          <div className="max-w-6xl mx-auto w-full">{children}</div>
        </main>
      </div>

      {/* Mini player, docked above bottom nav on mobile / above content edge on desktop */}
      {track && <MiniPlayer />}
      <NowPlayingSheet />

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 safe-bottom bg-[color:var(--color-surface-1)]/95 backdrop-blur-xl border-t border-white/5">
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.to, item.end);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`flex flex-col items-center justify-center py-2.5 space-y-1 text-[9px] font-bold transition ${
                  active ? 'text-white' : 'text-player-muted'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{t(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
