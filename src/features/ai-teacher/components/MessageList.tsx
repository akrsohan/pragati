import { useEffect, useRef } from 'react';
import type { Artifact, ChatMessage } from '../types';
import { TeacherMessage } from './TeacherMessage';
import { Icon } from './Icons';

interface Props {
  messages: ChatMessage[];
  activeArtifactId: string | null;
  onOpenArtifact: (a: Artifact) => void;
  onFollowUp: (q: string) => void;
  onFeedback: (id: string, f: 'up' | 'down') => void;
}

export function MessageList({ messages, activeArtifactId, onOpenArtifact, onFollowUp, onFeedback }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastLen = messages[messages.length - 1]?.content.length ?? 0;

  useEffect(() => {
    stick.current = true;
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    if (stick.current) endRef.current?.scrollIntoView({ block: 'end' });
  }, [lastLen]);

  return (
    <div
      ref={boxRef}
      onScroll={() => {
        const el = boxRef.current;
        if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      }}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div className="mx-auto w-full max-w-[780px] space-y-5 sm:space-y-6 px-3 py-4 sm:px-5 sm:py-7">
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex flex-col items-end gap-1.5">
              <div className="max-w-[92%] sm:max-w-[76%] whitespace-pre-wrap rounded-2xl rounded-br-[5px] bg-gradient-to-r from-[#6E5CF6] to-[#8370FA] px-3.5 py-2.5 sm:px-4.5 sm:py-3 text-[14px] sm:text-[14.5px] leading-[1.6] text-white shadow-[0_2px_10px_rgba(110,92,246,0.2)] break-words">
                {m.content}
              </div>
              {m.attachments?.map((a) => (
                <span
                  key={a.name}
                  className="flex items-center gap-1.5 rounded-full border border-[#E3E1EE] dark:border-[#2C2D47] bg-[#F5F3FF] dark:bg-[#232142] px-3 py-1 text-[11px] font-semibold text-[#5B4BDB] dark:text-[#A78BFA]"
                >
                  <Icon name="file" className="h-3.5 w-3.5" />
                  <span>{a.name}</span>
                </span>
              ))}
            </div>
          ) : (
            <TeacherMessage
              key={m.id}
              message={m}
              activeArtifactId={activeArtifactId}
              onOpenArtifact={onOpenArtifact}
              onFollowUp={onFollowUp}
              onFeedback={onFeedback}
            />
          ),
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
