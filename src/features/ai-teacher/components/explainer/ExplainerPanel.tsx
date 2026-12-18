import { useEffect, useMemo, useRef, useState } from 'react';
import type { Artifact } from '../../types';
import { markdownToDocumentHtml } from '../../lib/documentHtml';
import { copyText, downloadArtifact, openHtmlInNewTab } from '../../lib/download';
import { cn } from '../../lib/utils';
import { useLanguage } from '../../../../lib/i18n';
import { Icon } from '../Icons';
import { ArrayVisualizer } from './ArrayVisualizer';
import { CodeViewer } from './CodeViewer';

type Tab = 'Visualize' | 'Code' | 'Complexity' | 'Preview' | 'Source';

const TAB_LABEL_BN: Record<Tab, string> = {
  Visualize: 'ভিজ্যুয়ালাইজ',
  Code: 'কোড',
  Complexity: 'কমপ্লেক্সিটি',
  Preview: 'প্রিভিউ',
  Source: 'সোর্স',
};

const tabsFor = (k: Artifact['kind']): Tab[] => {
  if (k === 'visual') return ['Visualize', 'Code', 'Complexity'];
  if (k === 'html') return ['Preview', 'Code'];
  if (k === 'document') return ['Preview', 'Source'];
  return ['Code'];
};

interface Props {
  artifacts: Artifact[];
  active: Artifact;
  onSelect: (id: string) => void;
  onClose: () => void;
  onAsk: (text: string) => void;
}

