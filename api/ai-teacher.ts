import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

function sanitizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl) return 'https://widsraiveayakfturkdh.supabase.co';
  let clean = rawUrl.trim().replace(/^["']|["']$/g, '').trim();
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `https://${clean}`;
  }
  clean = clean.replace(/\/+$/, '').replace(/\/(auth|rest)\/v\d+.*$/i, '').replace(/\/+$/, '');
  return clean || 'https://widsraiveayakfturkdh.supabase.co';
}

function sanitizeSupabaseKey(rawKey?: string): string {
  if (!rawKey) return 'sb_publishable_juieP4oEwxQ-yU7lfpKXng_muEi53GK';
  return rawKey.trim().replace(/^["']|["']$/g, '').trim();
}

const SUPABASE_URL = sanitizeSupabaseUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
);
const SUPABASE_ANON_KEY = sanitizeSupabaseKey(
  process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function getServerSupabase(userToken?: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    ...(userToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${userToken}`,
            },
          },
        }
      : {}),
  });
}

function safeParseJson(rawText: string): any {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function isTransientGeminiError(err: any): boolean {
  const status = Number(err?.status ?? err?.code ?? 0);
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('resource_exhausted') ||
    msg.includes('unavailable') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

function isAllowedCorsOrigin(origin: string, req: VercelRequest): boolean {
  try {
    const parsed = new URL(origin);
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (hostHeader && parsed.host === hostHeader) return true;
    const hostname = parsed.hostname.toLowerCase();
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.run.app') ||
      hostname.endsWith('.vercel.app')
    );
  } catch {
    return false;
  }
}

function parseBodySafely(rawBody: unknown): Record<string, any> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof rawBody === 'object' ? (rawBody as Record<string, any>) : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin && isAllowedCorsOrigin(origin, req)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
    return;
  }

  try {
    const anonSupabase = getServerSupabase();
    let authenticatedUserId: string | null = null;
    let userToken: string | undefined = undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]?.trim();
      if (token && token !== 'undefined' && token !== 'null') {
        try {
          const { data: authData, error: authError } = await anonSupabase.auth.getUser(token);
          if (!authError && authData?.user?.id) {
            authenticatedUserId = authData.user.id;
            userToken = token;
          }
        } catch (e) {
          console.warn('[Vercel AI Teacher Auth notice]:', e);
        }
      }
    }

    const body = parseBodySafely(req.body);
    const { skillId: rawSkillId, currentStepId, message, conversationHistory, quickAction, topic, language, userName: reqUserName } = body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Missing or empty message parameter.', code: 'BAD_REQUEST' });
      return;
    }

    const trimmedMessage = message.trim().slice(0, 2500);
    const dbClient = getServerSupabase(userToken);

    let skill: any = null;
    let resolvedSkillId: string | null = null;

    if (rawSkillId && typeof rawSkillId === 'string' && rawSkillId !== 'All topics' && rawSkillId !== 'general') {
      try {
        const { data: exactSkill } = await dbClient
          .from('skills')
          .select('id, name, description, difficulty, avg_days')
          .eq('id', rawSkillId)
          .maybeSingle();

        if (exactSkill) {
          skill = exactSkill;
          resolvedSkillId = exactSkill.id;
        } else {
          const cleanName = String(rawSkillId)
            .replace(/^skill[-_]?/i, '')
            .replace(/[-_]/g, ' ')
            .trim()
            .toLowerCase();

          const { data: allSkills } = await dbClient
            .from('skills')
            .select('id, name, description, difficulty, avg_days');

          if (allSkills && allSkills.length > 0 && cleanName) {
            const matched = allSkills.find(s => {
              const sName = String(s.name || '').toLowerCase();
              return sName === cleanName || sName.includes(cleanName) || cleanName.includes(sName);
            });
            if (matched) {
              skill = matched;
              resolvedSkillId = matched.id;
            }
          }
        }
      } catch (e) {
        console.warn('[Vercel Supabase skills notice]:', e);
      }
    }

    let steps: any[] = [];
    if (resolvedSkillId) {
      try {
        const { data: rawSteps } = await dbClient
          .from('roadmap_steps')
          .select('*')
          .eq('skill_id', resolvedSkillId)
          .order('step_order', { ascending: true });

        steps = (rawSteps || []).map((row: any) => {
          let detailsObj: any = null;
          if (row.details) {
            try {
              detailsObj = typeof row.details === 'string' ? JSON.parse(row.details) : row.details;
            } catch {
              if (typeof row.details === 'string' && (row.details.includes('drive.google.com') || row.details.startsWith('http'))) {
                detailsObj = { drive_link: row.details };
              }
            }
          }
          return {
            id: row.id,
            skill_id: row.skill_id,
            title: row.title,
            description: row.description || '',
            step_order: Number(row.step_order) || 1,
            resource_link: row.resource_link || detailsObj?.resource_link || undefined,
            drive_link: row.drive_link || detailsObj?.drive_link || undefined
          };
        });
      } catch (e) {
        console.warn('[Vercel Supabase roadmap_steps notice]:', e);
      }
    }

    let resources: any[] = [];
    if (resolvedSkillId) {
      try {
        const { data: rawResources } = await dbClient
          .from('skill_resources')
          .select('id, title, type, format, url')
          .eq('skill_id', resolvedSkillId);
        resources = rawResources || [];
      } catch (e) {
        console.warn('[Vercel Supabase skill_resources notice]:', e);
      }
    }

    let userProgress: any = null;
    if (resolvedSkillId && authenticatedUserId) {
      try {
        const { data: up } = await dbClient
          .from('user_progress')
          .select('*')
          .eq('user_id', authenticatedUserId)
          .eq('skill_id', resolvedSkillId)
          .maybeSingle();
        userProgress = up;
      } catch (e) {
        console.warn('[Vercel Supabase user_progress notice]:', e);
      }
    }

    let profile: any = null;
    if (authenticatedUserId) {
      try {
        const { data: p } = await dbClient
          .from('profiles')
          .select('full_name, department')
          .eq('id', authenticatedUserId)
          .maybeSingle();
        profile = p;
      } catch (e) {
        console.warn('[Vercel Supabase profiles notice]:', e);
      }
    }

    const studentFullName = profile?.full_name || (typeof reqUserName === 'string' && reqUserName.trim()) || 'Student';
    const studentDept = profile?.department || 'CSE';

    const isCompleted = userProgress?.status === 'completed';
    const completedStepOrders: number[] = isCompleted
      ? steps.map(s => s.step_order)
      : Array.isArray(userProgress?.steps_completed)
        ? userProgress.steps_completed
        : [];

    const completedSteps = steps.filter(s => completedStepOrders.includes(s.step_order));
    const incompleteSteps = steps.filter(s => !completedStepOrders.includes(s.step_order));

    let focusedStep = null;
    if (steps.length > 0) {
      if (currentStepId && typeof currentStepId === 'string' && currentStepId.trim().length > 0) {
        focusedStep = steps.find(s => s.id === currentStepId.trim()) || null;
      }
      if (!focusedStep) {
        focusedStep = incompleteSteps.length > 0 ? incompleteSteps[0] : steps[0];
      }
    }

    const isValidHttpUrl = (urlStr?: string | null): boolean =>
      Boolean(urlStr && typeof urlStr === 'string' && (urlStr.startsWith('http://') || urlStr.startsWith('https://')));

    const verifiedResourcesForStep: Array<{ title: string; url: string; format?: string; type?: string }> = [];
    if (isValidHttpUrl(focusedStep?.drive_link)) {
      verifiedResourcesForStep.push({
        title: `${focusedStep!.title} (Lecture Notes / Google Drive PDF)`,
        url: focusedStep!.drive_link!,
        format: 'drive',
        type: 'document'
      });
    }
    if (isValidHttpUrl(focusedStep?.resource_link)) {
      verifiedResourcesForStep.push({
        title: `${focusedStep!.title} (Official Documentation / Reference)`,
        url: focusedStep!.resource_link!,
        format: 'link',
        type: 'reference'
      });
    }
    for (const r of resources.slice(0, 3)) {
      if (isValidHttpUrl(r.url) && !verifiedResourcesForStep.some(vr => vr.url === r.url)) {
        verifiedResourcesForStep.push({
          title: r.title,
          url: r.url,
          format: r.format || 'link',
          type: r.type || 'reference'
        });
      }
    }

    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!geminiApiKey) {
      res.status(503).json({
        success: false,
        error: 'AI Teacher service is temporarily unavailable (Gemini API key is not configured on the server).',
        code: 'API_KEY_MISSING'
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const sanitizedHistory: Array<{ role: 'user' | 'model'; text: string }> = [];
    if (Array.isArray(conversationHistory)) {
      for (const turn of conversationHistory.slice(-10)) {
        if (turn && typeof turn.text === 'string' && (turn.role === 'user' || turn.role === 'assistant' || turn.role === 'model')) {
          const role = (turn.role === 'assistant' || turn.role === 'model') ? 'model' : 'user';
          const text = turn.text.trim().slice(0, 4000);
          if (!text || (role === 'user' && text === trimmedMessage)) continue;

          const lastTurn = sanitizedHistory[sanitizedHistory.length - 1];
          if (!lastTurn || lastTurn.role !== role) {
            sanitizedHistory.push({ role, text });
          }
        }
      }
    }
    if (sanitizedHistory.length > 0 && sanitizedHistory[sanitizedHistory.length - 1].role === 'user') {
      sanitizedHistory.pop();
    }

    const systemInstruction = `You are Pragati AI Teacher — an expert-level Computer Science educator, senior software engineer, technical mentor, and university academic instructor for CSE students.

1. INTENT DISCIPLINE FIRST:
- If the question is a DEFINITION / FULL FORM / MEANING (e.g. "HTML er full form ki?", "What is HTML?", "API ki?", "Pointer ki?"):
  -> Give a direct, concise, accurate definition.
  -> DO NOT generate code blocks.
  -> DO NOT generate HTML landing pages or downloadable artifacts.
  -> You MUST set "visual": null and "code_snippet": null.
- If the question is a CONCEPTUAL EXPLANATION:
  -> Explain directly with mechanisms and trade-offs. Set "visual": null.
- If the question is a CODE REQUEST:
  -> Include a clean inline code block with clear explanations of critical parts. Set "visual": null.
- For DEBUGGING:
  -> 1) Identify root cause, 2) Explain why it happens, 3) Show corrected code, 4) Explain the fix. Set "visual": null.
