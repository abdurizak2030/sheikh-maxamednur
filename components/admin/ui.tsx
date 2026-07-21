'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`surface-card rounded-2xl p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold text-player-muted uppercase tracking-wide mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-player-muted mt-1">{hint}</span>}
    </label>
  );
}

const inputBase =
  'w-full rounded-xl bg-[var(--color-surface-1)] border border-white/10 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition';

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputBase} ${props.className || ''}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputBase} resize-none ${props.className || ''}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputBase} ${props.className || ''}`}>
      {props.children}
    </select>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'accent-gradient text-white hover:opacity-90',
  secondary: 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10',
  danger: 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20',
  ghost: 'text-player-muted hover:text-slate-100 hover:bg-white/5',
};

export function Button({
  variant = 'primary',
  loading = false,
  className = '',
  children,
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ tone = 'default', children }: { tone?: 'default' | 'emerald' | 'gold' | 'danger'; children: React.ReactNode }) {
  const tones: Record<string, string> = {
    default: 'bg-white/10 text-slate-300',
    emerald: 'bg-emerald-500/15 text-emerald-400',
    gold: 'bg-amber-500/15 text-amber-400',
    danger: 'bg-red-500/15 text-red-400',
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${tones[tone]}`}>{children}</span>;
}

export function ConfirmButton({
  onConfirm,
  children,
  className = '',
  confirmLabel = 'Sure?',
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  className?: string;
  confirmLabel?: string;
}) {
  const [confirming, setConfirming] = React.useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          onClick={() => {
            setConfirming(false);
            onConfirm();
          }}
          className="text-[11px] font-bold text-red-400 hover:text-red-300 px-2 py-1 rounded-lg bg-red-500/10"
        >
          {confirmLabel}
        </button>
        <button
          onClick={() => setConfirming(false)}
          className="text-[11px] font-bold text-player-muted hover:text-slate-200 px-2 py-1"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button onClick={() => setConfirming(true)} className={className}>
      {children}
    </button>
  );
}
