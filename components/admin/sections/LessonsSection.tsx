'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Headphones } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/components/ToastProvider';
import { Lesson } from '@/lib/types';
import { Card, Field, TextInput, Select, Button, ConfirmButton } from '../ui';
import FileUploadField from '../FileUploadField';
import { EmptyState } from '@/components/ui/Feedback';

type FormState = {
  title: string; audioUrl: string; duration: string; lessonNumber: string; bookId: string; videoUrl: string;
};
const emptyForm: FormState = { title: '', audioUrl: '', duration: '', lessonNumber: '', bookId: '', videoUrl: '' };

export default function LessonsSection() {
  const { lessons, books, refresh } = useData();
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setForm({ ...emptyForm, bookId: books[0]?.id || '' });
    setEditingId('new');
  };

  const startEdit = (l: Lesson) => {
    setForm({
      title: l.title, audioUrl: l.audioUrl, duration: l.duration,
      lessonNumber: String(l.lessonNumber || ''), bookId: l.bookId, videoUrl: l.videoUrl || '',
    });
    setEditingId(l.id);
  };

  const cancel = () => setEditingId(null);

  const save = async () => {
    if (!form.bookId) {
      showToast('Please select a book for this lesson.', 'error');
      return;
    }
    if (!form.audioUrl) {
      showToast('Please upload or link the lesson audio.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, lessonNumber: form.lessonNumber ? Number(form.lessonNumber) : undefined };
      if (editingId === 'new') {
        await api.post('/api/lessons', payload);
        showToast('Lesson added.', 'success');
      } else {
        await api.put(`/api/lessons/${editingId}`, payload);
        showToast('Lesson updated.', 'success');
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
      await api.delete(`/api/lessons/${id}`);
      showToast('Lesson deleted.', 'success');
      await refresh();
    } catch (err: any) {
      showToast(err.message || 'Could not delete lesson.', 'error');
    }
  };

  const bookTitle = (id: string) => books.find((b) => b.id === id)?.title || '—';
  const sorted = [...lessons].sort((a, b) => a.lessonNumber - b.lessonNumber);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200">Lessons (Casharro)</h2>
        <Button onClick={startCreate} disabled={books.length === 0}>
          <Plus className="w-3.5 h-3.5" /> Add Lesson
        </Button>
      </div>

      {books.length === 0 && <p className="text-xs text-player-muted">Add a book first before creating lessons.</p>}

      {editingId === 'new' && (
        <Card className="space-y-3">
          <LessonForm form={form} setForm={setForm} books={books} />
          <div className="flex gap-2">
            <Button onClick={save} loading={saving}>Save</Button>
            <Button variant="secondary" onClick={cancel}>Cancel</Button>
          </div>
        </Card>
      )}

      {sorted.length === 0 && editingId !== 'new' && (
        <EmptyState icon={Headphones} title="No lessons yet" description="Upload your first lesson audio to get started." />
      )}

      <div className="space-y-2.5">
        {sorted.map((l) =>
          editingId === l.id ? (
            <Card key={l.id} className="space-y-3">
              <LessonForm form={form} setForm={setForm} books={books} />
              <div className="flex gap-2">
                <Button onClick={save} loading={saving}>Save</Button>
                <Button variant="secondary" onClick={cancel}>Cancel</Button>
              </div>
            </Card>
          ) : (
            <Card key={l.id} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-xs font-bold text-player-muted">
                {l.lessonNumber}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{l.title}</p>
                <p className="text-xs text-player-muted truncate">{bookTitle(l.bookId)} · {l.duration}</p>
              </div>
              <button onClick={() => startEdit(l)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-player-muted hover:text-slate-200 transition shrink-0">
                <Pencil className="w-4 h-4" />
              </button>
              <ConfirmButton onConfirm={() => remove(l.id)} className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0">
                <Trash2 className="w-4 h-4" />
              </ConfirmButton>
            </Card>
          )
        )}
      </div>
    </div>
  );
}

function LessonForm({
  form,
  setForm,
  books,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  books: { id: string; title: string }[];
}) {
  return (
    <>
      <Field label="Title">
        <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <Field label="Book">
        <Select value={form.bookId} onChange={(e) => setForm({ ...form, bookId: e.target.value })}>
          <option value="">Select a book…</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>{b.title}</option>
          ))}
        </Select>
      </Field>
      <Field label="Lesson #" hint="Leave blank to auto-number">
        <TextInput type="number" min={1} value={form.lessonNumber} onChange={(e) => setForm({ ...form, lessonNumber: e.target.value })} />
      </Field>
      <FileUploadField
        label="Audio"
        kind="audio"
        value={form.audioUrl}
        onChange={(url) => setForm({ ...form, audioUrl: url })}
        onUploadExtra={(data) => data.duration && setForm({ ...form, audioUrl: data.url, duration: data.duration })}
      />
      {form.duration && (
        <p className="text-[11px] text-player-muted -mt-2">Detected duration: <span className="text-slate-300 font-semibold">{form.duration}</span></p>
      )}
      <FileUploadField label="Video" kind="audio" value={form.videoUrl} onChange={(url) => setForm({ ...form, videoUrl: url })} optional />
    </>
  );
}
