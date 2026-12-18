import { useEffect, useRef, useState } from 'react';
import { LANGUAGES, TOPICS, topicColor } from '../constants';
import type { Language, TopicFilter } from '../types';
import { useLanguage } from '../../../lib/i18n';
import { LanguageToggle } from '../../../components/LanguageToggle';
import { Icon } from './Icons';
import { cn } from '../lib/utils';

export type WorkspacePanelId = 'none' | 'topics' | 'guidelines' | 'starters' | 'preferences' | 'tips';

interface Props {
  topic: TopicFilter;
  onTopic: (t: TopicFilter) => void;
  language: Language;
  onLanguage: (l: Language) => void;
  onMenu: () => void;
  menuClass: string;
  onNewChat: () => void;
  onOpenPanel: (panel: WorkspacePanelId) => void;
  onCopySummary: () => Promise<boolean> | boolean;
  onClose?: () => void;
  artifactCount?: number;
  onToggleLatestArtifact?: () => void;
  theme?: 'light' | 'dark';
}

const TOPIC_DESC_BN: Record<string, string> = {
  'All topics': 'সকল CSE বিষয়ের সমন্বিত গাইডলাইন',
  DSA: 'অ্যারে, ট্রি, গ্রাফ, অ্যালগরিদম',
  OS: 'প্রসেস, মেমোরি, ডেডলক',
  DBMS: 'SQL, নরমালাইজেশন, ট্রানজ্যাকশন',
  Networks: 'TCP/IP, রাউটিং, OSI মডেল',
  OOP: 'ক্লাস, ইনহেরিট্যান্স, ডিজাইন',
  'AI/ML': 'মডেল, ডেটা, লার্নিং',
  'Web Dev': 'ফ্রন্টএন্ড, ব্যাকএন্ড, API',
  Career: 'ইন্টার্নশিপ, সিভি, ইন্টারভিউ',
};

const TOPIC_LABEL_BN: Record<string, string> = {
  'All topics': 'সব বিষয়',
  Career: 'ক্যারিয়ার',
};

const REPLY_LANG_BN: Record<Language, string> = {
  'Bangla + English': 'বাংলা + ইংরেজি',
  English: 'ইংরেজি',
  Bangla: 'বাংলা',
};

const ALL_TOPICS_OPTIONS: { id: TopicFilter; desc: string }[] = [
  { id: 'All topics', desc: 'Balanced guidance across all CSE subjects' },
  ...TOPICS.map((t) => ({ id: t.id as TopicFilter, desc: t.desc })),
];

