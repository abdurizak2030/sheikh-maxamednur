'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, BookOpen, Play } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { usePlayer } from '@/contexts/PlayerContext';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';
import { EmptyState } from '@/components/ui/Feedback';

export default function SavedContentPage() {
  const { user } = useAuth();
  const { sciences, books, lessons } = useData();
  const { play } = usePlayer();

  if (!user) return null;
  const favIds = new Set(user.favorites);

  const savedSciences = sciences.filter((s) => favIds.has(s.id));
  const savedBooks = books.filter((b) => favIds.has(b.id));
  const savedLessons = lessons.filter((l) => favIds.has(l.id));
  const total = savedSciences.length + savedBooks.length + savedLessons.length;

  return (
    <div className="max-w-2xl">
      <ProfileSubHeader title="Saved Content" subtitle="Everything you've bookmarked across the library." />

      {total === 0 ? (
        <EmptyState icon={Heart} title="Nothing saved yet" description="Bookmark sciences, books, or lessons to find them here." />
      ) : (
        <div className="space-y-6">
          {savedBooks.length > 0 && (
            <Section title="Kutub">
              {savedBooks.map((b) => (
                <Link key={b.id} href={`/book/${b.id}`} className="flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition">
                  <BookOpen className="w-4 h-4 text-player-muted shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{b.title}</p>
                    <p className="text-[10px] text-player-muted truncate">{b.teacherName}</p>
                  </div>
                </Link>
              ))}
            </Section>
          )}

          {savedLessons.length > 0 && (
            <Section title="Casharro">
              {savedLessons.map((l) => {
                const book = books.find((b) => b.id === l.bookId);
                return (
                  <button
                    key={l.id}
                    onClick={() => play({ id: l.id, title: l.title, subtitle: book?.title || '', audioUrl: l.audioUrl, bookId: l.bookId })}
                    className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition text-left"
                  >
                    <Play className="w-4 h-4 text-player-muted shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{l.title}</p>
                      <p className="text-[10px] text-player-muted truncate">{book?.title}</p>
                    </div>
                  </button>
                );
              })}
            </Section>
          )}

          {savedSciences.length > 0 && (
            <Section title="Funuun">
              {savedSciences.map((s) => (
                <Link key={s.id} href={`/funuun/${s.id}`} className="flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition">
                  <BookOpen className="w-4 h-4 text-player-muted shrink-0" />
                  <p className="text-xs font-bold text-white truncate">{s.title}</p>
                </Link>
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-2 px-1">{title}</h3>
      <div className="surface-card rounded-2xl p-1.5">{children}</div>
    </div>
  );
}
