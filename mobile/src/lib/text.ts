/** Pure helpers (no React Native imports) so they can be tested with node. */
export type Lang = 'ar' | 'so' | 'en';

export type Titled = {
  title?: string | null;
  name?: string | null;
  title_ar?: string | null;
  name_ar?: string | null;
  title_so?: string | null;
  name_so?: string | null;
};

/** The title in the interface language, falling back to the default title. */
export function pickTitle(item: Titled, lang: Lang): string {
  const base = item.title ?? item.name ?? '';
  const ar = item.title_ar ?? item.name_ar;
  const so = item.title_so ?? item.name_so;
  const chosen = lang === 'ar' ? ar : lang === 'so' ? so : null;
  return chosen?.trim() ? chosen : base;
}

export const isArabic = (text: string) => /[؀-ۿ]/.test(text);

/** Folds case, harakat, tatweel and common Arabic letter variants for matching. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matches(item: Titled, query: string): boolean {
  const q = normalize(query);
  if (!q) return false;
  return [item.title, item.name, item.title_ar, item.name_ar, item.title_so, item.name_so].some(
    (v) => !!v && normalize(v).includes(q),
  );
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export const newestFirst = <T extends { published_at?: string | null }>(items: T[]) =>
  [...items].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''));
