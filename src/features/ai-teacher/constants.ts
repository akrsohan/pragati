import type { Topic } from './types';

export const GROUNDED_TEXT = "Grounded in Pragati's verified guidelines · Zero hallucinated links";

export const TOPICS: { id: Topic; desc: string; color: string }[] = [
  { id: 'DSA', desc: 'Arrays, trees, graphs, algorithms', color: '#6E5CF6' },
  { id: 'OS', desc: 'Processes, memory, deadlock', color: '#F97316' },
  { id: 'DBMS', desc: 'SQL, normalization, transactions', color: '#10B981' },
  { id: 'Networks', desc: 'TCP/IP, routing, OSI model', color: '#0EA5E9' },
  { id: 'OOP', desc: 'Classes, inheritance, design', color: '#EC4899' },
  { id: 'AI/ML', desc: 'Models, data, learning', color: '#8B5CF6' },
  { id: 'Web Dev', desc: 'Frontend, backend, APIs', color: '#F59E0B' },
  { id: 'Career', desc: 'Internship, CV, interviews', color: '#14B8A6' },
];

export const topicColor = (t: string): string => TOPICS.find((x) => x.id === t)?.color ?? '#6E5CF6';

export type ComposerModeId = 'explain' | 'code' | 'deep_think';
export type QuickActionId = 'explain' | 'code' | 'quiz' | 'hint' | 'deep_think';

export const QUICK_ACTIONS: {
  id: QuickActionId;
  label: string;
  color: string;
  /** used when the user already typed a question */
  prefix: string;
  /** used when there is no typed text but a chat already exists */
  follow: string;
}[] = [
  {
    id: 'explain',
    label: 'Explain Simply',
    color: '#F97316',
    prefix: 'Explain simply: ',
    follow: 'Explain your last answer in a much simpler, detailed way, using an everyday analogy.',
  },
  {
    id: 'code',
    label: 'Code Example',
    color: '#6E5CF6',
    prefix: 'Show a code example: ',
    follow: 'Show a complete, runnable code example for your last answer.',
  },
  {
    id: 'deep_think',
    label: 'Deep Thinking',
    color: '#10B981',
    prefix: 'Think deeply and analyze: ',
    follow: 'Analyze the deeper mechanisms, edge cases, and trade-offs of your last answer.',
  },
  {
    id: 'quiz',
    label: 'Practice Quiz',
    color: '#10B981',
    prefix: 'Give me a practice quiz question on: ',
    follow: 'Give me one practice quiz question on this topic. Do not reveal the answer yet.',
  },
  {
    id: 'hint',
    label: 'Get Hint',
    color: '#FB923C',
    prefix: 'Give me a hint (not the full answer) for: ',
    follow: 'Give me a hint for the last question, without revealing the full answer.',
  },
];

export interface StarterCardItem {
  id: string;
  icon: 'bookOpen' | 'code' | 'sparkles';
  title: string;
  desc: string;
  prompt: string;
  topic: Topic;
  actionId: QuickActionId;
}

export const STARTER_CARDS: StarterCardItem[] = [
  {
    id: 'explain-concepts',
    icon: 'bookOpen',
    title: 'Explain Concepts',
    desc: 'Clear step-by-step breakdowns in Bangla + English with intuitive analogies.',
    prompt: 'Explain Process vs Thread in Operating Systems simply with a real-life example.',
    topic: 'OS',
    actionId: 'explain',
  },
  {
    id: 'code-debug',
    icon: 'code',
    title: 'Code & Examples',
    desc: 'Complete, runnable C, Python, and DSA implementations with edge-case notes.',
    prompt: 'Write a complete, runnable C program for recursive factorial and explain base case & integer overflow.',
    topic: 'DSA',
    actionId: 'code',
  },
  {
    id: 'practice-quiz',
    icon: 'sparkles',
    title: 'Practice Quizzes',
    desc: 'Challenge yourself with university exam questions and step-by-step hints.',
    prompt: 'Give me a practice quiz question on DBMS Normalization (1NF, 2NF, 3NF) without revealing the answer yet.',
    topic: 'DBMS',
    actionId: 'quiz',
  },
];

export interface PromptStarterCategory {
  category: string;
  accent: string;
  items: { title: string; topic: Topic; prompt: string }[];
}

export const PROMPT_STARTERS: PromptStarterCategory[] = [
  {
    category: 'Core CSE Concepts',
    accent: '#6E5CF6',
    items: [
      { title: 'Process vs Thread in OS', topic: 'OS', prompt: 'Compare Process and Thread in Operating Systems with a simple real-world analogy.' },
      { title: 'TCP 3-Way Handshake', topic: 'Networks', prompt: 'Explain the TCP 3-way handshake step by step and why it is needed.' },
      { title: 'ACID Properties in DBMS', topic: 'DBMS', prompt: 'Explain ACID properties in database transactions with clear examples.' },
    ],
  },
  {
    category: 'Programming & DSA',
    accent: '#F97316',
    items: [
      { title: 'Binary Search in C & Python', topic: 'DSA', prompt: 'Show complete binary search code in C and explain its time complexity.' },
      { title: 'OOP Polymorphism Explained', topic: 'OOP', prompt: 'Explain compile-time vs runtime polymorphism in OOP with a clean code example.' },
      { title: 'How to Start Competitive Programming', topic: 'DSA', prompt: 'How do I start competitive programming as a CSE beginner? Give a structured step-by-step plan.' },
    ],
  },
  {
    category: 'Quizzes & Exam Prep',
    accent: '#10B981',
    items: [
      { title: 'OS Deadlock Quiz', topic: 'OS', prompt: 'Quiz me on the 4 necessary conditions for Deadlock in OS. Do not show the answer yet.' },
      { title: 'SQL Joins Practice', topic: 'DBMS', prompt: 'Give me a practice SQL problem comparing INNER JOIN and LEFT JOIN.' },
    ],
  },
  {
    category: 'Career & Projects',
    accent: '#0EA5E9',
    items: [
      { title: 'Final Year Project Ideas', topic: 'Career', prompt: 'Suggest 5 practical final-year CSE project ideas with modern tech stacks.' },
      { title: 'Software Internship CV Tips', topic: 'Career', prompt: 'How should a 3rd-year CSE student structure a resume for a software engineering internship?' },
    ],
  },
];

export const TRY_ASKING = [
  'How do I start competitive programming?',
  'Process vs thread',
  'Best final year project ideas',
];

export const LANGUAGES = ['Bangla + English', 'English', 'Bangla'] as const;
