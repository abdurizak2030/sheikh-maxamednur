/** The profile photo, kept on this device until the new server stores uploads. */
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useSyncExternalStore } from 'react';

import { prefs } from './prefs';

let current: string | null = null;
let loadedFor: string | null = null;
const listeners = new Set<() => void>();
const emit = (value: string | null) => {
  current = value;
  listeners.forEach((l) => l());
};
const key = (userId: string) => `avatar_${userId}`;

export function useAvatar(userId: string | undefined) {
  useEffect(() => {
    const id = userId ?? 'guest';
    if (loadedFor === id) return;
    loadedFor = id;
    prefs.get(key(id)).then(emit);
  }, [userId]);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}

export async function chooseAvatar(userId: string): Promise<boolean> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.2, base64: true,
  });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset?.base64) return false;
  const uri = `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
  // Very large pictures do not fit in device storage.
  if (uri.length > 700_000) throw new Error('Image is too large');
  await prefs.set(key(userId), uri);
  emit(uri);
  return true;
}

export async function removeAvatar(userId: string) {
  await prefs.remove(key(userId));
  emit(null);
}
