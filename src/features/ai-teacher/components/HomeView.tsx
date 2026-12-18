import { useEffect, useRef, useState } from 'react';
import { LANGUAGES, type ComposerModeId } from '../constants';
import type { Attachment, Language, TopicFilter } from '../types';
import { useLanguage } from '../../../lib/i18n';
import { BotAvatar } from './BotAvatar';
import { Composer } from './Composer';
import { WorkspaceHeader, type WorkspacePanelId } from './WorkspaceHeader';
import { Icon } from './Icons';
import { cn } from '../lib/utils';

const REPLY_LANG_BN: Record<Language, string> = {
  'Bangla + English': 'বাংলা + ইংরেজি',
  English: 'ইংরেজি',
  Bangla: 'বাংলা',
};

interface Props {
  userName: string;
  topic: TopicFilter;
  onTopic: (t: TopicFilter) => void;
  language: Language;
  onLanguage: (l: Language) => void;
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  attachments: Attachment[];
  onAttach: (f: FileList) => void;
  onRemoveAttachment: (n: string) => void;
  focusTick: number;
  activeMode: ComposerModeId | null;
  onToggleMode: (id: ComposerModeId) => void;
  onRequestHint?: () => void;
  onNewChat: () => void;
  onOpenPanel: (panel: WorkspacePanelId) => void;
  onCopySummary: () => Promise<boolean> | boolean;
  onMenu: () => void;
  menuClass: string;
  onClose?: () => void;
  skillId?: string;
  theme?: 'light' | 'dark';
}

