'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Play, Pause, SkipBack, SkipForward, RotateCcw, RotateCw, Gauge, Moon, Download, Heart } from 'lucide-react';
import { usePlayer } from '@/contexts/PlayerContext';
import { formatTime } from '@/lib/format';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';

const SPEEDS: Array<0.5 | 1 | 1.25 | 1.5 | 2> = [0.5, 1, 1.25, 1.5, 2];
const SLEEP_OPTIONS = [15, 30, 45, 60];
const SEEK_STEP = 15;

export default function NowPlayingSheet() {
  const player = usePlayer();
  const { track, isPlaying, currentTime, duration, speed, sleepTimerEndsAt, isSheetOpen } = player;
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);

  if (!track) return null;
  const isDownloaded = user?.downloads.includes(track.id);
  const isBookmarked = user?.favorites.includes(track.id);

  const handleDownload = async () => {
    if (!user) return showToast('Sign in to download lessons for offline listening.', 'info');
    try {
      const data = await api.post('/api/user/downloads', { lessonId: track.id });
      refreshUser({ downloads: data.downloads });
      showToast('Saved to downloads.', 'success');
    } catch {
      showToast('Could not save download.', 'error');
    }
  };

  const handleBookmark = async () => {
    if (!user) return showToast('Sign in to bookmark this Cashar.', 'info');
    try {
      const data = isBookmarked
        ? await api.delete(`/api/user/favorites/${track.id}`)
        : await api.post('/api/user/favorites', { itemId: track.id });
      refreshUser({ favorites: data.favorites });
    } catch {
      showToast('Could not update bookmark.', 'error');
    }
  };

  const skipBy = (delta: number) => {
    player.seek(Math.min(duration || 0, Math.max(0, currentTime + delta)));
  };

  return (
    <AnimatePresence>
      {isSheetOpen && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="fixed inset-0 z-50 flex flex-col bg-[color:var(--color-surface-0)]"
        >
          <div className="flex items-center justify-between px-5 pt-5 pt-safe">
            <button onClick={player.closeSheet} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
              <ChevronDown className="w-5 h-5 text-slate-300" />
            </button>
            <span className="text-[10px] uppercase tracking-widest text-player-muted font-bold">Now Playing</span>
            <div className="w-9 h-9" />
          </div>

          <div className="flex-1 flex flex-col items-center justify-center px-8">
            <div className="w-56 h-56 sm:w-72 sm:h-72 rounded-3xl bg-gradient-to-br from-player-accent to-player-accent-pink shadow-2xl flex items-center justify-center text-white text-6xl font-serif mb-8">
              ♪
            </div>
            <h2 className="text-lg font-extrabold text-white text-center">{track.title}</h2>
            <p className="text-xs text-player-muted mt-1 text-center">{track.subtitle}</p>

            <div className="w-full max-w-md mt-8">
              <input
                type="range"
                min={0}
                max={duration || 0}
                value={currentTime}
                onChange={(e) => player.seek(Number(e.target.value))}
                className="w-full accent-player-accent-pink"
              />
              <div className="flex justify-between text-[10px] text-player-muted font-mono mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center space-x-5 mt-8">
              <button onClick={player.playPrev} className="text-slate-400 hover:text-white transition" title="Previous Cashar">
                <SkipBack className="w-5 h-5 fill-current" />
              </button>
              <button onClick={() => skipBy(-SEEK_STEP)} className="relative text-slate-300 hover:text-white transition" title="Back 15s">
                <RotateCcw className="w-6 h-6" />
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">15</span>
              </button>
              <button
                onClick={player.togglePlay}
                className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-lg"
              >
                {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
              </button>
              <button onClick={() => skipBy(SEEK_STEP)} className="relative text-slate-300 hover:text-white transition" title="Forward 15s">
                <RotateCw className="w-6 h-6" />
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">15</span>
              </button>
              <button onClick={player.playNext} className="text-slate-400 hover:text-white transition" title="Next Cashar">
                <SkipForward className="w-5 h-5 fill-current" />
              </button>
            </div>

            <div className="flex items-center space-x-3 mt-10">
              <div className="relative">
                <button
                  onClick={() => setShowSpeedMenu((v) => !v)}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-slate-300"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>{speed}x</span>
                </button>
                {showSpeedMenu && (
                  <div className="absolute bottom-11 left-1/2 -translate-x-1/2 surface-card rounded-xl p-1.5 flex space-x-1 z-10">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        onClick={() => { player.setSpeed(s); setShowSpeedMenu(false); }}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${s === speed ? 'bg-player-accent text-white' : 'text-slate-400'}`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowSleepMenu((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-full border text-[11px] font-bold ${
                    sleepTimerEndsAt ? 'bg-player-accent/20 border-player-accent/40 text-player-accent' : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{sleepTimerEndsAt ? 'Sleep on' : 'Sleep'}</span>
                </button>
                {showSleepMenu && (
                  <div className="absolute bottom-11 left-1/2 -translate-x-1/2 surface-card rounded-xl p-1.5 flex space-x-1 z-10">
                    {sleepTimerEndsAt && (
                      <button
                        onClick={() => { player.setSleepTimer(null); setShowSleepMenu(false); }}
                        className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-red-400"
                      >
                        Off
                      </button>
                    )}
                    {SLEEP_OPTIONS.map((m) => (
                      <button
                        key={m}
                        onClick={() => { player.setSleepTimer(m); setShowSleepMenu(false); }}
                        className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-slate-400"
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={handleDownload}
                disabled={isDownloaded}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-full border text-[11px] font-bold ${
                  isDownloaded ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloaded ? 'Saved' : 'Save'}</span>
              </button>

              <button
                onClick={handleBookmark}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-full border text-[11px] font-bold ${
                  isBookmarked ? 'bg-pink-500/10 border-pink-500/30 text-pink-400' : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
