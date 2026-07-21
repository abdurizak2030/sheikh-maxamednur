'use client';

import React from 'react';
import Link from 'next/link';
import { Download, Play, Trash2 } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { EmptyState } from '@/components/ui/Feedback';

export default function DownloadsPage() {
  const { lessons, books } = useData();
  const { user, refreshUser } = useAuth();
  const { play } = usePlayer();
  const { showToast } = useToast();

  const downloadedLessons = (user?.downloads || [])
    .map((id) => lessons.find((l) => l.id === id))
    .filter(Boolean);

  const removeDownload = async (lessonId: string) => {
    try {
      const data = await api.delete(`/api/user/downloads/${lessonId}`);
      refreshUser({ downloads: data.downloads });
      showToast('Removed from downloads.', 'success');
    } catch {
      showToast('Could not remove download.', 'error');
    }
  };

  if (!user) {
    return (
      <EmptyState
        icon={Download}
        title="Sign in required"
        description="Sign in to save lessons for offline listening and manage your downloads."
        action={
          <Link href="/login" className="inline-block bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white text-xs font-bold px-5 py-2.5 rounded-xl">
            Sign In
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-serif font-bold text-white">Downloads</h1>
        <p className="text-xs text-player-muted mt-1">Lessons saved for offline listening.</p>
      </div>

      {downloadedLessons.length === 0 ? (
        <EmptyState icon={Download} title="No downloads yet" description="Lessons you save will show up here." />
      ) : (
        <div className="space-y-1.5">
          {downloadedLessons.map((lesson: any) => {
            const book = books.find((b) => b.id === lesson.bookId);
            return (
              <div key={lesson.id} className="flex items-center space-x-3 px-4 py-3 rounded-xl surface-card">
                <button
                  onClick={() => play({ id: lesson.id, title: lesson.title, subtitle: book?.title || '', audioUrl: lesson.audioUrl, bookId: lesson.bookId })}
                  className="w-9 h-9 rounded-full bg-gradient-to-tr from-player-accent to-player-accent-pink flex items-center justify-center shrink-0"
                >
                  <Play className="w-3.5 h-3.5 text-white fill-current" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{lesson.title}</p>
                  <p className="text-[10px] text-player-muted truncate">{book?.title}</p>
                </div>
                <button onClick={() => removeDownload(lesson.id)} className="text-player-muted hover:text-red-400 transition shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
