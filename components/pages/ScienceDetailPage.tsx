'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Heart } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { api, resolveMediaUrl } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { GridSkeleton, EmptyState } from '@/components/ui/Feedback';

export default function ScienceDetailPage({ scienceId }: { scienceId: string }) {
  const { sciences, books, loading } = useData();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const science = sciences.find((s) => s.id === scienceId);
  const scienceBooks = books.filter((b) => b.scienceId === scienceId);

  useEffect(() => {
    if (!loading && !science) router.replace('/funuun');
  }, [loading, science, router]);

  const isFav = user?.favorites.includes(scienceId || '');

  const toggleFavorite = async () => {
    if (!user || !scienceId) return showToast('Sign in to save favorites.', 'info');
    try {
      const data = isFav
        ? await api.delete(`/api/user/favorites/${scienceId}`)
        : await api.post('/api/user/favorites', { itemId: scienceId });
      refreshUser({ favorites: data.favorites });
    } catch {
      showToast('Could not update favorites.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/funuun" className="inline-flex items-center text-xs font-bold text-player-muted hover:text-slate-200 transition">
        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Funuun
      </Link>

      {science && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-1">Playlists / Funuun</p>
            <h1 className="text-xl font-serif font-bold text-white">{science.title}</h1>
            <p className="text-xs text-player-muted mt-1 max-w-2xl leading-relaxed">{science.description}</p>
          </div>
          <button
            onClick={toggleFavorite}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 ${isFav ? 'bg-pink-500/15 border-pink-500/30 text-pink-400' : 'bg-white/5 border-white/10 text-slate-300'}`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isFav ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      )}

      <h2 className="text-sm font-extrabold text-white">Kutub ({scienceBooks.length})</h2>

      {loading ? (
        <GridSkeleton count={6} />
      ) : scienceBooks.length === 0 ? (
        <EmptyState icon={BookOpen} title="No Kutub yet" description="Kutub for this science will appear here once added." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {scienceBooks.map((book) => (
            <Link key={book.id} href={`/book/${book.id}`} className="group">
              <div className="aspect-square rounded-2xl surface-card overflow-hidden flex items-center justify-center relative">
                {book.coverImage ? (
                  <img src={resolveMediaUrl(book.coverImage)} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen className="w-8 h-8 text-player-muted" />
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition" />
              </div>
              <p className="text-xs font-bold text-white mt-2 line-clamp-2 leading-snug">{book.title}</p>
              <p className="text-[10px] text-player-muted mt-0.5">{book.teacherName}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
