/**
 * One audio player for the whole app, as on the original website: a lesson keeps playing
 * while the person moves between screens, and the mini player above the tab bar controls it.
 * Playback state lives in its own context so only the player views re-render as it plays.
 */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer, type AudioStatus } from 'expo-audio';
import { router } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { Lesson } from './api';
import { useDownloads } from './downloads';
import { nextInQueue, previousInQueue, type Repeat } from './queue';
import { useActions, useHistory } from './user';

export const RATES = [1, 1.25, 1.5, 1.75, 2, 0.75];
export const SLEEP = [0, 15, 30, 45, 60];

type Player = {
  lesson?: Lesson;
  queue: Lesson[];
  audio: AudioPlayer;
  rate: number;
  shuffle: boolean;
  repeat: Repeat;
  sleep: number;
  nextId: string | null;
  previousId: string | null;
  /** Loads a lesson (and the lessons that follow it) and starts it. */
  play: (lesson: Lesson, queue?: Lesson[]) => void;
  go: (id: string | null) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  stop: () => void;
  setRate: (rate: number) => void;
  setShuffle: (on: boolean) => void;
  setRepeat: (repeat: Repeat) => void;
  setSleep: (minutes: number) => void;
};

// The website is also rendered on the server, where there is no audio element: there the player is idle.
const idle = { playing: false, currentTime: 0, duration: 0, isLoaded: false, didJustFinish: false } as AudioStatus;
function useDeviceAudio() {
  const audio = useAudioPlayer(null, { updateInterval: 500 });
  return { audio, status: useAudioPlayerStatus(audio) };
}
const useServerAudio = () => ({ audio: null as unknown as AudioPlayer, status: idle });
const useAudio = typeof window === 'undefined' ? useServerAudio : useDeviceAudio;

const PlayerContext = createContext<Player | null>(null);
const StatusContext = createContext<AudioStatus | null>(null);

export const sortLessons = (lessons: Lesson[]) =>
  [...lessons].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || (a.published_at ?? '').localeCompare(b.published_at ?? ''));

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { audio, status } = useAudio();
  const downloads = useDownloads();
  const history = useHistory().data;
  const actions = useActions();

  const [lesson, setLesson] = useState<Lesson>();
  const [queue, setQueue] = useState<Lesson[]>([]);
  const [rate, setRateState] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>('off');
  const [sleep, setSleep] = useState(0);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
  }, []);

  // Set when a new lesson is loaded; cleared once it has resumed and started.
  const starting = useRef<string | null>(null);

  const play = (next: Lesson, list?: Lesson[]) => {
    if (list?.length) setQueue(list);
    else if (!queue.some((x) => x.id === next.id)) setQueue([next]);
    if (lesson?.id === next.id) {
      if (!status.playing) audio.play();
      return;
    }
    const uri = downloads.saved[`${next.id}-audio`]?.uri ?? next.audio_url;
    setLesson(next);
    if (!uri) {
      audio.pause();
      return;
    }
    starting.current = next.id;
    audio.replace({ uri });
  };

  // Once the new file is ready: resume where this person stopped, keep the speed, and play.
  useEffect(() => {
    if (!lesson || starting.current !== lesson.id || !status.isLoaded || status.currentTime > 1) return;
    starting.current = null;
    const last = history?.find((h) => h.cashir_id === lesson.id);
    if (last && !last.completed && last.position_seconds > 5) audio.seekTo(last.position_seconds);
    audio.setPlaybackRate(rate);
    audio.play();
  }, [status.isLoaded, lesson?.id]);

  // Save the position every 15 seconds of listening and when pausing.
  const savedAt = useRef(0);
  const total = status.duration || lesson?.duration_seconds || 0;
  useEffect(() => {
    if (!lesson || !actions.signedIn || starting.current || status.currentTime < 5) return;
    if (Math.abs(status.currentTime - savedAt.current) < (status.playing ? 15 : 2)) return;
    savedAt.current = status.currentTime;
    actions.savePosition(lesson.id, status.currentTime, total > 0 && status.currentTime >= total - 5).catch(() => {});
  }, [Math.floor(status.currentTime), status.playing]);

  const ids = queue.map((x) => x.id);
  const index = lesson ? ids.indexOf(lesson.id) : -1;
  const nextId = nextInQueue(ids, index, { shuffle, repeat });
  const previousId = previousInQueue(ids, index, repeat);
  const go = (id: string | null) => {
    const found = id && queue.find((x) => x.id === id);
    if (found) play(found);
  };

  useEffect(() => {
    if (!status.didJustFinish || !lesson) return;
    if (repeat === 'one' || (repeat === 'all' && queue.length === 1)) {
      audio.seekTo(0).then(() => audio.play());
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the next lesson starts when one ends
      go(nextId);
    }
  }, [status.didJustFinish]);

  useEffect(() => {
    if (!sleep) return;
    const timer = setTimeout(() => {
      audio.pause();
      setSleep(0);
    }, sleep * 60_000);
    return () => clearTimeout(timer);
  }, [sleep]);

  const value: Player = {
    lesson, queue, audio, rate, shuffle, repeat, sleep, nextId, previousId, play, go,
    toggle: () => {
      if (status.playing) return audio.pause();
      if (status.didJustFinish) audio.seekTo(0);
      audio.play();
    },
    seek: (to) => audio.seekTo(Math.max(0, Math.min(total || to, to))),
    stop: () => {
      audio.pause();
      setLesson(undefined);
    },
    setRate: (next) => {
      setRateState(next);
      audio.setPlaybackRate(next);
    },
    setShuffle, setRepeat, setSleep,
  };
  // Only changes of lesson or mode reach the screens; the ticking position goes through StatusContext.
  const stable = useMemo(() => value,
    [lesson, queue, rate, shuffle, repeat, sleep, nextId, previousId, status.playing, status.didJustFinish, total, downloads.saved, history]);

  return (
    <PlayerContext.Provider value={stable}>
      <StatusContext.Provider value={status}>{children}</StatusContext.Provider>
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('usePlayer outside PlayerProvider');
  return player;
}

export function usePlayback() {
  const status = useContext(StatusContext);
  if (!status) throw new Error('usePlayback outside PlayerProvider');
  return status;
}

/** Starts a lesson with its book's lessons queued after it, and opens the player. */
export function useListen() {
  const player = usePlayer();
  return (lesson: Lesson, all?: Lesson[]) => {
    const queue = all ? sortLessons(all.filter((x) => x.kitaab_id === lesson.kitaab_id)) : undefined;
    player.play(lesson, queue);
    router.push(`/lesson/${lesson.id}`);
  };
}
