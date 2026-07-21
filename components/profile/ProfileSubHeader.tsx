import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ProfileSubHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-5">
      <Link href="/profile" className="inline-flex items-center text-xs font-bold text-player-muted hover:text-slate-200 transition mb-3">
        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Profile
      </Link>
      <h1 className="text-xl font-serif font-bold text-white">{title}</h1>
      {subtitle && <p className="text-xs text-player-muted mt-1">{subtitle}</p>}
    </div>
  );
}
