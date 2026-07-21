'use client';

import React, { useEffect, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';
import { EmptyState } from '@/components/ui/Feedback';
import { ContactMessage } from '@/lib/types';

export default function ContactAdminPage() {
  const { showToast } = useToast();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMessages = async () => {
    try {
      const data = await api.get<ContactMessage[]>('/api/user/messages');
      setMessages(data);
    } catch {
      // non-critical
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      await api.post('/api/user/messages', { subject: subject.trim(), body: body.trim() });
      showToast('Your message has been sent to the admin team.', 'success');
      setSubject('');
      setBody('');
      loadMessages();
    } catch (err: any) {
      showToast(err.message || 'Could not send your message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <ProfileSubHeader title="Contact Admin" subtitle="Send a message directly to the admin team." />

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-5 space-y-3 mb-6">
        <input
          type="text" placeholder="Subject (optional)" value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
        />
        <textarea
          required placeholder="How can we help?" value={body} rows={4}
          onChange={(e) => setBody(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition resize-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white font-bold py-3 rounded-xl text-xs disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Sending...' : 'Send Message'}</span>
        </button>
      </form>

      <h3 className="text-[10px] uppercase tracking-widest text-player-muted font-bold mb-2 px-1">Your Messages</h3>
      {!loading && messages.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No messages yet" description="Messages you send to the admin team will appear here." />
      ) : (
        <div className="space-y-2">
          {messages.map((m) => (
            <div key={m.id} className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-white">{m.subject || 'Message'}</p>
                <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  m.status === 'replied' ? 'bg-emerald-500/15 text-emerald-400' : m.status === 'archived' ? 'bg-white/5 text-player-muted' : 'bg-amber-500/15 text-amber-400'
                }`}>
                  {m.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">{m.body}</p>
              <p className="text-[10px] text-player-muted mt-2">{new Date(m.createdAt).toLocaleDateString()}</p>
              {m.adminReply && (
                <div className="mt-3 pt-3 border-t border-white/5">
                  <p className="text-[9px] uppercase tracking-widest text-player-accent font-bold mb-1">Admin Reply</p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{m.adminReply}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
