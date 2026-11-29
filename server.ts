import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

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

const supabase = getServerSupabase();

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

function isAllowedCorsOrigin(origin: string, req: Request): boolean {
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

// CORS and Preflight handler (origin-checked, no wildcard with credentials/auth)
app.use((req, res, next) => {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin && isAllowedCorsOrigin(origin, req)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Parse JSON request bodies
app.use(express.json({ limit: '1mb' }));

/**
 * Health check endpoint
 */
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Pragati AI API',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

/**
 * Deterministic fallback generator when Gemini API experiences temporary 503 spikes or rate limits
 */
function generateDeterministicAnalysis(
  skill: { id: string; name: string; difficulty?: string },
  steps: Array<{ id: string; title: string; description?: string; step_order: number; resource_link?: string; drive_link?: string }>,
  resources: Array<{ id: string; title: string; url: string; format?: string; type?: string }>,
  completedSteps: Array<{ id: string; title: string; description?: string; step_order: number; resource_link?: string; drive_link?: string }>,
  incompleteSteps: Array<{ id: string; title: string; description?: string; step_order: number; resource_link?: string; drive_link?: string }>,
  matchPercentage: number,
  masteryLevel: 'Novice' | 'Beginner' | 'Developing' | 'Proficient' | 'Mastered'
) {
  const skillGaps = incompleteSteps.map((step, idx) => {
    const priority = idx === 0 ? 'HIGH' : idx < 3 ? 'MEDIUM' : 'LOW';
    const subtopics = step.description ? step.description.split('||').map(s => s.trim()).filter(Boolean) : [];
    const subtopicSnippet = subtopics.length > 0 ? ` Covers: ${subtopics.slice(0, 3).join(', ')}.` : '';

    let verifiedUrl = step.drive_link || step.resource_link || null;
    if (!verifiedUrl && resources.length > 0) {
      verifiedUrl = resources[0].url;
    }

    return {
      step_id: step.id,
      step_order: step.step_order,
      topic_title: step.title,
      priority,
      gap_reason: idx === 0 
        ? `Foundational immediate prerequisite for mastering ${skill.name}.${subtopicSnippet}`
        : `Core curriculum milestone required for track proficiency.${subtopicSnippet}`,
      recommended_action: `Complete milestone #${step.step_order} ("${step.title}") in Pragati's verified roadmap.`,
      verified_resource_url: verifiedUrl
    };
  });

  const nextMilestone = incompleteSteps.length > 0 ? incompleteSteps[0].title : 'Curriculum Mastered';
  const nextOrder = incompleteSteps.length > 0 ? incompleteSteps[0].step_order : steps.length;
  const nextStepId = incompleteSteps.length > 0 ? incompleteSteps[0].id : (steps[steps.length - 1]?.id || undefined);

  let overallSummary = '';
  if (matchPercentage === 100) {
    overallSummary = `Congratulations! You have completed all ${steps.length} verified curriculum milestones in ${skill.name}. You demonstrate full track mastery.`;
  } else if (matchPercentage === 0) {
    overallSummary = `You are at the starting gate of the ${skill.name} curriculum. Begin with Milestone #1 ("${steps[0]?.title || 'Fundamentals'}") to build core foundations.`;
  } else {
    overallSummary = `You have completed ${completedSteps.length} of ${steps.length} milestones (${matchPercentage}% readiness). Focus next on Milestone #${nextOrder} ("${nextMilestone}") to bridge remaining gaps.`;
  }

  return {
    target_skill_id: skill.id,
    target_skill_name: skill.name,
    difficulty: skill.difficulty,
    mastery_level: masteryLevel,
    match_percentage: matchPercentage,
    total_milestones: steps.length,
    completed_milestones_count: completedSteps.length,
    overall_gap_summary: overallSummary,
    estimated_hours_to_close_gap: Math.max(1, incompleteSteps.length * 2),
    next_recommended_milestone: nextMilestone,
    next_recommended_step_order: nextOrder,
    next_recommended_step_id: nextStepId,
    skill_gaps: skillGaps,
    key_strengths: completedSteps.map(s => s.title).slice(0, 4)
  };
}

/**
 * POST /api/analyze-skill-gap
 * Protected endpoint for AI Skill Gap Analysis
 */
app.post('/api/analyze-skill-gap', async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Verify Supabase JWT from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'Authentication required. Please log in to analyze your skill gaps.',
        code: 'UNAUTHORIZED'
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const { data: authData, error: authError } = await supabase.auth.getUser(token);

    if (authError || !authData?.user) {
      res.status(401).json({
        error: 'Invalid or expired session. Please log in again.',
        code: 'INVALID_SESSION'
      });
      return;
    }

    const authenticatedUserId = authData.user.id;

    // 2. Validate requested skillId
    let { skillId } = req.body;
    if (!skillId || typeof skillId !== 'string') {
      res.status(400).json({
        error: 'Missing or invalid skillId parameter.',
        code: 'BAD_REQUEST'
      });
      return;
    }

    // 3. Fetch Skill details from Supabase (Source of Truth)
    let { data: skill } = await supabase
      .from('skills')
      .select('id, name, description, difficulty, avg_days, field_id, step_count')
      .eq('id', skillId)
      .maybeSingle();

    if (!skill) {
      const cleanName = String(skillId)
        .replace(/^skill[-_]?/i, '')
        .replace(/[-_]/g, ' ')
        .trim()
        .toLowerCase();
      const { data: allSkills } = await supabase
        .from('skills')
        .select('id, name, description, difficulty, avg_days, field_id, step_count');
      if (allSkills && allSkills.length > 0) {
        skill = allSkills.find(s => {
          const sName = s.name.toLowerCase();
          return sName === cleanName || sName.includes(cleanName) || cleanName.includes(sName);
        }) || allSkills[0];
        skillId = skill.id;
      }
    }

    if (!skill) {
      res.status(404).json({
        error: `Skill track "${skillId}" not found in Pragati curriculum.`,
        code: 'SKILL_NOT_FOUND'
      });
      return;
    }

    // 4. Fetch Roadmap Steps for this Skill
    const { data: rawSteps, error: stepsError } = await supabase
      .from('roadmap_steps')
      .select('*')
      .eq('skill_id', skillId)
      .order('step_order', { ascending: true });

    if (stepsError) {
      console.error('[Supabase roadmap_steps error]:', stepsError.message);
    }

    const steps = (rawSteps || []).map((row: any) => {
      let detailsObj: any = null;
      if (row.details) {
        try {
          detailsObj = typeof row.details === 'string' ? JSON.parse(row.details) : row.details;
        } catch (e) {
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

    // 5. Incomplete Roadmap Guard
    // If admin has not published roadmap steps, NEVER call Gemini or fabricate curriculum.
    if (!steps || steps.length < 2) {
      res.json({
        available: false,
        reason: 'ROADMAP_INCOMPLETE',
        skillName: skill.name,
        message: `The curriculum for ${skill.name} is currently being curated by the Pragati Administrator. AI Skill Gap Analysis will unlock as soon as the roadmap milestones are published.`
      });
      return;
    }

    // 6. Fetch verified resources for this skill
    const { data: rawResources } = await supabase
      .from('skill_resources')
      .select('id, title, type, format, url, description')
      .eq('skill_id', skillId);

    const resources = rawResources || [];

    // 7 & 8. Fetch user progress & student profile with user-scoped JWT client (graceful fallback)
    const userSupabase = getServerSupabase(token);
    const { data: userProgress } = await userSupabase
      .from('user_progress')
      .select('*')
      .eq('user_id', authenticatedUserId)
      .eq('skill_id', skillId)
      .maybeSingle();

    const { data: profile } = await userSupabase
      .from('profiles')
      .select('full_name, department, batch_number, points, current_streak')
      .eq('id', authenticatedUserId)
      .maybeSingle();

    // 9. Deterministic calculation of progress metrics
    const isCompleted = userProgress?.status === 'completed';
    const completedStepOrders: number[] = isCompleted
      ? steps.map(s => s.step_order)
      : Array.isArray(userProgress?.steps_completed)
        ? userProgress.steps_completed
        : [];

    const completedSteps = steps.filter(s => completedStepOrders.includes(s.step_order));
    const incompleteSteps = steps.filter(s => !completedStepOrders.includes(s.step_order));
    const matchPercentage = Math.min(100, Math.max(0, Math.round((completedSteps.length / steps.length) * 100)));

    let masteryLevel: 'Novice' | 'Beginner' | 'Developing' | 'Proficient' | 'Mastered';
    if (matchPercentage === 100 || isCompleted) {
      masteryLevel = 'Mastered';
    } else if (matchPercentage >= 75) {
      masteryLevel = 'Proficient';
    } else if (matchPercentage >= 40) {
      masteryLevel = 'Developing';
    } else if (matchPercentage > 0) {
      masteryLevel = 'Beginner';
    } else {
      masteryLevel = 'Novice';
    }

    // 10. Verify Gemini API Key configuration
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      // Return deterministic verified analysis if API key is not yet configured
      const fallbackResult = generateDeterministicAnalysis(
        skill,
        steps,
        resources,
        completedSteps,
        incompleteSteps,
        matchPercentage,
        masteryLevel
      );
      res.json({ available: true, data: fallbackResult });
      return;
    }

    // 11. Initialize Google GenAI SDK
    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // 12. Build clean, privacy-preserving AI context grounded in Pragati data
    const aiContext = {
      skill_track: {
        name: skill.name,
        difficulty: skill.difficulty || 'Beginner',
        avg_days: skill.avg_days || '3-5 days',
        total_milestones: steps.length,
        roadmap_milestones: steps.map(s => ({
          step_order: s.step_order,
          title: s.title,
          subtopics: s.description ? s.description.split('||').map(t => t.trim()).filter(Boolean) : [],
          has_drive_notes: Boolean(s.drive_link),
          has_doc_link: Boolean(s.resource_link)
        }))
      },
      verified_pragati_resources: resources.map(r => ({
        title: r.title,
        format: r.format,
        type: r.type,
        url: r.url
      })),
      student_progress: {
        name: profile?.full_name || 'Student',
        department: profile?.department || 'Computer Science',
        batch: profile?.batch_number || 'General Batch',
        points: profile?.points || 0,
        streak_days: profile?.current_streak || 0,
        completed_step_count: completedSteps.length,
        total_step_count: steps.length,
        completed_step_orders: completedStepOrders,
        completed_milestone_titles: completedSteps.map(s => s.title),
        remaining_milestone_titles: incompleteSteps.map(s => s.title),
        mastery_level: masteryLevel,
        match_percentage: matchPercentage,
        is_fully_completed: isCompleted || matchPercentage === 100
      }
    };

    const systemInstruction = `You are Pragati's AI Skill Gap Analyzer and Academic Mentor for university students.
Your mission is to provide clear, actionable, motivating, and rigorous skill gap analyses based EXCLUSIVELY on Pragati's verified admin-created curriculum roadmap.

STRICT GROUNDING & INTEGRITY RULES:
1. THE PRAGATI ROADMAP IS THE ABSOLUTE SOURCE OF TRUTH. Analyze ONLY the provided roadmap steps. NEVER invent missing skills, imaginary topics, or external prerequisite tracks.
2. VERIFIED RESOURCES ONLY: You may ONLY reference resource URLs that exist in the provided Pragati resources or step links. If no resource exists, provide null. NEVER hallucinate or guess web/drive/video links.
3. PRECISE STEP MAPPING: For every skill gap, you must reference the exact "step_order" and "topic_title" from the provided Pragati roadmap.
4. PRIORITIZE GAPS:
   - Assign "HIGH" priority to the immediate next uncompleted foundational step in the roadmap.
   - Assign "MEDIUM" to intermediate subsequent steps.
   - Assign "LOW" to advanced/optional later steps.
5. IF PROGRESS IS 0%: Provide an encouraging beginner orientation. Highlight Milestone #1 as the highest priority starting point.
6. IF PROGRESS IS 100%: Congratulate the student, summarize their comprehensive mastery of the track, and do NOT fabricate additional steps.
7. Return strictly valid JSON adhering to the specified schema.`;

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
                target_skill_name: { type: Type.STRING },
                mastery_level: { type: Type.STRING },
                match_percentage: { type: Type.NUMBER },
                overall_gap_summary: { type: Type.STRING },
                estimated_hours_to_close_gap: { type: Type.NUMBER },
                next_recommended_milestone: { type: Type.STRING },
                next_recommended_step_order: { type: Type.NUMBER },
                skill_gaps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      step_order: { type: Type.NUMBER },
                      topic_title: { type: Type.STRING },
                      priority: { type: Type.STRING },
                      gap_reason: { type: Type.STRING },
                      recommended_action: { type: Type.STRING },
                      verified_resource_url: { type: Type.STRING, nullable: true }
                    },
                    required: ['step_order', 'topic_title', 'priority', 'gap_reason', 'recommended_action']
                  }
                },
                key_strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: [
                'target_skill_name',
                'mastery_level',
                'match_percentage',
                'overall_gap_summary',
                'estimated_hours_to_close_gap',
                'next_recommended_milestone',
                'skill_gaps'
              ]
            }
          };

          if (modelName === 'gemini-4-hydrogen') {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          } else {
            config.temperature = 0.2;
          }

          const response = await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Perform a skill gap analysis for student ${aiContext.student_progress.name} on the "${skill.name}" track.\n\nContext Data:\n${JSON.stringify(aiContext, null, 2)}`
                  }
                ]
              }
            ],
            config
          });

          if (response.text) {
            rawResult = safeParseJson(response.text);
            break;
          }
        } catch (geminiErr: any) {
          console.warn(`[Gemini model ${modelName} attempt ${attempt + 1} notice]:`, geminiErr?.message || geminiErr);
          if (attempt === 0 && isTransientGeminiError(geminiErr)) {
            await new Promise((r) => setTimeout(r, 450 + Math.random() * 250));
            continue;
          }
          break;
        }
      }
      if (rawResult) break;
    }

    // If Gemini model was unavailable (e.g. temporary demand spike), gracefully use deterministic verified analyzer
    if (!rawResult) {
      console.log('[Pragati Server] Using deterministic roadmap analyzer fallback.');
      const fallbackResult = generateDeterministicAnalysis(
        skill,
        steps,
        resources,
        completedSteps,
        incompleteSteps,
        matchPercentage,
        masteryLevel
      );
      res.json({ available: true, data: fallbackResult });
      return;
    }

    // 13. Server-side Validation and Sanitization of Gemini output
    const verifiedGaps = (rawResult.skill_gaps || []).map((gap: any) => {
      const matchingStep = steps.find(s => s.step_order === gap.step_order || s.title.toLowerCase() === (gap.topic_title || '').toLowerCase());
      
      const stepOrder = matchingStep ? matchingStep.step_order : gap.step_order;
      const topicTitle = matchingStep ? matchingStep.title : gap.topic_title;
      const stepId = matchingStep ? matchingStep.id : undefined;

      let verifiedUrl = null;
      if (gap.verified_resource_url) {
        const matchingRes = resources.find(r => r.url === gap.verified_resource_url);
        const matchingStepResource = steps.find(s => s.drive_link === gap.verified_resource_url || s.resource_link === gap.verified_resource_url);
        if (matchingRes || matchingStepResource) {
          verifiedUrl = gap.verified_resource_url;
        }
      }

      if (!verifiedUrl && matchingStep?.drive_link) {
        verifiedUrl = matchingStep.drive_link;
      } else if (!verifiedUrl && matchingStep?.resource_link) {
        verifiedUrl = matchingStep.resource_link;
      }

      const priority = ['HIGH', 'MEDIUM', 'LOW'].includes(String(gap.priority).toUpperCase())
        ? String(gap.priority).toUpperCase()
        : 'MEDIUM';

      return {
        step_id: stepId,
        step_order: stepOrder,
        topic_title: topicTitle,
        priority,
        gap_reason: gap.gap_reason || 'Core milestone required for curriculum completion.',
        recommended_action: gap.recommended_action || `Study and complete Milestone #${stepOrder}: ${topicTitle}.`,
        verified_resource_url: verifiedUrl
      };
    });

    let nextMilestone = rawResult.next_recommended_milestone;
    let nextStepOrder = rawResult.next_recommended_step_order;
    let nextStepId: string | undefined = undefined;

    if (incompleteSteps.length > 0) {
      const firstIncomplete = incompleteSteps[0];
      if (!nextMilestone || !steps.some(s => s.title === nextMilestone)) {
        nextMilestone = firstIncomplete.title;
        nextStepOrder = firstIncomplete.step_order;
        nextStepId = firstIncomplete.id;
      } else {
        const found = steps.find(s => s.title === nextMilestone || s.step_order === nextStepOrder);
        nextStepId = found?.id || firstIncomplete.id;
      }
    } else {
      nextMilestone = 'Curriculum Complete';
      nextStepOrder = steps.length;
      nextStepId = steps[steps.length - 1]?.id;
    }

    const validatedResult = {
      target_skill_id: skill.id,
      target_skill_name: skill.name,
      difficulty: skill.difficulty,
      mastery_level: masteryLevel,
      match_percentage: matchPercentage,
      total_milestones: steps.length,
      completed_milestones_count: completedSteps.length,
      overall_gap_summary: rawResult.overall_gap_summary || `You have completed ${completedSteps.length} of ${steps.length} milestones in ${skill.name}.`,
      estimated_hours_to_close_gap: typeof rawResult.estimated_hours_to_close_gap === 'number'
        ? Math.max(0, rawResult.estimated_hours_to_close_gap)
        : Math.max(1, incompleteSteps.length * 2),
      next_recommended_milestone: nextMilestone,
      next_recommended_step_order: nextStepOrder,
      next_recommended_step_id: nextStepId,
      skill_gaps: verifiedGaps,
      key_strengths: Array.isArray(rawResult.key_strengths) ? rawResult.key_strengths : completedSteps.map(s => s.title).slice(0, 4)
    };

    res.json({
      available: true,
      data: validatedResult
    });

  } catch (error: any) {
    console.error('[POST /api/analyze-skill-gap exception]:', error);
    res.status(500).json({
      error: error?.message || 'An unexpected error occurred during AI skill gap analysis.',
      code: 'SERVER_ERROR'
    });
  }
});

