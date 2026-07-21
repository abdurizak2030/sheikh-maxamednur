'use client';

import React, { useRef, useState, useCallback } from 'react';
import { X, Upload, Trash2, ZoomIn, Check } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ToastProvider';

const OUTPUT_SIZE = 400;
const VIEWPORT_SIZE = 260;

export default function AvatarEditor({ onClose }: { onClose: () => void }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [saving, setSaving] = useState(false);
  const dragState = useRef<{ startX: number; startY: number; startOffset: { x: number; y: number } } | null>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setNaturalSize({ w: img.width, h: img.height });
        setImageSrc(reader.result as string);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragState.current = { startX: e.clientX, startY: e.clientY, startOffset: offset };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setOffset({ x: dragState.current.startOffset.x + dx, y: dragState.current.startOffset.y + dy });
  };

  const onPointerUp = () => {
    dragState.current = null;
  };

  // Renders the current crop (position + zoom) onto an offscreen canvas at OUTPUT_SIZE.
  const renderCroppedImage = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!imageSrc) return reject('No image');
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('Canvas not supported');

        // Scale so the image covers the viewport at the current zoom, matching the on-screen preview.
        const baseScale = Math.max(VIEWPORT_SIZE / naturalSize.w, VIEWPORT_SIZE / naturalSize.h) * zoom;
        const outputScale = OUTPUT_SIZE / VIEWPORT_SIZE;

        const drawW = naturalSize.w * baseScale * outputScale;
        const drawH = naturalSize.h * baseScale * outputScale;
        const drawX = OUTPUT_SIZE / 2 - drawW / 2 + offset.x * outputScale;
        const drawY = OUTPUT_SIZE / 2 - drawH / 2 + offset.y * outputScale;

        ctx.save();
        ctx.beginPath();
        ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = reject;
      img.src = imageSrc;
    });
  }, [imageSrc, zoom, offset, naturalSize]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const dataUrl = await renderCroppedImage();
      const data = await api.put('/api/user/avatar', { avatarUrl: dataUrl });
      refreshUser({ avatarUrl: data.user.avatarUrl });
      showToast('Profile picture updated.', 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Could not save your photo. Try a smaller image.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      const data = await api.delete('/api/user/avatar');
      refreshUser({ avatarUrl: data.user.avatarUrl });
      showToast('Profile picture removed.', 'success');
      onClose();
    } catch {
      showToast('Could not remove your photo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-sm surface-card rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-extrabold text-white">Profile Picture</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
            <X className="w-4 h-4 text-slate-300" />
          </button>
        </div>

        {!imageSrc ? (
          <div className="flex flex-col items-center py-10 space-y-4">
            <div className="w-28 h-28 rounded-full overflow-hidden bg-gradient-to-tr from-player-accent to-player-accent-pink p-0.5">
              <div className="w-full h-full rounded-full overflow-hidden bg-[color:var(--color-surface-1)] flex items-center justify-center text-white text-2xl font-black">
                {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" /> : user?.name.slice(0, 2).toUpperCase()}
              </div>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white text-xs font-bold px-5 py-2.5 rounded-xl"
            >
              <Upload className="w-4 h-4" />
              <span>Choose Photo</span>
            </button>
            {user?.avatarUrl && (
              <button onClick={handleRemove} disabled={saving} className="flex items-center space-x-1.5 text-red-400 text-xs font-bold">
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove current photo</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className="mx-auto rounded-full overflow-hidden relative touch-none cursor-move bg-black/40"
              style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            >
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                className="absolute top-1/2 left-1/2 select-none"
                style={{
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  width: naturalSize.w > naturalSize.h ? 'auto' : VIEWPORT_SIZE,
                  height: naturalSize.w > naturalSize.h ? VIEWPORT_SIZE : 'auto',
                  minWidth: VIEWPORT_SIZE,
                  minHeight: VIEWPORT_SIZE,
                  objectFit: 'cover',
                }}
              />
            </div>

            <div className="flex items-center space-x-3 px-2">
              <ZoomIn className="w-4 h-4 text-player-muted shrink-0" />
              <input
                type="range" min={1} max={3} step={0.05} value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-player-accent-pink"
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => setImageSrc(null)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold"
              >
                Choose Different
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] text-white text-xs font-bold disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Photo'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
