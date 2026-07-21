'use client';

import React, { useEffect, useState } from 'react';
import { Users as UsersIcon, Trash2, Search } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { useAuth } from '@/contexts/AuthContext';
import { User } from '@/lib/types';
import { Card, TextInput, Badge, Select, ConfirmButton } from '../ui';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

const ROLE_TONE: Record<User['role'], 'default' | 'gold' | 'emerald'> = {
  user: 'default',
  admin: 'emerald',
  super_admin: 'gold',
};

export default function UsersSection() {
  const { user: me } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[] | null>(null);
  const [query, setQuery] = useState('');
  const isSuperAdmin = me?.role === 'super_admin';

  const load = () => {
    api
      .get<User[]>('/api/admin/users')
      .then(setUsers)
      .catch((err) => showToast(err.message || 'Could not load users.', 'error'));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setActive = async (id: string, isActive: boolean) => {
    try {
      await api.put(`/api/admin/users/${id}/status`, { isActive });
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not update status.', 'error');
    }
  };

  const setRole = async (id: string, role: User['role']) => {
    try {
      await api.put(`/api/admin/users/${id}/role`, { role });
      showToast('Role updated.', 'success');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not update role.', 'error');
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/admin/users/${id}`);
      showToast('User removed.', 'success');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not remove user.', 'error');
    }
  };

  if (users === null) {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }

  const filtered = users.filter(
    (u) => u.name.toLowerCase().includes(query.toLowerCase()) || u.email.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-slate-200">Users</h2>
        <div className="relative w-48">
          <Search className="w-3.5 h-3.5 text-player-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <TextInput placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
        </div>
      </div>

      {!isSuperAdmin && (
        <p className="text-[11px] text-player-muted">Only Super Admins can change roles or remove accounts.</p>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No users found" />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((u) => (
            <Card key={u.id} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full accent-gradient flex items-center justify-center text-white text-sm font-bold shrink-0">
                {u.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{u.name}</p>
                <p className="text-xs text-player-muted truncate">{u.email}</p>
              </div>
              <Badge tone={ROLE_TONE[u.role]}>{u.role.replace('_', ' ')}</Badge>
              <Badge tone={u.isActive ? 'emerald' : 'danger'}>{u.isActive ? 'active' : 'inactive'}</Badge>

              {isSuperAdmin && (
                <>
                  <Select
                    value={u.role}
                    onChange={(e) => setRole(u.id, e.target.value as User['role'])}
                    className="w-auto"
                    disabled={u.role === 'super_admin'}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </Select>
                  <button
                    onClick={() => setActive(u.id, !u.isActive)}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 transition shrink-0"
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  {u.role !== 'super_admin' && (
                    <ConfirmButton
                      onConfirm={() => remove(u.id)}
                      className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </ConfirmButton>
                  )}
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
