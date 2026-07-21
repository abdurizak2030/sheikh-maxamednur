'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, BookOpen } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/apiClient';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/components/ToastProvider';
import { Book } from '@/lib/types';
import { Card, Field, TextInput, TextArea, Select, Button, ConfirmButton } from '../ui';
import FileUploadField from '../FileUploadField';
import { EmptyState } from '@/components/ui/Feedback';

type FormState = {
  title: string; description: string; coverImage: string; scienceId: string; teacherName: string; pdfUrl: string;
};
const emptyForm: FormState = { title: '', description: '', coverImage: '', scienceId: '', teacherName: '', pdfUrl: '' };

export default function BooksSection() {
  const { books, sciences, refresh } = useData();
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setForm({ ...emptyForm, scienceId: sciences[0]?.id || '' });
    setEditingId('new');
  };

  const startEdit = (b: Book) => {
    setForm({ title: b.title, description: b.description, coverImage: b.coverImage, scienceId: b.scienceId, teacherName: b.teacherName, pdfUrl: b.pdfUrl || '' });
    setEditingId(b.id);
  };

  const cancel = () => setEditingId(null);

  const save = async () => {
    if (!form.scienceId) {
      showToast('Please select a science for this book.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId === 'new') {
        await api.post('/api/books', form);
        showToast('Book added.', 'success');
      } else {
        await api.put(`/api/books/${editingId}`, form);
        showToast('Book updated.', 'success');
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
      await api.delete(`/api/books/${id}`);
      showToast('Book deleted.', 'success');
      await refresh();
    } catch (err: any) {
      showToast(err.message || 'Could not delete book.', 'error');
    }
  };

  const scienceTitle = (id: string) => sciences.find((s) => s.id === id)?.title || '—';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200">Books (Kutub)</h2>
        <Button onClick={startCreate} disabled={sciences.length === 0}>
          <Plus className="w-3.5 h-3.5" /> Add Book
        </Button>
      </div>

      {sciences.length === 0 && <p className="text-xs text-player-muted">Add a science first before creating books.</p>}

      {editingId === 'new' && (
        <Card className="space-y-3">
          <BookForm form={form} setForm={setForm} sciences={sciences} />
          <div className="flex gap-2">
            <Button onClick={save} loading={saving}>Save</Button>
            <Button variant="secondary" onClick={cancel}>Cancel</Button>
          </div>
        </Card>
      )}

      {books.length === 0 && editingId !== 'new' && (
        <EmptyState icon={BookOpen} title="No books yet" description="Add a book so its lessons have somewhere to live." />
      )}

      <div className="space-y-2.5">
        {books.map((b) =>
          editingId === b.id ? (
            <Card key={b.id} className="space-y-3">
              <BookForm form={form} setForm={setForm} sciences={sciences} />
              <div className="flex gap-2">
                <Button onClick={save} loading={saving}>Save</Button>
                <Button variant="secondary" onClick={cancel}>Cancel</Button>
              </div>
            </Card>
          ) : (
            <Card key={b.id} className="flex items-center gap-3">
              {b.coverImage ? (
                <img src={resolveMediaUrl(b.coverImage)} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-player-muted" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{b.title}</p>
                <p className="text-xs text-player-muted truncate">{scienceTitle(b.scienceId)} · {b.teacherName}</p>
              </div>
              <button onClick={() => startEdit(b)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-player-muted hover:text-slate-200 transition shrink-0">
                <Pencil className="w-4 h-4" />
              </button>
              <ConfirmButton onConfirm={() => remove(b.id)} className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0">
                <Trash2 className="w-4 h-4" />
              </ConfirmButton>
            </Card>
          )
        )}
      </div>
    </div>
  );
}

function BookForm({
  form,
  setForm,
  sciences,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  sciences: { id: string; title: string }[];
}) {
  return (
    <>
      <Field label="Title">
        <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <Field label="Description">
        <TextArea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <Field label="Science">
        <Select value={form.scienceId} onChange={(e) => setForm({ ...form, scienceId: e.target.value })}>
          <option value="">Select a science…</option>
          {sciences.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </Select>
      </Field>
      <Field label="Teacher name">
        <TextInput value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} placeholder="Sh. Maxamednur Ibrahim" />
      </Field>
      <FileUploadField label="Cover image" kind="image" value={form.coverImage} onChange={(url) => setForm({ ...form, coverImage: url })} optional />
      <FileUploadField label="PDF attachment" kind="document" value={form.pdfUrl} onChange={(url) => setForm({ ...form, pdfUrl: url })} optional />
    </>
  );
}