- ONLY if "${trimmedMessage}" explicitly asks to generate/create a downloadable file, project, webpage, or PDF document (e.g. "landing page baniye dao", "file create kore dao", "create a file", "make a PDF"):
  -> Set "visual": { "type": "code" | "html" | "document" | "visual", "title": "filename", "content": "..." }.
- For all other questions (definitions, explanations, normal code requests): MUST set "visual": null.

2. COMPLETE, COMPILABLE & RUNNABLE CODE QUALITY:
- Every code example (C, Python, Java, JS, etc.) MUST be complete and compilable/runnable where appropriate, including all required headers (e.g. #include <stdio.h>) and standard imports. Never omit essential headers or generate incomplete snippets when full solutions are needed.
- For factorial in C: Always clearly explain the base cases (0! = 1 and 1! = 1), handle negative input appropriately (e.g. return -1 or validate n < 0 as undefined in natural factorial), and explicitly mention the limitation of 32-bit signed int (overflows at n >= 13; recommend unsigned long long up to n = 20, or BigInt/GMP for larger).
- NEVER claim that code was executed or run unless it was actually executed. Present execution results accurately as expected / theoretical outputs.

3. LANGUAGE:
- Match student language: natural Bangla (Bengali script) with English technical terms for Bangla/Banglish queries, clear English for English queries.`;

    let modeInstruction = '';
    if (quickAction === 'explain') {
      modeInstruction = `\nACTIVE MODE — EXPLAIN SIMPLY (DETAILED):
- Explain the concept in rich, crystal-clear detail from first principles so the student builds complete intuition.
- Break the answer into logical step-by-step sections with simple real-world analogies and clear examples.
- Cover all key aspects thoroughly without omitting important details, matching the student's preferred language.`;
    } else if (quickAction === 'code') {
      modeInstruction = `\nACTIVE MODE — CODE FOCUS:
- Focus primarily on writing clean, complete, compilable/runnable code with all required headers/imports and proper structure.
- Keep surrounding explanation concise and focused directly on how the code works, key edge cases, and expected output (in Bangla or English as requested).
- Only create a downloadable "visual" file if the user explicitly requested creating a file/project; otherwise put the complete code in inline Markdown or code_snippet.`;
    } else if (quickAction === 'deep_think') {
      modeInstruction = `\nACTIVE MODE — DEEP THINKING:
- Apply deep, rigorous first-principles technical analysis before answering.
- Explicitly examine underlying mechanisms, boundary/edge cases, time and space complexity, potential pitfalls, and engineering trade-offs.
- Verify logical steps and calculations carefully so every detail is solid and thorough.`;
    }

    const userPromptText = `<student_context>
Name: ${studentFullName}
Department: ${studentDept}
Active Track: ${skill?.name || 'General CSE'}
</student_context>

${quickAction ? `<requested_action>\n${quickAction}${modeInstruction}\n</requested_action>\n\n` : ''}${topic && topic !== 'All topics' ? `<topic_focus>\n${topic}\n</topic_focus>\n\n` : ''}${language ? `<preferred_language>\n${language}\n</preferred_language>\n\n` : ''}<current_question>
${trimmedMessage}
</current_question>

<final_instruction>
Answer the student's question "${trimmedMessage}" accurately following the Intent Classification rules and any active mode above.
In the JSON response:
- "answer": Your expert answer in clean Markdown.
- "current_topic": Specific topic title.
- "teaching_mode": "explanation", "example", "practice", or "hint".
- "visual": ONLY provide an object here if the student EXPLICITLY requested creating a file, landing page, or PDF document. Otherwise MUST BE null.
</final_instruction>`;

    const contents: any[] = [];
    for (const h of sanitizedHistory) {
      contents.push({ role: h.role, parts: [{ text: h.text }] });
    }
    contents.push({ role: 'user', parts: [{ text: userPromptText }] });

    let rawResult: any = null;
    const candidateModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

    for (const modelName of candidateModels) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const config: any = {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: { type: Type.STRING },
                teaching_mode: { type: Type.STRING },
                current_topic: { type: Type.STRING },
                related_step_title: { type: Type.STRING, nullable: true },
                practice_question: { type: Type.STRING, nullable: true },
                hint: { type: Type.STRING, nullable: true },
                code_snippet: { type: Type.STRING, nullable: true },
                code_language: { type: Type.STRING, nullable: true },
                visual: {
                  type: Type.OBJECT,
                  nullable: true,
                  properties: {
                    type: { type: Type.STRING },
                    title: { type: Type.STRING, nullable: true },
                    content: { type: Type.STRING, nullable: true }
                  }
                },
                suggested_followups: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['answer', 'teaching_mode', 'current_topic']
            }
          };

          if (modelName === 'gemini-4-hydrogen') {
            config.thinkingConfig = {
              thinkingLevel: quickAction === 'deep_think' ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM
            };
          } else {
            config.temperature = 0.2;
          }

          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config
          });

          if (response.text) {
            rawResult = safeParseJson(response.text);
            break;
          }
        } catch (e: any) {
          console.warn(`[Vercel API Model ${modelName} attempt ${attempt + 1} notice]:`, e?.message || e);
          if (attempt === 0 && isTransientGeminiError(e)) {
            await new Promise((r) => setTimeout(r, 450 + Math.random() * 250));
            continue;
          }
          break;
        }
      }
      if (rawResult) break;
    }

    if (!rawResult) {
      res.status(503).json({
        success: false,
        error: 'The AI Teacher service is temporarily unavailable due to high demand. Please try asking your question again in a moment.',
        code: 'AI_SERVICE_UNAVAILABLE'
      });
      return;
    }

    let matchedStepTitle: string | null = null;
    if (rawResult.related_step_title && steps.length > 0) {
      const found = steps.find(s =>
        s.title.toLowerCase().trim() === String(rawResult.related_step_title).toLowerCase().trim() ||
        s.title.toLowerCase().includes(String(rawResult.related_step_title).toLowerCase()) ||
        String(rawResult.related_step_title).toLowerCase().includes(s.title.toLowerCase())
      );
      if (found) matchedStepTitle = found.title;
    }

    const relevantResources = (matchedStepTitle && matchedStepTitle !== 'General Track')
      ? verifiedResourcesForStep
      : [];

    const requestId = (typeof body.requestId === 'string' && body.requestId) ? body.requestId : crypto.randomUUID();

    res.status(200).json({
      success: true,
      requestId,
      data: {
        ...rawResult,
        related_step_title: matchedStepTitle,
        verified_resources: relevantResources
      }
    });
  } catch (err: any) {
    console.error('[Vercel AI Teacher Handler error]:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Internal Server Error',
      code: 'SERVER_ERROR'
    });
  }
}
