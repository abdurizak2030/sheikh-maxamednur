'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { api, resolveMediaUrl } from '@/lib/apiClient';
import { useAuth } from './AuthContext';
import { useToast } from '@/components/ToastProvider';

export interface Track {
  id: string;
  title: string;
  subtitle: string;
  audioUrl: string;
  bookId?: string;
}

interface PlayerState {
  track: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: 0.5 | 1 | 1.25 | 1.5 | 2;
  sleepTimerEndsAt: number | null;
  isSheetOpen: boolean;
}

interface PlayerContextValue extends PlayerState {
  play: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setSpeed: (speed: PlayerState['speed']) => void;
  playNext: () => void;
  playPrev: () => void;
  setSleepTimer: (minutes: number | null) => void;
  openSheet: () => void;
  closeSheet: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}

const STATS_SYNC_INTERVAL_SEC = 15;

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unsyncedSeconds = useRef(0);

  const [state, setState] = useState<PlayerState>({
    track: null,
    queue: [],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    speed: 1,
    sleepTimerEndsAt: null,
    isSheetOpen: false,
  });

  // Attempts to start playback and keeps `isPlaying` truthful: browsers can reject
  // play() for real reasons (a corrupt/unsupported file, a blocked autoplay policy,
  // a dropped network request on mobile) and silently swallowing that rejection used
  // to leave the UI showing a "playing" state — Pause icon, moving progress bar —
  // for audio that was never actually audible. Now a failure flips isPlaying back to
  // false and tells the listener what happened instead of failing silently.
  const attemptPlay = useCallback((audio: HTMLAudioElement) => {
    audio.play().catch((err) => {
      console.warn('Playback failed to start:', err);
      setState((s) => ({ ...s, isPlaying: false }));
      showToast('This audio could not be played. Please try again or choose a different lesson.', 'error');
    });
  }, [showToast]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => setState((s) => ({ ...s, currentTime: audio.currentTime }));
    const onLoadedMetadata = () => setState((s) => ({ ...s, duration: audio.duration || 0 }));
    const onEnded = () => playNextRef.current();
    const onError = () => {
      setState((s) => ({ ...s, isPlaying: false }));
      showToast('This audio could not be loaded. Please try again or choose a different lesson.', 'error');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodically flush accumulated listening seconds to the backend.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const tick = setInterval(() => {
      if (!audio.paused) unsyncedSeconds.current += 1;
      if (unsyncedSeconds.current >= STATS_SYNC_INTERVAL_SEC && user) {
        const seconds = unsyncedSeconds.current;
        unsyncedSeconds.current = 0;
        api.post('/api/user/stats', { seconds }).then((data) => refreshUser({ stats: data.stats })).catch(() => {});
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [user, refreshUser]);

  // Sleep timer countdown
  useEffect(() => {
    if (!state.sleepTimerEndsAt) return;
    const interval = setInterval(() => {
      if (Date.now() >= state.sleepTimerEndsAt!) {
        audioRef.current?.pause();
        setState((s) => ({ ...s, isPlaying: false, sleepTimerEndsAt: null }));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [state.sleepTimerEndsAt]);

  const play = useCallback((track: Track, queue: Track[] = []) => {
    const audio = audioRef.current;
    if (!audio) return;

    setState((s) => ({ ...s, track, queue: queue.length ? queue : s.queue, isPlaying: true, currentTime: 0 }));
    audio.src = resolveMediaUrl(track.audioUrl);
    audio.playbackRate = 1;
    attemptPlay(audio);

    if (user) {
      api.post('/api/user/stats', { itemId: track.id }).then((data) => refreshUser({ stats: data.stats })).catch(() => {});
    }
  }, [user, refreshUser, attemptPlay]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !state.track) return;
    if (audio.paused) {
      setState((s) => ({ ...s, isPlaying: true }));
      attemptPlay(audio);
    } else {
      audio.pause();
      setState((s) => ({ ...s, isPlaying: false }));
    }
  }, [state.track, attemptPlay]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setState((s) => ({ ...s, currentTime: time }));
  }, []);

  const setSpeed = useCallback((speed: PlayerState['speed']) => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = speed;
    setState((s) => ({ ...s, speed }));
  }, []);

  const playNext = useCallback(() => {
    setState((s) => {
      if (!s.track || !s.queue.length) return s;
      const idx = s.queue.findIndex((t) => t.id === s.track!.id);
      const next = s.queue[idx + 1];
      if (!next) return { ...s, isPlaying: false };
      const audio = audioRef.current;
      if (audio) {
        audio.src = resolveMediaUrl(next.audioUrl);
        attemptPlay(audio);
      }
      return { ...s, track: next, isPlaying: true, currentTime: 0 };
    });
  }, [attemptPlay]);

  const playNextRef = useRef(playNext);
  playNextRef.current = playNext;

  const playPrev = useCallback(() => {
    setState((s) => {
      if (!s.track || !s.queue.length) return s;
      const idx = s.queue.findIndex((t) => t.id === s.track!.id);
      const prev = s.queue[idx - 1];
      if (!prev) return s;
      const audio = audioRef.current;
      if (audio) {
        audio.src = resolveMediaUrl(prev.audioUrl);
        attemptPlay(audio);
      }
      return { ...s, track: prev, isPlaying: true, currentTime: 0 };
    });
  }, [attemptPlay]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setState((s) => ({ ...s, sleepTimerEndsAt: minutes ? Date.now() + minutes * 60 * 1000 : null }));
  }, []);

  const openSheet = useCallback(() => setState((s) => ({ ...s, isSheetOpen: true })), []);
  const closeSheet = useCallback(() => setState((s) => ({ ...s, isSheetOpen: false })), []);

  return (
    <PlayerContext.Provider
      value={{ ...state, play, togglePlay, seek, setSpeed, playNext, playPrev, setSleepTimer, openSheet, closeSheet }}
    >
      {children}
    </PlayerContext.Provider>
  );
}
