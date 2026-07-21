'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { ContactMessage } from '@/lib/types';
import { Card, Field, TextArea, Button, Badge, ConfirmButton, Select } from '../ui';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

const STATUS_TONE: Record<ContactMessage['status'], 'gold' | 'emerald' | 'default'> = {
  open: 'gold',
  replied: 'emerald',
  archived: 'default',
};

export default function MessagesSection() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ContactMessage[] | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    api
      .get<ContactMessage[]>('/api/admin/messages')
      .then(setItems)
      .catch((err) => showToast(err.message || 'Could not load messages.', 'error'));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reply = async (id: string) => {
    const adminReply = (replyDrafts[id] || '').trim();
    if (!adminReply) {
      showToast('Please write a reply first.', 'error');
      return;
    }
    setBusyId(id);
    try {
      await api.put(`/api/admin/messages/${id}`, { status: 'replied', adminReply });
      showToast('Reply sent.', 'success');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not send reply.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const setStatus = async (id: string, status: ContactMessage['status']) => {
    setBusyId(id);
    try {
      await api.put(`/api/admin/messages/${id}`, { status });
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/admin/messages/${id}`);
      showToast('Message deleted.', 'success');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not delete message.', 'error');
    }
  };

  if (items === null) {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyState icon={MessageSquare} title="No messages yet" description="Messages users send from Contact Admin will show up here." />;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-slate-200">Contact Messages</h2>
      <div className="space-y-2.5">
        {items.map((m) => (
          <Card key={m.id} className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{m.subject || '(No subject)'}</p>
                <p className="text-[11px] text-player-muted truncate">{m.userName} · {m.userEmail}</p>
              </div>
              <Badge tone={STATUS_TONE[m.status]}>{m.status}</Badge>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{m.body}</p>

            {m.adminReply && (
              <div className="rounded-xl bg-purple-500/10 border border-purple-500/20 px-3 py-2">
                <p className="text-[10px] font-bold text-purple-300 mb-1">Your reply</p>
                <p className="text-xs text-slate-300 whitespace-pre-wrap">{m.adminReply}</p>
              </div>
            )}

            <Field label="Reply">
              <TextArea
                rows={2}
                value={replyDrafts[m.id] ?? ''}
                onChange={(e) => setReplyDrafts({ ...replyDrafts, [m.id]: e.target.value })}
                placeholder="Write a reply…"
              />
            </Field>

            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => reply(m.id)} loading={busyId === m.id}>
                <Send className="w-3.5 h-3.5" /> Send Reply
              </Button>
              <Select
                value={m.status}
                onChange={(e) => setStatus(m.id, e.target.value as ContactMessage['status'])}
                className="w-auto"
              >
                <option value="open">Open</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </Select>
              <ConfirmButton
                onConfirm={() => remove(m.id)}
                className="ml-auto w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition"
              >
                <Trash2 className="w-4 h-4" />
              </ConfirmButton>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
