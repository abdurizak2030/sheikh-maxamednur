'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { GridSkeleton, EmptyState } from '@/components/ui/Feedback';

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

export default function FunuunPage() {
  const { sciences, books, loading } = useData();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-1">Playlists</p>
        <h1 className="text-xl font-serif font-bold text-white">Funuunka Cilmiga</h1>
        <p className="text-xs text-player-muted mt-1">Dooro fanka, si aad u aragto Kutubkiisa iyo Casharradiisa.</p>
      </div>

      {loading ? (
        <GridSkeleton count={8} />
      ) : sciences.length === 0 ? (
        <EmptyState icon={BookOpen} title="No sciences yet" description="Content will appear here once added by an admin." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {sciences.map((s) => {
            const bookCount = books.filter((b) => b.scienceId === s.id).length;
            return (
              <Link
                key={s.id}
                href={`/funuun/${s.id}`}
                className={`aspect-square rounded-2xl bg-gradient-to-br ${SCIENCE_GRADIENTS[s.image] || SCIENCE_GRADIENTS.indigo} p-4 flex flex-col justify-end shadow-lg hover:scale-[1.02] transition-transform`}
              >
                <BookOpen className="w-5 h-5 text-white/80 mb-2" />
                <p className="text-xs font-extrabold text-white leading-tight">{s.title}</p>
                <p className="text-[10px] text-white/70 mt-0.5">{bookCount} books</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
