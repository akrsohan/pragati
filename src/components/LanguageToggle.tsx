import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { AppLanguage, useLanguage } from '../lib/i18n';

interface LanguageToggleProps {
  /** 'dark' forces dark surface styling (e.g. on Login/Signup page) */
  variant?: 'auto' | 'dark';
  theme?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

const OPTIONS: { code: AppLanguage; label: string; native: string; short: string }[] = [
  { code: 'en', label: 'English', native: 'English', short: 'EN' },
  { code: 'bn', label: 'Bangla', native: 'বাংলা', short: 'বাং' },
];

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = 'auto',
  theme = 'light',
  compact = false,
  className = '',
}) => {
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const isDark = variant === 'dark' || theme === 'dark';
  const activeOption = OPTIONS.find((o) => o.code === lang) || OPTIONS[0];

  return (
    <div className={`relative shrink-0 ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('Select language', 'ভাষা নির্বাচন করুন')}
        title={t('Change language', 'ভাষা পরিবর্তন করুন')}
        id="navbar-language-toggle-btn"
        className={`flex items-center justify-center gap-1 sm:gap-1.5 h-9 sm:h-11 rounded-xl sm:rounded-2xl border transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-[#6c5ce7] ${
          compact ? 'px-2 sm:px-2.5' : 'px-2 sm:px-3'
        } ${
          isDark
            ? 'bg-[#0e101a]/90 hover:bg-white/10 border-white/15 text-white'
            : 'bg-slate-100 hover:bg-slate-200/80 border-slate-200 text-slate-800'
        }`}
      >
        <Globe className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#37f0ff]' : 'text-[#6c5ce7]'}`} />
        <span className="text-[11px] sm:text-xs font-extrabold leading-none">
          <span className="sm:hidden">{activeOption.short}</span>
          <span className="hidden sm:inline">{activeOption.native}</span>
        </span>
        <ChevronDown
          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-70 transition-transform duration-200 shrink-0 hidden min-[420px]:block ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('Language options', 'ভাষার অপশন')}
          id="navbar-language-dropdown"
          className={`absolute right-0 mt-2 w-40 rounded-2xl border p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-[#141726] border-white/15 text-white shadow-black/50'
              : 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
          }`}
        >
          {OPTIONS.map((opt) => {
            const selected = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={selected}
                id={`lang-option-${opt.code}`}
                onClick={() => {
                  setLang(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-[#6c5ce7] text-white shadow-sm'
                    : isDark
                      ? 'text-slate-200 hover:bg-white/10'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex flex-col leading-tight">
                  <span>{opt.native}</span>
                  {opt.code === 'bn' && (
                    <span className={`text-[10px] font-medium ${selected ? 'text-white/80' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Bangla
                    </span>
                  )}
                </span>
                {selected && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
