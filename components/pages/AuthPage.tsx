'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Mail, Lock, User as UserIcon, Phone } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { friendlyFirebaseError } from '@/lib/firebaseErrors';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ToastProvider';
import Logo from '@/components/Logo';

type Mode = 'login' | 'register' | 'forgot';

export default function AuthPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '/';
  const [mode, setMode] = useState<Mode>('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Already signed in? Don't show the login screen — this can happen if a
  // guest bookmarked /login or navigated back to it after signing in.
  useEffect(() => {
    if (user) router.replace(from);
  }, [user, from, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
        showToast('Signed in successfully.', 'success');
        router.replace(from);
      } else if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
        await updateFirebaseProfile(credential.user, { displayName: form.name.trim() });

        // Firebase Auth only stores the credential — the app's profile
        // fields (role, favorites, stats, ...) live in this Firestore doc,
        // keyed by the same uid.
        await setDoc(doc(db, 'users', credential.user.uid), {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          role: 'user',
          isActive: true,
          avatarUrl: '',
          favorites: [],
          downloads: [],
          createdAt: new Date().toISOString(),
          notifyNewLessons: true,
          language: 'so',
          stats: { totalListeningTime: 0, playedItems: {}, completedBooks: [] },
        });

        showToast('Account created successfully.', 'success');
        router.replace(from);
      } else {
        await sendPasswordResetEmail(auth, form.email.trim());
        showToast(`If an account exists for ${form.email.trim()}, a reset email has been sent.`, 'success');
        setMode('login');
      }
    } catch (err: any) {
      setError(friendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-surface-0)' }}>
      {/* Branding panel — desktop only */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12 bg-gradient-to-br from-[#1a1030] via-[#241338] to-[#0a0916]">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #8b5cf6 0%, transparent 40%), radial-gradient(circle at 80% 80%, #ec4899 0%, transparent 40%)' }} />
        <div className="relative text-center max-w-md">
          <Logo size="lg" className="mx-auto mb-6 shadow-2xl" />
          <h1 className="text-3xl font-serif font-bold text-white mb-3">Sh. Maxamednur</h1>
          <p className="text-sm text-player-muted leading-relaxed">
            Islamic sciences, books, and lessons from Sh. Maxamednur Ibrahim — stream, learn, and grow at your own pace.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden text-center mb-8">
            <Logo size="md" className="mx-auto mb-3" />
            <h1 className="text-xl font-serif font-bold text-white">Sh. Maxamednur</h1>
          </div>

          <h2 className="text-lg font-extrabold text-white mb-1">
            {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Reset your password'}
          </h2>
          <p className="text-xs text-player-muted mb-6">
            {mode === 'login' && 'Sign in to continue listening and learning.'}
            {mode === 'register' && 'Join to save favorites, track progress, and download lessons.'}
            {mode === 'forgot' && "We'll send a password reset link to your email."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-player-muted" />
                <input
                  type="text" required placeholder="Full name" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
                />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-player-muted" />
              <input
                type="email" required placeholder="Email address" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
              />
            </div>
            {mode === 'register' && (
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-player-muted" />
                <input
                  type="tel" placeholder="Phone number (optional)" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
                />
              </div>
            )}
            {mode !== 'forgot' && (
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-player-muted" />
                <input
                  type="password" required placeholder="Password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-player-muted focus:outline-none focus:border-player-accent transition"
                />
              </div>
            )}

            {mode === 'login' && (
              <div className="text-right">
                <button type="button" onClick={() => setMode('forgot')} className="text-[11px] text-player-muted hover:text-slate-300 font-semibold">
                  Forgot password?
                </button>
              </div>
            )}

            {error && (
              <div className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#6366f1] via-[#8b5cf6] to-[#ec4899] text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider transition hover:opacity-95 disabled:opacity-60 flex items-center justify-center space-x-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <span>{mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}</span>
              )}
            </button>
          </form>

          <div className="text-center mt-5 text-xs text-player-muted font-semibold">
            {mode === 'login' ? (
              <>Don&apos;t have an account? <button onClick={() => { setMode('register'); setError(''); }} className="text-player-accent font-black hover:underline">Sign Up</button></>
            ) : mode === 'register' ? (
              <>Already have an account? <button onClick={() => { setMode('login'); setError(''); }} className="text-player-accent font-black hover:underline">Login</button></>
            ) : (
              <button onClick={() => { setMode('login'); setError(''); }} className="text-player-accent font-black hover:underline">← Back to Login</button>
            )}
          </div>

          <div className="relative flex items-center my-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="px-3 text-[10px] text-player-muted font-bold uppercase tracking-widest">or</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <button
            onClick={() => router.replace(from === '/login' ? '/' : from)}
            className="w-full text-center text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 py-3 rounded-xl transition"
          >
            Continue browsing as Guest
          </button>
          <p className="text-center text-[10px] text-player-muted mt-2.5 leading-relaxed">
            Guests can browse and listen freely. Sign in to save favorites, download for offline,
            and track your progress.
          </p>
        </div>
      </div>
    </div>
  );
}
