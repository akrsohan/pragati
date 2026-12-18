import { useEffect, useMemo, useRef, useState } from 'react';
import type { Artifact, Attachment, ChatMessage, Language, Topic, TopicFilter } from './types';
import { QUICK_ACTIONS, type ComposerModeId } from './constants';
import { parseMessage } from './lib/parseMessage';
import { copyText } from './lib/download';
import { cn, uid, generateChatTitle } from './lib/utils';
import { streamAnswer } from './services/aiService';
import { useChats } from './store/useChats';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { ChatView } from './components/ChatView';
import { ExplainerPanel } from './components/explainer/ExplainerPanel';
import type { WorkspacePanelId } from './components/WorkspaceHeader';
import { useLanguage } from '../../lib/i18n';
import { WorkspacePanels } from './components/WorkspacePanels';

export interface AiTeacherProps {
  /** Logged-in student's name (shown in greeting and sidebar) */
  userName?: string;
  /** If provided, a close (x) button is shown */
  onClose?: () => void;
  /** Use a per-user key so chat history is not shared between accounts */
  storageKey?: string;
  /** Render as a full-screen overlay (like a modal) */
  asModal?: boolean;
  className?: string;
  /** Optional curriculum skill context */
  skillId?: string;
  /** Optional curriculum step context */
  stepId?: string;
  /** Current theme state synced with Pragati */
  theme?: 'light' | 'dark';
  /** Callback to toggle Pragati's theme */
  onToggleTheme?: () => void;
}

const MAX_FILE_CHARS = 100_000;