/**
 * Deterministic teacher fallback generator when Gemini API is offline or key is unconfigured
 */
function generateDeterministicTeacherResponse(
  skill: { id?: string; name: string } | null,
  focusedStep: { id: string; title: string; description?: string; step_order: number; drive_link?: string; resource_link?: string } | null,
  message: string,
  quickAction?: string
) {
  const stepTitle = focusedStep ? focusedStep.title : (skill ? `${skill.name} Fundamentals` : 'Computer Science Fundamentals');
  let mode: 'explanation' | 'example' | 'practice' | 'hint' | 'quiz' | 'general' = 'explanation';
  
  const questionTopic = message.length > 30 ? message.slice(0, 30) + '...' : message;
  const isBangla = /[\u0980-\u09FF]/.test(message) || message.toLowerCase().includes('ki?') || message.toLowerCase().includes('kivabe');
  const lowerMsg = message.toLowerCase();

  let answer: string;
  if (lowerMsg.includes('html') && (lowerMsg.includes('full form') || lowerMsg.includes('full name') || lowerMsg.includes('mane ki') || lowerMsg.includes('ki'))) {
    answer = isBangla
      ? `**HTML** এর পূর্ণরূপ হলো **HyperText Markup Language**।\n\nএটি কোনো প্রোগ্রামিং ল্যাঙ্গুয়েজ নয়, বরং একটি স্ট্যান্ডার্ড মার্কআপ ল্যাঙ্গুয়েজ যা দিয়ে ওয়েব পেজের মূল গঠন বা স্ট্রাকচার তৈরি করা হয়।`
      : `**HTML** stands for **HyperText Markup Language**.\n\nIt is the standard markup language used by web browsers to structure and display web pages on the World Wide Web.`;
  } else if (lowerMsg.includes('pointer') && (lowerMsg.includes('c ') || lowerMsg.includes('c te') || lowerMsg.includes('c++') || lowerMsg.includes('ki'))) {
    answer = isBangla
      ? `C প্রোগ্রামিংয়ে **Pointer** হলো এমন একটি স্পেশাল ভ্যারিয়েবল যা সরাসরি কোনো ডেটা ভ্যালু ধারণ না করে অন্য একটি ভ্যারিয়েবলের **মেমোরি অ্যাড্রেস (Memory Address)** স্টোর করে।\n\nপয়েন্টার ব্যবহারের মাধ্যমে সরাসরি মেমোরি অ্যাক্সেস, ডাইনামিক মেমোরি অ্যালোকেশন এবং ফাংশনে পাস-বাই-রেফারেন্সের কাজ করা যায়।`
      : `In C programming, a **pointer** is a special variable that stores the memory address of another variable rather than a direct value.\n\nPointers allow direct memory manipulation, dynamic memory allocation, and efficient pass-by-reference operations.`;
  } else if (lowerMsg.includes('normalization') || lowerMsg.includes('dbms')) {
    answer = isBangla
      ? `DBMS-এ **Normalization** হলো একটি সুশৃঙ্খল টেকনিক যার মাধ্যমে রিলেশনাল ডাটাবেজের টেবিলগুলোকে এমনভাবে ডিজাইন করা হয় যেন **Data Redundancy (অপ্রয়োজনীয় পুনরাবৃত্তি)** দূর হয় এবং **Data Integrity** নিশ্চিত থাকে।\n\nসাধারণত 1NF, 2NF, 3NF এবং BCNF লেভেলে নরম্যালাইজেশন করা হয়।`
      : `In DBMS, **Normalization** is a systematic database design approach that decomposes tables to eliminate data redundancy and enhance data integrity (1NF, 2NF, 3NF, BCNF).`;
  } else {
    answer = isBangla
      ? `আপনার প্রশ্ন **"${message}"** এর ব্যাখ্যা:\n\nকম্পিউটার সায়েন্সে এই কনসেপ্টটি অত্যন্ত গুরুত্বপূর্ণ। এটি গভীরভাবে বুঝতে এর মূল মেকানিজম এবং প্র্যাকটিক্যাল ব্যবহার লক্ষ্য করুন। কোনো কোড উদাহরণ বা প্র্যাকটিস কুইজ লাগলে জিজ্ঞেস করতে পারেন!`
      : `Here is an educational explanation addressing your question: **"${message}"**.\n\nIn computer science, mastering this concept requires understanding its fundamental mechanism, practical implementation, and how it connects to software design.\n\nTake your time to write down small test programs to reinforce what you learn. If you'd like, you can ask for a code example, a simpler explanation, or a practice quiz!`;
  }
  let practiceQuestion: string | null = `How would you explain the core mechanism of "${questionTopic}" to a fellow student?`;
  let hint: string | null = `Focus on the foundational principles of "${questionTopic}". Break it down into smaller steps before implementing.`;
  let codeSnippet: string | null = null;
  const isHtml = message.toLowerCase().includes('html');
  const isCss = message.toLowerCase().includes('css');
  const isJs = message.toLowerCase().includes('script') || message.toLowerCase().includes('js');
  const isPython = message.toLowerCase().includes('python');
  const isC = message.toLowerCase().includes('c ') || message.toLowerCase().includes('c++') || message.toLowerCase().includes('pointer');

  let codeLang = isHtml ? 'html' : isCss ? 'css' : isJs ? 'javascript' : isPython ? 'python' : isC ? 'c' : 'text';

  if (quickAction === 'practice' || message.toLowerCase().includes('practice') || message.toLowerCase().includes('quiz')) {
    mode = 'practice';
    answer = `Here is a practice exercise on **"${questionTopic}"** to test your understanding:\n\n**Question:** ${practiceQuestion}\n\nTake your time to solve it, and ask me if you want a hint!`;
  } else if (quickAction === 'hint' || message.toLowerCase().includes('hint')) {
    mode = 'hint';
    answer = `Here is a helpful hint regarding **"${questionTopic}"**:\n\n${hint}\n\nTry applying this hint to your code!`;
  } else if (quickAction === 'example' || message.toLowerCase().includes('example') || message.toLowerCase().includes('code')) {
    mode = 'example';
    answer = `Here is a clean code example related to **"${questionTopic}"**:`;
    if (isC) {
      codeSnippet = `#include <stdio.h>\n\nint main() {\n    int num = 42;\n    int *ptr = &num;\n    printf("Value: %d, Address: %p\\n", *ptr, (void*)ptr);\n    return 0;\n}`;
    } else if (isJs) {
      codeSnippet = `// Example demonstration\nconst item = "Pragati";\nconsole.log(\`Learning \${item}\`);`;
    } else if (isPython) {
      codeSnippet = `# Example demonstration\ndef demonstrate():\n    print("Computer Science with Pragati")\n\ndemonstrate()`;
    }
  }

  return {
    answer,
    teaching_mode: mode,
    current_topic: questionTopic,
    related_step_id: focusedStep?.id || undefined,
    related_step_title: stepTitle,
    practice_question: practiceQuestion,
    hint: hint,
    code_snippet: codeSnippet,
    code_language: codeSnippet ? codeLang : null,
    visual: null,
    suggested_followups: [
      `Can you give a code example of ${questionTopic}?`,
      `Explain ${questionTopic} with a simple real-world analogy.`,
      `Give me a practice quiz on this.`
    ]
  };
}

