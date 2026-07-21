'use client';

import React from 'react';
import { Play, Pause } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { formatTime } from '@/lib/format';

export default function MiniPlayer() {
  const { track, isPlaying, currentTime, duration, togglePlay, openSheet } = usePlayer();
  if (!track) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed left-0 right-0 lg:left-64 bottom-16 lg:bottom-0 z-20">
      <div
        role="button"
        tabIndex={0}
        onClick={openSheet}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(); } }}
        className="w-full flex items-center gap-3 px-4 py-2.5 bg-[color:var(--color-surface-2)]/95 backdrop-blur-xl border-t border-white/10 text-left hover:bg-[color:var(--color-surface-3)]/95 transition cursor-pointer"
      >
        <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-player-accent to-player-accent-pink shrink-0 flex items-center justify-center text-white text-xs font-black">
          ♪
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">{track.title}</p>
          <p className="text-[10px] text-player-muted truncate">{track.subtitle}</p>
          <div className="mt-1.5 h-1 w-full bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-player-accent to-player-accent-pink" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <span className="hidden sm:block text-[10px] text-player-muted font-mono shrink-0">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); togglePlay(); }}
          className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shrink-0"
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>
      </div>
    </div>
  );
}
