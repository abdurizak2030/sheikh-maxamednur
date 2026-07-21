'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Images } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/apiClient';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/components/ToastProvider';
import { Album } from '@/lib/types';
import { Card, Field, TextInput, TextArea, Button, ConfirmButton } from '../ui';
import FileUploadField from '../FileUploadField';
import MultiFileUploadField from '../MultiFileUploadField';
import { EmptyState } from '@/components/ui/Feedback';

type FormState = { title: string; description: string; coverImage: string; images: string[] };
const emptyForm: FormState = { title: '', description: '', coverImage: '', images: [] };

export default function AlbumsSection() {
  const { albums, refresh } = useData();
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setForm(emptyForm);
    setEditingId('new');
  };

  const startEdit = (a: Album) => {
    setForm({ title: a.title, description: a.description, coverImage: a.coverImage, images: a.images });
    setEditingId(a.id);
  };

  const cancel = () => setEditingId(null);

  const save = async () => {
    if (form.images.length === 0) {
      showToast('Add at least one photo or video.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId === 'new') {
        await api.post('/api/albums', form);
        showToast('Album added.', 'success');
      } else {
        await api.put(`/api/albums/${editingId}`, form);
        showToast('Album updated.', 'success');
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
      await api.delete(`/api/albums/${id}`);
      showToast('Album deleted.', 'success');
      await refresh();
    } catch (err: any) {
      showToast(err.message || 'Could not delete album.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200">Gallery Albums</h2>
        <Button onClick={startCreate}>
          <Plus className="w-3.5 h-3.5" /> Add Album
        </Button>
      </div>

      {editingId === 'new' && (
        <Card className="space-y-3">
          <AlbumForm form={form} setForm={setForm} />
          <div className="flex gap-2">
            <Button onClick={save} loading={saving}>Save</Button>
            <Button variant="secondary" onClick={cancel}>Cancel</Button>
          </div>
        </Card>
      )}

      {albums.length === 0 && editingId !== 'new' && (
        <EmptyState icon={Images} title="No albums yet" description="Create an album and add some photos or videos." />
      )}

      <div className="space-y-2.5">
        {albums.map((a) =>
          editingId === a.id ? (
            <Card key={a.id} className="space-y-3">
              <AlbumForm form={form} setForm={setForm} />
              <div className="flex gap-2">
                <Button onClick={save} loading={saving}>Save</Button>
                <Button variant="secondary" onClick={cancel}>Cancel</Button>
              </div>
            </Card>
          ) : (
            <Card key={a.id} className="flex items-center gap-3">
              {a.coverImage ? (
                <img src={resolveMediaUrl(a.coverImage)} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                  <Images className="w-4 h-4 text-player-muted" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{a.title}</p>
                <p className="text-xs text-player-muted truncate">{a.images.length} item{a.images.length === 1 ? '' : 's'}</p>
              </div>
              <button onClick={() => startEdit(a)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-player-muted hover:text-slate-200 transition shrink-0">
                <Pencil className="w-4 h-4" />
              </button>
              <ConfirmButton onConfirm={() => remove(a.id)} className="w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-player-muted hover:text-red-400 transition shrink-0">
                <Trash2 className="w-4 h-4" />
              </ConfirmButton>
            </Card>
          )
        )}
      </div>
    </div>
  );
}

function AlbumForm({ form, setForm }: { form: FormState; setForm: (f: FormState) => void }) {
  return (
    <>
      <Field label="Title">
        <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <Field label="Description">
        <TextArea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <FileUploadField label="Cover image" kind="image" value={form.coverImage} onChange={(url) => setForm({ ...form, coverImage: url })} optional />
      <MultiFileUploadField label="Photos / videos" values={form.images} onChange={(images) => setForm({ ...form, images })} />
    </>
  );
}
