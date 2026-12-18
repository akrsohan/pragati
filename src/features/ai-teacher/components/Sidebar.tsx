import { useMemo, useState, useRef, useEffect } from 'react';
import type { Chat } from '../types';
import { topicColor } from '../constants';
import { groupChats, cn } from '../lib/utils';
import type { WorkspacePanelId } from './WorkspaceHeader';
import { useLanguage } from '../../../lib/i18n';
import { BotAvatar } from './BotAvatar';
import { Icon } from './Icons';

const GROUP_LABEL_BN: Record<string, string> = {
  Today: 'আজ',
  Yesterday: 'গতকাল',
  'Previous 7 Days': 'গত ৭ দিন',
  Older: 'পুরোনো',
};

interface Props {
  chats: Chat[];
  activeId: string | null;
  userName: string;
  isCollapsed?: boolean;
  activePanel?: WorkspacePanelId;
  onToggleCollapse?: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onOpenPanel: (panel: WorkspacePanelId) => void;
  onCloseMobile?: () => void;
  onExitWorkspace?: () => void;
}

export function Sidebar({
  chats,
  activeId,
  userName,
  isCollapsed = false,
  activePanel = 'none',
  onToggleCollapse,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onOpenPanel,
  onCloseMobile,
  onExitWorkspace,
}: Props) {
  const { t, isBn } = useLanguage();
  const [q, setQ] = useState('');
  const [menuOpenChatId, setMenuOpenChatId] = useState<string | null>(null);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const editInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const filteredChats = useMemo(() => {
    if (!q.trim()) return chats;
    const query = q.trim().toLowerCase();
    return chats.filter((c) => c.title.toLowerCase().includes(query));
  }, [chats, q]);

  const groups = useMemo(() => groupChats(filteredChats), [filteredChats]);

  useEffect(() => {
    if (editingChatId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingChatId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenChatId(null);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStartRename = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditTitle(chat.title);
    setMenuOpenChatId(null);
  };

  const handleSaveRename = (chatId: string) => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed.length > 0) {
      onRename(chatId, trimmed);
    }
    setEditingChatId(null);
    setEditTitle('');
  };

  const handleCancelRename = () => {
    setEditingChatId(null);
    setEditTitle('');
  };

  const handlePromptDelete = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(chatId);
    setMenuOpenChatId(null);
  };

  const handleConfirmDelete = () => {
    if (confirmDeleteId) {
      onDelete(confirmDeleteId);
      setConfirmDeleteId(null);
    }
  };

  const handleNavAction = (panel: WorkspacePanelId) => {
    onOpenPanel(panel);
    if (onCloseMobile) onCloseMobile();
  };

  // =========================================================================
  // COLLAPSED ICON RAIL (Desktop 68px)
  // =========================================================================
  if (isCollapsed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-between bg-[#F5F5F8] dark:bg-[#0D0E1A] py-3.5">
        <div className="flex w-full flex-col items-center gap-2.5 px-2">
          <button
            type="button"
            onClick={onNew}
            title={t('Pragatii AI Teacher', 'প্রগতি AI টিচার')}
            className="p-0.5 cursor-pointer"
          >
            <BotAvatar size={36} />
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={t('Expand sidebar', 'সাইডবার বড় করুন')}
              title={t('Expand sidebar', 'সাইডবার বড় করুন')}
              className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-[#E2E0EC] dark:border-[#2A2B45] bg-white dark:bg-[#17182B] text-[#646482] dark:text-[#9A98BD] hover:border-[#6E5CF6] hover:text-[#6E5CF6] transition cursor-pointer"
            >
              <Icon name="sidebarExpand" className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onNew}
            aria-label={t('New Chat', 'নতুন চ্যাট')}
            title={t('New Chat (Ctrl/Cmd + N)', 'নতুন চ্যাট (Ctrl/Cmd + N)')}
            className="mt-1 flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-gradient-to-r from-[#6E5CF6] to-[#7C6CFF] text-white shadow-xs hover:opacity-95 active:scale-95 transition cursor-pointer"
          >
            <Icon name="plus" className="h-4.5 w-4.5" />
          </button>

          <div className="my-1 h-px w-7 bg-[#E4E2EE] dark:bg-[#25263D]" />

          <div className="flex max-h-[calc(100dvh-310px)] w-full flex-col items-center gap-1.5 overflow-y-auto no-scrollbar">
            {chats.slice(0, 8).map((c) => {
              const active = c.id === activeId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(c.id)}
                  title={c.title}
                  className={cn(
                    'relative flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer',
                    active
                      ? 'bg-white dark:bg-[#1C1D33] shadow-2xs ring-1.5 ring-[#6E5CF6]'
                      : 'hover:bg-white/75 dark:hover:bg-[#18192C]',
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: topicColor(c.topic) }} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavAction('preferences')}
            title={t('Preferences', 'পছন্দসমূহ')}
            aria-label={t('Preferences', 'পছন্দসমূহ')}
            className="flex h-8.5 w-8.5 items-center justify-center rounded-lg text-[#646482] dark:text-[#9A98BD] hover:bg-white dark:hover:bg-[#18192C] hover:text-[#6E5CF6] transition cursor-pointer"
          >
            <Icon name="settings" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavAction('preferences')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-[#6E5CF6] to-[#F97316] text-[13px] font-bold text-white shadow-xs cursor-pointer"
            title={`${userName} · ${t('DIU CSE Student', 'DIU CSE শিক্ষার্থী')}`}
          >
            {userName.charAt(0).toUpperCase()}
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // EXPANDED SIDEBAR (Cognivo-inspired airy dual-surface architecture)
  // =========================================================================
  return (
    <div className="relative flex h-full w-full flex-col bg-[#F7F7FA] dark:bg-[#0D0E1A] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 pt-4.5 pb-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <BotAvatar size={36} />
          <span className="truncate text-[16px] font-bold tracking-tight text-[#18182E] dark:text-white">
            {t('Pragatii AI', 'প্রগতি AI')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={t('Collapse sidebar', 'সাইডবার ছোট করুন')}
              title={t('Collapse sidebar', 'সাইডবার ছোট করুন')}
              className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E0EC] dark:border-[#2A2B45] bg-white dark:bg-[#17182B] text-[#646482] dark:text-[#9A98BD] hover:border-[#6E5CF6] hover:text-[#18182E] dark:hover:text-white transition cursor-pointer shadow-2xs"
            >
              <Icon name="sidebarCollapse" className="h-4 w-4" />
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t('Close sidebar', 'সাইডবার বন্ধ করুন')}
              className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E2E0EC] dark:border-[#2A2B45] bg-white dark:bg-[#17182B] text-[#646482] dark:text-[#9A98BD] transition cursor-pointer"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Primary New Chat CTA (with crisp Cmd+N badge) */}
      <div className="px-4 pb-3.5">
        <button
          type="button"
          onClick={onNew}
          className="flex h-10.5 w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#6E5CF6] to-[#7C6CFF] px-3.5 text-[13.5px] font-semibold text-white shadow-[0_3px_12px_rgba(110,92,246,0.28)] transition hover:opacity-95 active:scale-[0.99] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Icon name="plus" className="h-4 w-4 shrink-0 text-white" />
            <span>{t('New Chat', 'নতুন চ্যাট')}</span>
          </span>
          <span className="rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-tight text-white/95">
            ⌘ N
          </span>
        </button>
      </div>

      {/* Subtle Compact Search Filter */}
      <div className="px-4 pb-2.5">
        <div className="flex h-9 w-full items-center gap-2.5 rounded-xl border border-[#E6E4F0] dark:border-[#24253B] bg-white dark:bg-[#151627] px-3 transition focus-within:border-[#6E5CF6] focus-within:ring-2 focus-within:ring-[#6E5CF6]/10">
          <Icon name="search" className="h-3.5 w-3.5 shrink-0 text-[#9A98B8]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Search chats...', 'চ্যাট খুঁজুন...')}
            className="w-full bg-transparent p-0 text-[12.5px] text-[#18182E] dark:text-white placeholder:text-[#9A98B8] outline-none border-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ('')}
              aria-label={t('Clear search', 'সার্চ মুছুন')}
              className="text-[11px] text-[#9A98B8] hover:text-[#18182E] dark:hover:text-white cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Chat History Grouped List */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
        {filteredChats.length === 0 ? (
          <div className="px-3 pt-6 text-center">
            {q ? (
              <p className="text-[12px] text-[#7A78A0] dark:text-[#8E8CB0]">
                {t(`No chats matching “${q}”`, `“${q}” এর সাথে মেলে এমন কোনো চ্যাট নেই`)}
              </p>
            ) : (
              <div className="space-y-1.5 py-5">
                <p className="text-[12.5px] font-semibold text-[#52526E] dark:text-[#C5C4DC]">
                  {t('No conversations yet', 'এখনও কোনো আলোচনা নেই')}
                </p>
                <p className="text-[11.5px] text-[#8C8AA8] dark:text-[#7C7A9E]">
                  {t('Start asking any CSE question to save history here.', 'যেকোনো CSE প্রশ্ন করলে হিস্ট্রি এখানে সংরক্ষিত থাকবে।')}
                </p>
              </div>
            )}
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.label} className="mb-4">
              <div className="px-3 pt-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#9290AC] dark:text-[#6E6C8E]">
                {isBn ? GROUP_LABEL_BN[g.label] ?? g.label : g.label}
              </div>
              <div className="space-y-0.5">
                {g.items.map((c) => {
                  const active = c.id === activeId;
                  const isEditing = editingChatId === c.id;
                  const isMenuOpen = menuOpenChatId === c.id;

                  return (
                    <div
                      key={c.id}
                      className={cn(
                        'group relative flex items-center rounded-xl transition-colors text-left',
                        active
                          ? 'bg-white dark:bg-[#191A2E] text-[#18182E] dark:text-white shadow-2xs border border-[#E8E6F2] dark:border-[#2A2B45]'
                          : 'border border-transparent hover:bg-white/75 dark:hover:bg-[#161729] text-[#454560] dark:text-[#BFC0D8]',
                      )}
                    >
                      {isEditing ? (
                        <div className="flex w-full items-center gap-1.5 px-2.5 py-1.5">
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editTitle}
                            maxLength={50}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(c.id);
                              if (e.key === 'Escape') handleCancelRename();
                            }}
                            className="h-7 w-full rounded-md border border-[#6E5CF6] bg-white dark:bg-[#131424] px-2 text-[12px] font-medium text-[#18182E] dark:text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRename(c.id)}
                            aria-label={t('Save title', 'শিরোনাম সেভ করুন')}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#6E5CF6] text-white cursor-pointer"
                          >
                            <Icon name="check" className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelRename}
                            aria-label={t('Cancel rename', 'রিনেম বাতিল করুন')}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EAE7F8] dark:bg-[#2C2A48] text-[#555] dark:text-[#BBB] cursor-pointer"
                          >
                            <Icon name="close" className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(c.id);
                              if (onCloseMobile) onCloseMobile();
                            }}
                            className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left cursor-pointer"
                          >
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full opacity-80"
                              style={{ backgroundColor: topicColor(c.topic) }}
                            />
                            <span
                              className={cn(
                                'truncate text-[13px] leading-snug',
                                active ? 'font-semibold text-[#18182E] dark:text-white' : 'font-normal',
                              )}
                            >
                              {c.title}
                            </span>
                          </button>

                          {/* 3-dot Menu Trigger */}
                          <div className="relative shrink-0 pr-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpenChatId(isMenuOpen ? null : c.id);
                              }}
                              aria-label={t('Chat actions', 'চ্যাট অপশন')}
                              className={cn(
                                'h-7 w-7 items-center justify-center rounded-lg text-[#9A98B8] hover:bg-[#EFEFFB] dark:hover:bg-[#262744] hover:text-[#18182E] dark:hover:text-white transition cursor-pointer',
                                isMenuOpen ? 'flex' : 'flex lg:hidden lg:group-hover:flex',
                              )}
                            >
                              <Icon name="dots" className="h-3.5 w-3.5" />
                            </button>

                            {isMenuOpen && (
                              <div
                                ref={menuRef}
                                className="absolute right-0 top-8 z-50 w-36 rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] p-1 shadow-lg text-[12px] font-medium"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => handleStartRename(c, e)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[#3A3A54] dark:text-[#D1D0E4] hover:bg-[#F3F1FF] dark:hover:bg-[#262744] hover:text-[#6E5CF6] transition cursor-pointer"
                                >
                                  <Icon name="edit" className="h-3.5 w-3.5" />
                                  <span>{t('Rename', 'নাম বদলান')}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handlePromptDelete(c.id, e)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[#E11D48] hover:bg-[#FFEAEF] dark:hover:bg-[#3D1A25] transition cursor-pointer"
                                >
                                  <Icon name="trash" className="h-3.5 w-3.5" />
                                  <span>{t('Delete', 'মুছে ফেলুন')}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </nav>

      {/* Footer: Preferences Link + Elevated Student Profile Card */}
      <div className="shrink-0 space-y-2 border-t border-[#E8E6F2]/80 dark:border-[#1E1F33] px-3.5 pb-3.5 pt-2.5">
        <button
          type="button"
          onClick={() => handleNavAction('preferences')}
          className={cn(
            'flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium transition cursor-pointer',
            activePanel === 'preferences'
              ? 'bg-white dark:bg-[#191A2E] text-[#6E5CF6] dark:text-[#A78BFA] shadow-2xs'
              : 'text-[#3A3A54] dark:text-[#C5C4DC] hover:bg-white/80 dark:hover:bg-[#17182B]',
          )}
        >
          <Icon name="settings" className="h-4 w-4 shrink-0 text-[#646482] dark:text-[#9A98BD]" />
          <span>{t('Preferences', 'পছন্দসমূহ')}</span>
        </button>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="flex w-full items-center gap-3 rounded-xl border border-[#E4E2EE] dark:border-[#26273E] bg-white dark:bg-[#161729] px-3 py-2.5 text-left shadow-2xs transition hover:border-[#6E5CF6]/50 cursor-pointer"
          >
            <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#6E5CF6] to-[#F97316] text-[13px] font-bold text-white">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-bold text-[#18182E] dark:text-white leading-tight">
                {userName}
              </div>
              <div className="truncate text-[11px] text-[#7A789A] dark:text-[#9A98BD] mt-0.5 font-medium">
                {t('DIU CSE Student', 'DIU CSE শিক্ষার্থী')}
              </div>
            </div>
            <Icon name="chevronsUpDown" className="h-3.5 w-3.5 shrink-0 text-[#8C8AA8]" />
          </button>

          {profileMenuOpen && (
            <div className="absolute bottom-14 left-0 right-0 z-50 rounded-xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1A1B2F] p-1.5 shadow-xl text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  handleNavAction('preferences');
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="settings" className="h-4 w-4 text-[#6E5CF6]" />
                <span>{t('Theme & Language', 'থিম ও ভাষা')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  handleNavAction('tips');
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#2A2A42] dark:text-[#E2E1F2] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
              >
                <Icon name="helpCircle" className="h-4 w-4 text-[#F97316]" />
                <span>{t('Shortcuts & Tips', 'শর্টকাট ও টিপস')}</span>
              </button>
              {onExitWorkspace && (
                <>
                  <div className="my-1 h-px bg-[#ECEAF3] dark:bg-[#2A2B45]" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onExitWorkspace();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#52526E] dark:text-[#C5C4DC] hover:bg-[#F5F4FB] dark:hover:bg-[#23243E] cursor-pointer"
                  >
                    <Icon name="arrowLeft" className="h-4 w-4" />
                    <span>{t('Back to Pragati', 'প্রগতিতে ফিরে যান')}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal Dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#17182B] p-5 shadow-2xl">
            <h3 className="text-[15px] font-bold text-[#18182E] dark:text-white">
              {t('Delete conversation?', 'আলোচনা মুছে ফেলবেন?')}
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6A6888] dark:text-[#9A98BD]">
              {t(
                'This conversation and all its messages will be removed permanently.',
                'এই আলোচনা এবং এর সব মেসেজ স্থায়ীভাবে মুছে যাবে।'
              )}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="h-8.5 rounded-lg border border-[#E3E1EE] dark:border-[#2C2D47] bg-white dark:bg-[#1D1E34] px-3.5 text-[12px] font-semibold text-[#42425A] dark:text-[#C5C4DC] hover:bg-[#F5F4FA] transition cursor-pointer"
              >
                {t('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-8.5 rounded-lg bg-[#E11D48] px-3.5 text-[12px] font-semibold text-white shadow-xs hover:bg-[#D01740] active:scale-95 transition cursor-pointer"
              >
                {t('Delete', 'মুছে ফেলুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