export function ExplainerPanel({ artifacts, active, onSelect, onClose, onAsk }: Props) {
  const { t, isBn } = useLanguage();
  const tabs = tabsFor(active.kind);
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTab(tabsFor(active.kind)[0]);
    setMenu(false);
  }, [active.id, active.kind]);

  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menu]);

  const docHtml = useMemo(
    () => (active.kind === 'document' ? markdownToDocumentHtml(active.title, active.content) : ''),
    [active.kind, active.title, active.content],
  );

  const item = 'flex w-full items-center gap-2 px-4 py-2.5 text-left text-[12px] font-semibold text-[#14193A] dark:text-[#E5E4F3] hover:bg-[#EEF3FF] dark:hover:bg-[#23243E] cursor-pointer';

  return (
    <aside className="fixed inset-0 z-40 flex flex-col bg-white dark:bg-[#151627] lg:static lg:z-auto lg:w-[46%] lg:max-w-[700px] lg:shrink-0 lg:border-l lg:border-[#E4E8F5] dark:lg:border-[#26273E]">
      <header className="flex items-center gap-3 px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] sm:text-[18px] font-bold text-[#14193A] dark:text-white">{t('Visual Explainer', 'ভিজ্যুয়াল এক্সপ্লেইনার')}</h2>
          <p className="truncate text-[11px] text-[#8A93B8] dark:text-[#9A98BD]">{active.kind === 'document' ? `${active.title}.pdf` : active.filename}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('Close explainer', 'এক্সপ্লেইনার বন্ধ করুন')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] dark:bg-[#252445] text-[#2F6BFF] dark:text-[#A78BFA] hover:bg-[#DDE8FF] dark:hover:bg-[#312F59] cursor-pointer">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </header>

      {artifacts.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:px-8 [scrollbar-width:none]">
          {artifacts.map((a) => (
            <button key={a.id} type="button" onClick={() => onSelect(a.id)} className={cn('shrink-0 rounded-lg border px-3 py-1 text-[11px] font-semibold cursor-pointer', a.id === active.id ? 'border-[#2F6BFF] bg-[#EEF3FF] dark:bg-[#252445] text-[#2F6BFF] dark:text-[#A78BFA]' : 'border-[#DDE3F5] dark:border-[#2C2D47] text-[#4B5378] dark:text-[#B4B3CE] hover:bg-[#F5F7FC] dark:hover:bg-[#1E1F34]')}>
              {a.kind === 'document' ? `${a.title}.pdf` : a.filename}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex gap-2 overflow-x-auto px-4 sm:px-8 no-scrollbar">
        {tabs.map((tabItem) => (
          <button key={tabItem} type="button" onClick={() => setTab(tabItem)} className={cn('shrink-0 rounded-full border px-3.5 sm:px-4 py-1.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap', tab === tabItem ? 'border-[#12183A] dark:border-[#6E5CF6] bg-[#12183A] dark:bg-[#6E5CF6] text-white' : 'border-[#DDE3F5] dark:border-[#2C2D47] bg-white dark:bg-[#1B1C31] text-[#4B5378] dark:text-[#C5C4DC] hover:bg-[#F5F7FC] dark:hover:bg-[#23243E]')}>
            {isBn ? TAB_LABEL_BN[tabItem] : tabItem}
          </button>
        ))}
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-8">
        {tab === 'Visualize' && active.visual && (
          <ArrayVisualizer key={active.id} data={active.visual} onPractice={() => onAsk(`Give me a practice problem similar to "${active.title}". Do not reveal the answer yet.`)} />
        )}
        {(tab === 'Code' || tab === 'Source') && <CodeViewer code={active.content} language={active.kind === 'document' ? 'markdown' : active.language} />}
        {tab === 'Preview' && active.kind === 'html' && (
          <div className="overflow-hidden rounded-2xl border border-[#DDE3F5] dark:border-[#2C2D47]">
            <div className="flex items-center gap-2 bg-[#E9EDF8] dark:bg-[#1D1E34] px-3 sm:px-4 py-2.5">
              {['#FF6159', '#FFBD2E', '#28C940'].map((c) => <span key={c} className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c }} />)}
              <span className="ml-2 flex-1 truncate rounded-full bg-white dark:bg-[#151627] px-3 py-1 text-[11px] text-[#6A7399] dark:text-[#9A98BD]">preview://{active.filename}</span>
            </div>
            <iframe title="Preview" sandbox="allow-scripts" srcDoc={active.content} className="h-[340px] sm:h-[460px] lg:h-[520px] w-full bg-white" />
          </div>
        )}
        {tab === 'Preview' && active.kind === 'document' && (
          <div className="overflow-hidden rounded-2xl border border-[#DDE3F5] dark:border-[#2C2D47]">
            <iframe title="Document preview" sandbox="" srcDoc={docHtml} className="h-[380px] sm:h-[500px] lg:h-[560px] w-full bg-white" />
          </div>
        )}
        {tab === 'Complexity' && active.visual && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#E8F8F2] dark:bg-emerald-950/50 p-4 sm:p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A57] dark:text-emerald-300">{t('Time complexity', 'টাইম কমপ্লেক্সিটি')}</div>
              <div className="mt-1 text-[24px] sm:text-[28px] font-extrabold text-[#0B7A57] dark:text-emerald-200">{active.visual.complexity?.time ?? '-'}</div>
            </div>
            <div className="rounded-2xl bg-[#EEF3FF] dark:bg-indigo-950/50 p-4 sm:p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#2F6BFF] dark:text-indigo-300">{t('Space complexity', 'স্পেস কমপ্লেক্সিটি')}</div>
              <div className="mt-1 text-[24px] sm:text-[28px] font-extrabold text-[#2F6BFF] dark:text-indigo-200">{active.visual.complexity?.space ?? '-'}</div>
            </div>
            <button type="button" onClick={() => onAsk(`Explain the time and space complexity of ${active.title} in simple words.`)} className="w-full sm:w-auto rounded-full bg-[#2F6BFF] px-5 py-2.5 text-[12px] font-bold text-white hover:bg-[#2459D6] cursor-pointer">
              {t('Ask AI to explain this', 'AI কে এটি ব্যাখ্যা করতে বলুন')}
            </button>
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t border-[#E4E8F5] dark:border-[#26273E] px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={async () => {
            setCopied(await copyText(active.content));
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-2 rounded-full border border-[#DDE3F5] dark:border-[#2C2D47] bg-white dark:bg-[#1B1C31] px-4 py-2 text-[12px] font-bold text-[#4B5378] dark:text-[#D5D4E8] hover:bg-[#F5F7FC] dark:hover:bg-[#23243E] cursor-pointer"
        >
          <Icon name={copied ? 'check' : 'copy'} className="h-4 w-4" /> {copied ? t('Copied', 'কপি হয়েছে') : t('Copy', 'কপি')}
        </button>

        <div ref={menuRef} className="relative ml-auto">
          <button type="button" onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full bg-[#2F6BFF] px-4 sm:px-5 py-2 text-[12px] font-bold text-white hover:bg-[#2459D6] cursor-pointer">
            <Icon name="download" className="h-4 w-4" /> {t('Download', 'ডাউনলোড')} <Icon name="chevronDown" className="h-3.5 w-3.5" />
          </button>
          {menu && (
            <div className="absolute bottom-full right-0 mb-2 w-60 max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-[#DDE3F5] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] shadow-xl">
              {active.kind === 'document' && (
                <>
                  <button className={item} onClick={() => { downloadArtifact(active, 'pdf'); setMenu(false); }}>{t('PDF (Save as PDF)', 'PDF (PDF হিসেবে সেভ করুন)')}</button>
                  <button className={item} onClick={() => { downloadArtifact(active, 'md'); setMenu(false); }}>Markdown (.md)</button>
                  <button className={item} onClick={() => { downloadArtifact(active, 'html'); setMenu(false); }}>HTML (.html)</button>
                </>
              )}
              {active.kind === 'html' && (
                <>
                  <button className={item} onClick={() => { downloadArtifact(active); setMenu(false); }}>{t(`Download ${active.filename}`, `${active.filename} ডাউনলোড করুন`)}</button>
                  <button className={item} onClick={() => { openHtmlInNewTab(active.content); setMenu(false); }}>
                    <Icon name="external" className="h-4 w-4" /> {t('Open in new tab', 'নতুন ট্যাবে খুলুন')}
                  </button>
                </>
              )}
              {(active.kind === 'code' || active.kind === 'visual') && (
                <button className={item} onClick={() => { downloadArtifact(active); setMenu(false); }}>{t(`Download ${active.filename}`, `${active.filename} ডাউনলোড করুন`)}</button>
              )}
            </div>
          )}
        </div>
      </footer>
    </aside>
  );
}