export function HomeView(p: Props) {
  const { t, isBn } = useLanguage();
  const displayName = p.userName ? p.userName.trim() : t('Student', 'শিক্ষার্থী');
  const [langPopover, setLangPopover] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangPopover(false);
      }
    };
    if (langPopover) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
  }, [langPopover]);

  const replyLangDisplay = isBn ? REPLY_LANG_BN[p.language] : p.language;

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white dark:bg-[#151627]">
      {/* Shared Inset Top Header */}
      <WorkspaceHeader
        topic={p.topic}
        onTopic={p.onTopic}
        language={p.language}
        onLanguage={p.onLanguage}
        onMenu={p.onMenu}
        menuClass={p.menuClass}
        onNewChat={p.onNewChat}
        onOpenPanel={p.onOpenPanel}
        onCopySummary={p.onCopySummary}
        onClose={p.onClose}
        theme={p.theme}
      />

      {/* Centered Welcome Canvas */}
      <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-3.5 sm:px-6 [scrollbar-width:thin]">
        <div className="mx-auto my-auto flex w-full max-w-[700px] flex-col items-center py-6 sm:py-10">
          {/* Subtle Context Link */}
          <button
            type="button"
            onClick={() => p.onOpenPanel('topics')}
            className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#E6E4F0] dark:border-[#2B2C45] bg-[#FAFAFC] dark:bg-[#1B1C30] px-3 sm:px-3.5 py-1.5 text-[11.5px] sm:text-[12px] font-medium text-[#52526E] dark:text-[#C5C4DC] transition hover:border-[#6E5CF6]/50 cursor-pointer"
          >
            <Icon name="sparkles" className="h-3.5 w-3.5 shrink-0 text-[#F97316]" />
            <span className="truncate">
              <span className="font-semibold text-[#EA580C] dark:text-[#FB923C]">
                {p.skillId ? t('Skill Roadmap Context', 'স্কিল রোডম্যাপ কনটেক্সট') : t('DIU CSE Workspace', 'DIU CSE ওয়ার্কস্পেস')}
              </span>{' '}
              · {t('Verified study guidance', 'যাচাইকৃত স্টাডি গাইডলাইন')}
            </span>
          </button>

          {/* Centered Brand Mark */}
          <div className="mt-5 sm:mt-6">
            <BotAvatar size={64} />
          </div>

          {/* Crisp Display Headline */}
          <h1 className="mt-4 px-1 text-center text-[21px] sm:text-[31px] font-bold tracking-tight text-[#18182E] dark:text-white leading-snug">
            {t("Let's start a smart study session", 'চলুন স্মার্টভাবে পড়াশোনা শুরু করি')}
          </h1>
          <p className="mt-1.5 max-w-[520px] px-2 text-center text-[12.5px] sm:text-[13.5px] text-[#7A789A] dark:text-[#9A98BD]">
            {t(
              `Hi ${displayName} — ask anything about DSA, OS, DBMS, Code, or Career in ${replyLangDisplay}.`,
              `হ্যালো ${displayName} — DSA, OS, DBMS, কোড বা ক্যারিয়ার নিয়ে যেকোনো প্রশ্ন করুন (${replyLangDisplay})।`
            )}
          </p>

          {/* Unified Composer with Connected Track Strip */}
          <div className="mt-6 w-full">
            <Composer
              value={p.input}
              onChange={p.setInput}
              onSend={p.onSend}
              onStop={p.onStop}
              streaming={p.streaming}
              attachments={p.attachments}
              onAttach={p.onAttach}
              onRemoveAttachment={p.onRemoveAttachment}
              focusTick={p.focusTick}
              activeMode={p.activeMode}
              onToggleMode={p.onToggleMode}
              onRequestHint={p.onRequestHint}
              topic={p.topic}
              language={p.language}
              onLanguage={p.onLanguage}
              onOpenPanel={p.onOpenPanel}
              showTrackStrip
              hideGroundingNote
            />
          </div>
        </div>

        {/* Bottom Grounding Disclaimer */}
        <div className="flex shrink-0 items-center justify-center pb-3.5 pt-2 text-center">
          <p className="text-[11px] text-[#8C8AA8] dark:text-[#74739A]">
            {t(
              'Pragati AI Teacher is grounded in verified guidelines · Zero hallucinated links.',
              'প্রগতি AI টিচার যাচাইকৃত গাইডলাইনের ওপর ভিত্তি করে উত্তর দেয় · কোনো ভুয়া লিংক নেই।'
            )}{' '}
            <button
              type="button"
              onClick={() => p.onOpenPanel('guidelines')}
              className="font-semibold underline decoration-[#C5C3DC] underline-offset-2 hover:text-[#6E5CF6] dark:hover:text-[#A78BFA] cursor-pointer"
            >
              {t('View Guidelines', 'গাইডলাইন দেখুন')}
            </button>
          </p>
        </div>
      </div>

      {/* Desktop Floating Bottom-Right Language & Help Circular Controls */}
      <div className="pointer-events-none absolute bottom-4 right-5 hidden sm:flex items-center gap-2 z-20">
        <div ref={langRef} className="pointer-events-auto relative">
          <button
            type="button"
            onClick={() => setLangPopover((v) => !v)}
            title={t(`Response Language: ${replyLangDisplay}`, `উত্তরের ভাষা: ${replyLangDisplay}`)}
            aria-label={t('Select response language', 'উত্তরের ভাষা নির্বাচন করুন')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1B1C31] text-[#3B3B54] dark:text-[#D5D4E8] shadow-sm hover:border-[#6E5CF6] hover:text-[#6E5CF6] transition cursor-pointer"
          >
            <Icon name="languages" className="h-4 w-4" />
          </button>

          {langPopover && (
            <div className="absolute bottom-11 right-0 w-44 rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] p-1.5 shadow-xl text-[12px]">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8C8AA8]">
                {t('Reply Language', 'উত্তরের ভাষা')}
              </div>
              {LANGUAGES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    p.onLanguage(l);
                    setLangPopover(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-medium cursor-pointer',
                    p.language === l
                      ? 'bg-[#F3F1FF] dark:bg-[#252445] text-[#6E5CF6] dark:text-[#A78BFA] font-semibold'
                      : 'text-[#3B3B54] dark:text-[#C5C4DC] hover:bg-[#F5F4FA] dark:hover:bg-[#23243E]',
                  )}
                >
                  <span>{isBn ? REPLY_LANG_BN[l] : l}</span>
                  {p.language === l && <Icon name="check" className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => p.onOpenPanel('tips')}
          title={t('Study Tips & Shortcuts', 'স্টাডি টিপস ও শর্টকাট')}
          aria-label={t('Study Tips and Shortcuts', 'স্টাডি টিপস ও শর্টকাট')}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1B1C31] text-[#3B3B54] dark:text-[#D5D4E8] shadow-sm hover:border-[#F97316] hover:text-[#F97316] transition cursor-pointer"
        >
          <Icon name="helpCircle" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
