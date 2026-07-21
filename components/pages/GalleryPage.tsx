'use client';

import React, { useState } from 'react';
import { Images, X, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { GridSkeleton, EmptyState } from '@/components/ui/Feedback';
import { Album } from '@/lib/types';
import { resolveMediaUrl } from '@/lib/apiClient';

function isVideoUrl(url: string) {
  return /\.(mp4|mov|webm|m4v)$/i.test(url);
}

export default function GalleryPage() {
  const { albums, loading } = useData();
  const [activeAlbum, setActiveAlbum] = useState<Album | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-serif font-bold text-white">Gallery</h1>
        <p className="text-xs text-player-muted mt-1">Photos from seminars, travels, and events.</p>
      </div>

      {loading ? (
        <GridSkeleton count={4} />
      ) : albums.length === 0 ? (
        <EmptyState icon={Images} title="No albums yet" description="Photo albums will appear here once added." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {albums.map((album) => (
            <button
              key={album.id}
              onClick={() => { setActiveAlbum(album); setActiveIdx(0); }}
              className="text-left group"
            >
              <div className="aspect-square rounded-2xl overflow-hidden surface-card relative">
                {isVideoUrl(album.coverImage) ? (
                  <video src={resolveMediaUrl(album.coverImage)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" muted />
                ) : (
                  <img src={resolveMediaUrl(album.coverImage)} alt={album.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                )}
                {isVideoUrl(album.coverImage) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <Play className="w-6 h-6 text-white fill-current" />
                  </div>
                )}
              </div>
              <p className="text-xs font-bold text-white mt-2 line-clamp-2 leading-snug">{album.title}</p>
              <p className="text-[10px] text-player-muted mt-0.5">{album.images.length} items</p>
            </button>
          ))}
        </div>
      )}

      {activeAlbum && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <button onClick={() => setActiveAlbum(null)} className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-5 h-5 text-white" />
          </button>
          {isVideoUrl(activeAlbum.images[activeIdx]) ? (
            <video
              key={activeAlbum.images[activeIdx]}
              src={resolveMediaUrl(activeAlbum.images[activeIdx])}
              controls
              autoPlay
              className="max-w-full max-h-[75vh] rounded-2xl"
            />
          ) : (
            <img
              src={resolveMediaUrl(activeAlbum.images[activeIdx])}
              alt={activeAlbum.title}
              className="max-w-full max-h-[75vh] rounded-2xl object-contain"
            />
          )}
          <div className="flex items-center justify-between w-full max-w-md mt-5">
            <button
              onClick={() => setActiveIdx((i) => (i - 1 + activeAlbum.images.length) % activeAlbum.images.length)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
            <div className="text-center">
              <p className="text-xs font-bold text-white">{activeAlbum.title}</p>
              <p className="text-[10px] text-player-muted mt-0.5">{activeIdx + 1} / {activeAlbum.images.length}</p>
            </div>
            <button
              onClick={() => setActiveIdx((i) => (i + 1) % activeAlbum.images.length)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
