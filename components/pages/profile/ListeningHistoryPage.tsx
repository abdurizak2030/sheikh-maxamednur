'use client';

import React from 'react';
import { Clock, Play, BookOpen, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { formatListeningTime } from '@/lib/format';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';
import { EmptyState } from '@/components/ui/Feedback';

export default function ListeningHistoryPage() {
  const { user } = useAuth();
  const { lessons, books } = useData();
  const { play } = usePlayer();

  if (!user) return null;
  const stats = user.stats || { totalListeningTime: 0, playedItems: {}, completedBooks: [] };

  const history = Object.entries(stats.playedItems)
    .map(([id, count]) => ({ lesson: lessons.find((l) => l.id === id), count }))
    .filter((h) => h.lesson)
    .sort((a, b) => b.count - a.count);

  const completedBooks = stats.completedBooks.map((id) => books.find((b) => b.id === id)).filter(Boolean);

  return (
    <div className="max-w-2xl">
      <ProfileSubHeader title="Listening History" subtitle="Your activity across the library." />

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="surface-card rounded-2xl p-4 text-center">
          <Clock className="w-4 h-4 text-player-accent mx-auto mb-2" />
          <p className="text-sm font-extrabold text-white">{formatListeningTime(stats.totalListeningTime)}</p>
          <p className="text-[9px] text-player-muted uppercase tracking-wider mt-0.5">Total Listening</p>
        </div>
        <div className="surface-card rounded-2xl p-4 text-center">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-extrabold text-white">{stats.completedBooks.length}</p>
          <p className="text-[9px] text-player-muted uppercase tracking-wider mt-0.5">Kutub Completed</p>
        </div>
      </div>

      {completedBooks.length > 0 && (
        <div className="mb-6">
          <h3 className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-2 px-1">Completed Kutub</h3>
          <div className="surface-card rounded-2xl p-1.5">
            {completedBooks.map((b: any) => (
              <div key={b.id} className="flex items-center space-x-3 px-3 py-2.5">
                <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                <p className="text-xs font-bold text-white truncate">{b.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-2 px-1">Recently Played Casharro</h3>
      {history.length === 0 ? (
        <EmptyState icon={Play} title="No listening activity yet" description="Casharro you play will show up here." />
      ) : (
        <div className="surface-card rounded-2xl p-1.5">
          {history.map(({ lesson, count }: any) => {
            const book = books.find((b) => b.id === lesson.bookId);
            return (
              <button
                key={lesson.id}
                onClick={() => play({ id: lesson.id, title: lesson.title, subtitle: book?.title || '', audioUrl: lesson.audioUrl, bookId: lesson.bookId })}
                className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition text-left"
              >
                <Play className="w-4 h-4 text-player-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{lesson.title}</p>
                  <p className="text-[10px] text-player-muted truncate">{book?.title}</p>
                </div>
                <span className="text-[10px] text-player-muted font-mono shrink-0">{count}x</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
