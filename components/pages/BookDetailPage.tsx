'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Play, Pause, Heart, CheckCircle2, BookOpen, FileText } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { api, resolveMediaUrl } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { EmptyState } from '@/components/ui/Feedback';

import { useEffect } from 'react';

export default function BookDetailPage({ bookId }: { bookId: string }) {
  const router = useRouter();
  const { books, lessons, sciences, loading } = useData();
  const { user, refreshUser } = useAuth();
  const { play, track, isPlaying, togglePlay } = usePlayer();
  const { showToast } = useToast();

  const book = books.find((b) => b.id === bookId);
  const bookLessons = lessons.filter((l) => l.bookId === bookId).sort((a, b) => a.lessonNumber - b.lessonNumber);
  const science = sciences.find((s) => s.id === book?.scienceId);

  useEffect(() => {
    if (!loading && !book) router.replace('/funuun');
  }, [loading, book, router]);

  const isFav = user?.favorites.includes(bookId || '');
  const isCompleted = user?.stats?.completedBooks.includes(bookId || '');

  const queue = bookLessons.map((l) => ({ id: l.id, title: l.title, subtitle: book?.title || '', audioUrl: l.audioUrl, bookId: l.bookId }));

  const toggleFavoriteItem = async (itemId: string) => {
    if (!user) return showToast('Sign in to save favorites.', 'info');
    const alreadyFav = user.favorites.includes(itemId);
    try {
      const data = alreadyFav ? await api.delete(`/api/user/favorites/${itemId}`) : await api.post('/api/user/favorites', { itemId });
      refreshUser({ favorites: data.favorites });
    } catch {
      showToast('Could not update favorites.', 'error');
    }
  };

  const toggleFavorite = () => bookId && toggleFavoriteItem(bookId);

  const toggleComplete = async () => {
    if (!user || !bookId) return showToast('Sign in to track your progress.', 'info');
    try {
      const data = await api.post('/api/user/stats', { bookId, isCompleted: !isCompleted });
      refreshUser({ stats: data.stats });
      showToast(!isCompleted ? 'Marked as completed!' : 'Marked as in progress.', 'success');
    } catch {
      showToast('Could not update progress.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Link href={science ? `/funuun/${science.id}` : '/funuun'} className="inline-flex items-center text-xs font-bold text-player-muted hover:text-slate-200 transition">
        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back
      </Link>

      {book && (
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="w-full sm:w-40 aspect-square rounded-2xl surface-card overflow-hidden flex items-center justify-center shrink-0">
            {book.coverImage ? (
              <img src={resolveMediaUrl(book.coverImage)} alt={book.title} className="w-full h-full object-cover" />
            ) : (
              <BookOpen className="w-10 h-10 text-player-muted" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-1">
              Playlists / Funuun{science ? ` / ${science.title}` : ''} / Kutub
            </p>
            <h1 className="text-xl font-serif font-bold text-white">{book.title}</h1>
            <p className="text-xs text-player-muted mt-1">{book.teacherName}</p>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">{book.description}</p>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <button
                onClick={() => queue[0] && play(queue[0], queue)}
                disabled={!queue.length}
                className="flex items-center space-x-1.5 bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play All</span>
              </button>
              <button
                onClick={toggleFavorite}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${isFav ? 'bg-pink-500/15 border-pink-500/30 text-pink-400' : 'bg-white/5 border-white/10 text-slate-300'}`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                <span>{isFav ? 'Saved' : 'Save'}</span>
              </button>
              <button
                onClick={toggleComplete}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${isCompleted ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-slate-300'}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
              </button>
              {book.pdfUrl && (
                <a href={resolveMediaUrl(book.pdfUrl)} target="_blank" rel="noreferrer" className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border bg-white/5 border-white/10 text-slate-300 text-xs font-bold">
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-extrabold text-white mb-3">Casharro ({bookLessons.length})</h2>
        {bookLessons.length === 0 ? (
          <EmptyState icon={Play} title="No Casharro yet" description="Casharro for this book will appear here once added." />
        ) : (
          <div className="space-y-1.5">
            {bookLessons.map((lesson) => {
              const isCurrentTrack = track?.id === lesson.id;
              const isLessonFav = user?.favorites.includes(lesson.id);
              return (
                <div
                  key={lesson.id}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition ${isCurrentTrack ? 'bg-player-accent/10 border border-player-accent/30' : 'surface-card hover:bg-white/5'}`}
                >
                  <button
                    onClick={() => (isCurrentTrack ? togglePlay() : play({ id: lesson.id, title: lesson.title, subtitle: book?.title || '', audioUrl: lesson.audioUrl, bookId: lesson.bookId }, queue))}
                    className="flex items-center space-x-3 flex-1 min-w-0 text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0 text-[10px] font-bold text-player-muted">
                      {isCurrentTrack && isPlaying ? <Pause className="w-3.5 h-3.5 text-white fill-current" /> : lesson.lessonNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{lesson.title}</p>
                    </div>
                  </button>
                  <span className="text-[10px] text-player-muted font-mono shrink-0">{lesson.duration}</span>
                  <button
                    onClick={() => toggleFavoriteItem(lesson.id)}
                    className={`shrink-0 transition ${isLessonFav ? 'text-pink-400' : 'text-player-muted hover:text-pink-400'}`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isLessonFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
