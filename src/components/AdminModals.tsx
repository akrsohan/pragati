import React, { useState, useEffect, useRef } from 'react';
import { Field, Skill, RoadmapStep, SkillResource } from '../types';
import { X, Plus, Trash2, Edit2, Check, Save, FileText, Link, Youtube, Github, Globe, UploadCloud, Copy, Database, ExternalLink, BookOpen, FileCheck, Video, GraduationCap, PlayCircle } from 'lucide-react';
import { uploadResourcePdf } from '../lib/supabaseService';
import { useLanguage } from '../lib/i18n';

interface SkillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (skillData: Partial<Skill>) => void;
  fields: Field[];
  initialData?: Skill | null;
}

export const SkillModal: React.FC<SkillModalProps> = ({
  isOpen,
  onClose,
  onSave,
  fields,
  initialData
}) => {
  const { t, td, fmtNum, isBn } = useLanguage();
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>(() => {
    if (initialData?.field_ids && initialData.field_ids.length > 0) {
      return initialData.field_ids;
    }
    return initialData?.field_id ? [initialData.field_id] : (fields[0]?.id ? [fields[0].id] : []);
  });
  const [icon, setIcon] = useState(initialData?.icon || 'S');
  const [bgColor, setBgColor] = useState(initialData?.bg_color || '#6c5ce7');
  const [difficulty, setDifficulty] = useState(initialData?.difficulty || 'Beginner');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setDescription(initialData?.description || '');
      const initialFields = (initialData?.field_ids && initialData.field_ids.length > 0)
        ? initialData.field_ids
        : (initialData?.field_id ? [initialData.field_id] : (fields[0]?.id ? [fields[0].id] : []));
      setSelectedFieldIds(initialFields);
      setIcon(initialData?.icon || 'S');
      setBgColor(initialData?.bg_color || '#6c5ce7');
      setDifficulty(initialData?.difficulty || 'Beginner');
    }
  }, [isOpen, initialData, fields]);

  if (!isOpen) return null;

  const toggleField = (fieldIdToToggle: string) => {
    setSelectedFieldIds(prev => {
      if (prev.includes(fieldIdToToggle)) {
        if (prev.length === 1) return prev; // Keep at least one field selected
        return prev.filter(id => id !== fieldIdToToggle);
      } else {
        return [...prev, fieldIdToToggle];
      }
    });
  };

  const selectAllFields = () => {
    setSelectedFieldIds(fields.map(f => f.id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (selectedFieldIds.length === 0) return;

    onSave({
      id: initialData?.id || `skill-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      name: name.trim(),
      description: description.trim(),
      field_id: selectedFieldIds[0] || (fields[0]?.id || ''),
      field_ids: selectedFieldIds,
      icon: icon.trim() || name.slice(0, 2).toUpperCase(),
      bg_color: bgColor,
      difficulty,
      order_index: initialData?.order_index || 1,
      learner_count: initialData?.learner_count || 1,
      step_count: initialData?.step_count || 3
    });
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e]">
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg sm:text-xl font-extrabold text-[#1a1c2e] dark:text-white mb-4 sm:mb-6 pr-8">
          {initialData ? t('Edit Skill Track', 'স্কিল ট্র্যাক সম্পাদনা করুন') : t('Add New Skill Track', 'নতুন স্কিল ট্র্যাক যোগ করুন')}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label">{t('Skill Name', 'স্কিলের নাম')}</label>
            <input 
              type="text" 
              className="field-input" 
              placeholder={t('e.g. TypeScript, Docker, Flutter', 'যেমন: TypeScript, Docker, Flutter')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label">{t('Short Description', 'সংক্ষিপ্ত বিবরণ')}</label>
            <textarea 
              className="field-input min-h-[70px]" 
              placeholder={t('Brief description of this roadmap...', 'এই রোডম্যাপের সংক্ষিপ্ত বিবরণ...')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Associated Fields (Multi-field Selection) */}
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2.5">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <span>{t('Assigned Fields / Categories', 'নির্ধারিত ক্ষেত্র / বিভাগ')}</span>
                  <span className="text-rose-500 font-bold">*</span>
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('Select one or more fields where this skill will appear', 'এই স্কিলটি কোন ক্ষেত্রগুলোতে দেখাবে তা নির্বাচন করুন')}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 pr-1">
                <button
                  type="button"
                  onClick={selectedFieldIds.length === fields.length ? () => setSelectedFieldIds([fields[0]?.id || 'field-1']) : selectAllFields}
                  className="text-[11px] font-bold text-[#6c5ce7] dark:text-[#a29bfe] hover:underline cursor-pointer px-2 py-0.5 rounded-md hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors"
                >
                  {selectedFieldIds.length === fields.length ? t('Reset', 'রিসেট') : t('Select All', 'সব নির্বাচন')}
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-lg bg-purple-100/80 dark:bg-purple-950/60 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6c5ce7] dark:bg-purple-400"></span>
                  {isBn
                    ? `${fmtNum(selectedFieldIds.length)}টি ক্ষেত্র নির্বাচিত`
                    : `${selectedFieldIds.length} ${selectedFieldIds.length === 1 ? 'Field' : 'Fields'} Selected`}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 dark:bg-[#0f1222] rounded-2xl border border-slate-200 dark:border-[#23273e]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {fields.map(f => {
                  const isSelected = selectedFieldIds.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleField(f.id)}
                      className={`group relative flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-purple-50/90 dark:bg-[#1a1c32] border-[#6c5ce7] text-[#1a1c2e] dark:text-white shadow-xs ring-1 ring-[#6c5ce7]/40'
                          : 'bg-white dark:bg-[#15182a] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/80 dark:hover:bg-[#191d34]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#6c5ce7]/15 dark:bg-[#6c5ce7]/25 text-[#6c5ce7] dark:text-purple-300 border border-[#6c5ce7]/30'
                            : 'bg-slate-100 dark:bg-[#1c2038] text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800'
                        }`}>
                          {f.icon}
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-bold truncate transition-colors ${
                            isSelected
                              ? 'text-[#6c5ce7] dark:text-purple-300'
                              : 'text-slate-800 dark:text-slate-200 group-hover:text-[#6c5ce7] dark:group-hover:text-purple-300'
                          }`}>
                            {td(f.name)}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                            {isSelected ? t('✓ Associated', '✓ যুক্ত আছে') : t('Click to add', 'যোগ করতে ক্লিক করুন')}
                          </div>
                        </div>
                      </div>

                      <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                        isSelected 
                          ? 'bg-[#6c5ce7] border-[#6c5ce7] text-white shadow-xs' 
                          : 'border-slate-300 dark:border-slate-600 bg-white/40 dark:bg-transparent group-hover:border-slate-400 dark:group-hover:border-slate-500'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active tags overview */}
              {selectedFieldIds.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-[#1e233d] flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mr-1">
                    {t('Active in:', 'সক্রিয় আছে:')}
                  </span>
                  {selectedFieldIds.map(fid => {
                    const fieldObj = fields.find(f => f.id === fid);
                    if (!fieldObj) return null;
                    return (
                      <span
                        key={fid}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/40"
                      >
                        <span className="text-xs">{fieldObj.icon}</span>
                        <span>{td(fieldObj.name)}</span>
                        {selectedFieldIds.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleField(fid);
                            }}
                            className="ml-0.5 hover:text-red-500 transition-colors cursor-pointer"
                            title={isBn ? `${td(fieldObj.name)} থেকে সরান` : `Remove from ${fieldObj.name}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedFieldIds.length === 0 && (
              <p className="text-[11px] text-red-500 mt-1.5 font-medium">
                {t('Please select at least one field for this skill.', 'এই স্কিলের জন্য অন্তত একটি ক্ষেত্র নির্বাচন করুন।')}
              </p>
            )}
          </div>

          <div className="row2">
            <div>
              <label className="field-label">{t('Difficulty Level', 'কঠিনতার স্তর')}</label>
              <select 
                className="field-input"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="Beginner">{t('Beginner', 'প্রাথমিক')}</option>
                <option value="Intermediate">{t('Intermediate', 'মধ্যম')}</option>
                <option value="Advanced">{t('Advanced', 'উন্নত')}</option>
              </select>
            </div>
            <div>
              <label className="field-label">{t('Icon Badge (1-2 chars)', 'আইকন ব্যাজ (১-২ অক্ষর)')}</label>
              <input 
                type="text" 
                className="field-input" 
                maxLength={3}
                placeholder={t('e.g. TS, PY', 'যেমন: TS, PY')}
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="field-label">{t('Badge Color', 'ব্যাজের রঙ')}</label>
            <input 
              type="color" 
              className="field-input h-[46px] p-1 cursor-pointer" 
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
            />
          </div>

          <div className="btn-row pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-ghost"
            >
              {t('Cancel', 'বাতিল')}
            </button>
            <button 
              type="submit" 
              className="btn-primary flex1 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {initialData ? t('Update Skill', 'স্কিল আপডেট করুন') : t('Create Skill', 'স্কিল তৈরি করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface FieldModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (fieldData: Partial<Field>) => void;
  initialData?: Field | null;
}

export const FieldModal: React.FC<FieldModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const { t } = useLanguage();
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [icon, setIcon] = useState(initialData?.icon || '💻');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setDescription(initialData?.description || '');
      setIcon(initialData?.icon || '💻');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initialData?.id || `field-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      name: name.trim(),
      description: description.trim(),
      icon: icon.trim() || '💻'
    });
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e]">
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg sm:text-xl font-extrabold text-[#1a1c2e] dark:text-white mb-4 pr-8">
          {initialData ? t('Edit Field / Category', 'ক্ষেত্র / বিভাগ সম্পাদনা করুন') : t('Add New Field / Category', 'নতুন ক্ষেত্র / বিভাগ যোগ করুন')}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label">{t('Field Name', 'ক্ষেত্রের নাম')}</label>
            <input 
              type="text" 
              className="field-input" 
              placeholder={t('e.g. Artificial Intelligence, Mobile Apps', 'যেমন: কৃত্রিম বুদ্ধিমত্তা, মোবাইল অ্যাপ')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label">{t('Description', 'বিবরণ')}</label>
            <textarea 
              className="field-input min-h-[70px]" 
              placeholder={t('Brief overview of this field...', 'এই ক্ষেত্রের সংক্ষিপ্ত বিবরণ...')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label">{t('Icon / Emoji', 'আইকন / ইমোজি')}</label>
            <input 
              type="text" 
              className="field-input" 
              maxLength={4}
              placeholder={t('e.g. 🤖, 📱', 'যেমন: 🤖, 📱')}
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
            />
          </div>

          <div className="btn-row pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-ghost"
            >
              {t('Cancel', 'বাতিল')}
            </button>
            <button 
              type="submit" 
              className="btn-primary flex1 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {initialData ? t('Update Field', 'ক্ষেত্র আপডেট করুন') : t('Create Field', 'ক্ষেত্র তৈরি করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StepModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (stepData: Partial<RoadmapStep>) => void;
  skillId: string;
  skillName: string;
  nextOrder: number;
  initialData?: RoadmapStep | null;
}

export const StepModal: React.FC<StepModalProps> = ({
  isOpen,
  onClose,
  onSave,
  skillId,
  skillName,
  nextOrder,
  initialData
}) => {
  const { t, td, fmtNum, isBn } = useLanguage();
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [resourceLink, setResourceLink] = useState(initialData?.resource_link || '');
  const [driveLink, setDriveLink] = useState(initialData?.drive_link || '');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setDescription(initialData?.description || '');
      setResourceLink(initialData?.resource_link || '');
      setDriveLink(initialData?.drive_link || '');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialData?.id || `step-${skillId}-${Date.now()}`,
      skill_id: initialData?.skill_id || skillId,
      title: title.trim(),
      description: description.trim(),
      step_order: initialData?.step_order || nextOrder,
      resource_link: resourceLink.trim(),
      drive_link: driveLink.trim()
    });
    onClose();
  };

  const isGoogleDriveUrl = (url: string) => {
    const l = url.toLowerCase();
    return l.includes('drive.google.com') || l.includes('docs.google.com');
  };

  const isPdfUrl = (url: string) => {
    const l = url.toLowerCase();
    return l.endsWith('.pdf') || l.includes('.pdf?');
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e]">
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg sm:text-xl font-extrabold text-[#1a1c2e] dark:text-white mb-1 pr-8">
          {initialData ? t('Edit Roadmap Step', 'রোডম্যাপ ধাপ সম্পাদনা করুন') : t('Add Roadmap Step', 'রোডম্যাপ ধাপ যোগ করুন')}
        </h3>
        <p className="text-xs text-[#8a8ca3] dark:text-slate-400 mb-6">
          {isBn
            ? `${td(skillName)} এর জন্য (ধাপ #${fmtNum(initialData?.step_order || nextOrder)})`
            : `For ${skillName} (Step #${initialData?.step_order || nextOrder})`}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label">{t('Step Title', 'ধাপের শিরোনাম')}</label>
            <input 
              type="text" 
              className="field-input" 
              placeholder={t('e.g. Learn Semantic HTML', 'যেমন: Semantic HTML শিখুন')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label">{t('Topics / Concepts', 'বিষয় / ধারণা')}</label>
            <textarea 
              className="field-input min-h-[80px]" 
              placeholder={t('e.g. header, nav, main, footer, article tags...', 'যেমন: header, nav, main, footer, article ট্যাগ...')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label flex flex-wrap items-center justify-between gap-1.5">
              <span>{t('Documentation / Guide URL (Optional)', 'ডকুমেন্টেশন / গাইড URL (ঐচ্ছিক)')}</span>
              {resourceLink && (
                <a
                  href={resourceLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-[#6c5ce7] hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('Test Link', 'লিংক পরীক্ষা করুন')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </label>
            <input 
              type="url" 
              className="field-input" 
              placeholder="https://developer.mozilla.org/..."
              value={resourceLink}
              onChange={(e) => setResourceLink(e.target.value)}
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {t('Link to official documentation, tutorial, or web reference.', 'অফিসিয়াল ডকুমেন্টেশন, টিউটোরিয়াল বা ওয়েব রেফারেন্সের লিংক দিন।')}
            </p>
          </div>

          <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200/80 dark:border-amber-900/50">
            <label className="field-label flex flex-wrap items-center justify-between gap-1.5 !mb-1 text-amber-950 dark:text-amber-200">
              <span className="flex items-center gap-1.5 font-bold">
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{t('Google Drive / PDF Resource Link (Optional)', 'Google Drive / PDF রিসোর্স লিংক (ঐচ্ছিক)')}</span>
              </span>
              {driveLink && (
                <a
                  href={driveLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('Open Drive Link', 'Drive লিংক খুলুন')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </label>
            <input 
              type="url" 
              className="field-input !bg-white dark:!bg-[#101321] !border-amber-200 dark:!border-amber-800/60 focus:!ring-amber-500" 
              placeholder={t('https://drive.google.com/file/d/... or PDF URL', 'https://drive.google.com/file/d/... বা PDF লিংক')}
              value={driveLink}
              onChange={(e) => setDriveLink(e.target.value)}
            />
            <div className="flex items-center justify-between flex-wrap gap-2 mt-1.5">
              <p className="text-[11px] text-amber-900/80 dark:text-amber-300/80 leading-tight">
                {t('Share custom lecture notes, slide decks, cheatsheets, or topic PDF from Google Drive.', 'Google Drive থেকে লেকচার নোট, স্লাইড, চিটশিট বা PDF শেয়ার করুন।')}
              </p>
              {driveLink && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                  {isGoogleDriveUrl(driveLink) ? t('✓ Google Drive link', '✓ Google Drive লিংক') : isPdfUrl(driveLink) ? t('✓ PDF file link', '✓ PDF ফাইল লিংক') : t('✓ Resource link', '✓ রিসোর্স লিংক')}
                </span>
              )}
            </div>
          </div>

          <div className="btn-row pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-ghost"
            >
              {t('Cancel', 'বাতিল')}
            </button>
            <button 
              type="submit" 
              className="btn-primary flex1 flex items-center justify-center gap-2"
            >
              {initialData ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {initialData ? t('Update Step', 'ধাপ আপডেট করুন') : t('Add Step', 'ধাপ যোগ করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (resourceData: Partial<SkillResource>) => void;
  skillId: string;
  skillName: string;
  initialData?: SkillResource | null;
}

export const ResourceModal: React.FC<ResourceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  skillId,
  skillName,
  initialData
}) => {
  const { t, td, isBn } = useLanguage();
  const [type, setType] = useState<'document' | 'reference'>(initialData?.type || 'document');
  const [format, setFormat] = useState<'pdf' | 'drive' | 'link' | 'youtube' | 'github' | 'article'>(initialData?.format || 'link');
  const [title, setTitle] = useState(initialData?.title || '');
  const [url, setUrl] = useState(initialData?.url || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setType(initialData?.type || 'document');
      setFormat(initialData?.format || 'link');
      setTitle(initialData?.title || '');
      setUrl(initialData?.url || '');
      setDescription(initialData?.description || '');
      setUploadedFileName(null);
      setUploadingPdf(false);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      alert(t('Please upload a valid PDF document.', 'অনুগ্রহ করে একটি বৈধ PDF ফাইল আপলোড করুন।'));
      return;
    }

    setUploadingPdf(true);
    try {
      const res = await uploadResourcePdf(file, skillId);
      setUrl(res.url);
      setUploadedFileName(res.fileName);
      setFormat('pdf');
      if (!title) {
        // Auto-suggest nice title from filename
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setTitle(`${cleanName} (PDF)`);
      }
    } catch (err: any) {
      alert(t('Failed to process PDF: ', 'PDF প্রসেস করতে ব্যর্থ: ') + (err?.message || t('Unknown error', 'অজানা ত্রুটি')));
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;

    onSave({
      ...(initialData?.id ? { id: initialData.id } : {}),
      skill_id: initialData?.skill_id || skillId,
      title: title.trim(),
      type,
      format,
      url: url.trim(),
      description: description.trim() || undefined
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e]">
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-1 pr-8">
          <div className="w-8 h-8 rounded-xl bg-[#6c5ce7]/10 dark:bg-[#6c5ce7]/20 text-[#6c5ce7] dark:text-purple-300 flex items-center justify-center font-bold shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-[#1a1c2e] dark:text-white leading-tight">
              {initialData ? t('Edit Resource & Material', 'রিসোর্স ও ম্যাটেরিয়াল সম্পাদনা করুন') : t('Add Resource & Material', 'রিসোর্স ও ম্যাটেরিয়াল যোগ করুন')}
            </h3>
            <p className="text-xs text-[#8a8ca3] dark:text-slate-400 truncate">
              {isBn ? `${td(skillName)} রোডম্যাপের জন্য` : `For ${skillName} roadmap`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          {/* Category Tabs: Document vs Reference */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">{t('Resource Category', 'রিসোর্সের বিভাগ')}</label>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#101321] rounded-xl border border-slate-200 dark:border-[#23273e]">
              <button
                type="button"
                onClick={() => {
                  setType('document');
                  if (format === 'youtube' || format === 'github' || format === 'article') {
                    setFormat('link');
                  }
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'document' 
                    ? 'bg-white dark:bg-[#1e2238] text-[#6c5ce7] dark:text-purple-300 shadow-xs border border-slate-200 dark:border-[#2b304c]' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{t('Document / PDF / Drive', 'ডকুমেন্ট / PDF / Drive')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('reference');
                  if (format === 'pdf' || format === 'drive') {
                    setFormat('youtube');
                  }
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'reference' 
                    ? 'bg-white dark:bg-[#1e2238] text-red-600 dark:text-red-400 shadow-xs border border-slate-200 dark:border-[#2b304c]' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Youtube className="w-3.5 h-3.5 text-red-500 fill-current" />
                <span>{t('Video Class & References', 'ভিডিও ক্লাস ও রেফারেন্স')}</span>
              </button>
            </div>
          </div>

          {/* Format Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">{t('Format Type', 'ফরম্যাটের ধরন')}</label>
            <div className="flex flex-wrap gap-1.5">
              {type === 'document' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setFormat('link')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'link' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" /> {t('Web Docs / Page', 'ওয়েব ডক / পেজ')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('pdf')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'pdf' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-red-400" /> {t('Direct PDF Note', 'সরাসরি PDF নোট')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('drive')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'drive' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <Link className="w-3.5 h-3.5 text-amber-500" /> {t('Google Drive Notes', 'Google Drive নোট')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setFormat('youtube')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'youtube' ? 'bg-red-600 text-white border-red-600 shadow-2xs' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <Youtube className="w-3.5 h-3.5 fill-current" />
                    <span>{t('Video Class / Lecture', 'ভিডিও ক্লাস / লেকচার')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('article')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'article' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-500" /> {t('Article / Blog', 'আর্টিকেল / ব্লগ')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('github')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'github' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <Github className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" /> {t('GitHub Repository', 'GitHub রিপোজিটরি')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('link')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all flex items-center gap-1.5 ${
                      format === 'link' ? 'bg-[#6c5ce7] text-white border-[#6c5ce7]' : 'bg-white dark:bg-[#101321] border-slate-200 dark:border-[#23273e] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2238]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-sky-500" /> {t('External Tool / Site', 'এক্সটার্নাল টুল / সাইট')}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Optional Direct PDF Upload Box when format === 'pdf' */}
          {format === 'pdf' && (
            <div className="p-3.5 bg-slate-50 dark:bg-[#101321] border border-dashed border-slate-300 dark:border-[#23273e] rounded-xl">
              <input 
                type="file" 
                ref={fileInputRef} 
                accept="application/pdf,.pdf" 
                onChange={handleFileUpload} 
                className="hidden" 
              />
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center font-bold shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {uploadedFileName || t('Upload PDF Document directly', 'সরাসরি PDF ডকুমেন্ট আপলোড করুন')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {uploadingPdf ? t('Uploading file...', 'ফাইল আপলোড হচ্ছে...') : uploadedFileName ? t('PDF linked successfully', 'PDF সফলভাবে যুক্ত হয়েছে') : t('Supports books, lecture slides & cheat sheets', 'বই, লেকচার স্লাইড ও চিটশিট সাপোর্ট করে')}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPdf}
                  className="w-full sm:w-auto justify-center px-3 py-2 sm:py-1.5 bg-white dark:bg-[#1e2238] border border-slate-300 dark:border-[#2e3452] hover:border-[#6c5ce7] text-[#6c5ce7] dark:text-purple-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  {uploadingPdf ? t('Processing...', 'প্রসেস হচ্ছে...') : uploadedFileName ? t('Change PDF', 'PDF পরিবর্তন করুন') : t('Select PDF File', 'PDF ফাইল নির্বাচন করুন')}
                </button>
              </div>
            </div>
          )}

          {/* Resource Title */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('Resource Title', 'রিসোর্সের শিরোনাম')} <span className="text-red-500">*</span>
            </label>
            <input 
              type="text" 
              className="field-input" 
              placeholder={
                format === 'youtube' ? t('e.g. Traversy Media — Complete Crash Course', 'যেমন: Traversy Media — সম্পূর্ণ ক্র্যাশ কোর্স') :
                format === 'drive' ? t('e.g. Official Lecture Notes & Cheatsheets (Drive)', 'যেমন: অফিসিয়াল লেকচার নোট ও চিটশিট (Drive)') :
                format === 'pdf' ? t('e.g. Master Guide to Clean Code (PDF)', 'যেমন: ক্লিন কোড মাস্টার গাইড (PDF)') :
                t('e.g. MDN Web Docs — Official Reference', 'যেমন: MDN Web Docs — অফিসিয়াল রেফারেন্স')
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Resource URL */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('URL / Link', 'URL / লিংক')} <span className="text-red-500">*</span>
            </label>
            <input 
              type="url" 
              className="field-input" 
              placeholder={
                format === 'youtube' ? 'https://www.youtube.com/watch?v=...' :
                format === 'drive' ? 'https://drive.google.com/drive/folders/...' :
                'https://...'
              }
              value={url}
              onChange={(e) => {
                const val = e.target.value;
                setUrl(val);
                const lower = val.toLowerCase();
                if (lower.includes('youtube.com') || lower.includes('youtu.be') || lower.includes('vimeo.com') || lower.includes('loom.com')) {
                  setType('reference');
                  setFormat('youtube');
                } else if (lower.includes('drive.google.com') || lower.includes('docs.google.com')) {
                  setType('document');
                  setFormat('drive');
                } else if (lower.endsWith('.pdf')) {
                  setType('document');
                  setFormat('pdf');
                } else if (lower.includes('github.com')) {
                  setType('reference');
                  setFormat('github');
                }
              }}
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('Short Note or Description (Optional)', 'সংক্ষিপ্ত নোট বা বিবরণ (ঐচ্ছিক)')}
            </label>
            <textarea 
              className="field-input min-h-[60px]" 
              placeholder={t('What will learners gain from this material?', 'শিক্ষার্থীরা এই ম্যাটেরিয়াল থেকে কী শিখবে?')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Action Buttons */}
          <div className="btn-row pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-ghost"
            >
              {t('Cancel', 'বাতিল')}
            </button>
            <button 
              type="submit" 
              disabled={uploadingPdf}
              className="btn-primary flex1 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {initialData ? t('Update Material', 'ম্যাটেরিয়াল আপডেট করুন') : t('Save Material', 'ম্যাটেরিয়াল সংরক্ষণ করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface SqlCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SqlCodeModal: React.FC<SqlCodeModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const sqlCode = `-- =========================================================================
-- Pragatii — Complete Supabase Database Schema
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- =========================================================================

-- 1. Table for Profiles (Student & Admin Accounts)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    department TEXT DEFAULT '',
    roll_number TEXT DEFAULT '',
    batch_number TEXT DEFAULT '',
    fb_link TEXT,
    telegram_link TEXT,
    whatsapp_link TEXT,
    profile_completed BOOLEAN DEFAULT false,
    points INT DEFAULT 0,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_activity_date TEXT,
    is_admin BOOLEAN DEFAULT false,
    is_banned BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- In case profiles table already exists, add missing columns:
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS roll_number TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS batch_number TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS fb_link TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS telegram_link TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_link TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS points INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_streak INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_activity_date TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false;

-- Enable RLS for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users Update Own Profile" ON public.profiles;
DROP POLICY IF EXISTS "Users and Admins Update Profile" ON public.profiles;
DROP POLICY IF EXISTS "Users Insert Own Profile" ON public.profiles;

CREATE POLICY "Public Read Profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users Update Own Profile" ON public.profiles FOR UPDATE USING (
    auth.uid() = id OR 
    (auth.jwt() ->> 'email') ILIKE 'mdsohanali636@gmail.com'
);
CREATE POLICY "Users Insert Own Profile" ON public.profiles FOR INSERT WITH CHECK (
    auth.uid() = id OR 
    (auth.jwt() ->> 'email') ILIKE 'mdsohanali636@gmail.com'
);

-- 1b. Table for Banned Users (Guarantees ban persistence across all devices & sessions)
CREATE TABLE IF NOT EXISTS public.banned_users (
    user_id TEXT PRIMARY KEY,
    email TEXT,
    banned_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.banned_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public Read Banned Users" ON public.banned_users;
DROP POLICY IF EXISTS "Anyone Manage Banned Users" ON public.banned_users;
CREATE POLICY "Public Read Banned Users" ON public.banned_users FOR SELECT USING (true);
CREATE POLICY "Anyone Manage Banned Users" ON public.banned_users FOR ALL USING (true);

-- 1c. RPC Security Definer Function to Ban/Unban instantly
CREATE OR REPLACE FUNCTION public.toggle_user_ban(target_user_id UUID, ban_status BOOLEAN)
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles
  SET is_banned = ban_status, updated_at = now()
  WHERE id = target_user_id;

  IF ban_status THEN
    INSERT INTO public.banned_users (user_id, banned_at)
    VALUES (target_user_id::text, now())
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    DELETE FROM public.banned_users WHERE user_id = target_user_id::text;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Table for Field / Categories
CREATE TABLE IF NOT EXISTS public.fields (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT DEFAULT '💻',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for Fields
ALTER TABLE public.fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read Fields"
ON public.fields FOR SELECT
USING (true);

CREATE POLICY "Admin Insert Fields"
ON public.fields FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admin Update Fields"
ON public.fields FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admin Delete Fields"
ON public.fields FOR DELETE
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));


-- 2. Table for Centralized Skills
CREATE TABLE IF NOT EXISTS public.skills (
    id TEXT PRIMARY KEY,
    field_id TEXT REFERENCES public.fields(id) ON DELETE RESTRICT,
    field_ids TEXT[] DEFAULT '{}',
    name TEXT NOT NULL,
    description TEXT,
    order_index INT DEFAULT 1,
    icon TEXT DEFAULT '★',
    bg_color TEXT DEFAULT '#6c5ce7',
    difficulty TEXT DEFAULT 'Beginner',
    avg_days TEXT DEFAULT '3 days',
    learner_count INT DEFAULT 0,
    step_count INT DEFAULT 3,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Ensure multi-field column exists if table was previously created
ALTER TABLE public.skills ADD COLUMN IF NOT EXISTS field_ids TEXT[] DEFAULT '{}';

-- Index for skill category lookup
CREATE INDEX IF NOT EXISTS idx_skills_field_id ON public.skills (field_id);

-- Enable RLS for Skills
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read Skills"
ON public.skills FOR SELECT
USING (true);

CREATE POLICY "Admin Insert Skills"
ON public.skills FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admin Update Skills"
ON public.skills FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Admin Delete Skills"
ON public.skills FOR DELETE
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));


-- 3. Table for Roadmap Curriculum Steps
CREATE TABLE IF NOT EXISTS public.roadmap_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    step_order INT DEFAULT 1,
    resource_link TEXT,
    drive_link TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Migration: Ensure drive_link exists on roadmap_steps
ALTER TABLE public.roadmap_steps ADD COLUMN IF NOT EXISTS drive_link TEXT;

CREATE INDEX IF NOT EXISTS idx_roadmap_steps_skill_id ON public.roadmap_steps (skill_id);

ALTER TABLE public.roadmap_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read Roadmap Steps"
ON public.roadmap_steps FOR SELECT
USING (true);

CREATE POLICY "Admin All Roadmap Steps"
ON public.roadmap_steps FOR ALL
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');


-- 4. Table for Official Documentation & Learning References
CREATE TABLE IF NOT EXISTS public.skill_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('document', 'reference')),
    format TEXT NOT NULL DEFAULT 'link' CHECK (format IN ('pdf', 'drive', 'link', 'youtube', 'github', 'article')),
    url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_resources_skill_id ON public.skill_resources (skill_id);

ALTER TABLE public.skill_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read Skill Resources"
ON public.skill_resources FOR SELECT
USING (true);

CREATE POLICY "Admin All Skill Resources"
ON public.skill_resources FOR ALL
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');


-- 5. Storage Bucket Setup for PDF Direct Uploads:
-- Go to Supabase Dashboard -> Storage -> Create new bucket:
-- Bucket Name: "skill-materials"
-- Public Bucket: ON (Checked)
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-2xl w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e]">
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-2 pr-8">
          <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center font-black shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-[#1a1c2e] dark:text-white">
              {t('Supabase SQL Schema Script', 'Supabase SQL স্কিমা স্ক্রিপ্ট')}
            </h3>
            <p className="text-xs text-[#8a8ca3] dark:text-slate-400">
              {t('Copy & run this SQL in your Supabase SQL Editor to support persistent Roadmaps & Resources.', 'রোডম্যাপ ও রিসোর্স সংরক্ষণের জন্য এই SQL আপনার Supabase SQL Editor-এ কপি করে রান করুন।')}
            </p>
          </div>
        </div>

        <div className="my-4 rounded-xl border border-slate-200 dark:border-[#23273e] overflow-hidden bg-[#101321]">
          <div className="flex items-center justify-between px-3.5 py-2 bg-[#171b2e] border-b border-slate-800">
            <span className="text-[11px] font-mono font-bold text-slate-400">schema.sql</span>
            <button
              onClick={handleCopy}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer ${
                copied ? 'bg-emerald-600 text-white' : 'bg-[#6c5ce7] hover:bg-[#5848c2] text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{t('Copied!', 'কপি হয়েছে!')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t('Copy SQL Code', 'SQL কোড কপি করুন')}</span>
                </>
              )}
            </button>
          </div>
          <pre className="bg-[#101321] text-slate-100 font-mono text-[11px] sm:text-xs p-3.5 sm:p-4 overflow-x-auto max-h-[340px] leading-relaxed select-all">
            {sqlCode}
          </pre>
        </div>

        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <span className="font-bold text-amber-700 dark:text-amber-300 mt-0.5">{t('ℹ️ Storage Note:', 'ℹ️ স্টোরেজ নোট:')}</span>
          <div>
            {t(
              'For direct PDF uploads to work smoothly with Supabase Storage, make sure to create a Public bucket named "skill-materials" in your Supabase project under Storage > New Bucket.',
              'সরাসরি PDF আপলোডের জন্য আপনার Supabase প্রজেক্টে Storage > New Bucket-এ গিয়ে "skill-materials" নামে একটি Public bucket তৈরি করুন।'
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-100 dark:bg-[#1e2238] hover:bg-slate-200 dark:hover:bg-[#282e4b] text-[#1a1c2e] dark:text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            {t('Close', 'বন্ধ করুন')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  itemTitle?: string;
  confirmLabel?: string;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemTitle,
  confirmLabel
}) => {
  const { t, td } = useLanguage();
  if (!isOpen) return null;
  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="bg-white dark:bg-[#141726] rounded-2xl p-4 sm:p-7 max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl relative border border-slate-200 dark:border-[#23273e] animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-3.5 right-3.5 text-[#8a8ca3] hover:text-[#1a1c2e] dark:hover:text-white p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1e2238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4 pr-8">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-bold text-[#1a1c2e] dark:text-white">{td(title)}</h3>
            {itemTitle && <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold truncate max-w-full">{td(itemTitle)}</p>}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#5a5c73] dark:text-slate-300 mb-6 leading-relaxed">
          {td(message)}
        </p>

        <div className="flex flex-col-reverse min-[380px]:flex-row gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-slate-100 dark:bg-[#1e2238] hover:bg-slate-200 dark:hover:bg-[#282e4b] text-[#1a1c2e] dark:text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {t('Cancel', 'বাতিল')}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Trash2 className="w-4 h-4" />
            {confirmLabel ? td(confirmLabel) : t('Delete', 'মুছুন')}
          </button>
        </div>
      </div>
    </div>
  );
};