export function WorkspaceHeader({
  topic,
  onTopic,
  language,
  onLanguage,
  onMenu,
  menuClass,
  onNewChat,
  onOpenPanel,
  onCopySummary,
  onClose,
  artifactCount = 0,
  onToggleLatestArtifact,
  theme = 'light',
}: Props) {
  const { t, isBn, fmtNum } = useLanguage();
  const [topicOpen, setTopicOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const topicRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (topicRef.current && !topicRef.current.contains(e.target as Node)) setTopicOpen(false);
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleCopy = async () => {
    const ok = await onCopySummary();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const displayTopicLabel = (id: TopicFilter) => (isBn ? TOPIC_LABEL_BN[id] ?? id : id);

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-1.5 sm:gap-2 border-b border-[#ECEAF3] dark:border-[#26273E] bg-white/95 dark:bg-[#151627]/95 px-2.5 sm:px-5 backdrop-blur-xs">
      {/* Left: Mobile/Collapsed Sidebar Trigger + Track/Topic Selector */}
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onMenu}
          className={cn(
            'flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg border border-[#E3E1EE] dark:border-[#2B2C46] bg-white dark:bg-[#1B1C31] text-[#52526E] dark:text-[#C5C4DC] hover:border-[#6E5CF6] hover:text-[#6E5CF6] transition cursor-pointer',
            menuClass,
          )}
          aria-label={t('Open menu', 'মেনু খুলুন')}
        >
          <Icon name="menu" className="h-4.5 w-4.5" />
        </button>

        {/* Track / Model Selector Dropdown */}
        <div ref={topicRef} className="relative min-w-0">
          <button
            type="button"
            onClick={() => setTopicOpen((v) => !v)}
            className="flex max-w-full items-center gap-1.5 sm:gap-2 rounded-lg px-1.5 sm:px-2 py-1.5 text-left text-[13px] sm:text-[14.5px] font-semibold text-[#18182E] dark:text-white hover:bg-[#F5F4FA] dark:hover:bg-[#1E1F34] transition cursor-pointer"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: topic === 'All topics' ? '#6E5CF6' : topicColor(topic) }}
            />
            <span className="truncate">
              {topic === 'All topics'
                ? t('Pragati Core', 'প্রগতি কোর')
                : `${t('Pragati', 'প্রগতি')} · ${displayTopicLabel(topic)}`}
            </span>
            <Icon name="chevronDown" className="h-3.5 w-3.5 shrink-0 text-[#7A7898]" />
          </button>

          {topicOpen && (
            <div className="absolute left-0 top-10.5 z-50 w-68 max-w-[calc(100vw-24px)] rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] p-1.5 shadow-xl">
              <div className="px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#8C8AA8]">
                {t('Active Study Track', 'সক্রিয় স্টাডি ট্র্যাক')}
              </div>
              <div className="max-h-72 overflow-y-auto [scrollbar-width:thin]">
                {ALL_TOPICS_OPTIONS.map((opt) => {
                  const selected = topic === opt.id;
                  const dotColor = opt.id === 'All topics' ? '#6E5CF6' : topicColor(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onTopic(opt.id);
                        setTopicOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition cursor-pointer',
                        selected
                          ? 'bg-[#F3F1FF] dark:bg-[#252445] text-[#6E5CF6] dark:text-[#A78BFA]'
                          : 'hover:bg-[#F7F6FC] dark:hover:bg-[#22233A] text-[#18182E] dark:text-[#E5E4F3]',
                      )}
                    >
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                          <span className="truncate">{displayTopicLabel(opt.id)}</span>
                          {selected && <Icon name="check" className="h-3.5 w-3.5 shrink-0" />}
                        </div>
                        <p className="truncate text-[11px] text-[#7A789A] dark:text-[#9A98BD]">
                          {isBn ? TOPIC_DESC_BN[opt.id] ?? opt.desc : opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Utility Actions */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {artifactCount > 0 && onToggleLatestArtifact && (
          <button
            type="button"
            onClick={onToggleLatestArtifact}
            className="flex h-8.5 items-center gap-1 sm:gap-1.5 rounded-lg border border-[#FDBA74] dark:border-[#9A3412]/70 bg-[#FFF7ED] dark:bg-[#F97316]/15 px-2 sm:px-2.5 text-[11.5px] sm:text-[12px] font-semibold text-[#EA580C] dark:text-[#FB923C] hover:bg-[#FFEDD5] dark:hover:bg-[#F97316]/25 transition cursor-pointer"
            title={t('Open interactive visual / code panel', 'ভিজ্যুয়াল / কোড প্যানেল খুলুন')}
          >
            <Icon name="panel" className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{t('Explainer', 'এক্সপ্লেইনার')}</span>
            <span>({fmtNum(artifactCount)})</span>
          </button>
        )}

        {/* Site Language Toggle (EN / বাংলা) */}
        <LanguageToggle theme={theme} compact className="[&>button]:!h-8.5 [&>button]:!rounded-lg" />

        {/* Options Menu (...) */}
        <div ref={moreRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label={t('Workspace options', 'ওয়ার্কস্পেস অপশন')}
            title={t('Workspace options', 'ওয়ার্কস্পেস অপশন')}
            className="flex h-8.5 w-8.5 items-center justify-center rounded-lg text-[#646482] dark:text-[#A4A2C4] hover:bg-[#F4F3FA] dark:hover:bg-[#1F2036] hover:text-[#18182E] dark:hover:text-white transition cursor-pointer"
          >
            <Icon name="dots" className="h-4.5 w-4.5" />
          </button>

          {moreOpen && (
            <div className="absolute right-0 top-10 z-50 w-56 max-w-[calc(100vw-24px)] rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] p-1.5 shadow-xl text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="plus" className="h-4 w-4 text-[#6E5CF6]" />
                <span>{t('New conversation', 'নতুন আলোচনা')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenPanel('topics');
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="globe" className="h-4 w-4 text-[#F97316]" />
                <span>{t('Topics Explorer', 'বিষয়সমূহ দেখুন')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenPanel('guidelines');
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="bookOpen" className="h-4 w-4 text-[#10B981]" />
                <span>{t('Verified Guidelines', 'যাচাইকৃত গাইডলাইন')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenPanel('preferences');
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="settings" className="h-4 w-4 text-[#7A7898]" />
                <span>{t('Preferences', 'পছন্দসমূহ')}</span>
              </button>

              <div className="my-1 h-px bg-[#ECEAF3] dark:bg-[#2A2B45]" />
              <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#8C8AA8]">
                {t('AI Reply Language', 'AI উত্তরের ভাষা')}
              </div>
              {LANGUAGES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    onLanguage(l);
                    setMoreOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] cursor-pointer',
                    language === l
                      ? 'bg-[#F3F1FF] dark:bg-[#252445] font-semibold text-[#6E5CF6] dark:text-[#A78BFA]'
                      : 'text-[#52526E] dark:text-[#B4B3CE] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E]',
                  )}
                >
                  <span>{isBn ? REPLY_LANG_BN[l] : l}</span>
                  {language === l && <Icon name="check" className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Copy / Share Summary Icon Button */}
        <button
          type="button"
          onClick={() => void handleCopy()}
          title={copied ? t('Copied to clipboard!', 'ক্লিপবোর্ডে কপি হয়েছে!') : t('Copy conversation or study link', 'কথোপকথন বা লিংক কপি করুন')}
          aria-label={t('Copy summary', 'সারাংশ কপি করুন')}
          className={cn(
            'flex h-8.5 w-8.5 items-center justify-center rounded-lg border transition cursor-pointer',
            copied
              ? 'border-[#10B981] bg-[#ECFDF5] dark:bg-[#064E3B]/30 text-[#10B981]'
              : 'border-[#E3E1EE] dark:border-[#2B2C46] bg-white dark:bg-[#1B1C31] text-[#3B3B54] dark:text-[#D5D4E8] hover:border-[#6E5CF6] hover:text-[#6E5CF6]',
          )}
        >
          <Icon name={copied ? 'check' : 'link'} className="h-4 w-4" />
        </button>

        {/* Exit / Back Button */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Back to Pragatii', 'প্রগতিতে ফিরে যান')}
            title={t('Back to Pragatii', 'প্রগতিতে ফিরে যান')}
            className="flex h-8.5 items-center gap-1 sm:gap-1.5 rounded-lg border border-[#E3E1EE] dark:border-[#2B2C46] bg-white dark:bg-[#1B1C31] px-2 sm:px-3 text-[12px] sm:text-[12.5px] font-semibold text-[#18182E] dark:text-white hover:border-[#6E5CF6] hover:text-[#6E5CF6] dark:hover:text-[#A78BFA] transition cursor-pointer whitespace-nowrap"
          >
            <Icon name="arrowLeft" className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden min-[380px]:inline">{t('Back', 'ফিরুন')}</span>
          </button>
        )}
      </div>
    </header>
  );
}
