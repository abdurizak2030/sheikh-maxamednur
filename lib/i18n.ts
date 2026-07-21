'use client';

import { useAuth } from '@/contexts/AuthContext';

export type Lang = 'so' | 'en' | 'ar';

const DICT: Record<string, Record<Lang, string>> = {
  home: { so: 'Home', en: 'Home', ar: 'الرئيسية' },
  playlists: { so: 'Playlists', en: 'Playlists', ar: 'قوائم التشغيل' },
  gallery: { so: 'Gallery', en: 'Gallery', ar: 'معرض الصور' },
  downloads: { so: 'Downloads', en: 'Downloads', ar: 'التنزيلات' },
  profile: { so: 'Profile', en: 'Profile', ar: 'الملف الشخصي' },
  signOut: { so: 'Sign Out', en: 'Sign Out', ar: 'تسجيل الخروج' },
  search: { so: 'Search sciences, books, lessons...', en: 'Search sciences, books, lessons...', ar: 'ابحث عن العلوم والكتب والدروس...' },
  welcome: { so: 'soodhawoow,', en: 'welcome,', ar: ' أهلا' },
};

export function useI18n() {
  const { user } = useAuth();
  const lang: Lang = (user?.language as Lang) || 'so';

  const t = (key: keyof typeof DICT): string => DICT[key]?.[lang] || key;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return { t, lang, dir };
}
