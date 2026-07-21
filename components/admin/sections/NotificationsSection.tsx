'use client';

import React, { useEffect, useState } from 'react';
import { Send, Bell } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { NotificationLog } from '@/lib/types';
import { Card, Field, TextInput, TextArea, Button } from '../ui';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export default function NotificationsSection() {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState<NotificationLog[] | null>(null);

  const load = () => {
    api
      .get<NotificationLog[]>('/api/notifications')
      .then(setItems)
      .catch((err) => showToast(err.message || 'Could not load notifications.', 'error'));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    if (!title.trim() || !body.trim()) {
      showToast('Please write both a title and a message.', 'error');
      return;
    }
    setSending(true);
    try {
      await api.post('/api/notifications', { title: title.trim(), body: body.trim() });
      showToast('Announcement sent.', 'success');
      setTitle('');
      setBody('');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not send announcement.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-slate-200">Send Announcement</h2>
      <Card className="space-y-3">
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. New lessons available" />
        </Field>
        <Field label="Message">
          <TextArea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your announcement…" />
        </Field>
        <Button onClick={send} loading={sending}>
          <Send className="w-3.5 h-3.5" /> Send to all users
        </Button>
      </Card>

      <h2 className="text-sm font-bold text-slate-200 pt-2">Recent Notifications</h2>
      {items === null ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications sent yet" />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl accent-gradient flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-200 truncate">{n.title}</p>
                <p className="text-xs text-player-muted line-clamp-2">{n.body}</p>
                <p className="text-[10px] text-player-muted mt-1">{n.sender} · {new Date(n.date).toLocaleDateString()}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
