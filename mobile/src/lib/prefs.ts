/** Small device storage. SecureStore on phones, localStorage on the website. */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// SecureStore limits a value to about 2 KB, so longer ones (sessions) are split.
const CHUNK = 1800;
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

export const prefs = {
  async get(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
      const count = Number(await SecureStore.getItemAsync(`${safe(key)}.n`));
      if (!count) return null;
      const parts = await Promise.all(
        Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${safe(key)}.${i}`)),
      );
      return parts.some((p) => p === null) ? null : parts.join('');
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.setItem(key, value);
      const count = Math.max(1, Math.ceil(value.length / CHUNK));
      for (let i = 0; i < count; i++) {
        await SecureStore.setItemAsync(`${safe(key)}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
      }
      await SecureStore.setItemAsync(`${safe(key)}.n`, String(count));
    } catch {
      // Storage can be unavailable (private browsing). The app still works.
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(key);
      await SecureStore.deleteItemAsync(`${safe(key)}.n`);
    } catch {}
  },
};
