import { useEffect, useRef } from 'react';
import type { Attachment, Language, TopicFilter } from '../types';
import { GROUNDED_TEXT, LANGUAGES, TOPICS, type ComposerModeId } from '../constants';
import type { WorkspacePanelId } from './WorkspaceHeader';
import { Icon } from './Icons';
import { cn } from '../lib/utils';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  attachments: Attachment[];
  onAttach: (files: FileList) => void;
  onRemoveAttachment: (name: string) => void;
  focusTick: number;
  placeholder?: string;
  activeMode: ComposerModeId | null;
  onToggleMode: (id: ComposerModeId) => void;
  onRequestHint?: () => void;
  topic?: TopicFilter;
  language?: Language;
  onLanguage?: (l: Language) => void;
  onOpenPanel?: (panel: WorkspacePanelId) => void;
  showTrackStrip?: boolean;
  hideGroundingNote?: boolean;
}

const MODE_PLACEHOLDER: Record<ComposerModeId, string> = {
  explain: 'Explain Simply mode active — ask anything for a detailed, step-by-step explanation...',
  code: 'Code mode active — ask for code or describe what to implement...',
  deep_think: 'Deep Thinking mode active — ask a complex reasoning, architecture, or debugging question...',
};

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  attachments,
  onAttach,
  onRemoveAttachment,
  focusTick,
  placeholder,
  activeMode,
  onToggleMode,
  onRequestHint,
  topic = 'All topics',
  language = 'Bangla + English',
  onLanguage,
  onOpenPanel,
  showTrackStrip = false,
  hideGroundingNote = false,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [value]);

  useEffect(() => {
    if (focusTick > 0) {
      const el = ref.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }
  }, [focusTick]);

  const canSend = value.trim().length > 0 || attachments.length > 0;

  const cycleLanguage = () => {
    if (!onLanguage) return;
    const idx = LANGUAGES.indexOf(language);
    const next = LANGUAGES[(idx + 1) % LANGUAGES.length];
    onLanguage(next);
  };

  const resolvedPlaceholder =
    placeholder ??
    (activeMode ? MODE_PLACEHOLDER[activeMode] : 'Ask any CSE question — DSA, OS, DBMS...');

  return (
    <div className="w-full">
      {/* Unified Composer Card (with optional connected bottom track strip) */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E0EC] dark:border-[#2C2D47] bg-white dark:bg-[#191A2E] shadow-[0_2px_18px_rgba(24,24,48,0.05)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.28)] transition focus-within:border-[#6E5CF6] focus-within:ring-2 focus-within:ring-[#6E5CF6]/15">
        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-[#F0EEF7] dark:border-[#272844] px-3.5 py-2.5">
            {attachments.map((a) => (
              <span
                key={a.name}
                className="flex items-center gap-1.5 rounded-full border border-[#E0DCF7] dark:border-[#332E58] bg-[#F5F3FF] dark:bg-[#252245] px-2.5 py-1 text-[11px] font-semibold text-[#5B4BDB] dark:text-[#B4A2FF]"
              >
                <Icon name="file" className="h-3.5 w-3.5" />
                <span className="max-w-[160px] truncate">{a.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(a.name)}
                  aria-label={`Remove ${a.name}`}
                  className="ml-0.5 hover:opacity-75 cursor-pointer"
                >
                  <Icon name="close" className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Top Input Textarea */}
        <div className="px-3 sm:px-4 pt-3 sm:pt-3.5 pb-1.5">
          <textarea
            ref={ref}
            rows={showTrackStrip ? 2 : 1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (!streaming && canSend) onSend();
              }
            }}
            placeholder={resolvedPlaceholder}
            className="max-h-36 min-h-[38px] w-full resize-none bg-transparent text-[14px] sm:text-[15px] leading-relaxed text-[#18182E] dark:text-white outline-none border-none placeholder:text-[#9A98B8] dark:placeholder:text-[#74739A]"
          />
        </div>

        {/* Hidden File Picker */}
        <input
          ref={fileRef}
          type="file"
          hidden
          multiple
          accept=".txt,.md,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.h,.html,.css,.json,.sql"
          onChange={(e) => {
            if (e.target.files?.length) onAttach(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Internal Bottom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 pb-2.5 pt-1 sm:px-3.5 sm:pb-3">
          {/* Left: 3 Mutually Exclusive Mode Toggles (None selected by default) */}
          <div className="flex items-center gap-1 sm:gap-1.5" role="group" aria-label="Response mode">
            {/* 1. Explain Simply Mode */}
            <button
              type="button"
              onClick={() => onToggleMode('explain')}
              aria-pressed={activeMode === 'explain'}
              title={
                activeMode === 'explain'
                  ? 'Explain Simply is ON (click to turn off)'
                  : 'Explain Simply — Detailed, step-by-step beginner-friendly explanation'
              }
              className={cn(
                'flex h-8 items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-2.5 text-[11.5px] sm:text-[12px] font-semibold transition cursor-pointer whitespace-nowrap',
                activeMode === 'explain'
                  ? 'border-[#FDBA74] dark:border-[#9A3412]/80 bg-[#FFF7ED] dark:bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C]'
                  : 'border-[#E4E2EE] dark:border-[#2C2D47] bg-[#FAFAFC] dark:bg-[#1E1F34] text-[#52526E] dark:text-[#B4B3CE] hover:border-[#F97316] hover:text-[#EA580C] dark:hover:text-[#FB923C]',
              )}
            >
              <Icon name="sparkles" className="h-3.5 w-3.5 shrink-0" />
              <span>Explain Simply</span>
            </button>

            {/* 2. Code Focus Mode */}
            <button
              type="button"
              onClick={() => onToggleMode('code')}
              aria-pressed={activeMode === 'code'}
              aria-label="Code Mode"
              title={
                activeMode === 'code'
                  ? 'Code Mode is ON (click to turn off)'
                  : 'Code Mode — Focus mainly on complete runnable code with brief explanation'
              }
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer',
                activeMode === 'code'
                  ? 'border-[#6E5CF6] bg-[#F3F1FF] dark:bg-[#6E5CF6]/20 text-[#6E5CF6] dark:text-[#A78BFA]'
                  : 'border-[#E4E2EE] dark:border-[#2C2D47] bg-[#FAFAFC] dark:bg-[#1E1F34] text-[#52526E] dark:text-[#A8A7C4] hover:border-[#6E5CF6] hover:text-[#6E5CF6] dark:hover:text-[#A78BFA]',
              )}
            >
              <Icon name="code" className="h-3.5 w-3.5" />
            </button>

            {/* 3. Deep Thinking Mode */}
            <button
              type="button"
              onClick={() => onToggleMode('deep_think')}
              aria-pressed={activeMode === 'deep_think'}
              aria-label="Deep Thinking Mode"
              title={
                activeMode === 'deep_think'
                  ? 'Deep Thinking is ON (click to turn off)'
                  : 'Deep Thinking — Deeper reasoning, edge cases & complexity analysis'
              }
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer',
                activeMode === 'deep_think'
                  ? 'border-[#10B981] bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#059669] dark:text-[#34D399]'
                  : 'border-[#E4E2EE] dark:border-[#2C2D47] bg-[#FAFAFC] dark:bg-[#1E1F34] text-[#52526E] dark:text-[#A8A7C4] hover:border-[#10B981] hover:text-[#059669] dark:hover:text-[#34D399]',
              )}
            >
              <Icon name="lightbulb" className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Right Utility Icons + Send CTA */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {onRequestHint && (
              <button
                type="button"
                onClick={onRequestHint}
                title="Get a quick hint"
                aria-label="Get hint"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#646482] dark:text-[#9A98BD] hover:bg-[#F4F3FA] dark:hover:bg-[#23243E] hover:text-[#F97316] transition cursor-pointer"
              >
                <Icon name="box" className="h-4 w-4" />
              </button>
            )}

            {onOpenPanel && (
              <button
                type="button"
                onClick={() => onOpenPanel('topics')}
                title="Browse CSE Topics"
                aria-label="Browse CSE Topics"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#646482] dark:text-[#9A98BD] hover:bg-[#F4F3FA] dark:hover:bg-[#23243E] hover:text-[#6E5CF6] transition cursor-pointer"
              >
                <Icon name="globe" className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="Attach code or text file"
              aria-label="Attach file"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#646482] dark:text-[#9A98BD] hover:bg-[#F4F3FA] dark:hover:bg-[#23243E] hover:text-[#6E5CF6] transition cursor-pointer"
            >
              <Icon name="paperclip" className="h-4 w-4" />
            </button>

            {onLanguage && (
              <button
                type="button"
                onClick={cycleLanguage}
                title={`Language: ${language} (click to switch)`}
                aria-label="Switch response language"
                className="hidden sm:flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#646482] dark:text-[#9A98BD] hover:bg-[#F4F3FA] dark:hover:bg-[#23243E] hover:text-[#6E5CF6] transition cursor-pointer"
              >
                <Icon name="languages" className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {language === 'Bangla + English' ? 'বাং/EN' : language === 'Bangla' ? 'বাং' : 'EN'}
                </span>
              </button>
            )}

            {streaming ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                aria-label="Stop generating"
                className="ml-1 flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#18182E] dark:bg-white text-white dark:text-[#18182E] transition hover:opacity-90 cursor-pointer shadow-xs"
              >
                <Icon name="stop" className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                title="Send question"
                aria-label="Send question"
                className="ml-1 flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#6E5CF6] via-[#7C6CFF] to-[#F97316] text-white transition enabled:hover:opacity-95 enabled:active:scale-95 disabled:opacity-35 cursor-pointer shadow-xs"
              >
                <Icon name="send" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Attached Connected Curriculum Strip (HomeView only) */}
        {showTrackStrip && (
          <button
            type="button"
            onClick={() => onOpenPanel?.('topics')}
            className="flex w-full items-center justify-between gap-2 sm:gap-3 border-t border-[#ECEAF3] dark:border-[#262742] bg-[#FAFAFC] dark:bg-[#151629] px-3 sm:px-4 py-2.5 text-left transition hover:bg-[#F3F1FC] dark:hover:bg-[#1E1F34] cursor-pointer"
          >
            <span className="truncate text-[12px] sm:text-[12.5px] font-medium text-[#52526E] dark:text-[#B4B3CE]">
              {topic === 'All topics'
                ? 'Explore all 8 CSE tracks & verified study roadmaps'
                : `Active track: ${topic} · Connected to Pragati CSE roadmaps`}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center -space-x-1.5">
                {TOPICS.slice(0, 4).map((t) => (
                  <span
                    key={t.id}
                    className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white dark:border-[#151629] text-[9px] font-bold text-white"
                    style={{ backgroundColor: t.color }}
                  >
                    {t.id.charAt(0)}
                  </span>
                ))}
              </div>
              <Icon name="chevronRight" className="h-3.5 w-3.5 text-[#7A7898]" />
            </div>
          </button>
        )}
      </div>

      {!hideGroundingNote && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#8C8AA8] dark:text-[#7A789A] sm:justify-start sm:pl-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shrink-0" />
          <span className="truncate">{GROUNDED_TEXT}</span>
        </p>
      )}
    </div>
  );
}
