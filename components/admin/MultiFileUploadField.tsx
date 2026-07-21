'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, X, Loader2 } from 'lucide-react';
import { uploadFile, resolveMediaUrl } from '@/lib/apiClient';
import { useToast } from '@/components/ToastProvider';
import { Field } from './ui';

export default function MultiFileUploadField({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (urls: string[]) => void;
}) {
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0); // number of files currently in flight

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploading((n) => n + files.length);

    for (const file of files) {
      try {
        const data = await uploadFile<{ url: string }>('/api/admin/uploads/media', file);
        onChange([...values, data.url]);
      } catch (err: any) {
        showToast(err.message || `Could not upload "${file.name}".`, 'error');
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeAt = (idx: number) => onChange(values.filter((_, i) => i !== idx));

  const isVideo = (url: string) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url);

  return (
    <Field label={label} hint="Add one or more photos/videos. Uploads happen individually.">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {values.map((url, idx) => (
          <div key={`${url}-${idx}`} className="relative aspect-square rounded-xl overflow-hidden surface-card group">
            {isVideo(url) ? (
              <video src={resolveMediaUrl(url)} className="w-full h-full object-cover" muted />
            ) : (
              <img src={resolveMediaUrl(url)} alt="" className="w-full h-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => removeAt(idx)}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center text-white hover:bg-red-500/80 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`uploading-${i}`} className="aspect-square rounded-xl surface-card flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="aspect-square rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/40 hover:bg-white/[0.02] transition flex flex-col items-center justify-center gap-1"
        >
          <UploadCloud className="w-4 h-4 text-player-muted" />
          <span className="text-[10px] font-bold text-player-muted">Add</span>
        </button>
      </div>
    </Field>
  );
}
