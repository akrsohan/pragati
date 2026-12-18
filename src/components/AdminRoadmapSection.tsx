import React, { useState } from 'react';
import { Skill, RoadmapStep, SkillResource, Field, skillBelongsToField } from '../types';
import { 
  Plus, 
  Trash2, 
  Edit2,
  FileText, 
  Youtube, 
  FolderOpen, 
  Github, 
  Globe, 
  ExternalLink, 
  Database, 
  BookOpen, 
  Layers, 
  RotateCcw,
  Sparkles,
  ChevronDown,
  Upload,
  Link2,
  PlayCircle,
  Video,
  GraduationCap
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export function resolveResourceFormat(r: { format?: string; url?: string; title?: string; type?: string }): 'pdf' | 'drive' | 'youtube' | 'github' | 'article' | 'link' {
  if (r.format === 'pdf' || r.format === 'drive' || r.format === 'youtube' || r.format === 'github' || r.format === 'article') {
    return r.format;
  }
  const u = (r.url || '').toLowerCase();
  const t = (r.title || '').toLowerCase();
  
  if (u.includes('.pdf') || u.includes('/storage/v1/object/public/')) {
    return 'pdf';
  }
  if (u.includes('drive.google.com') || u.includes('docs.google.com')) {
    return 'drive';
  }
  if (
    u.includes('youtube.com') || 
    u.includes('youtu.be') || 
    u.includes('vimeo.com') || 
    u.includes('loom.com') ||
    t.includes('class') ||
    t.includes('tutorial') ||
    t.includes('lecture') ||
    t.includes('video') ||
    t.includes('playlist')
  ) {
    return 'youtube';
  }
  if (u.includes('github.com') || u.includes('gitlab.com')) {
    return 'github';
  }
  if (u.includes('medium.com') || u.includes('dev.to') || u.includes('hashnode.dev') || u.includes('blog.')) {
    return 'article';
  }
  return 'link';
}

interface AdminRoadmapSectionProps {
  skills: Skill[];
  fields: Field[];
  selectedSkillId: string;
  onSelectSkillId: (skillId: string) => void;
  roadmapSteps: Record<string, RoadmapStep[]>;
  skillResources: Record<string, SkillResource[]>;
  onOpenAddStep: () => void;
  onOpenAddResource: () => void;
  onOpenEditStep: (step: RoadmapStep) => void;
  onOpenEditResource: (resource: SkillResource) => void;
  onDeleteStep: (skillId: string, stepId: string) => void;
  onDeleteResource: (resourceId: string, skillId: string) => void;
}

export const AdminRoadmapSection: React.FC<AdminRoadmapSectionProps> = ({
  skills,
  fields,
  selectedSkillId,
  onSelectSkillId,
  roadmapSteps,
  skillResources,
  onOpenAddStep,
  onOpenAddResource,
  onOpenEditStep,
  onOpenEditResource,
  onDeleteStep,
  onDeleteResource
}) => {
  const { t, td, fmtNum, isBn } = useLanguage();
  const [resourceFilter, setResourceFilter] = useState<'all' | 'documents' | 'references'>('all');

  const currentSkill = skills.find(s => s.id === selectedSkillId) || skills[0] || {
    id: '',
    name: 'No Skill Available',
    description: 'Please add skills from the admin panel.',
    icon: '⚡',
    bg_color: '#6c5ce7',
    difficulty: 'Beginner',
    field_id: ''
  };
  const currentSteps = roadmapSteps[currentSkill?.id || ''] || [];
  const currentResources = skillResources[currentSkill?.id || ''] || [];

  const docs = currentResources.filter(r => {
    const fmt = resolveResourceFormat(r);
    return fmt === 'pdf' || fmt === 'drive' || r.type === 'document';
  });
  const refs = currentResources.filter(r => {
    const fmt = resolveResourceFormat(r);
    return fmt !== 'pdf' && fmt !== 'drive' && r.type !== 'document';
  });

  const displayedResources = 
    resourceFilter === 'documents' ? docs :
    resourceFilter === 'references' ? refs :
    currentResources;

  const getFormatBadge = (r: SkillResource) => {
    const fmt = resolveResourceFormat(r);
    switch (fmt) {
      case 'pdf':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-rose-50 text-rose-600 border border-rose-200">
            <FileText className="w-3.5 h-3.5 text-rose-500" />
            {t('PDF Material', 'PDF উপকরণ')}
          </span>
        );
      case 'drive':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
            {t('Google Drive Notes', 'Google Drive নোট')}
          </span>
        );
      case 'youtube':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 shadow-2xs">
            <Youtube className="w-3.5 h-3.5 fill-current text-red-600 shrink-0" />
            <span>{t('Video Class / Lecture', 'ভিডিও ক্লাস / লেকচার')}</span>
          </span>
        );
      case 'github':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-300">
            <Github className="w-3.5 h-3.5" />
            {t('GitHub Repo', 'GitHub রিপো')}
          </span>
        );
      case 'article':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
            <BookOpen className="w-3.5 h-3.5" />
            {t('Article / Blog', 'আর্টিকেল / ব্লগ')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-md bg-purple-50 text-[#6c5ce7] border border-purple-200">
            <Globe className="w-3.5 h-3.5" />
            {t('Official Documentation', 'অফিশিয়াল ডকুমেন্টেশন')}
          </span>
        );
    }
  };

  const getActionLabel = (r: SkillResource) => {
    const fmt = resolveResourceFormat(r);
    switch (fmt) {
      case 'pdf':
        return t('Open PDF File', 'PDF ফাইল খুলুন');
      case 'drive':
        return t('Open Drive Folder', 'Drive ফোল্ডার খুলুন');
      case 'youtube':
        return t('Watch Video Class', 'ভিডিও ক্লাস দেখুন');
      case 'github':
        return t('View Repository', 'রিপোজিটরি দেখুন');
      case 'article':
        return t('Read Article', 'আর্টিকেল পড়ুন');
      default:
        return t('Open Reference', 'রেফারেন্স খুলুন');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Skill Selector & Action Header */}
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-[#23273e]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Skill Selector with styled dropdown and info pill */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0 w-full lg:w-auto">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
              {t('Skill Track:', 'স্কিল ট্র্যাক:')}
            </span>
            
            <div className="relative w-full sm:w-auto sm:min-w-[260px]">
              <select 
                className="w-full appearance-none bg-slate-50 dark:bg-[#101321] hover:bg-slate-100/80 dark:hover:bg-[#181c2e] border border-slate-300 dark:border-[#23273e] hover:border-slate-400 dark:hover:border-slate-600 focus:border-[#6c5ce7] focus:ring-2 focus:ring-[#6c5ce7]/20 rounded-xl py-2.5 pl-3.5 pr-10 text-xs sm:text-sm font-bold text-slate-800 dark:text-white transition-all cursor-pointer outline-none"
                value={selectedSkillId}
                onChange={(e) => onSelectSkillId(e.target.value)}
              >
                {skills.map(s => {
                  const assigned = fields.filter(f => skillBelongsToField(s, f.id));
                  const fieldsText = assigned.map(f => td(f.name)).join(', ') || t('General', 'সাধারণ');
                  return (
                    <option key={s.id} value={s.id}>
                      {td(s.name)} ({fieldsText})
                    </option>
                  );
                })}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 dark:text-slate-400">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>

            {currentSkill && (
              <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800/40 rounded-xl w-full sm:w-auto">
                <span 
                  className="w-6 h-6 rounded-lg text-white font-bold flex items-center justify-center text-xs shadow-2xs shrink-0"
                  style={{ background: currentSkill.bg_color || '#6c5ce7' }}
                >
                  {currentSkill.icon}
                </span>
                <span className="text-xs font-black text-slate-800 dark:text-white">{td(currentSkill.name)}</span>
                <span className="text-[11px] font-bold text-[#6c5ce7] dark:text-purple-300 sm:border-l sm:border-purple-200 dark:sm:border-purple-800/60 sm:pl-2">
                  {fmtNum(currentSteps.length)} {t('Steps', 'ধাপ')} · {fmtNum(currentResources.length)} {t('Materials', 'উপকরণ')}
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenAddStep}
              className="px-3.5 py-2.5 bg-[#6c5ce7] hover:bg-[#5b4bc4] text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Add Step', 'ধাপ যোগ করুন')}</span>
            </button>

            <button
              onClick={onOpenAddResource}
              className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Add Document / PDF', 'ডকুমেন্ট / PDF যোগ করুন')}</span>
            </button>
          </div>

        </div>
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 1. Roadmap Curriculum Steps (Left Panel) */}
        <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-200 dark:border-[#23273e] flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#23273e] mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/70 text-[#6c5ce7] dark:text-purple-300 flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white tracking-tight">
                    {t('Roadmap Curriculum Steps', 'রোডম্যাপ কারিকুলামের ধাপসমূহ')}
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-400">
                    {t('Milestones learners complete during timed challenge', 'সময়সীমার চ্যালেঞ্জে শিক্ষার্থীরা যে ধাপগুলো সম্পন্ন করবে')}
                  </p>
                </div>
              </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/40 shadow-2xs" title={t('Changes to Drive PDF notes and topic steps broadcast live to all users', 'Drive PDF নোট ও ধাপের পরিবর্তন সাথে সাথে সবার কাছে আপডেট হয়')}>
                <span>{t('Real-time Sync Active', 'রিয়েলটাইম সিঙ্ক সক্রিয়')}</span>
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 text-[#6c5ce7] dark:text-purple-300 border border-purple-100 dark:border-purple-800/40">
                {fmtNum(currentSteps.length)} {isBn ? 'টি ধাপ' : currentSteps.length === 1 ? 'Step' : 'Steps'}
              </span>
            </div>
            </div>

            {/* List */}
            {currentSteps.length === 0 ? (
              <div className="py-12 px-4 text-center border-2 border-dashed border-slate-200 dark:border-[#23273e] rounded-2xl my-3 bg-slate-50/50 dark:bg-[#101321]">
                <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('No curriculum steps for this track', 'এই ট্র্যাকে এখনো কোনো ধাপ নেই')}</div>
                <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-1">{t('Add step-by-step milestones for learners to complete.', 'শিক্ষার্থীদের জন্য ধাপে ধাপে মাইলস্টোন যোগ করুন।')}</p>
                <button
                  onClick={onOpenAddStep}
                  className="mt-3 px-3.5 py-2 bg-[#6c5ce7] text-white text-xs font-bold rounded-xl shadow-2xs hover:bg-[#5848c2] cursor-pointer"
                >
                  {t('+ Add First Step', '+ প্রথম ধাপ যোগ করুন')}
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {currentSteps.map((st, idx) => (
                  <div 
                    key={st.id} 
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#23273e] hover:border-[#6c5ce7]/50 dark:hover:border-purple-400 bg-slate-50/40 dark:bg-[#101321]/60 hover:bg-white dark:hover:bg-[#181c2e] transition-all shadow-2xs hover:shadow-xs group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-7 h-7 rounded-lg bg-[#6c5ce7] text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                          {fmtNum(idx + 1)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 group-hover:text-[#6c5ce7] dark:group-hover:text-purple-300 transition-colors leading-snug">
                            {td(st.title)}
                          </h5>
                          {st.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              {td(st.description)}
                            </p>
                          )}
                          {(st.resource_link || st.drive_link) && (
                            <div className="mt-2.5 flex items-center flex-wrap gap-2">
                              {st.resource_link && (
                                <a 
                                  href={st.resource_link} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6c5ce7] dark:text-purple-300 hover:text-[#5848c2] dark:hover:text-purple-200 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 px-2.5 py-1 rounded-md transition-colors"
                                >
                                  <Link2 className="w-3 h-3" />
                                  <span>{t('Guide Reference', 'গাইড রেফারেন্স')}</span>
                                  <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                                </a>
                              )}
                              {st.drive_link && (
                                <a 
                                  href={st.drive_link} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 px-2.5 py-1 rounded-md transition-colors"
                                >
                                  <FileText className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                  <span>Google Drive / PDF</span>
                                  <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button 
                          onClick={() => onOpenEditStep(st)}
                          className="text-slate-400 dark:text-slate-400 hover:text-[#6c5ce7] dark:hover:text-purple-300 p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/60 transition-colors cursor-pointer"
                          title={t('Edit Step', 'ধাপ সম্পাদনা')}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => onDeleteStep(currentSkill.id, st.id)}
                          className="text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title={t('Delete Step', 'ধাপ মুছুন')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Action */}
          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-[#23273e]">
            <button
              onClick={onOpenAddStep}
              className="w-full py-2.5 bg-slate-50 dark:bg-[#101321] hover:bg-purple-50 dark:hover:bg-[#1e2238] border border-slate-200 dark:border-[#23273e] hover:border-purple-200 dark:hover:border-purple-800 text-[#6c5ce7] dark:text-purple-300 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? `পরবর্তী ধাপ যোগ করুন (#${fmtNum(currentSteps.length + 1)})` : `Add Next Step (#${currentSteps.length + 1})`}</span>
            </button>
          </div>
        </div>

        {/* 2. Official Documentation & References (Right Panel) */}
        <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-200 dark:border-[#23273e] flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#23273e] mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white tracking-tight">
                    {t('Official Documentation & References', 'অফিশিয়াল ডকুমেন্টেশন ও রেফারেন্স')}
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-400">
                    {t('PDFs, Google Drive, web docs & YouTube tutorials', 'PDF, Google Drive, ওয়েব ডক্স ও YouTube টিউটোরিয়াল')}
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/40 shrink-0">
                {fmtNum(currentResources.length)} {isBn ? 'টি উপকরণ' : currentResources.length === 1 ? 'Material' : 'Materials'}
              </span>
            </div>

            {/* Filter Tabs */}
            {currentResources.length > 0 && (
              <div className="flex items-center gap-1.5 mb-4 overflow-x-auto no-scrollbar pb-1">
                <button
                  onClick={() => setResourceFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    resourceFilter === 'all' 
                      ? 'bg-[#6c5ce7] text-white shadow-2xs' 
                      : 'bg-slate-100 dark:bg-[#101321] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1e2238]'
                  }`}
                >
                  {t('All', 'সকল')} ({fmtNum(currentResources.length)})
                </button>
                <button
                  onClick={() => setResourceFilter('documents')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    resourceFilter === 'documents' 
                      ? 'bg-[#6c5ce7] text-white shadow-2xs' 
                      : 'bg-slate-100 dark:bg-[#101321] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1e2238]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t('Docs & PDFs', 'ডক্স ও PDF')} ({fmtNum(docs.length)})</span>
                </button>
                <button
                  onClick={() => setResourceFilter('references')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    resourceFilter === 'references' 
                      ? 'bg-[#6c5ce7] text-white shadow-2xs' 
                      : 'bg-slate-100 dark:bg-[#101321] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1e2238]'
                  }`}
                >
                  <Youtube className="w-3.5 h-3.5 text-red-500" />
                  <span>{t('References', 'রেফারেন্স')} ({fmtNum(refs.length)})</span>
                </button>
              </div>
            )}

            {/* Resources List */}
            {displayedResources.length === 0 ? (
              <div className="py-12 px-4 text-center border-2 border-dashed border-slate-200 dark:border-[#23273e] rounded-2xl my-3 bg-slate-50/50 dark:bg-[#101321]">
                <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('No documents or references uploaded', 'কোনো ডকুমেন্ট বা রেফারেন্স আপলোড করা হয়নি')}</div>
                <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-1">{t('Upload lecture slide PDFs, Drive links, or tutorial videos.', 'লেকচার স্লাইড PDF, Drive লিঙ্ক বা টিউটোরিয়াল ভিডিও আপলোড করুন।')}</p>
                <button
                  onClick={onOpenAddResource}
                  className="mt-3 px-3.5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-2xs hover:bg-emerald-700 cursor-pointer"
                >
                  {t('+ Add First Resource', '+ প্রথম রিসোর্স যোগ করুন')}
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {displayedResources.map((res) => (
                  <div 
                    key={res.id} 
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#23273e] hover:border-emerald-300 dark:hover:border-emerald-600 bg-slate-50/40 dark:bg-[#101321]/60 hover:bg-white dark:hover:bg-[#181c2e] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Row: Badge on left, Trash action on right */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        {getFormatBadge(res)}
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => onOpenEditResource(res)}
                            className="text-slate-400 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                            title={t('Edit Resource', 'রিসোর্স সম্পাদনা')}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => onDeleteResource(res.id, currentSkill.id)}
                            className="text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            title={t('Delete Resource', 'রিসোর্স মুছুন')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Title */}
                      <h5 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                        {td(res.title)}
                      </h5>
                      
                      {/* Description */}
                      {res.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                          {td(res.description)}
                        </p>
                      )}
                    </div>

                    {/* Footer Row: Domain source & Direct action link */}
                    <div className="pt-3 mt-3 border-t border-slate-100 dark:border-[#23273e] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate max-w-[130px] sm:max-w-[180px]">
                        {res.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                      </span>

                      <a 
                        href={res.url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>{getActionLabel(res)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Action */}
          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-[#23273e]">
            <button
              onClick={onOpenAddResource}
              className="w-full py-2.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Upload PDF or Add Reference Link', 'PDF আপলোড বা রেফারেন্স লিঙ্ক যোগ করুন')}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
