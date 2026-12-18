import type { Artifact, Attachment, Chat, Language, TopicFilter } from '../types';
import type { ComposerModeId } from '../constants';
import { Composer } from './Composer';
import { MessageList } from './MessageList';
import { WorkspaceHeader, type WorkspacePanelId } from './WorkspaceHeader';

interface Props {
  chat: Chat;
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
  activeArtifactId: string | null;
  artifactCount: number;
  onToggleLatestArtifact: () => void;
  onOpenArtifact: (a: Artifact) => void;
  onFollowUp: (q: string) => void;
  onFeedback: (id: string, f: 'up' | 'down') => void;
  onNewChat: () => void;
  onOpenPanel: (panel: WorkspacePanelId) => void;
  onCopySummary: () => Promise<boolean> | boolean;
  onMenu: () => void;
  menuClass: string;
  onClose?: () => void;
  theme?: 'light' | 'dark';
}

export function ChatView(p: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#151627]">
      {/* Consistent Inset Workspace Header */}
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
        artifactCount={p.artifactCount}
        onToggleLatestArtifact={p.onToggleLatestArtifact}
        theme={p.theme}
      />

      {/* Scrollable Message Stream */}
      <MessageList
        messages={p.chat.messages}
        activeArtifactId={p.activeArtifactId}
        onOpenArtifact={p.onOpenArtifact}
        onFollowUp={p.onFollowUp}
        onFeedback={p.onFeedback}
      />

      {/* Unified Sticky Composer */}
      <div className="mx-auto w-full max-w-[780px] shrink-0 px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4">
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
          showTrackStrip={false}
        />
      </div>
    </div>
  );
}
