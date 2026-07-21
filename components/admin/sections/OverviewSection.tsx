'use client';

import React, { useEffect, useState } from 'react';
import { Users, ShieldCheck, BookOpen, Headphones, Download, Images } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { api } from '@/lib/apiClient';
import { SystemMetrics } from '@/lib/types';
import { Card } from '../ui';
import { Skeleton } from '@/components/ui/Feedback';

const STAT_ICONS = [
  { key: 'totalUsers', label: 'Users', icon: Users },
  { key: 'totalAdmins', label: 'Admins', icon: ShieldCheck },
  { key: 'totalBooks', label: 'Books', icon: BookOpen },
  { key: 'totalLessons', label: 'Lessons', icon: Headphones },
  { key: 'totalDownloads', label: 'Downloads', icon: Download },
  { key: 'totalAlbums', label: 'Albums', icon: Images },
] as const;

export default function OverviewSection() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<SystemMetrics>('/api/admin/metrics')
      .then(setMetrics)
      .catch((err) => setError(err.message || 'Could not load metrics.'));
  }, []);

  if (error) {
    return <Card className="text-sm text-red-400">{error}</Card>;
  }

  if (!metrics) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {STAT_ICONS.map(({ key, label, icon: Icon }) => (
          <Card key={key} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl accent-gradient flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-white leading-none">{metrics[key] as number}</p>
              <p className="text-[11px] text-player-muted mt-1">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      {metrics.booksDistribution.length > 0 && (
        <Card>
          <h3 className="text-sm font-bold text-slate-200 mb-4">Books by Science</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.booksDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#9c99b3', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#9c99b3', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={{ background: '#181530', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: '#fff' }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                />
                <Bar dataKey="books" fill="#a855f7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}
