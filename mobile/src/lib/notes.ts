/** Whether a notice arrived since the person last opened Notifications (kept on this device). */
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAnnouncements } from './api';
import { prefs } from './prefs';

const KEY = 'notesSeen';

export function useUnread() {
  const seen = useQuery({ queryKey: [KEY], queryFn: async () => (await prefs.get(KEY)) ?? '' });
  const notes = useAnnouncements().data;
  if (seen.data === undefined || !notes) return false;
  return notes.some((n) => (n.published_at ?? '') > seen.data);
}

export function useMarkSeen() {
  const queries = useQueryClient();
  return async () => {
    const now = new Date().toISOString();
    await prefs.set(KEY, now);
    queries.setQueryData([KEY], now);
  };
}
