'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, X, Loader2, FileText } from 'lucide-react';
import { uploadFile, resolveMediaUrl } from '@/lib/apiClient';
import { uploadToFirebaseStorage, getMediaDuration } from '@/lib/firebaseUpload';
import { useToast } from '@/components/ToastProvider';
import { Field, TextInput } from './ui';

type Kind = 'image' | 'audio' | 'media' | 'document';

// 'audio' uploads go straight from the browser to Firebase Storage (see
// handleFile below) — it has no Next.js API route to hit.
const UPLOAD_PATH: Partial<Record<Kind, string>> = {
  image: '/api/admin/uploads/image',
  media: '/api/admin/uploads/media',
  document: '/api/admin/uploads/document',
};

const ACCEPT: Record<Kind, string> = {
  image: 'image/jpeg,image/png,image/webp',
  audio: 'audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/m4a,audio/aac,audio/ogg,video/ogg,audio/webm,video/webm,video/3gpp,audio/3gpp,video/mp4,video/quicktime,.mp3,.m4a,.wav,.aac,.ogg,.webm,.3gp,.mp4,.mov',
  media: 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm',
  document: 'application/pdf',
};

interface FileUploadFieldProps {
  label: string;
  kind: Kind;
  value: string;
  onChange: (url: string) => void;
  onUploadExtra?: (data: any) => void; // e.g. audio route also returns { duration }
  optional?: boolean;
  allowUrlEntry?: boolean; // let the admin paste an external URL instead of uploading
}

export default function FileUploadField({
  label,
  kind,
  value,
  onChange,
  onUploadExtra,
  optional = false,
  allowUrlEntry = true,
}: FileUploadFieldProps) {
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [mode, setMode] = useState<'upload' | 'url'>('upload');

  const handlePick = () => inputRef.current?.click();

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setProgress(0);
    try {
      if (kind === 'audio') {
        // Audio (and lesson video) upload directly from the browser to
        // Firebase Storage — no Next.js API route involved, so real
        // upload-progress events come straight from the Storage SDK.
        // Duration is read client-side from the file itself, since Firebase
        // Storage (unlike Cloudinary) never inspects/transcodes uploads.
        const folder = file.type.startsWith('video/') ? 'videos' : 'audio';
        const [{ url }, duration] = await Promise.all([
          uploadToFirebaseStorage(folder, file, setProgress),
          getMediaDuration(file),
        ]);
        onChange(url);
        onUploadExtra?.({ url, duration: duration || undefined });
      } else {
        const path = UPLOAD_PATH[kind];
        if (!path) throw new Error(`No upload route configured for "${kind}".`);
        const data = await uploadFile<{ url: string } & Record<string, any>>(path, file, setProgress);
        onChange(data.url);
        onUploadExtra?.(data);
      }
      showToast('File uploaded.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Upload failed. Please try again.', 'error');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const isImage = kind === 'image' || (kind === 'media' && /\.(jpe?g|png|webp)(\?|$)/i.test(value));

  return (
    <Field label={`${label}${optional ? ' (optional)' : ''}`}>
      {allowUrlEntry && (
        <div className="flex gap-1 mb-2">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition ${mode === 'upload' ? 'bg-purple-500/20 text-purple-300' : 'text-player-muted hover:text-slate-200'}`}
          >
            Upload file
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition ${mode === 'url' ? 'bg-purple-500/20 text-purple-300' : 'text-player-muted hover:text-slate-200'}`}
          >
            Paste URL
          </button>
        </div>
      )}

      {mode === 'url' && allowUrlEntry ? (
        <TextInput
          type="url"
          placeholder="https://..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT[kind]}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {progress !== null ? (
            <div className="flex items-center gap-3 rounded-xl bg-[var(--color-surface-1)] border border-white/10 px-3.5 py-3">
              <Loader2 className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full accent-gradient transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-[11px] font-bold text-player-muted w-8 text-right">{progress}%</span>
            </div>
          ) : value ? (
            <div className="flex items-center gap-3 rounded-xl bg-[var(--color-surface-1)] border border-white/10 px-3.5 py-2.5">
              {isImage ? (
                <img src={resolveMediaUrl(value)} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
              ) : (
                <FileText className="w-5 h-5 text-purple-400 shrink-0" />
              )}
              <span className="flex-1 text-xs text-slate-300 truncate">{value.split('/').pop()}</span>
              <button type="button" onClick={() => onChange('')} className="text-player-muted hover:text-red-400 transition shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handlePick}
              className="w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/40 hover:bg-white/[0.02] transition py-6"
            >
              <UploadCloud className="w-5 h-5 text-player-muted" />
              <span className="text-[11px] font-bold text-player-muted">Tap to choose a file</span>
            </button>
          )}
        </div>
      )}
    </Field>
  );
}
