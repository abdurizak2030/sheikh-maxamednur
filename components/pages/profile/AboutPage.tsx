'use client';

import React from 'react';
import Image from 'next/image';
import { BookOpen, Heart, Mail, Shield, Sparkles } from 'lucide-react';
import ProfileSubHeader from '@/components/profile/ProfileSubHeader';

const APP_VERSION = '2.1.0';

export default function AboutPage() {
  return (
    <div className="max-w-2xl">
      <ProfileSubHeader title="About" />

      <div className="rounded-3xl surface-card p-6 sm:p-8 text-center mb-6 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-player-accent/20 blur-3xl" />
        <div className="relative">
          <Image
            src="/sheikh.png"
            alt="Sh. Maxamednur Ibrahim"
            width={112}
            height={112}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover mx-auto mb-4 shadow-lg ring-2 ring-white/10"
          />
          <h2 className="text-lg font-serif font-bold text-white">Sh. Maxamednur</h2>
          <p className="text-xs text-player-muted mt-2 leading-relaxed">
            An Islamic audio streaming and learning platform dedicated to the works of
            Sheikh Maxamednur Ibrahim — Funuun, Kutub, and Casharro in one place.
          </p>
          <p className="text-[10px] text-player-muted mt-4 font-mono">Version {APP_VERSION}</p>
        </div>
      </div>

      <div className="space-y-3">
        <InfoRow icon={Sparkles} title="Our Mission" body="To make authentic Islamic knowledge — sciences, books, and lessons — freely accessible, well organized, and easy to learn from, anywhere." />
        <InfoRow icon={BookOpen} title="What's Inside" body="Browse Funuun (Islamic sciences), explore their Kutub (books), and listen to Casharro (lessons) — with offline downloads and progress tracking." />
        <InfoRow icon={Shield} title="Privacy & Security" body="Your account is protected with industry-standard password hashing and secure authentication. We never share your data with third parties." />
        <InfoRow icon={Heart} title="Developed With Care" body="Built and maintained by a small team committed to Islamic education technology." />
        <InfoRow icon={Mail} title="Get In Touch" body="Have a question, correction, or suggestion? Use Contact Admin from your profile to reach the team directly." />
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, title, body }: { icon: any; title: string; body: string }) {
  return (
    <div className="surface-card rounded-2xl p-4 flex items-start space-x-3">
      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-player-accent" />
      </div>
      <div>
        <p className="text-xs font-bold text-white">{title}</p>
        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}
