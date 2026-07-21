'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { User } from '@/lib/types';
import { Card, Field, TextInput, Select, Button, Badge, ConfirmButton } from '../ui';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

type CreateForm = { name: string; email: string; phone: string; password: string; role: 'admin' | 'super_admin' };
const emptyCreate: CreateForm = { name: '', email: '', phone: '', password: '', role: 'admin' };

type EditForm = { name: string; phone: string; password: string };

export default function AdminsSection() {
  const { showToast } = useToast();
  const [admins, setAdmins] = useState<User[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ name: '', phone: '', password: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    api
      .get<User[]>('/api/admin/users')
      .then((all) => setAdmins(all.filter((u) => u.role === 'admin' || u.role === 'super_admin')))
      .catch((err) => showToast(err.message || 'Could not load admins.', 'error'));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submitCreate = async () => {
    if (!createForm.name.trim() || !createForm.email.trim() || !createForm.phone.trim() || createForm.password.length < 8) {
      showToast('Please fill in name, email, phone, and an 8+ character password.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/admin/admins', createForm);
      showToast('Admin account created.', 'success');
      setCreateForm(emptyCreate);
      setCreating(false);
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not create admin account.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (a: User) => {
    setEditForm({ name: a.name, phone: a.phone, password: '' });
    setEditingId(a.id);
  };

  const submitEdit = async () => {
    setSaving(true);
    try {
      const payload: Record<string, string> = { name: editForm.name, phone: editForm.phone };
      if (editForm.password) payload.password = editForm.password;
      await api.put(`/api/admin/admins/${editingId}`, payload);
      showToast('Admin account updated.', 'success');
      setEditingId(null);
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not update admin account.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/admin/users/${id}`);
      showToast('Admin removed.', 'success');
      load();
    } catch (err: any) {
      showToast(err.message || 'Could not remove admin.', 'error');
    }
  };

  if (admins === null) {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200">Admin Accounts</h2>
        <Button onClick={() => setCreating((v) => !v)}>
          <Plus className="w-3.5 h-3.5" /> Add Admin
        </Button>
      </div>

      {creating && (
        <Card className="space-y-3">
          <Field label="Name">
            <TextInput value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <TextInput type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <TextInput value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
          </Field>
          <Field label="Password" hint="At least 8 characters">
            <TextInput type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
          </Field>
          <Field label="Role">
            <Select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as CreateForm['role'] })}>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </Select>
          </Field>
          <div className="flex gap-2">
            <Button onClick={submitCreate} loading={saving}>Create</Button>
            <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {admins.length === 0 && !creating && <EmptyState icon={ShieldCheck} title="No admin accounts found" />}

      <div className="space-y-2.5">
        {admins.map((a) =>
          editingId === a.id ? (
            <Card key={a.id} className="space-y-3">
              <Field label="Name">
                <TextInput value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </Field>
              <Field label="Phone">
                <TextInput value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </Field>
              <Field label="New password" hint="Leave blank to keep the current password">
                <TextInput type="password" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
              </Field>
              <div className="flex gap-2">
                <Button onClick={submitEdit} loading={saving}>Save</Button>
                <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
              </div>
            </Card>
          ) : (
            <Card key={a.id} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full accent-gradient flex items-center justify-center text-white text-sm font-bold shrink-0">
                {a.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{a.name}</p>
                <p className="text-xs text-player-muted truncate">{a.email}</p>
              </div>
              <Badge tone={a.role === 'super_admin' ? 'gold' : 'emerald'}>{a.role.replace('_', ' ')}</Badge>
              <button onClick={() => startEdit(a)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-player-muted hover:text-slate-200 transition shrink-0">
                <Pencil className="w-4 h-4" />
              </button>
              {a.role !== 'super_admin' && (
                <ConfirmButton onConfirm={() => remove(a.id)} className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0">
                  <Trash2 className="w-4 h-4" />
                </ConfirmButton>
              )}
            </Card>
          )
        )}
      </div>
    </div>
  );
}
