'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/apiClient';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationLog } from '@/lib/types';

const LAST_SEEN_KEY = 'notif_last_seen';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const all = await api.get<NotificationLog[]>('/api/notifications');
      const visible = user?.notifyNewLessons === false ? all.filter((n) => n.type !== 'new_lesson') : all;
      setNotifications(visible);
    } catch {
      // ignore — notifications are non-critical
    } finally {
      setLoading(false);
    }
  }, [user?.notifyNewLessons]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const lastSeen = typeof window !== 'undefined' ? Number(localStorage.getItem(LAST_SEEN_KEY) || 0) : 0;
  const unreadCount = notifications.filter((n) => new Date(n.date).getTime() > lastSeen).length;

  const markAllSeen = () => {
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
  };

  return { notifications, loading, unreadCount, markAllSeen, refresh };
}
