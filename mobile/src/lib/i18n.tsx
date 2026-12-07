import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { I18nManager } from 'react-native';

import { prefs } from './prefs';
import { strings } from './strings';
import type { Lang } from './text';

// Direction is applied by our own components, so switching language needs no restart.
// Stop React Native from mirroring a second time on Arabic-language phones.
I18nManager.allowRTL(false);

function useValue() {
  const [lang, setLang] = useState<Lang>('so');
  useEffect(() => {
    prefs.get('lang').then((v) => {
      if (v === 'ar' || v === 'en' || v === 'so') setLang(v);
    });
  }, []);
  const rtl = lang === 'ar';
  return {
    lang,
    rtl,
    t: strings[lang],
    row: rtl ? ('row-reverse' as const) : ('row' as const),
    setLang: (next: Lang) => {
      setLang(next);
      prefs.set('lang', next);
    },
  };
}

const Context = createContext<ReturnType<typeof useValue> | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  return <Context value={useValue()}>{children}</Context>;
}

export function useI18n() {
  const value = use(Context);
  if (!value) throw new Error('I18nProvider is missing');
  return value;
}
