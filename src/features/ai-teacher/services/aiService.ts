import type { ChatMessage, Language, TopicFilter } from '../types';
import { buildSystemPrompt } from './systemPrompt';
import { supabase } from '../../../lib/supabase';
import { extFor, uid } from '../lib/utils';

export interface StreamParams {
  history: ChatMessage[];
  topic: TopicFilter;
  language: Language;
  userName: string;
  skillId?: string;
  currentStepId?: string;
  quickAction?: string;
  requestId?: string;
  signal?: AbortSignal;
  onToken: (chunk: string) => void;
  onResponseMeta?: (meta: { hasVisualArtifact: boolean; visual?: any; currentTopic?: string }) => void;
}

function messageText(m: ChatMessage): string {
  const files = (m.attachments ?? [])
    .map((a) => `\n\n[Attached file: ${a.name}]\n\`\`\`\n${a.content}\n\`\`\``)
    .join('');
  return m.content + files;
}

function formatTeacherResponse(tData: any, fallbackReply?: string): string {
  if (!tData) return fallbackReply || '';

  let text = tData.answer || fallbackReply || '';

  // 1. Explicit visual artifact response (when visual !== null and explicitly requested)
  if (tData.visual && typeof tData.visual === 'object') {
    const vType = (tData.visual.type || 'document').toLowerCase();
    const vTitle = tData.visual.title || (tData.current_topic ? `${tData.current_topic}` : 'Artifact');
    const vContent = tData.visual.content || '';

    if (vType === 'visual') {
      const visualBody = typeof vContent === 'object' ? JSON.stringify(vContent) : vContent;
      text += `\n\n\`\`\`visual\n${visualBody}\n\`\`\``;
    } else if (vType === 'html') {
      const htmlFilename = vTitle.endsWith('.html') ? vTitle : `${vTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.html`;
      text += `\n\n\`\`\`html title="${htmlFilename}"\n${vContent}\n\`\`\``;
    } else if (vType === 'code') {
      const lang = (tData.code_language || 'python').toLowerCase();
      const codeFilename = `${vTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${extFor(lang)}`;
      text += `\n\n\`\`\`${lang} title="${codeFilename}"\n${vContent || tData.code_snippet || ''}\n\`\`\``;
    } else {
      // document / notes / cheat sheet
      const docFilename = (vTitle.endsWith('.md') || vTitle.endsWith('.pdf')) ? vTitle : `${vTitle}.md`;
      text += `\n\n\`\`\`document title="${docFilename}"\n${vContent}\n\`\`\``;
    }
  }

  // 2. Practice Question / Challenge: ONLY when in practice/quiz mode
  if (
    (tData.teaching_mode === 'practice' || tData.teaching_mode === 'quiz') &&
    tData.practice_question &&
    typeof tData.practice_question === 'string' &&
    !text.includes(tData.practice_question.slice(0, 30))
  ) {
    text += `\n\n> 🎯 **Practice Challenge**: ${tData.practice_question}${tData.hint ? `\n> 💡 **Hint**: ${tData.hint}` : ''}`;
  }

  // 3. Sources block: ONLY grounded verified resources that actually relate to the topic
  if (Array.isArray(tData.verified_resources) && tData.verified_resources.length > 0 && !text.includes('```sources')) {
    const sourceTitles = tData.verified_resources
      .map((r: any) => r.title || r.url)
      .filter((s: any): s is string => typeof s === 'string' && s.trim().length > 0);
    if (sourceTitles.length > 0) {
      text += `\n\n\`\`\`sources\n${JSON.stringify(sourceTitles.slice(0, 4))}\n\`\`\``;
    }
  }

  // 4. Follow-ups block: Clean suggested follow-ups
  if (Array.isArray(tData.suggested_followups) && tData.suggested_followups.length > 0 && !text.includes('```followups')) {
    const followups = tData.suggested_followups
      .filter((q: any): q is string => typeof q === 'string' && q.trim().length > 0)
      .slice(0, 3);
    if (followups.length > 0) {
      text += `\n\n\`\`\`followups\n${JSON.stringify(followups)}\n\`\`\``;
    }
  }

  return text;
}

