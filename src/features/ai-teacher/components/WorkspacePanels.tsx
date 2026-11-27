import { useState } from 'react';
import { GUIDELINES } from '../knowledge/guidelines';
import { LANGUAGES, PROMPT_STARTERS, TOPICS } from '../constants';
import type { Language, Topic } from '../types';
import type { WorkspacePanelId } from './WorkspaceHeader';
import { Icon } from './Icons';
import { cn } from '../lib/utils';

interface Props {
  panel: WorkspacePanelId;
  onClose: () => void;
  onPickTopic: (t: Topic) => void;
  onUsePrompt: (prompt: string, topic?: Topic) => void;
  language: Language;
  onLanguage: (l: Language) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export function WorkspacePanels({
  panel,
  onClose,
  onPickTopic,
  onUsePrompt,
  language,
  onLanguage,
  theme = 'light',
  onToggleTheme,
}: Props) {
  const [topicQuery, setTopicQuery] = useState('');

  if (panel === 'none') return null;

  const filteredTopics = TOPICS.filter(
    (t) =>
      !topicQuery.trim() ||
      t.id.toLowerCase().includes(topicQuery.trim().toLowerCase()) ||
      t.desc.toLowerCase().includes(topicQuery.trim().toLowerCase()),
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#17182B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start sm:items-center justify-between gap-3 border-b border-[#ECEAF3] dark:border-[#26273E] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6E5CF6]/15 to-[#F97316]/15 text-[#6E5CF6] dark:text-[#A78BFA]">
              <Icon
                name={
                  panel === 'topics'
                    ? 'globe'
                    : panel === 'guidelines'
                      ? 'bookOpen'
                      : panel === 'starters'
                        ? 'box'
                        : panel === 'preferences'
                          ? 'settings'
                          : 'helpCircle'
                }
                className="h-4.5 w-4.5"
              />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-[15.5px] font-bold text-[#18182E] dark:text-white leading-tight truncate">
                {panel === 'topics' && 'Topics Explorer'}
                {panel === 'guidelines' && 'Verified CSE Guidelines'}
                {panel === 'starters' && 'Prompt Starters'}
                {panel === 'preferences' && 'Workspace Preferences'}
                {panel === 'tips' && 'Study Tips & Shortcuts'}
              </h2>
              <p className="text-[11px] sm:text-[11.5px] text-[#7A789A] dark:text-[#9A98BD] line-clamp-2">
                {panel === 'topics' && 'Pick any CSE track to start a structured study session'}
                {panel === 'guidelines' && 'Grounded curriculum references curated for DIU CSE students'}
                {panel === 'starters' && 'Ready-to-ask questions across theory, coding, quizzes & career'}
                {panel === 'preferences' && 'Customize theme appearance, tutoring language, and workspace'}
                {panel === 'tips' && 'Get clearer explanations, runnable code, and quick navigation'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#7A789A] hover:bg-[#F4F3FA] dark:hover:bg-[#23243E] hover:text-[#18182E] dark:hover:text-white transition cursor-pointer"
          >
            <Icon name="close" className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 [scrollbar-width:thin]">
          {panel === 'topics' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-[#FAFAFC] dark:bg-[#131424] px-3 py-2">
                <Icon name="search" className="h-4 w-4 text-[#8C8AA8]" />
                <input
                  value={topicQuery}
                  onChange={(e) => setTopicQuery(e.target.value)}
                  placeholder="Filter CSE tracks (e.g., DSA, OS, DBMS)..."
                  className="w-full bg-transparent text-[13px] text-[#18182E] dark:text-white placeholder:text-[#8C8AA8] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onPickTopic(t.id);
                      onClose();
                    }}
                    className="group flex items-start gap-3 rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-3.5 text-left transition hover:border-[#6E5CF6] hover:bg-white dark:hover:bg-[#23243E] cursor-pointer"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[14px] font-bold text-white shadow-2xs"
                      style={{ backgroundColor: t.color }}
                    >
                      {t.id.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-[#18182E] dark:text-white group-hover:text-[#6E5CF6] dark:group-hover:text-[#A78BFA]">
                          {t.id}
                        </span>
                        <Icon name="chevronRight" className="h-3.5 w-3.5 text-[#8C8AA8] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#6A6888] dark:text-[#9A98BD]">{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {panel === 'guidelines' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GUIDELINES.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#F3F1FF] dark:bg-[#272549] px-2 py-0.5 text-[10.5px] font-bold text-[#6E5CF6] dark:text-[#A78BFA]">
                        {g.topic}
                      </span>
                      <a
                        href={g.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#646482] dark:text-[#9A98BD] hover:text-[#F97316]"
                      >
                        <span>Open</span>
                        <Icon name="external" className="h-3 w-3" />
                      </a>
                    </div>
                    <h3 className="mt-2 text-[13.5px] font-bold text-[#18182E] dark:text-white">{g.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onUsePrompt(`Summarize the key concepts and study checklist for ${g.title}.`);
                      onClose();
                    }}
                    className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E3E1EE] dark:border-[#303252] bg-white dark:bg-[#17182B] text-[12px] font-semibold text-[#6E5CF6] dark:text-[#A78BFA] hover:border-[#6E5CF6] transition cursor-pointer"
                  >
                    <Icon name="sparkles" className="h-3.5 w-3.5 text-[#F97316]" />
                    <span>Ask AI Teacher</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {panel === 'starters' && (
            <div className="space-y-5">
              {PROMPT_STARTERS.map((cat) => (
                <div key={cat.category}>
                  <div className="mb-2 flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wider text-[#7A789A] dark:text-[#9A98BD]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.accent }} />
                    <span>{cat.category}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {cat.items.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          onUsePrompt(item.prompt, item.topic);
                          onClose();
                        }}
                        className="group flex flex-col items-start rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-3 text-left hover:border-[#6E5CF6] hover:bg-white dark:hover:bg-[#23243E] transition cursor-pointer"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#18182E] dark:text-white group-hover:text-[#6E5CF6] dark:group-hover:text-[#A78BFA]">
                            {item.title}
                          </span>
                          <span className="rounded bg-[#FFF7ED] dark:bg-[#F97316]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#EA580C] dark:text-[#FB923C]">
                            {item.topic}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] text-[#6A6888] dark:text-[#9A98BD]">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {panel === 'preferences' && (
            <div className="space-y-5">
              {/* Theme Switch */}
              {onToggleTheme && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-4">
                  <div>
                    <div className="text-[13.5px] font-bold text-[#18182E] dark:text-white">Appearance Theme</div>
                    <p className="text-[12px] text-[#6A6888] dark:text-[#9A98BD]">
                      Syncs across all Pragati pages automatically
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="flex h-9 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#E3E1EE] dark:border-[#323456] bg-white dark:bg-[#151627] px-3.5 text-[12.5px] font-semibold text-[#18182E] dark:text-white hover:border-[#6E5CF6] transition cursor-pointer shrink-0"
                  >
                    <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-4 w-4 text-[#F97316]" />
                    <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
                  </button>
                </div>
              )}

              {/* Tutoring Language */}
              <div className="rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-4">
                <div className="text-[13.5px] font-bold text-[#18182E] dark:text-white">Explanation Language</div>
                <p className="mt-0.5 text-[12px] text-[#6A6888] dark:text-[#9A98BD]">
                  Choose how Pragati AI Teacher formats explanations
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onLanguage(l)}
                      className={cn(
                        'flex h-9 items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-semibold transition cursor-pointer',
                        language === l
                          ? 'border-[#6E5CF6] bg-[#6E5CF6] text-white shadow-xs'
                          : 'border-[#E3E1EE] dark:border-[#323456] bg-white dark:bg-[#151627] text-[#3B3B54] dark:text-[#D5D4E8] hover:border-[#6E5CF6]',
                      )}
                    >
                      <span>{l}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {panel === 'tips' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-3.5">
                  <div className="text-[12.5px] font-bold text-[#6E5CF6] dark:text-[#A78BFA]">Attach Code Files</div>
                  <p className="mt-1 text-[12px] text-[#5E5E7A] dark:text-[#9A98BD]">
                    Use the paperclip button inside the composer to attach C, Python, JS, Java, or SQL files for debugging.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-3.5">
                  <div className="text-[12.5px] font-bold text-[#F97316]">Quick Study Modes</div>
                  <p className="mt-1 text-[12px] text-[#5E5E7A] dark:text-[#9A98BD]">
                    Toggle &ldquo;Explain Simply&rdquo;, &ldquo;Code Example&rdquo;, or &ldquo;Practice Quiz&rdquo; right inside the composer toolbar.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E4F0] dark:border-[#2A2B45] bg-[#FAFAFC] dark:bg-[#1D1E34] p-4">
                <div className="mb-2.5 text-[12px] font-bold uppercase tracking-wider text-[#7A789A]">
                  Keyboard Shortcuts
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
                  {[
                    ['New conversation', '⌘ / Ctrl + N'],
                    ['Send message', 'Enter'],
                    ['New line in prompt', 'Shift + Enter'],
                    ['Close open panel', 'Esc'],
                  ].map(([label, keys]) => (
                    <div key={label} className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#151627] px-3 py-2 border border-[#ECEAF3] dark:border-[#272844]">
                      <span className="text-[#3B3B54] dark:text-[#D5D4E8]">{label}</span>
                      <kbd className="rounded bg-[#F3F1FF] dark:bg-[#272549] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#6E5CF6] dark:text-[#A78BFA]">
                        {keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
