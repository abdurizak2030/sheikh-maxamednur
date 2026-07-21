'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, BookMarked } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/components/ToastProvider';
import { Science } from '@/lib/types';
import { Card, Field, TextInput, TextArea, Button, ConfirmButton } from '../ui';
import { EmptyState } from '@/components/ui/Feedback';

const COLORS = ['indigo', 'emerald', 'amber', 'cyan', 'purple', 'rose', 'teal', 'sky', 'violet', 'orange'];
const COLOR_HEX: Record<string, string> = {
  indigo: '#6366f1', emerald: '#10b981', amber: '#f59e0b', cyan: '#06b6d4', purple: '#a855f7',
  rose: '#f43f5e', teal: '#14b8a6', sky: '#0ea5e9', violet: '#8b5cf6', orange: '#f97316',
};

type FormState = { title: string; description: string; image: string };
const emptyForm: FormState = { title: '', description: '', image: 'indigo' };

export default function SciencesSection() {
  const { sciences, refresh } = useData();
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null); // 'new' for create
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setForm(emptyForm);
    setEditingId('new');
  };

  const startEdit = (s: Science) => {
    setForm({ title: s.title, description: s.description, image: s.image });
    setEditingId(s.id);
  };

  const cancel = () => setEditingId(null);

  const save = async () => {
    setSaving(true);
    try {
      if (editingId === 'new') {
        await api.post('/api/sciences', form);
        showToast('Science added.', 'success');
      } else {
        await api.put(`/api/sciences/${editingId}`, form);
        showToast('Science updated.', 'success');
      }
      await refresh();
      setEditingId(null);
    } catch (err: any) {
      showToast(err.message || 'Could not save. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/sciences/${id}`);
      showToast('Science deleted.', 'success');
      await refresh();
    } catch (err: any) {
      showToast(err.message || 'Could not delete. It may still have books attached.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200">Sciences (Funuun)</h2>
        <Button onClick={startCreate}>
          <Plus className="w-3.5 h-3.5" /> Add Science
        </Button>
      </div>

      {editingId === 'new' && (
        <Card className="space-y-3">
          <ScienceForm form={form} setForm={setForm} />
          <div className="flex gap-2">
            <Button onClick={save} loading={saving}>Save</Button>
            <Button variant="secondary" onClick={cancel}>Cancel</Button>
          </div>
        </Card>
      )}

      {sciences.length === 0 && editingId !== 'new' && (
        <EmptyState icon={BookMarked} title="No sciences yet" description="Add your first science category to get started." />
      )}

      <div className="space-y-2.5">
        {sciences.map((s) =>
          editingId === s.id ? (
            <Card key={s.id} className="space-y-3">
              <ScienceForm form={form} setForm={setForm} />
              <div className="flex gap-2">
                <Button onClick={save} loading={saving}>Save</Button>
                <Button variant="secondary" onClick={cancel}>Cancel</Button>
              </div>
            </Card>
          ) : (
            <Card key={s.id} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl shrink-0" style={{ background: COLOR_HEX[s.image] || '#6366f1' }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{s.title}</p>
                <p className="text-xs text-player-muted truncate">{s.description}</p>
              </div>
              <button onClick={() => startEdit(s)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-player-muted hover:text-slate-200 transition shrink-0">
                <Pencil className="w-4 h-4" />
              </button>
              <ConfirmButton onConfirm={() => remove(s.id)} className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0">
                <Trash2 className="w-4 h-4" />
              </ConfirmButton>
            </Card>
          )
        )}
      </div>
    </div>
  );
}

function ScienceForm({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  return (
    <>
      <Field label="Title">
        <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Fiqi" />
      </Field>
      <Field label="Description">
        <TextArea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <Field label="Theme color">
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setForm({ ...form, image: c })}
              className={`w-8 h-8 rounded-full border-2 transition ${form.image === c ? 'border-white scale-110' : 'border-transparent'}`}
              style={{ background: COLOR_HEX[c] }}
              title={c}
            />
          ))}
        </div>
      </Field>
    </>
  );
}
