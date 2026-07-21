'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search as SearchIcon, BookOpen, Play } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { EmptyState } from '@/components/ui/Feedback';

export default function SearchPage() {
  const { sciences, books, lessons } = useData();
  const { play } = usePlayer();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return null;
    return {
      sciences: sciences.filter((s) => s.title.toLowerCase().includes(q)),
      books: books.filter((b) => b.title.toLowerCase().includes(q) || b.teacherName.toLowerCase().includes(q)),
      lessons: lessons.filter((l) => l.title.toLowerCase().includes(q)),
    };
  }, [q, sciences, books, lessons]);

  const totalResults = results
    ? results.sciences.length + results.books.length + results.lessons.length
    : 0;

  return (
    <div className="space-y-5">
      <div className="relative">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-player-muted" />
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search sciences, books, lessons..."
          className="w-full bg-white/5 border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
        />
      </div>

      {!results ? (
        <EmptyState icon={SearchIcon} title="Search the library" description="Find sciences, books, and lessons by title." />
      ) : totalResults === 0 ? (
        <EmptyState icon={SearchIcon} title="No results" description={`Nothing matched "${query}".`} />
      ) : (
        <div className="space-y-6">
          {results.books.length > 0 && (
            <ResultSection title="Books">
              {results.books.map((b) => (
                <Link key={b.id} href={`/book/${b.id}`} className="flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition">
                  <BookOpen className="w-4 h-4 text-player-muted shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{b.title}</p>
                    <p className="text-[10px] text-player-muted truncate">{b.teacherName}</p>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}

          {results.lessons.length > 0 && (
            <ResultSection title="Lessons">
              {results.lessons.map((l) => {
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
            </ResultSection>
          )}

          {results.sciences.length > 0 && (
            <ResultSection title="Sciences">
              {results.sciences.map((s) => (
                <Link key={s.id} href={`/funuun/${s.id}`} className="flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition">
                  <BookOpen className="w-4 h-4 text-player-muted shrink-0" />
                  <p className="text-xs font-bold text-white truncate">{s.title}</p>
                </Link>
              ))}
            </ResultSection>
          )}
        </div>
      )}
    </div>
  );
}

function ResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-2 px-1">{title}</h3>
      <div className="surface-card rounded-2xl p-1.5">{children}</div>
    </div>
  );
}
