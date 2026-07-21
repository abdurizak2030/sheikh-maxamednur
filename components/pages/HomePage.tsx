'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bell, ChevronRight, Play } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { api } from '@/lib/apiClient';
import { GridSkeleton, Skeleton } from '@/components/ui/Feedback';

const SCIENCE_GRADIENTS: Record<string, string> = {
  indigo: 'from-indigo-500 to-indigo-700',
  emerald: 'from-emerald-500 to-emerald-700',
  amber: 'from-amber-500 to-amber-700',
  cyan: 'from-cyan-500 to-cyan-700',
  purple: 'from-purple-500 to-purple-700',
  rose: 'from-rose-500 to-rose-700',
  teal: 'from-teal-500 to-teal-700',
  sky: 'from-sky-500 to-sky-700',
  violet: 'from-violet-500 to-violet-700',
  orange: 'from-orange-500 to-orange-700',
};

interface Reminder {
  arabic: string;
  source: string;
  topic: string;
}

export default function HomePage() {
  const { sciences, books, lessons, loading } = useData();
  const { user } = useAuth();
  const { play } = usePlayer();
  const [reminder, setReminder] = useState<Reminder | null>(null);

  useEffect(() => {
    api.get<Reminder>('/api/gemini/reminder').then(setReminder).catch(() => {});
  }, []);

  const continueItems = user?.stats?.playedItems
    ? Object.keys(user.stats.playedItems)
        .map((id) => lessons.find((l) => l.id === id))
        .filter(Boolean)
        .slice(0, 6)
    : [];

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div>
        <p className="text-xs text-player-muted font-semibold">soodhawoow,</p>
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-white mt-0.5">
          {user?.name?.split(' ')[0] || 'Welcome'}
        </h1>
      </div>

      {/* Daily reminder — Arabic only, elegant typography */}
      <div className="rounded-3xl p-6 sm:p-8 surface-card relative overflow-hidden border border-white/10">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-player-accent/20 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-player-accent-pink/10 blur-3xl" />
        <div className="relative text-center">
          <div className="flex items-center justify-center space-x-2 mb-5">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-player-accent/50" />
            <Bell className="w-3.5 h-3.5 text-player-accent" />
            <span className="text-[9px] uppercase tracking-[0.2em] text-player-muted font-bold">Daily Reminder</span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-player-accent/50" />
          </div>
          {reminder ? (
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-2xl sm:text-3xl text-white leading-[2.1] px-2"
            >
              {reminder.arabic}
            </p>
          ) : (
            <div className="space-y-3 flex flex-col items-center">
              <Skeleton className="h-7 w-5/6" />
              <Skeleton className="h-7 w-4/6" />
            </div>
          )}
        </div>
      </div>

      {/* Continue listening */}
      {continueItems.length > 0 && (
        <section>
          <SectionHeader title="Continue Listening" />
          <div className="flex space-x-3 overflow-x-auto pb-2 -mx-1 px-1">
            {continueItems.map((lesson: any) => {
              const book = books.find((b) => b.id === lesson.bookId);
              return (
                <button
                  key={lesson.id}
                  onClick={() => play({ id: lesson.id, title: lesson.title, subtitle: book?.title || '', audioUrl: lesson.audioUrl, bookId: lesson.bookId })}
                  className="shrink-0 w-56 surface-card rounded-2xl p-3.5 flex items-center space-x-3 text-left hover:bg-white/5 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-player-accent to-player-accent-pink flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 text-white fill-current" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{lesson.title}</p>
                    <p className="text-[10px] text-player-muted truncate">{book?.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Sciences grid */}
      <section>
        <SectionHeader title="Funuunka Cilmiga" viewAllTo="/funuun" />
        {loading ? (
          <GridSkeleton count={5} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {sciences.slice(0, 10).map((s) => (
              <Link
                key={s.id}
                href={`/funuun/${s.id}`}
                className={`aspect-square rounded-2xl bg-gradient-to-br ${SCIENCE_GRADIENTS[s.image] || SCIENCE_GRADIENTS.indigo} p-4 flex flex-col justify-end shadow-lg hover:scale-[1.02] transition-transform`}
              >
                <BookOpen className="w-5 h-5 text-white/80 mb-2" />
                <p className="text-xs font-extrabold text-white leading-tight">{s.title}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SectionHeader({ title, viewAllTo }: { title: string; viewAllTo?: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-sm font-extrabold text-white">{title}</h2>
      {viewAllTo && (
        <Link href={viewAllTo} className="flex items-center text-[11px] font-bold text-player-muted hover:text-slate-200 transition">
          View all <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}
