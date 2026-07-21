'use client';

import React, { useEffect } from 'react';
import { Bell, Sparkles } from 'lucide-react';
import { useNotifications } from '@/lib/useNotifications';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';
import { EmptyState } from '@/components/ui/Feedback';

export default function NotificationsPage() {
  const { notifications, loading, markAllSeen } = useNotifications();

  useEffect(() => {
    markAllSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-2xl">
      <ProfileSubHeader title="Notifications" subtitle="Announcements and new Cashar alerts." />

      {!loading && notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="You'll see announcements and new lesson alerts here." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id} className="surface-card rounded-2xl p-4 flex items-start space-x-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${n.type === 'new_lesson' ? 'bg-emerald-500/10' : 'bg-player-accent/10'}`}>
                {n.type === 'new_lesson' ? <Sparkles className="w-4 h-4 text-emerald-400" /> : <Bell className="w-4 h-4 text-player-accent" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">{n.title}</p>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{n.body}</p>
                <p className="text-[10px] text-player-muted mt-1.5">{n.sender} · {new Date(n.date).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