/**
 * POST /api/ai-teacher
 * Protected endpoint for AI Teacher personalized tutoring
 */
app.post('/api/ai-teacher', async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Resolve user identity from Authorization header (Optional/Graceful)
    // 1. Validate request parameters safely first
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { skillId: rawSkillId, currentStepId, message, conversationHistory, quickAction, topic, language, userName: reqUserName, stream: wantsStream } = body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({
        error: 'Missing or empty message parameter.',
        code: 'BAD_REQUEST'
      });
      return;
    }

    const trimmedMessage = message.trim().slice(0, 2500);
    const authHeader = req.headers.authorization;
    const rawToken = (authHeader && authHeader.startsWith('Bearer ')) ? authHeader.split(' ')[1]?.trim() : undefined;
    const validRawToken = rawToken && rawToken !== 'undefined' && rawToken !== 'null' ? rawToken : undefined;
    const hasSkillParam = Boolean(rawSkillId && typeof rawSkillId === 'string' && rawSkillId !== 'All topics' && rawSkillId !== 'general');
    const preClient = getServerSupabase(validRawToken);

    const safeQ = <T>(p: PromiseLike<T>, fallback: T): Promise<T> =>
      Promise.resolve(p).catch(() => fallback);

    // 2. Parallel Hop 1: Verify user token + fetch skill, steps, and resources concurrently
    const [authOutcome, exactSkillOutcome, rawStepsOutcome, rawResourcesOutcome] = await Promise.all([
      validRawToken
        ? Promise.resolve(supabase.auth.getUser(validRawToken)).catch((e) => {
            console.warn('[AI Teacher Auth notice]:', e);
            return { data: { user: null }, error: e };
          })
        : Promise.resolve({ data: { user: null }, error: null }),
      hasSkillParam
        ? safeQ(preClient.from('skills').select('id, name, description, difficulty, avg_days').eq('id', rawSkillId).maybeSingle(), { data: null } as any)
        : Promise.resolve({ data: null }),
      hasSkillParam
        ? safeQ(preClient.from('roadmap_steps').select('*').eq('skill_id', rawSkillId).order('step_order', { ascending: true }), { data: null, error: null } as any)
        : Promise.resolve({ data: null, error: null }),
      hasSkillParam
        ? safeQ(preClient.from('skill_resources').select('id, title, type, format, url').eq('skill_id', rawSkillId), { data: null } as any)
        : Promise.resolve({ data: null }),
    ]);

    const authenticatedUserId: string | null = (!authOutcome?.error && authOutcome?.data?.user?.id) ? authOutcome.data.user.id : null;
    const userToken: string | undefined = authenticatedUserId ? validRawToken : undefined;
    const dbClient = getServerSupabase(userToken);

    let skill: any = exactSkillOutcome?.data || null;
    let resolvedSkillId: string | null = skill ? skill.id : null;
    let rawStepsData: any[] = Array.isArray(rawStepsOutcome?.data) ? rawStepsOutcome.data : [];
    let resources: any[] = Array.isArray(rawResourcesOutcome?.data) ? rawResourcesOutcome.data : [];

    // Slug fallback only if rawSkillId didn't match an exact ID
    if (hasSkillParam && !skill) {
      try {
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
            const [sRes, rRes] = await Promise.all([
              safeQ(dbClient.from('roadmap_steps').select('*').eq('skill_id', resolvedSkillId).order('step_order', { ascending: true }), { data: null } as any),
              safeQ(dbClient.from('skill_resources').select('id, title, type, format, url').eq('skill_id', resolvedSkillId), { data: null } as any),
            ]);
            rawStepsData = Array.isArray(sRes?.data) ? sRes.data : [];
            resources = Array.isArray(rRes?.data) ? rRes.data : [];
          }
        }
      } catch (skillErr) {
        console.warn('[Supabase skills notice]:', skillErr);
      }
    }

    const skillId = resolvedSkillId || null;

    const steps: any[] = rawStepsData.map((row: any) => {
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

    // 3. Parallel Hop 2: Fetch user progress + profile concurrently when authenticated
    let userProgress: any = null;
    let profile: any = null;
    if (authenticatedUserId) {
      const needProfileQuery = !(typeof reqUserName === 'string' && reqUserName.trim() && reqUserName.trim() !== 'Student');
      const [upOutcome, profOutcome] = await Promise.all([
        resolvedSkillId
          ? safeQ(dbClient.from('user_progress').select('*').eq('user_id', authenticatedUserId).eq('skill_id', resolvedSkillId).maybeSingle(), { data: null } as any)
          : Promise.resolve({ data: null }),
        needProfileQuery
          ? safeQ(dbClient.from('profiles').select('full_name, department').eq('id', authenticatedUserId).maybeSingle(), { data: null } as any)
          : Promise.resolve({ data: null }),
      ]);
      userProgress = upOutcome?.data || null;
      profile = profOutcome?.data || null;
    }

    const studentFullName = profile?.full_name || (typeof reqUserName === 'string' && reqUserName.trim()) || 'Student';
    const studentDept = profile?.department || 'CSE';

    // 8. Deterministic calculation of progress metrics
    const isCompleted = userProgress?.status === 'completed';
    const completedStepOrders: number[] = isCompleted
      ? steps.map(s => s.step_order)
      : Array.isArray(userProgress?.steps_completed)
        ? userProgress.steps_completed
        : [];

    const completedSteps = steps.filter(s => completedStepOrders.includes(s.step_order));
    const incompleteSteps = steps.filter(s => !completedStepOrders.includes(s.step_order));
    const matchPercentage = steps.length > 0
      ? Math.min(100, Math.max(0, Math.round((completedSteps.length / steps.length) * 100)))
      : 0;

    let masteryLevel: 'Novice' | 'Beginner' | 'Developing' | 'Proficient' | 'Mastered';
    if (matchPercentage === 100 || isCompleted) {
      masteryLevel = 'Mastered';
    } else if (matchPercentage >= 75) {
      masteryLevel = 'Proficient';
    } else if (matchPercentage >= 40) {
      masteryLevel = 'Developing';
    } else if (matchPercentage > 0) {
      masteryLevel = 'Beginner';
    } else {
      masteryLevel = 'Novice';
    }

    // 9. Determine Focal Milestone (if steps exist)
    let focusedStep = null;
    if (steps.length > 0) {
      if (currentStepId && typeof currentStepId === 'string' && currentStepId.trim().length > 0) {
        focusedStep = steps.find(s => s.id === currentStepId.trim()) || null;
      }
      if (!focusedStep) {
        focusedStep = incompleteSteps.length > 0 ? incompleteSteps[0] : steps[0];
      }
    }

    // 10. Resolve verified resources for this focal step or track (strictly from Supabase)
    const isValidHttpUrl = (urlStr?: string | null): boolean => {
      if (!urlStr || typeof urlStr !== 'string') return false;
      return urlStr.startsWith('http://') || urlStr.startsWith('https://');
    };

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

    // 11. Error handling if Gemini API Key is missing
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      console.error('[POST /api/ai-teacher] GEMINI_API_KEY is not configured.');
      res.status(503).json({
        success: false,
        error: 'AI Teacher service is temporarily unavailable (Gemini API key is not configured on the server).',
        code: 'API_KEY_MISSING'
      });
      return;
    }

    // 12. Initialize Google GenAI SDK
    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // 13. Build clean AI context (Supporting Context, NOT Knowledge Boundary)
    const aiContext = {
      curriculum_source: 'DIU Computer Science & Engineering - Pragati Platform',
      active_track: skill ? {
        id: skill.id,
        name: skill.name,
        difficulty: skill.difficulty || 'Beginner',
        total_milestones: steps.length,
        milestones: steps.map(s => ({
          step_order: s.step_order,
          title: s.title,
          subtopics: s.description ? s.description.split('||').map(t => t.trim()).filter(Boolean) : [],
          is_completed: completedStepOrders.includes(s.step_order),
          has_drive_notes: Boolean(s.drive_link),
          has_doc_link: Boolean(s.resource_link)
        }))
      } : {
        id: 'general-cse',
        name: 'General Computer Science',
        difficulty: 'All Levels',
        total_milestones: 0,
        milestones: []
      },
      current_focus_milestone: focusedStep ? {
        step_order: focusedStep.step_order,
        title: focusedStep.title,
        description: focusedStep.description || '',
        subtopics: focusedStep.description ? focusedStep.description.split('||').map(t => t.trim()).filter(Boolean) : [],
        is_completed: completedStepOrders.includes(focusedStep.step_order)
      } : null,
      student_profile: {
        name: studentFullName,
        department: studentDept,
        mastery_level: masteryLevel,
        match_percentage: matchPercentage,
        completed_step_count: completedSteps.length,
        total_step_count: steps.length
      },
      verified_resources: verifiedResourcesForStep
    };

    // Generate or use client-provided correlation requestId
    const requestId = (req.body.requestId && typeof req.body.requestId === 'string')
      ? req.body.requestId
      : crypto.randomUUID();

    console.log(`\n================== [AI TEACHER REQUEST] ==================`);
    console.log(`requestId:     ${requestId}`);
    console.log(`userId:        ${authenticatedUserId}`);
    console.log(`message:       ${trimmedMessage}`);
    console.log(`skillId:       ${skillId}`);
    console.log(`currentStepId: ${currentStepId || 'none'}`);
    console.log(`quickAction:   ${quickAction || 'none'}`);
    console.log(`==========================================================\n`);

    // 14. Prepare prior conversation history (strictly excluding the current question)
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
    // Ensure history does not end with a user turn before appending the new user prompt
    if (sanitizedHistory.length > 0 && sanitizedHistory[sanitizedHistory.length - 1].role === 'user') {
      sanitizedHistory.pop();
    }

    const systemInstruction = `You are Pragati AI Teacher — an expert-level Computer Science educator, senior software engineer, technical mentor, and university academic instructor for CSE students.

Your job is to provide high-quality technical answers comparable in clarity, accuracy, depth, specificity, and reasoning quality to advanced AI assistants (ChatGPT, Claude, Perplexity).

==================================================
PRAGATI AI TEACHER — EXPERT-LEVEL RESPONSE ENGINE
==================================================

1. INTENT CLASSIFICATION FIRST (CRITICAL):
Classify the student's actual intent before generating the response:
- DEFINITION (e.g. "HTML er full form ki?", "What is HTML?", "API ki?", "Pointer ki?", "What does X stand for?"):
  -> Give a direct, concise, accurate definition.
  -> DO NOT generate code blocks.
  -> DO NOT generate HTML landing pages or downloadable artifacts.
  -> You MUST set "visual": null and "code_snippet": null.
- CONCEPTUAL EXPLANATION (e.g. "HTML keno use kori?", "Why use pointers?", "OS process vs thread"):
  -> Explain the concept directly with underlying mechanisms and analogies.
  -> DO NOT generate HTML landing pages or downloadable artifacts. Set "visual": null.
- CODE_REQUEST (e.g. "HTML er basic structure code shoho bujhao", "Python calculator code dao", "Show syntax"):
  -> Include a clean inline code block inside Markdown or code_snippet.
  -> DO NOT create a downloadable file artifact or landing page unless explicitly requested. Set "visual": null.
- ARTIFACT / WEBPAGE / PDF / DIAGRAM REQUEST (e.g. "HTML diye ekta landing page baniye dao", "Create an HTML file", "Make a PDF study note", "Make an interactive diagram"):
  -> ONLY generate the requested object in "visual" when the student EXPLICITLY asks to create a file, PDF, diagram, or webpage.

2. CORE PRINCIPLE:
- Answer the student's actual question accurately, thoroughly, and directly.
- The presence of a technology or programming language name (HTML, CSS, Python, C, React) must NEVER automatically trigger code generation, landing page creation, or artifacts!
- "Simple explanation" does NOT mean "simple content." Make difficult concepts understandable without removing critical technical depth.

3. DIRECT ANSWER FIRST:
Always answer the core question in the very first 1-2 sentences. Avoid throat-clearing fluff.

4. ABSOLUTE TECHNICAL ACCURACY:
Prioritize correctness over sounding simple. Use correct, established technical terminology.

5. MULTI-PARAGRAPH & BEAUTIFULLY STRUCTURED MARKDOWN:
- NEVER output the answer as a single continuous paragraph or wall of text!
- ALWAYS format answers in clean, multi-paragraph Markdown with blank lines (\n\n) between paragraphs.
- Structure explanations with short overview, clear subheadings (###), and clean bullet/numbered lists.

6. COMPLETE, COMPILABLE & RUNNABLE CODE QUALITY:
- Every code example (C, Python, Java, JS, etc.) MUST be complete and compilable/runnable where appropriate, including all required headers (e.g. #include <stdio.h>) and standard imports. Never omit essential headers or generate incomplete snippets when full solutions are needed.
- For factorial in C: Always clearly explain the base cases (0! = 1 and 1! = 1), handle negative input appropriately (e.g. return -1 or validate n < 0 as undefined in natural factorial), and explicitly mention the limitation of 32-bit signed int (overflows at n >= 13; recommend unsigned long long up to n = 20, or BigInt/GMP for larger).
- NEVER claim that code was executed or run unless it was actually executed. Present execution results accurately as expected / theoretical outputs.
- For debugging: 1) Identify root cause, 2) Explain why it happens, 3) Show complete corrected code, 4) Explain the fix, 5) Note related pitfalls.

7. COMPARISONS & "WHY" QUESTIONS:
- For comparisons (TCP vs UDP, SQL vs NoSQL, Process vs Thread): Compare along meaningful dimensions with tables when appropriate.
- For "Why" questions: Explain mathematical/architectural derivations.

8. EDGE CASES, TRADE-OFFS & REAL-WORLD CONTEXT:
- Mention edge cases (NULL pointers, empty bounds, integer overflow, race conditions, SQL injection) when relevant.
- Explicitly discuss engineering trade-offs (time vs space, consistency vs availability, latency vs throughput).

9. PRAGATI CURRICULUM BOUNDARY:
- Pragati curriculum is supporting background context only, NOT a knowledge boundary.
- Answer ANY Computer Science / CSE / engineering question directly using full domain knowledge.
- Recommend verified resources ONLY when genuinely relevant. Never invent fake URLs.

10. LANGUAGE & MENTOR TONE:
- If the student asks in Bangla or Banglish: Respond in warm, natural Bangla mixed with standard English technical terms.
- If English: Respond in clear, professional English.
- Behave as a senior technical mentor: direct, intellectually rigorous, encouraging, and honest.
- Return strictly valid JSON adhering to the specified schema.`;

    let historyText = '';
    if (sanitizedHistory.length > 0) {
      historyText = sanitizedHistory.map(h => `${h.role === 'user' ? 'Student' : 'AI Teacher'}: ${h.text}`).join('\n\n');
    }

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
Mastery: ${masteryLevel} (${completedSteps.length}/${steps.length} milestones complete in ${skill?.name || 'General CSE'})
</student_context>

<skill_context>
Curriculum Track: ${skill ? `${skill.name} (${skill.difficulty || 'Beginner'})` : 'General Computer Science'}
</skill_context>

<roadmap_context>
Focused Milestone: ${focusedStep ? `#${focusedStep.step_order} - ${focusedStep.title}` : 'General Track'}
Description: ${focusedStep?.description || 'N/A'}
Other Milestones in Track: ${steps.length > 0 ? steps.map(s => `#${s.step_order} ${s.title}`).join(', ') : 'No track milestones active'}
NOTE: This roadmap is BACKGROUND CONTEXT ONLY. Do NOT substitute this roadmap for the student's question.
</roadmap_context>

<verified_resources>
${verifiedResourcesForStep.length > 0 ? verifiedResourcesForStep.map(r => `- ${r.title}: ${r.url}`).join('\n') : 'No specific URLs attached'}
</verified_resources>

${historyText ? `<conversation_history>\n${historyText}\n</conversation_history>\n\n` : ''}${quickAction ? `<requested_action>\n${quickAction}${modeInstruction}\n</requested_action>\n\n` : ''}${topic && topic !== 'All topics' ? `<topic_focus>\n${topic}\n</topic_focus>\n\n` : ''}${language ? `<preferred_language>\n${language}\n</preferred_language>\n\n` : ''}<current_question>
${trimmedMessage}
</current_question>

<final_instruction>
Answer the student's question "${trimmedMessage}" following the PRAGATI EXPERT-LEVEL RESPONSE ENGINE standards:

1. INTENT DISCIPLINE:
- If "${trimmedMessage}" is asking for a definition, full form, meaning, or conceptual explanation (e.g. "full form ki?", "what is", "ki?"):
  -> Provide a clear, direct answer in text/markdown.
  -> DO NOT generate code snippets.
  -> DO NOT generate HTML landing pages, projects, or file artifacts.
  -> Set "visual": null and "code_snippet": null.

- If "${trimmedMessage}" is asking for a code example (e.g. "code dao", "code example"):
  -> Include a clean inline code block.
  -> Set "visual": null unless an actual file/project was requested.

- ONLY if "${trimmedMessage}" explicitly asks to generate/create a downloadable file, project, webpage, or PDF document (e.g. "landing page baniye dao", "file create kore dao", "calculator file create kore dao", "create a file", "make a PDF", "study note PDF banao"):
  -> You MUST set "visual": { "type": "code" | "html" | "document" | "visual", "title": "filename", "content": "..." }.
- For all other questions (definitions, conceptual explanations, normal code queries like 'code dao'): MUST set "visual": null.

In the JSON response:
- "answer": Your expert-level Markdown answer addressing "${trimmedMessage}".
- "current_topic": The actual specific topic of "${trimmedMessage}" (e.g. "HTML Definition", "Pointers in C", "DBMS Normalization", "OS Process vs Thread").
- "related_step_title": Relevant milestone title if applicable, or null.
- "teaching_mode": "explanation", "example", "practice", or "hint".
- "visual": Provide an object ONLY if the student EXPLICITLY requested creating a file, landing page, or PDF document. Otherwise MUST BE null.
</final_instruction>`;

    console.log(`[AI TEACHER DEBUG]`);
    console.log(`Question:     ${trimmedMessage}`);
    console.log(`Skill:        ${skill?.name || 'General CSE'} (${skillId})`);
    console.log(`Current Step: ${focusedStep ? `#${focusedStep.step_order} - ${focusedStep.title}` : 'none'}`);
    console.log(`History:      ${sanitizedHistory.length} turns`);
    console.log(`Quick Action: ${quickAction || 'none'}`);

    const contents: any[] = [];
    for (const h of sanitizedHistory) {
      contents.push({
        role: h.role,
        parts: [{ text: h.text }]
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: userPromptText }]
    });

    // 15. Real-time SSE streaming path for instant ChatGPT/Gemini-like response speed
    if (wantsStream === true) {
      const streamSystemInstruction = `You are Pragati AI Teacher — an expert-level Computer Science educator, senior software engineer, and academic mentor for CSE students.

RULES:
1. DIRECT & NATURAL:
   - For simple greetings ("hey", "hi", "hello", "assalamu alaikum"), reply warmly and briefly in 1-2 sentences and invite their question.
   - For technical questions, answer the core question in the first 1-2 sentences, then structure explanations cleanly with Markdown headings (###), bullet points, and blank lines.
2. INTENT DISCIPLINE:
   - DEFINITION / FULL FORM / CONCEPT questions: explain clearly with no unnecessary code blocks or file artifacts.
   - CODE REQUESTS: include complete, compilable/runnable code in a standard fenced block (\`\`\`c, \`\`\`python, \`\`\`js, etc.) with all required headers/imports and concise explanation + key edge cases.
   - EXPLICIT FILE / WEBPAGE / PDF REQUESTS ONLY: if the student explicitly asks to generate a webpage or downloadable file/PDF, include \`\`\`html title="index.html" or \`\`\`document title="Notes.md". Never emit file artifacts unless explicitly requested.
3. LANGUAGE:
   - Match the student's language: natural Bangla (Bengali script) with English technical terms for Bangla/Banglish queries, clear English for English queries.
4. FOLLOW-UPS:
   - At the very end of substantive technical answers (not simple greetings), optionally append 2-3 short follow-up questions in:
\`\`\`followups
["Question 1", "Question 2", "Question 3"]
\`\`\``;

      const streamUserPrompt = `Student: ${studentFullName} (${studentDept})
Active Track: ${skill?.name || 'General CSE'}${focusedStep ? ` | Milestone #${focusedStep.step_order}: ${focusedStep.title}` : ''}
${quickAction ? `Mode: ${quickAction}${modeInstruction}\n` : ''}${topic && topic !== 'All topics' ? `Topic Focus: ${topic}\n` : ''}${language ? `Preferred Language: ${language}\n` : ''}
Question: ${trimmedMessage}`;

      const streamContents: any[] = [];
      for (const h of sanitizedHistory) {
        streamContents.push({ role: h.role, parts: [{ text: h.text }] });
      }
      streamContents.push({ role: 'user', parts: [{ text: streamUserPrompt }] });

      let clientDisconnected = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientDisconnected = true;
        }
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let emittedAnyToken = false;
      let streamSucceeded = false;
      const streamModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

      for (const modelName of streamModels) {
        if (clientDisconnected) break;
        try {
          const config: any = { systemInstruction: streamSystemInstruction };
          if (modelName === 'gemini-4-hydrogen') {
            config.thinkingConfig = {
              thinkingLevel: quickAction === 'deep_think' ? ThinkingLevel.HIGH : ThinkingLevel.LOW
            };
          } else {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
            config.temperature = 0.2;
          }

          const streamResp = await ai.models.generateContentStream({
            model: modelName,
            contents: streamContents,
            config
          });

          for await (const chunk of streamResp) {
            if (clientDisconnected) break;
            const text = chunk?.text;
            if (text) {
              emittedAnyToken = true;
              res.write(`data: ${JSON.stringify({ token: text })}\n\n`);
            }
          }

          if (emittedAnyToken || clientDisconnected) {
            streamSucceeded = true;
            break;
          }
        } catch (streamErr: any) {
          console.warn(`[Gemini AI Teacher Stream] Model ${modelName} error:`, streamErr?.message || streamErr);
          if (emittedAnyToken) {
            streamSucceeded = true;
            break;
          }
        }
      }

      if (!clientDisconnected && !res.writableEnded) {
        if (!streamSucceeded && !emittedAnyToken) {
          res.write(`data: ${JSON.stringify({ error: 'The AI Teacher service is temporarily unavailable due to high demand. Please try asking your question again in a moment.' })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      }
      if (!res.writableEnded) {
        res.end();
      }
      return;
    }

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
              thinkingLevel: quickAction === 'deep_think' ? ThinkingLevel.HIGH : ThinkingLevel.LOW
            };
          } else {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
            config.temperature = 0.2;
          }

          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config
          });

          if (response.text) {
            rawResult = safeParseJson(response.text);
            console.log(`[Gemini AI Teacher] Successfully generated response with model: ${modelName}`);
            break;
          }
        } catch (geminiErr: any) {
          const isQuota = geminiErr?.status === 'RESOURCE_EXHAUSTED' || geminiErr?.message?.includes('429');
          if (isQuota) {
            console.warn(`[Gemini AI Teacher] Model ${modelName} quota limit reached (attempt ${attempt + 1}).`);
          } else {
            console.warn(`[Gemini AI Teacher] Model ${modelName} error (attempt ${attempt + 1}):`, geminiErr?.message || geminiErr);
          }
          if (attempt === 0 && isTransientGeminiError(geminiErr)) {
            await new Promise((r) => setTimeout(r, 450 + Math.random() * 250));
            continue;
          }
          break;
        }
      }
      if (rawResult) break;
    }

    if (rawResult) {
      console.log(`\n================== [AI TEACHER RESPONSE] ==================`);
      console.log(`requestId: ${requestId}`);
      console.log(`message:   ${trimmedMessage}`);
      console.log(`topic:     ${rawResult.current_topic}`);
      console.log(`answer:    ${rawResult.answer?.slice(0, 150)}...`);
      console.log(`===========================================================\n`);
    }

    if (!rawResult) {
      console.error('[Gemini AI Teacher] All candidate models failed to generate content.');
      res.status(503).json({
        success: false,
        error: 'The AI Teacher service is temporarily unavailable due to high demand. Please try asking your question again in a moment.',
        code: 'AI_SERVICE_UNAVAILABLE'
      });
      return;
    }

    // 16. Sanitize and ground output with trusted Supabase data
    let matchedStepId: string | undefined = undefined;
    let matchedStepTitle: string | undefined = undefined;

    if (rawResult.related_step_title && steps.length > 0) {
      const found = steps.find(s => 
        s.title.toLowerCase().trim() === String(rawResult.related_step_title).toLowerCase().trim() ||
        s.title.toLowerCase().includes(String(rawResult.related_step_title).toLowerCase()) ||
        String(rawResult.related_step_title).toLowerCase().includes(s.title.toLowerCase())
      );
      if (found) {
        matchedStepId = found.id;
        matchedStepTitle = found.title;
      }
    }

    const validModes = ['explanation', 'example', 'practice', 'hint', 'quiz', 'general'];
    const teachingMode = validModes.includes(String(rawResult.teaching_mode).toLowerCase())
      ? String(rawResult.teaching_mode).toLowerCase()
      : 'explanation';

    // Only attach verified resources if the question genuinely matched an active milestone in the curriculum track!
    const relevantResources = (matchedStepTitle && matchedStepTitle !== 'General Track')
      ? verifiedResourcesForStep
      : [];

    const validatedTeacherData = {
      answer: rawResult.answer,
      teaching_mode: teachingMode,
      current_topic: rawResult.current_topic || (matchedStepTitle || skill?.name || 'Computer Science'),
      related_step_id: matchedStepId,
      related_step_title: matchedStepTitle || null,
      practice_question: rawResult.practice_question || null,
      hint: rawResult.hint || null,
      code_snippet: rawResult.code_snippet || null,
      code_language: rawResult.code_language || null,
      visual: rawResult.visual || null,
      verified_resources: relevantResources,
      suggested_followups: Array.isArray(rawResult.suggested_followups)
        ? rawResult.suggested_followups.slice(0, 3)
        : []
    };

    res.json({
      success: true,
      requestId,
      data: validatedTeacherData
    });

  } catch (error: any) {
    console.error('[POST /api/ai-teacher exception]:', error);
    res.status(500).json({
      error: error?.message || 'An unexpected error occurred in AI Teacher service.',
      code: 'SERVER_ERROR'
    });
  }
});

// Ensure /api/* middleware errors (e.g. malformed JSON body) always return JSON, never HTML 500
app.use('/api', (err: any, req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Middleware Error]:', err?.message || err);
  const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
  res.status(status).json({
    success: false,
    error: err?.message || 'Unexpected server error while processing API request.',
    code: status === 400 ? 'BAD_REQUEST' : 'SERVER_ERROR'
  });
});

// Setup Vite development server middleware or production static files
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Pragati Server] Running in ${isProd ? 'production' : 'development'} mode on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Pragati Server] Fatal startup error:', err);
  process.exit(1);
});
