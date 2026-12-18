import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toBengaliDigits, translateDurationToBn, translateDynamicText } from './translations';

export type AppLanguage = 'en' | 'bn';

const STORAGE_KEY = 'pragatii_language';

export interface LanguageContextValue {
  lang: AppLanguage;
  isBn: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  /** Inline bilingual translator: always pass (english, bangla) */
  t: (en: string, bn: string) => string;
  /** Dictionary translator for dynamic DB/curriculum/toast/error strings */
  td: (text?: string | null) => string;
  /** Format numbers using Bengali numerals when Bangla is selected */
  fmtNum: (val: number | string) => string;
  /** Format durations like '2 days' -> '২ দিন' */
  fmtDuration: (text?: string | null) => string;
  /** Locale-aware date formatting */
  fmtDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  // English is always selected by default
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(readInitialLanguage);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'bn' : 'en';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.classList.toggle('lang-bn', lang === 'bn');
    document.body.classList.toggle('lang-bn', lang === 'bn');
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    const isBn = lang === 'bn';
    return {
      lang,
      isBn,
      setLang,
      toggleLang,
      t: (en: string, bn: string) => (isBn ? bn : en),
      td: (text?: string | null) => {
        if (!text) return '';
        return isBn ? translateDynamicText(text) : text;
      },
      fmtNum: (val: number | string) => (isBn ? toBengaliDigits(val) : String(val)),
      fmtDuration: (text?: string | null) => {
        if (!text) return '';
        return isBn ? translateDurationToBn(text) : text;
      },
      fmtDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => {
        try {
          const d = typeof date === 'string' ? new Date(date) : date;
          const formatted = d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', options);
          return formatted;
        } catch {
          return String(date);
        }
      },
    };
  }, [lang, setLang, toggleLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      isBn: false,
      setLang: () => {},
      toggleLang: () => {},
      t: (en: string) => en,
      td: (text?: string | null) => text ?? '',
      fmtNum: (val: number | string) => String(val),
      fmtDuration: (text?: string | null) => text ?? '',
      fmtDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => {
        try {
          const d = typeof date === 'string' ? new Date(date) : date;
          return d.toLocaleDateString('en-US', options);
        } catch {
          return String(date);
        }
      },
    };
  }
  return ctx;
}