export async function streamAnswer(p: StreamParams): Promise<void> {
  const lastUser = [...p.history].reverse().find((m) => m.role === 'user');
  const currentQuestion = lastUser ? messageText(lastUser) : '';
  
  // Prior conversation history (strictly excluding the current user question)
  const priorHistory = p.history.slice(0, Math.max(0, p.history.length - 1));
  const usablePrior = priorHistory
    .filter((m) => m.content.trim() || (m.attachments?.length ?? 0) > 0)
    .slice(-10);

  const system = buildSystemPrompt({ topic: p.topic, language: p.language, userName: p.userName });
  const requestId = p.requestId || uid();

  try {
    // 1. Safely get a valid Supabase auth token (never fail or hang if session storage is quirky)
    let token: string | undefined = undefined;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;
      if (session?.access_token) {
        const expiresAtMs = (session.expires_at ?? 0) * 1000;
        if (expiresAtMs && expiresAtMs < Date.now() + 30_000) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
          token = refreshed?.session?.access_token || undefined;
        } else {
          token = session.access_token;
        }
      }
    } catch {
      token = undefined;
    }

    const payload = JSON.stringify({
      requestId,
      system,
      topic: p.topic,
      language: p.language,
      userName: p.userName,
      skillId: p.skillId,
      currentStepId: p.currentStepId,
      quickAction: p.quickAction,
      message: currentQuestion,
      conversationHistory: usablePrior.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: messageText(m)
      })),
      stream: true
    });

    const callTeacherApi = () =>
      fetch('/api/ai-teacher', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: payload,
        signal: p.signal
      });

    // 2. Call server-side /api/ai-teacher endpoint (with 1 automatic retry on transient 5xx spikes)
    let response = await callTeacherApi();
    if (!response.ok && [500, 502, 503, 504].includes(response.status) && !p.signal?.aborted) {
      await new Promise((r) => setTimeout(r, 500));
      if (!p.signal?.aborted) {
        response = await callTeacherApi();
      }
    }

    if (response.ok) {
      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      // Live SSE streaming response
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          if (p.signal?.aborted) {
            await reader.cancel().catch(() => {});
            return;
          }
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const evt = JSON.parse(jsonStr);
              if (evt.token) {
                p.onToken(evt.token);
              } else if (evt.error) {
                p.onToken(`⚠️ **Service Notice:** ${evt.error}`);
              } else if (evt.done) {
                await reader.cancel().catch(() => {});
                return;
              }
            } catch {
              // ignore partial/non-JSON SSE lines
            }
          }
        }
        return;
      }

      // JSON fallback response
      const data = await response.json();
      if (data && data.success === false) {
        p.onToken(`⚠️ **Service Notice:** ${data.error || 'The AI Teacher service is temporarily unavailable.'} Please try again in a moment.`);
        return;
      }

      const hasVisual = Boolean(data?.data?.visual);
      p.onResponseMeta?.({ hasVisualArtifact: hasVisual, visual: data?.data?.visual, currentTopic: data?.data?.current_topic });

      const reply = formatTeacherResponse(data.data, data.reply);
      if (reply) {
        p.onToken(reply);
        return;
      }
    }

    const rawErrText = await response.text().catch(() => '');
    let errJson: any = null;
    try {
      errJson = rawErrText ? JSON.parse(rawErrText) : null;
    } catch {
      errJson = null;
    }
    const errorMsg = errJson?.error || `AI Teacher service responded with status ${response.status}`;
    p.onToken(`⚠️ **Service Notice:** ${errorMsg} Please try asking your question again in a moment.`);
  } catch (err: any) {
    if (p.signal?.aborted) return;
    console.error('[streamAnswer Exception]:', err?.message || err);
    p.onToken(`⚠️ **Notice:** Unable to connect to the AI Teacher service (${err?.message || 'Network error'}). Please check your connection and try again.`);
  }
}