export function AiTeacher({
  userName = 'Student',
  onClose,
  storageKey = 'pragati-ai-teacher:v1',
  asModal = false,
  className,
  skillId,
  stepId,
  theme,
  onToggleTheme,
}: AiTeacherProps) {
  const { t } = useLanguage();
  const effectiveUserName = userName || t('Student', 'শিক্ষার্থী');
  const store = useChats(storageKey);
  const { activeChat } = store;

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [language, setLanguage] = useState<Language>('Bangla + English');
  const [topic, setTopic] = useState<TopicFilter>('All topics');
  const [streamingChatId, setStreamingChatId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<ComposerModeId | null>(null);
  const [activePanel, setActivePanel] = useState<WorkspacePanelId>('none');

  // Mobile drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Desktop collapsible sidebar state (persisted)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pragati-ai-teacher-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [openArtifactId, setOpenArtifactId] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const isSendingRef = useRef<boolean>(false);

  const streaming = streamingChatId !== null;

  const resolvedTheme: 'light' | 'dark' =
    theme ?? (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light');

  const handleThemeToggle = () => {
    if (onToggleTheme) {
      onToggleTheme();
      return;
    }
    const isDarkNow = document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', !isDarkNow);
    document.body.classList.toggle('dark-mode', !isDarkNow);
    try {
      localStorage.setItem('skilltrack_theme', !isDarkNow ? 'dark' : 'light');
    } catch {}
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pragati-ai-teacher-sidebar-collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const artifacts = useMemo<Artifact[]>(
    () => (activeChat ? activeChat.messages.filter((m) => m.role === 'assistant').flatMap((m) => parseMessage(m.id, m.content).artifacts) : []),
    [activeChat],
  );
  const openArtifact = artifacts.find((a) => a.id === openArtifactId) ?? null;

  const keyStateRef = useRef({ activePanel, openArtifact, newChat: () => {} });

  // Esc closes explainer or utility panels; Cmd/Ctrl + N starts a new chat
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (keyStateRef.current.activePanel !== 'none') {
          setActivePanel('none');
          return;
        }
        if (keyStateRef.current.openArtifact) {
          setOpenArtifactId(null);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        keyStateRef.current.newChat();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const newChat = () => {
    abortRef.current?.abort();
    activeRequestIdRef.current = null;
    store.setActiveId(null);
    setOpenArtifactId(null);
    setActivePanel('none');
    setInput('');
    setAttachments([]);
    setSidebarOpen(false);
    setFocusTick((t) => t + 1);
  };

  keyStateRef.current = { activePanel, openArtifact, newChat };

  const selectChat = (id: string) => {
    const chat = store.chats.find((c) => c.id === id);
    if (chat) setTopic(chat.topic);
    store.setActiveId(id);
    setOpenArtifactId(null);
    setActivePanel('none');
    setSidebarOpen(false);
  };

  const attachFiles = async (files: FileList) => {
    const added: Attachment[] = [];
    for (const f of Array.from(files).slice(0, 3)) {
      const content = (await f.text()).slice(0, MAX_FILE_CHARS);
      added.push({ name: f.name, content });
    }
    setAttachments((prev) => [...prev.filter((p) => !added.some((a) => a.name === p.name)), ...added].slice(0, 3));
  };

  const sendMessage = async (raw?: string, quickActionParam?: string, explicitTopic?: TopicFilter) => {
    if (isSendingRef.current || streaming) return;
    const text = (raw ?? input).trim();
    if (!text && attachments.length === 0) return;

    isSendingRef.current = true;

    const atts = raw ? [] : attachments;
    if (!raw) {
      setInput('');
      setAttachments([]);
    }

    const effectiveTopic = explicitTopic ?? topic;
    let chatId = activeChat?.id;
    let prior: ChatMessage[] = activeChat?.messages ?? [];
    if (!chatId) {
      const title = generateChatTitle(text || atts[0]?.name || 'New discussion');
      chatId = store.createChat(effectiveTopic, title);
      prior = [];
    }

    const now = Date.now();
    const currentReqId = uid();
    activeRequestIdRef.current = currentReqId;

    const userMsg: ChatMessage = { id: uid(), role: 'user', content: text, createdAt: now, attachments: atts.length ? atts : undefined, status: 'done' };
    const aiMsg: ChatMessage = { id: uid(), role: 'assistant', content: '', createdAt: now + 1, status: 'streaming' };
    store.addMessages(chatId, [userMsg, aiMsg]);
    setStreamingChatId(chatId);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let acc = '';
    let hasVisualArtifact = false;
    try {
      await streamAnswer({
        history: [...prior, userMsg],
        topic: effectiveTopic,
        language,
        userName,
        skillId,
        currentStepId: stepId,
        quickAction: quickActionParam ?? (activeMode ?? undefined),
        requestId: currentReqId,
        signal: ctrl.signal,
        onResponseMeta: (meta) => {
          hasVisualArtifact = meta.hasVisualArtifact;
          if (meta.currentTopic && chatId) {
            store.renameChat(chatId, meta.currentTopic.trim());
          }
        },
        onToken: (t) => {
          if (activeRequestIdRef.current !== currentReqId) return;
          acc += t;
          store.patchMessage(chatId!, aiMsg.id, { content: acc });
        },
      });
      if (activeRequestIdRef.current === currentReqId) {
        store.patchMessage(chatId, aiMsg.id, { status: 'done', content: acc });
      }
    } catch (err) {
      if (ctrl.signal.aborted) {
        store.patchMessage(chatId, aiMsg.id, { status: 'done', content: acc });
      } else {
        console.error('[AiTeacher]', err);
        store.patchMessage(chatId, aiMsg.id, { status: 'error', content: acc });
      }
    } finally {
      isSendingRef.current = false;
      if (activeRequestIdRef.current === currentReqId) {
        setStreamingChatId(null);
        abortRef.current = null;
      }
    }

    const auto = parseMessage(aiMsg.id, acc).autoOpenId;
    if (auto && (hasVisualArtifact || acc.includes('title="'))) {
      setOpenArtifactId(auto);
    }
  };

  const stop = () => abortRef.current?.abort();

  const toggleMode = (id: ComposerModeId) => {
    setActiveMode((prev) => (prev === id ? null : id));
    setFocusTick((t) => t + 1);
  };

  const requestHint = () => {
    const hintAction = QUICK_ACTIONS.find((x) => x.id === 'hint');
    if (!hintAction) return;
    const typed = input.trim();
    if (typed) {
      void sendMessage(`${hintAction.prefix}${typed}`, 'hint');
      setInput('');
    } else if (activeChat && activeChat.messages.length > 0) {
      void sendMessage(hintAction.follow, 'hint');
    } else {
      setInput(hintAction.prefix);
      setFocusTick((t) => t + 1);
    }
  };

  const pickTopic = (t: Topic) => {
    setTopic(t);
    void sendMessage(`I want to learn ${t}. Give me a beginner-friendly roadmap and what to study first.`, undefined, t);
  };

  const usePrompt = (prompt: string, explicitTopic?: Topic) => {
    if (explicitTopic) setTopic(explicitTopic);
    void sendMessage(prompt, undefined, explicitTopic);
  };

  const handleCopySummary = async () => {
    if (activeChat && activeChat.messages.length > 0) {
      const transcript = activeChat.messages
        .map((m) => `### ${m.role === 'user' ? userName : 'Pragati AI Teacher'}\n${m.content}`)
        .join('\n\n---\n\n');
      return copyText(transcript);
    }
    return copyText(window.location.href);
  };

  const explainerOpen = Boolean(openArtifact);
  const menuClass = explainerOpen ? '2xl:hidden' : sidebarCollapsed ? 'flex' : 'lg:hidden';

  const common = {
    input,
    setInput,
    onSend: () => void sendMessage(),
    onStop: stop,
    streaming,
    attachments,
    onAttach: (f: FileList) => void attachFiles(f),
    onRemoveAttachment: (n: string) => setAttachments((p) => p.filter((a) => a.name !== n)),
    focusTick,
    activeMode,
    onToggleMode: toggleMode,
    onRequestHint: requestHint,
    onNewChat: newChat,
    onOpenPanel: setActivePanel,
    onCopySummary: handleCopySummary,
    onMenu: () => {
      if (window.innerWidth >= 1024 && sidebarCollapsed) {
        toggleSidebarCollapsed();
      } else {
        setSidebarOpen(true);
      }
    },
    menuClass,
    onClose,
  };

  const shell = (
    <div
      className={cn(
        'relative flex h-full w-full overflow-hidden bg-[#F5F5F8] dark:bg-[#0D0E1A] text-[#18182E] dark:text-[#F1F0FA]',
        className,
      )}
    >
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className={cn('fixed inset-0 z-40 bg-black/45 backdrop-blur-2xs', explainerOpen ? '2xl:hidden' : 'lg:hidden')}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Responsive Dual-Surface Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 h-full shrink-0 bg-[#F5F5F8] dark:bg-[#0D0E1A] border-r border-[#E4E2EE] dark:border-[#24253B] lg:border-r-0 transition-all duration-300 ease-in-out',
          explainerOpen ? '2xl:static 2xl:translate-x-0' : 'lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0 w-[280px]' : '-translate-x-full lg:translate-x-0',
          sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[268px]',
        )}
      >
        <Sidebar
          chats={store.chats}
          activeId={store.activeId}
          userName={effectiveUserName}
          isCollapsed={sidebarCollapsed}
          activePanel={activePanel}
          onToggleCollapse={toggleSidebarCollapsed}
          onNew={newChat}
          onSelect={selectChat}
          onRename={store.renameChat}
          onDelete={store.deleteChat}
          onOpenPanel={setActivePanel}
          onCloseMobile={() => setSidebarOpen(false)}
          onExitWorkspace={onClose}
        />
      </aside>

      {/* Main Inset Workspace Frame */}
      <main className="flex min-w-0 flex-1 lg:py-2.5 lg:pr-2.5 transition-all duration-300 ease-in-out">
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white dark:bg-[#151627] lg:rounded-2xl lg:border lg:border-[#E5E3F0] dark:lg:border-[#26273E] lg:shadow-[0_2px_18px_rgba(20,20,40,0.04)] dark:lg:shadow-[0_4px_24px_rgba(0,0,0,0.35)]">
          {activeChat && activeChat.messages.length > 0 ? (
            <ChatView
              {...common}
              chat={activeChat}
              topic={topic}
              onTopic={setTopic}
              language={language}
              onLanguage={setLanguage}
              theme={resolvedTheme}
              activeArtifactId={openArtifactId}
              artifactCount={artifacts.length}
              onToggleLatestArtifact={() => {
                if (openArtifactId) {
                  setOpenArtifactId(null);
                } else if (artifacts.length > 0) {
                  setOpenArtifactId(artifacts[artifacts.length - 1].id);
                }
              }}
              onOpenArtifact={(a) => setOpenArtifactId(a.id)}
              onFollowUp={(q) => void sendMessage(q)}
              onFeedback={(id, f) => activeChat && store.patchMessage(activeChat.id, id, { feedback: f })}
            />
          ) : (
            <HomeView
              {...common}
              userName={effectiveUserName}
              topic={topic}
              onTopic={setTopic}
              language={language}
              onLanguage={setLanguage}
              skillId={skillId}
              theme={resolvedTheme}
            />
          )}
        </section>

        {openArtifact && (
          <ExplainerPanel
            artifacts={artifacts}
            active={openArtifact}
            onSelect={setOpenArtifactId}
            onClose={() => setOpenArtifactId(null)}
            onAsk={(t) => void sendMessage(t)}
          />
        )}
      </main>

      {/* Interactive Modals (Topics Explorer, Guidelines, Starters, Preferences, Tips) */}
      <WorkspacePanels
        panel={activePanel}
        onClose={() => setActivePanel('none')}
        onPickTopic={pickTopic}
        onUsePrompt={usePrompt}
        language={language}
        onLanguage={setLanguage}
        theme={resolvedTheme}
        onToggleTheme={handleThemeToggle}
      />
    </div>
  );

  if (!asModal) return shell;
  return (
    <div className="fixed inset-0 z-[100] bg-black/50 sm:p-4">
      <div className="h-full overflow-hidden bg-[#F5F5F8] dark:bg-[#0D0E1A] shadow-2xl sm:rounded-3xl">{shell}</div>
    </div>
  );
}
