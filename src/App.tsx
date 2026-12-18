import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Routes, Route, useNavigate, useParams, useLocation, Navigate, Link } from 'react-router-dom';
import { 
  PageType, 
  Profile, 
  Skill, 
  Field, 
  RoadmapStep, 
  UserProgress, 
  Badge,
  SkillResource,
  skillBelongsToField,
  getSkillFieldIds
} from './types';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { 
  ADMIN_EMAIL,
  initialFields, 
  initialSkills, 
  initialRoadmapSteps, 
  initialBadges, 
  initialProfiles,
  initialSkillResources
} from './data/mockData';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './components/LandingPage';
import { getMainName } from './lib/nameHelper';
import { DeadlineModal } from './components/DeadlineModal';
import { AddTimeModal } from './components/AddTimeModal';
import { CancelChallengeModal } from './components/CancelChallengeModal';
import { SkillModal, FieldModal, StepModal, ResourceModal, SqlCodeModal, DeleteConfirmModal } from './components/AdminModals';
import { PasswordRecoveryModal } from './components/PasswordRecoveryModal';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { FeedbackModal } from './components/FeedbackModal';
import { UserFeedbackHistoryModal } from './components/UserFeedbackHistoryModal';
import { AdminFeedbackSection } from './components/AdminFeedbackSection';
import { SkillResourcesSection } from './components/SkillResourcesSection';
import { AdminRoadmapSection } from './components/AdminRoadmapSection';
import { HeroProgressCore3D } from './components/HeroProgressCore3D';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { AuthModal } from './components/AuthModal';
import { LoginRequiredModal } from './components/LoginRequiredModal';
import { AiSkillGapModal } from './components/AiSkillGapModal';
import { AiTeacherModal } from './components/AiTeacherModal';
import { AiTeacherPage } from './components/AiTeacherPage';
import { AiTeacher } from './features/ai-teacher';
import { BottomNav } from './components/BottomNav';
import ScrollToTop from './components/ScrollToTop';
import { useRouteSeo, RouteSeoConfig } from './lib/useRouteSeo';
import { useLanguage } from './lib/i18n';
import { 
  getProfile,
  updateProfile,
  ensureProfile,
  getAllProfiles,
  getActiveProgress,
  startSkillChallenge,
  addExtraTimeToProgress,
  cancelProgress,
  completeChallenge,
  getUserCompletedProgress,
  getAllCompletedProgress,
  getStoredCompletedProgress,
  getUserBadges,
  getAdminStats,
  uploadAvatarImage,
  getAllFeedback,
  getStoredFields,
  saveStoredFields,
  getStoredSkills,
  saveStoredSkills,
  getStoredRoadmapSteps,
  saveStoredRoadmapSteps,
  getStoredSkillResources,
  saveStoredSkillResources,
  getAllSkillResources,
  addSkillResource,
  updateSkillResourceInDb,
  deleteSkillResource,
  fetchAllRoadmapSteps,
  addRoadmapStepToDb,
  updateRoadmapStepInDb,
  deleteRoadmapStepFromDb,
  subscribeToRoadmapRealtime,
  subscribeToSkillResourcesRealtime,
  fetchAllFieldsDb,
  saveFieldToDb,
  deleteFieldFromDb,
  fetchAllSkillsDb,
  saveSkillToDb,
  deleteSkillFromDb,
  toggleUserBanStatus,
  resetAllDataToDefaults
} from './lib/supabaseService';
import { 
  CheckCircle2, 
  CheckCircle,
  UserCheck,
  Clock, 
  Flame, 
  Trophy, 
  AlertCircle, 
  ArrowRight, 
  ArrowLeft,
  ExternalLink, 
  Plus, 
  Shield, 
  Trash2, 
  ChevronRight, 
  BookOpen, 
  Upload, 
  Search,
  Filter,
  Zap,
  Sparkles,
  User,
  GraduationCap,
  Building2,
  Hash,
  MessageSquare,
  Phone,
  Camera,
  Save,
  Check,
  Share2,
  KeyRound,
  Eye,
  EyeOff,
  Link2,
  Layers,
  X,
  RotateCcw,
  FileText,
  LogIn,
  UserPlus,
  Compass,
  LayoutDashboard,
  Lock,
  Bot
} from 'lucide-react';

// Helper to format social contact links into working URLs
function formatSocialLink(type: 'facebook' | 'telegram' | 'whatsapp', input?: string): string {
  if (!input || !input.trim()) return '';
  const val = input.trim();
  if (val.startsWith('http://') || val.startsWith('https://')) return val;

  if (type === 'facebook') {
    if (val.startsWith('facebook.com/') || val.startsWith('fb.com/')) return `https://${val}`;
    const cleaned = val.startsWith('@') ? val.slice(1) : val;
    return `https://facebook.com/${cleaned}`;
  }

  if (type === 'telegram') {
    if (val.startsWith('t.me/')) return `https://${val}`;
    const cleaned = val.startsWith('@') ? val.slice(1) : val;
    return `https://t.me/${cleaned}`;
  }

  if (type === 'whatsapp') {
    if (val.startsWith('wa.me/')) return `https://${val}`;
    // If user provided an alphanumeric username / handle
    if (/[a-zA-Z]/.test(val)) {
      const cleaned = val.startsWith('@') ? val.slice(1) : val;
      return `https://wa.me/${cleaned}`;
    }
    // If user provided a numeric phone number
    let digits = val.replace(/[^0-9]/g, '');
    if (digits.startsWith('01')) {
      digits = '88' + digits;
    }
    return `https://wa.me/${digits}`;
  }

  return val;
}

export type IntendedAction = 
  | { type: 'start_challenge'; skillId: string; challengeName?: string }
  | { type: 'view_dashboard' }
  | { type: 'view_profile' }
  | { type: 'ai_feature'; featureName: string }
  | { type: 'ai_teacher'; skillId?: string; stepId?: string }
  | { type: 'navigate'; path: string };

export default function App() {
  const { t, td, fmtNum, isBn } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const lastNonAiRouteRef = useRef<string | null>(null);

  useEffect(() => {
    const p = location.pathname;
    if (p !== '/' && !p.startsWith('/ai-teacher') && !p.startsWith('/login') && !p.startsWith('/signup')) {
      const fullRoute = `${p}${location.search}`;
      lastNonAiRouteRef.current = fullRoute;
      try {
        sessionStorage.setItem('pragatii_last_route', fullRoute);
      } catch {
        // ignore storage errors
      }
    }
  }, [location.pathname, location.search]);

  // Navigation derived from current URL path
  const getCurrentPage = (): PageType => {
    const p = location.pathname;
    if (p.startsWith('/ai-teacher')) return 'ai-teacher';
    if (p.startsWith('/roadmap')) return 'roadmap';
    if (p.startsWith('/profile-setup')) return 'profile-setup';
    if (p.startsWith('/profile')) return 'profile';
    if (p.startsWith('/dashboard')) return 'dashboard';
    if (p.startsWith('/leaderboard')) return 'leaderboard';
    if (p.startsWith('/admin')) return 'admin';
    if (p.startsWith('/login') || p.startsWith('/signup')) return 'login';
    return 'discover';
  };

  const currentPage = getCurrentPage();
  const [discoverView, setDiscoverView] = useState<'main' | 'fields' | 'field-skills' | 'all-skills'>('main');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  
  // Theme State (Dark Mode / Light Mode with localStorage persistence)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('skilltrack_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark-mode');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('skilltrack_theme', theme);
    console.log(`[SkillTrack Theme]: Applied "${theme}" | html.classList="${document.documentElement.classList.toString()}" | body.classList="${document.body.classList.toString()}"`);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const nextTheme = prev === 'dark' ? 'light' : 'dark';
      console.log(`[SkillTrack Theme Toggle]: Toggled from "${prev}" to "${nextTheme}"`);
      return nextTheme;
    });
  };
  
  // Auth Form State (Clean by default)
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // App Data State (Persistent in local storage, synced with defaults)
  const [fields, setFields] = useState<Field[]>(() => getStoredFields());
  const [skills, setSkills] = useState<Skill[]>(() => getStoredSkills());
  const [roadmapSteps, setRoadmapSteps] = useState<Record<string, RoadmapStep[]>>(() => getStoredRoadmapSteps());
  const [skillResources, setSkillResources] = useState<Record<string, SkillResource[]>>(() => getStoredSkillResources());
  const [badges] = useState<Badge[]>(initialBadges);
  
  // Live Profiles & Progress State from Supabase
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [userBadgeIds, setUserBadgeIds] = useState<string[]>([]);
  const [allCompletedProgress, setAllCompletedProgress] = useState<UserProgress[]>([]);
  const [selectedUserCompletedProgress, setSelectedUserCompletedProgress] = useState<UserProgress[]>([]);
  
  // Selected Profile for Public Profile view
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  // Selected Skill for Roadmap view
  const [selectedSkillId, setSelectedSkillId] = useState<string>('skill-html');
  const [highlightedStepId, setHighlightedStepId] = useState<string | null>(null);

  // Loading & Initialization state (Explicit loading state so app does not redirect while restoring session)
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Logged-in User Profile (restores immediately from localStorage to avoid tab-switch flicker)
  const [currentUser, setCurrentUser] = useState<Profile | null>(() => {
    try {
      const saved = localStorage.getItem('pragatii_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Live refs so long-lived auth listeners never read stale closures across tab switches / token refreshes
  const pathnameRef = useRef<string>(location.pathname);
  pathnameRef.current = location.pathname;
  const currentUserIdRef = useRef<string | null>(currentUser?.id ?? null);
  currentUserIdRef.current = currentUser?.id ?? null;

  // Memoized Completed Progress & Skill IDs for the Current Logged-in User
  const currentUserCompletedProgress = useMemo(() => {
    if (!currentUser?.id) return [];

    let list = allCompletedProgress.filter(p => p.user_id === currentUser.id && p.status === 'completed');
    if (list.length === 0) {
      list = getStoredCompletedProgress().filter(p => p.user_id === currentUser.id && p.status === 'completed');
    }

    const earnedSkillCount = Math.floor((currentUser.points || 0) / 10);
    if (list.length < earnedSkillCount) {
      const existingSkillIds = new Set(list.map(l => l.skill_id));
      const availableToAdd = skills.filter(s => !existingSkillIds.has(s.id));
      const needed = earnedSkillCount - list.length;
      const added = availableToAdd.slice(0, needed).map((s, idx) => ({
        id: `earned-${currentUser.id}-${s.id}-${idx}`,
        user_id: currentUser.id,
        skill_id: s.id,
        started_at: new Date().toISOString(),
        deadline_at: new Date().toISOString(),
        status: 'completed' as const,
        completed_at: new Date().toISOString(),
        points_awarded: 10,
        skill: s
      }));
      list = [...list, ...added];
    }

    return list;
  }, [currentUser, allCompletedProgress, skills]);

  const currentUserCompletedSkillIds = useMemo(() => {
    return new Set(currentUserCompletedProgress.map(p => p.skill_id));
  }, [currentUserCompletedProgress]);

  // Return-to-intended-action system (persisted in sessionStorage)
  const [intendedAction, setIntendedAction] = useState<IntendedAction | null>(() => {
    try {
      const raw = sessionStorage.getItem('pragatii_intended_action');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  });

  const saveIntendedAction = (action: IntendedAction | null) => {
    setIntendedAction(action);
    try {
      if (action) {
        sessionStorage.setItem('pragatii_intended_action', JSON.stringify(action));
      } else {
        sessionStorage.removeItem('pragatii_intended_action');
      }
    } catch (e) {}
  };

  // Auth Modal State for Action-Based Auth Prompts
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    badge?: string;
  }>({
    isOpen: false,
    title: 'Login Required',
    message: 'Create an account or log in to start this challenge and track your progress.',
    badge: 'Pragatii Skill Hub'
  });

  const openAuthModal = (opts: {
    title?: string;
    message?: string;
    badge?: string;
    intendedAction?: IntendedAction;
  }) => {
    if (opts.intendedAction) {
      saveIntendedAction(opts.intendedAction);
    }
    setAuthModalState({
      isOpen: true,
      title: opts.title || 'Login Required',
      message: opts.message || 'Create an account or log in to continue and track your progress.',
      badge: opts.badge || 'Pragatii Skill Hub'
    });
  };

  const closeAuthModal = () => {
    setAuthModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleAuthModalLogin = () => {
    closeAuthModal();
    setAuthMode('login');
    navigate('/login');
  };

  const handleAuthModalSignUp = () => {
    closeAuthModal();
    setAuthMode('signup');
    navigate('/signup');
  };

  const fulfillIntendedAction = (action: IntendedAction | null, user: Profile) => {
    saveIntendedAction(null);
    if (!action) {
      navigate('/discover');
      return;
    }

    if (action.type === 'start_challenge') {
      setSelectedSkillId(action.skillId);
      navigate(`/roadmap/${action.skillId}`);
      setIsDeadlineModalOpen(true);
      showToast(`Welcome, ${getMainName(user.full_name)}! Let's set your challenge deadline.`);
    } else if (action.type === 'view_dashboard') {
      navigate('/dashboard');
    } else if (action.type === 'view_profile') {
      setSelectedUserId(user.id);
      navigate(`/profile/${user.id}`);
    } else if (action.type === 'ai_feature') {
      setIsAiModalOpen(true);
      showToast(`Welcome! ${action.featureName} is ready for you.`);
      navigate('/discover');
    } else if (action.type === 'ai_teacher') {
      if (action.skillId) setSelectedSkillId(action.skillId);
      const params = new URLSearchParams();
      if (action.skillId) params.set('skill', action.skillId);
      if (action.stepId) params.set('step', action.stepId);
      const searchStr = params.toString();
      navigate(`/ai-teacher${searchStr ? `?${searchStr}` : ''}`);
      showToast(`Welcome! Pragati AI Teacher is ready for you.`);
    } else if (action.type === 'navigate') {
      navigate(action.path);
    } else {
      navigate('/discover');
    }
  };

  // Sync selectedSkillId and selectedUserId from URL path
  useEffect(() => {
    const p = location.pathname;
    if (p.startsWith('/roadmap/')) {
      const sId = p.replace('/roadmap/', '').split('/')[0];
      if (sId && sId !== selectedSkillId) {
        setSelectedSkillId(sId);
      }
    } else if (p.startsWith('/profile/')) {
      const uId = p.replace('/profile/', '').split('/')[0];
      if (uId && uId !== selectedUserId) {
        setSelectedUserId(uId);
      }
    }
  }, [location.pathname, selectedSkillId, selectedUserId]);

  // Enforce Guest-First & Protected Route rules once session restoration is complete
  useEffect(() => {
    if (isAuthLoading) return;

    const p = location.pathname;

    // 1. If Guest (Not Authenticated)
    if (!currentUser || !currentUser.id) {
      if (p.startsWith('/dashboard')) {
        openAuthModal({
          title: 'Login Required',
          message: 'Please log in to your Pragati account to access your personal learning dashboard.',
          intendedAction: { type: 'view_dashboard' }
        });
        navigate('/discover', { replace: true });
      } else if (p === '/profile') {
        openAuthModal({
          title: 'Login Required',
          message: 'Please log in to your Pragati account to view your profile.',
          intendedAction: { type: 'view_profile' }
        });
        navigate('/discover', { replace: true });
      } else if (p === '/profile-setup') {
        navigate('/login', { replace: true });
      } else if (p === '/admin') {
        openAuthModal({
          title: 'Admin Access Required',
          message: 'Please log in with an administrator account to access the Admin portal.',
          intendedAction: { type: 'navigate', path: '/admin' }
        });
        navigate('/discover', { replace: true });
      } else if (p === '/') {
        navigate('/discover', { replace: true });
      }
      return;
    }

    // 2. If Authenticated User
    if (p === '/login' || p === '/signup' || p === '/') {
      const pending = intendedAction || (() => {
        try {
          const raw = sessionStorage.getItem('pragatii_intended_action');
          return raw ? JSON.parse(raw) : null;
        } catch (e) {
          return null;
        }
      })();

      if (pending && currentUser.profile_completed) {
        fulfillIntendedAction(pending, currentUser);
      } else if (pending && !currentUser.profile_completed) {
        navigate('/profile-setup', { replace: true });
      } else {
        navigate('/discover', { replace: true });
      }
    }
  }, [isAuthLoading, currentUser, location.pathname]);

  // Active Challenge (User Progress)
  const [activeProgress, setActiveProgress] = useState<UserProgress | null>(null);

  // Admin Aggregate Stats
  const [adminStats, setAdminStats] = useState({
    totalUsers: 1,
    activeChallenges: 0,
    mostPopularSkillName: 'HTML',
    totalCompletions: 0
  });

  // Modals
  const [isDeadlineModalOpen, setIsDeadlineModalOpen] = useState(false);
  const [isAddTimeModalOpen, setIsAddTimeModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [isStepModalOpen, setIsStepModalOpen] = useState(false);
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isAiTeacherOpen, setIsAiTeacherOpen] = useState(false);
  const [teacherFocusSkillId, setTeacherFocusSkillId] = useState<string | undefined>(undefined);
  const [teacherFocusStepId, setTeacherFocusStepId] = useState<string | undefined>(undefined);

  // AI Feature Handler (Enforces Authentication for AI Features)
  const handleOpenAiFeature = (featureName = 'AI Skill Gap Analyzer') => {
    if (!currentUser || !currentUser.id) {
      openAuthModal({
        title: 'Login Required',
        message: 'Log in to use personalized AI features.',
        badge: 'AI Skill Intelligence',
        intendedAction: { type: 'ai_feature', featureName }
      });
      return;
    }
    if (!currentUser.profile_completed) {
      saveIntendedAction({ type: 'ai_feature', featureName });
      showToast('Please complete your profile setup to generate your personalized AI skill report.');
      navigate('/profile-setup');
      return;
    }
    setIsAiModalOpen(true);
  };

  // AI Teacher Handler (Navigates to dedicated AI Interactive Learning Workspace)
  const handleOpenAiTeacher = (skillId?: string, stepId?: string) => {
    if (!currentUser || !currentUser.id) {
      openAuthModal({
        title: 'Login to Learn with AI Teacher',
        message: 'Log in to chat with your personalized Pragati curriculum tutor.',
        badge: 'AI Interactive Workspace',
        intendedAction: { type: 'ai_teacher', skillId, stepId }
      });
      return;
    }
    const targetSkill = skillId || selectedSkillId || skills[0]?.id;
    const params = new URLSearchParams();
    if (targetSkill) params.set('skill', targetSkill);
    if (stepId) params.set('step', stepId);
    const searchStr = params.toString();
    navigate(`/ai-teacher${searchStr ? `?${searchStr}` : ''}`);
  };
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [editingStep, setEditingStep] = useState<RoadmapStep | null>(null);
  const [editingResource, setEditingResource] = useState<SkillResource | null>(null);
  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    itemTitle?: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Filter state for Discover
  const [fieldFilter, setFieldFilter] = useState<string | null>(null);
  const [skillFilter, setSkillFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Leaderboard Batch Filter
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('All departments');

  // Admin Tab State
  const [adminTab, setAdminTab] = useState<'users' | 'fields' | 'skills' | 'steps' | 'feedback'>('users');
  const [adminUserSearch, setAdminUserSearch] = useState('');

  // Feedback Modals
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isMyFeedbackModalOpen, setIsMyFeedbackModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  // Profile Setup Form State
  const [setupFullName, setSetupFullName] = useState('');
  const [setupDepartment, setSetupDepartment] = useState('');
  const [setupRoll, setSetupRoll] = useState('');
  const [setupBatch, setSetupBatch] = useState('');
  const [setupFb, setSetupFb] = useState('');
  const [setupTelegram, setSetupTelegram] = useState('');
  const [setupWhatsapp, setSetupWhatsapp] = useState('');
  const [setupAvatarPreview, setSetupAvatarPreview] = useState<string | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);

  // Real-time Countdown Timer calculation
  const [timeRemaining, setTimeRemaining] = useState<{ days: number; hours: number; minutes: number; seconds: number; isExpired: boolean; percent: number }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
    percent: 0
  });

  // Success Notification Toast Banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Password Recovery / Reset New Password State
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState(false);
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [pastedLinkInput, setPastedLinkInput] = useState('');
  const [showRecoveryPass, setShowRecoveryPass] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  /**
   * Helper to activate session from a pasted Supabase email URL / hash
   */
  const handlePasteRecoveryLink = async (pastedText: string) => {
    try {
      let clean = pastedText.trim();
      if (clean.includes('#')) {
        clean = clean.split('#')[1];
      } else if (clean.includes('?')) {
        clean = clean.split('?')[1];
      }
      const params = new URLSearchParams(clean);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (access_token && refresh_token) {
        const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) {
          showToast('Invalid or expired token link: ' + error.message);
        } else if (data?.session) {
          setIsPasswordRecoveryMode(true);
          showToast('✅ Session verified! Please enter your new password.');
        }
      } else {
        showToast('Could not find access_token in the pasted link.');
      }
    } catch (e: any) {
      showToast('Error verifying token link: ' + e.message);
    }
  };

  /**
   * Save the new password chosen during recovery
   */
  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecoveryPassword || newRecoveryPassword.length < 6) {
      showToast('Password must be at least 6 characters.');
      return;
    }
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      showToast('Passwords do not match. Please recheck.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newRecoveryPassword
      });
      if (error) {
        showToast('Failed to update password: ' + error.message);
      } else {
        showToast('✅ Password updated successfully! Welcome to your dashboard.');
        setIsPasswordRecoveryMode(false);
        setNewRecoveryPassword('');
        setConfirmRecoveryPassword('');
        if (data?.user) {
          await refreshAppData(data.user.id);
          navigate('/discover');
        }
      }
    } catch (err: any) {
      showToast('Error: ' + err.message);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  /**
   * Master Data Loader: Fetches all live Supabase records
   */
  const refreshAppData = async (targetUid?: string) => {
    const uid = targetUid || currentUser?.id;

    try {
      // 1. Fetch all profiles
      const liveProfiles = await getAllProfiles();
      if (liveProfiles.length > 0) {
        setProfiles(liveProfiles);
      }

      // 2. Fetch all completed challenges across all users
      const liveCompleted = await getAllCompletedProgress();
      setAllCompletedProgress(liveCompleted);

      // 3. Fetch Admin stats
      const liveStats = await getAdminStats();
      setAdminStats(liveStats);

      // 4. Fetch live Roadmap steps, Skill Resources, Fields & Skills
      const liveSteps = await fetchAllRoadmapSteps();
      if (liveSteps) {
        setRoadmapSteps(liveSteps);
      }

      const liveResources = await getAllSkillResources();
      if (liveResources) {
        setSkillResources(liveResources);
      }

      const liveFields = await fetchAllFieldsDb();
      if (liveFields) {
        setFields(liveFields);
      }

      const liveSkills = await fetchAllSkillsDb();
      if (liveSkills) {
        setSkills(liveSkills);
      }

      // 5. Fetch specific user data if logged in
      if (uid) {
        const userProf = await getProfile(uid);
        if (userProf) {
          setCurrentUser(userProf);
        }

        const active = await getActiveProgress(uid);
        setActiveProgress(active);

        const badgesList = await getUserBadges(uid);
        setUserBadgeIds(badgesList);
      }
    } catch (err) {
      console.error('Error refreshing app data:', err);
    }
  };

  // Sync Supabase Auth Session on mount and listen to changes
  useEffect(() => {
    let isMounted = true;

    // Auto-detect password recovery in URL hash or params
    if (window.location.hash.includes('type=recovery') || window.location.href.includes('type=recovery')) {
      setIsPasswordRecoveryMode(true);
    }

    const initAuth = async () => {
      try {
        if (!isSupabaseConfigured()) {
          if (isMounted) {
            setIsAuthLoading(false);
          }
          return;
        }

        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[Supabase Auth Init] getSession error:', error.message);
        }

        if (session?.user) {
          const uid = session.user.id;
          const uemail = session.user.email;

          let profile = await getProfile(uid);
          if (!profile) {
            profile = await ensureProfile({
              id: uid,
              email: uemail,
              full_name: session.user.user_metadata?.full_name
            });
          }

          if (uemail && (!profile.email || profile.email !== uemail)) {
            profile.email = uemail;
            const isAdmin = uemail.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase() || Boolean(profile.is_admin);
            profile.is_admin = isAdmin;
            await updateProfile(uid, { email: uemail, is_admin: isAdmin });
          }

          if (isMounted) {
            setCurrentUser(profile);
            currentUserIdRef.current = profile.id;
            try {
              localStorage.setItem('pragatii_current_user', JSON.stringify(profile));
            } catch (e) {}
            await refreshAppData(uid);

            const livePath = window.location.pathname || pathnameRef.current;
            const stored = sessionStorage.getItem('pragatii_intended_action');
            if (stored) {
              try {
                const act = JSON.parse(stored);
                if (act) {
                  if (profile.profile_completed) {
                    fulfillIntendedAction(act, profile);
                    return;
                  } else {
                    navigate('/profile-setup', { replace: true });
                    return;
                  }
                }
              } catch (e) {}
            }

            if (livePath === '/login' || livePath === '/signup' || livePath === '/') {
              navigate('/discover', { replace: true });
            }
          }
        } else {
          if (isMounted) {
            setCurrentUser(null);
            currentUserIdRef.current = null;
            try {
              localStorage.removeItem('pragatii_current_user');
            } catch (e) {}
            const livePath = window.location.pathname || pathnameRef.current;
            if (livePath === '/') {
              navigate('/discover', { replace: true });
            }
            await refreshAppData();
          }
        }
      } catch (err) {
        console.error('[Supabase Auth Init] Exception:', err);
        if (isMounted) {
          const livePath = window.location.pathname || pathnameRef.current;
          if (livePath === '/') {
            navigate('/discover', { replace: true });
          }
        }
      } finally {
        if (isMounted) {
          setIsAuthLoading(false);
        }
      }
    };

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Supabase Auth Event]:', event, session?.user?.email);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecoveryMode(true);
        showToast('🔑 Recovery verified! Please set your new password.');
        return;
      }

      // Token refresh & initial session recovery happen silently in background / on tab focus:
      // never disrupt active page state or redirect the user.
      if (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        return;
      }

      if (event === 'SIGNED_IN' && session?.user) {
        const uid = session.user.id;
        const uemail = session.user.email;
        const alreadySignedInSameUser = currentUserIdRef.current === uid;

        // Supabase v2 can emit SIGNED_IN when a background tab regains focus or recovers session.
        // If this same user is already active in the UI, keep their current page & work untouched!
        if (alreadySignedInSameUser) {
          const livePath = window.location.pathname || pathnameRef.current;
          if (livePath === '/login' || livePath === '/signup' || livePath === '/') {
            navigate('/discover', { replace: true });
          }
          setIsAuthLoading(false);
          return;
        }

        let profile = await getProfile(uid);
        if (!profile) {
          profile = await ensureProfile({
            id: uid,
            email: uemail,
            full_name: session.user.user_metadata?.full_name
          });
        }
        if (uemail && (!profile.email || profile.email !== uemail)) {
          profile.email = uemail;
          const isAdmin = uemail.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase() || Boolean(profile.is_admin);
          profile.is_admin = isAdmin;
          await updateProfile(uid, { email: uemail, is_admin: isAdmin });
        }
        if (isMounted) {
          setCurrentUser(profile);
          currentUserIdRef.current = profile.id;
          try {
            localStorage.setItem('pragatii_current_user', JSON.stringify(profile));
          } catch (e) {}
          await refreshAppData(uid);

          const livePath = window.location.pathname || pathnameRef.current;
          const stored = sessionStorage.getItem('pragatii_intended_action');
          if (stored) {
            try {
              const act = JSON.parse(stored);
              if (act) {
                if (profile.profile_completed) {
                  fulfillIntendedAction(act, profile);
                  setIsAuthLoading(false);
                  return;
                } else {
                  navigate('/profile-setup', { replace: true });
                  setIsAuthLoading(false);
                  return;
                }
              }
            } catch (e) {}
          }

          if (livePath === '/login' || livePath === '/signup' || livePath === '/') {
            navigate('/discover', { replace: true });
          }
          setIsAuthLoading(false);
        }
      } else if (event === 'SIGNED_OUT') {
        if (isMounted) {
          setCurrentUser(null);
          currentUserIdRef.current = null;
          try {
            localStorage.removeItem('pragatii_current_user');
          } catch (e) {}
          setActiveProgress(null);
          setUserBadgeIds([]);
          try {
            localStorage.removeItem('pragatii_active_page');
          } catch (e) {}
          // Only redirect away from strictly authenticated routes; keep guest-accessible pages like /ai-teacher open
          const livePath = window.location.pathname || pathnameRef.current;
          if (
            livePath.startsWith('/dashboard') ||
            livePath === '/profile' ||
            livePath === '/profile-setup' ||
            livePath.startsWith('/admin')
          ) {
            navigate('/discover', { replace: true });
          }
          setIsAuthLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  // Real-time synchronization for Curriculum Roadmap Topics (Google Drive PDF links, notes) & Skill Resources
  useEffect(() => {
    // 1. Subscribe to real-time changes in roadmap topics & Google Drive links
    const unsubRoadmap = subscribeToRoadmapRealtime((event) => {
      if (event.type === 'UPDATE' && event.step) {
        const updatedStep = event.step;
        const targetSkillId = updatedStep.skill_id;
        setRoadmapSteps(prev => {
          const list = prev[targetSkillId] || [];
          const exists = list.some(s => s.id === updatedStep.id);
          const nextList = exists
            ? list.map(s => s.id === updatedStep.id ? updatedStep : s)
            : [...list, updatedStep].sort((a, b) => a.step_order - b.step_order);
          const nextMap = { ...prev, [targetSkillId]: nextList };
          saveStoredRoadmapSteps(nextMap);
          return nextMap;
        });
        if (updatedStep.drive_link) {
          showToast(`⚡ Real-time: Google Drive PDF note updated on "${updatedStep.title}"!`);
        } else {
          showToast(`⚡ Real-time: Topic "${updatedStep.title}" updated!`);
        }
      } else if (event.type === 'INSERT' && event.step) {
        const newStep = event.step;
        const targetSkillId = newStep.skill_id;
        setRoadmapSteps(prev => {
          const list = prev[targetSkillId] || [];
          if (list.some(s => s.id === newStep.id)) return prev;
          const nextList = [...list, newStep].sort((a, b) => a.step_order - b.step_order);
          const nextMap = { ...prev, [targetSkillId]: nextList };
          saveStoredRoadmapSteps(nextMap);
          return nextMap;
        });
        showToast(`⚡ Real-time: New topic "${newStep.title}" added to curriculum!`);
      } else if (event.type === 'DELETE' && event.skillId && event.stepId) {
        setRoadmapSteps(prev => {
          const list = prev[event.skillId!] || [];
          const nextMap = { ...prev, [event.skillId!]: list.filter(s => s.id !== event.stepId) };
          saveStoredRoadmapSteps(nextMap);
          return nextMap;
        });
      }
    });

    // 2. Subscribe to real-time changes in skill resources & PDF materials
    const unsubResources = subscribeToSkillResourcesRealtime((event) => {
      if (event.type === 'UPDATE' && event.resource) {
        const res = event.resource;
        setSkillResources(prev => {
          const list = prev[res.skill_id] || [];
          const nextList = list.map(r => r.id === res.id ? res : r);
          const nextMap = { ...prev, [res.skill_id]: nextList };
          saveStoredSkillResources(nextMap);
          return nextMap;
        });
        showToast(`⚡ Real-time: Resource "${res.title}" updated!`);
      } else if (event.type === 'INSERT' && event.resource) {
        const res = event.resource;
        setSkillResources(prev => {
          const list = prev[res.skill_id] || [];
          if (list.some(r => r.id === res.id)) return prev;
          const nextList = [...list, res];
          const nextMap = { ...prev, [res.skill_id]: nextList };
          saveStoredSkillResources(nextMap);
          return nextMap;
        });
        showToast(`⚡ Real-time: New resource "${res.title}" added!`);
      } else if (event.type === 'DELETE' && event.skillId && event.resourceId) {
        setSkillResources(prev => {
          const list = prev[event.skillId!] || [];
          const nextMap = { ...prev, [event.skillId!]: list.filter(r => r.id !== event.resourceId) };
          saveStoredSkillResources(nextMap);
          return nextMap;
        });
      }
    });

    // 3. Periodic & visibility-based background re-sync (throttled to avoid redundant work on tab switch)
    let lastSyncAt = 0;
    const syncCurriculum = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncAt < 20000) return;
      lastSyncAt = now;

      fetchAllRoadmapSteps().then(liveSteps => {
        if (liveSteps) setRoadmapSteps(liveSteps);
      });
      getAllSkillResources().then(liveRes => {
        if (liveRes) setSkillResources(liveRes);
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncCurriculum();
      }
    };

    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncCurriculum);

    const interval = setInterval(syncCurriculum, 30000);

    return () => {
      unsubRoadmap();
      unsubResources();
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncCurriculum);
      clearInterval(interval);
    };
  }, []);

  // When currentUser changes, sync the Profile Setup form state
  useEffect(() => {
    if (currentUser) {
      setSetupFullName(currentUser.full_name || '');
      setSetupDepartment(currentUser.department || '');
      setSetupRoll(currentUser.roll_number || '');
      setSetupBatch(currentUser.batch_number || '');
      setSetupFb(currentUser.fb_link || '');
      setSetupTelegram(currentUser.telegram_link || '');
      setSetupWhatsapp(currentUser.whatsapp_link || '');
      setSetupAvatarPreview(currentUser.avatar_url || null);
    }
  }, [currentUser]);

  // When selectedUserId changes or Public Profile page is opened, fetch target user's fresh profile & completed skills
  useEffect(() => {
    if (currentPage === 'profile' && selectedUserId) {
      // 1. Fetch fresh target profile data (ensures avatar_url and details are immediately updated)
      getProfile(selectedUserId).then(freshProfile => {
        if (freshProfile) {
          setProfiles(prev => {
            const exists = prev.some(p => p.id === freshProfile.id);
            if (exists) {
              return prev.map(p => p.id === freshProfile.id ? { ...p, ...freshProfile } : p);
            }
            return [...prev, freshProfile];
          });
        }
      });

      // 2. Fetch completed challenges
      getUserCompletedProgress(selectedUserId).then(completedRows => {
        setSelectedUserCompletedProgress(completedRows);
      });
    }
  }, [currentPage, selectedUserId]);

  // Live Timer Tick (Updates every second based on real dates)
  useEffect(() => {
    if (!activeProgress || activeProgress.status !== 'in_progress') return;

    const calculateTime = () => {
      const start = new Date(activeProgress.started_at).getTime();
      const deadline = new Date(activeProgress.deadline_at).getTime();
      const now = Date.now();

      const totalDuration = deadline - start;
      const elapsed = now - start;
      const remainingMs = deadline - now;

      if (remainingMs <= 0) {
        setTimeRemaining({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isExpired: true,
          percent: 100
        });
      } else {
        const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((remainingMs / 1000 / 60) % 60);
        const seconds = Math.floor((remainingMs / 1000) % 60);
        const percent = totalDuration > 0 ? Math.min(100, Math.max(0, Math.round((elapsed / totalDuration) * 100))) : 0;

        setTimeRemaining({
          days,
          hours,
          minutes,
          seconds,
          isExpired: false,
          percent
        });
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [activeProgress]);

  // Live Batch Rank calculation for current user
  const userBatchRank = useMemo(() => {
    if (!currentUser || !currentUser.id) return '—';
    const batchList = profiles
      .filter(p => !currentUser.batch_number || p.batch_number === currentUser.batch_number)
      .sort((a, b) => (b.points || 0) - (a.points || 0));
    const idx = batchList.findIndex(p => p.id === currentUser.id);
    if (idx === -1) return '—';
    return `#${idx + 1}`;
  }, [profiles, currentUser]);

  // Derived current skill and steps
  const currentSkill: Skill = useMemo(() => {
    return skills.find(s => s.id === selectedSkillId) || skills[0] || { 
      id: '', 
      name: 'No Skill Available', 
      description: 'Please add skills from the admin panel.', 
      icon: '⚡', 
      bg_color: '#6c5ce7', 
      difficulty: 'Beginner', 
      order_index: 0,
      field_id: '' 
    };
  }, [skills, selectedSkillId]);

  const currentSkillSteps = useMemo(() => {
    if (!currentSkill || !currentSkill.id) return [];
    return roadmapSteps[currentSkill.id] || [];
  }, [roadmapSteps, currentSkill]);

  const routeSeo = useMemo<RouteSeoConfig>(() => {
    const origin = 'https://pragatii.vercel.app';
    const pathname = location.pathname;

    if (pathname.startsWith('/roadmap')) {
      const rawSkillId = pathname.startsWith('/roadmap/')
        ? pathname.slice('/roadmap/'.length).split('/')[0]
        : '';

      if (rawSkillId) {
        const matchedSkill = skills.find(s => s.id === rawSkillId);
        if (matchedSkill?.name) {
          const baseTitle = isBn ? `${td(matchedSkill.name)} রোডম্যাপ | প্রগতি` : `${matchedSkill.name} Roadmap | Pragati`;
          const title = baseTitle.length <= 59
            ? baseTitle
            : (isBn ? `${td(matchedSkill.name).slice(0, 39).trim()}… রোডম্যাপ | প্রগতি` : `${matchedSkill.name.slice(0, 39).trim()}… Roadmap | Pragati`);
          const fullDesc = isBn
            ? `প্রগতিতে ${td(matchedSkill.name)} ধাপে ধাপে রোডম্যাপ, অফিসিয়াল রিসোর্স ও সময়ভিত্তিক চ্যালেঞ্জ অনুসরণ করুন।`
            : `Follow the ${matchedSkill.name} step-by-step roadmap, official resources, and timed challenge milestones on Pragati.`;
          const description = fullDesc.length <= 159
            ? fullDesc
            : `${fullDesc.slice(0, 156).trim()}...`;
          return {
            title,
            description,
            canonical: `${origin}/roadmap/${encodeURIComponent(rawSkillId)}`,
          };
        }

        return {
          title: t('Skill Roadmap & Learning Milestones | Pragati', 'স্কিল রোডম্যাপ ও লার্নিং মাইলস্টোন | প্রগতি'),
          description: t('Follow step-by-step skill roadmaps, explore official resources, and complete milestones on Pragati.', 'প্রগতিতে ধাপে ধাপে স্কিল রোডম্যাপ, অফিসিয়াল রিসোর্স ও মাইলস্টোন সম্পন্ন করুন।'),
          canonical: `${origin}/roadmap/${encodeURIComponent(rawSkillId)}`,
        };
      }

      return {
        title: t('Skill Roadmaps & Learning Milestones | Pragati', 'স্কিল রোডম্যাপ ও লার্নিং মাইলস্টোন | প্রগতি'),
        description: t('Follow step-by-step skill roadmaps, explore official resources, and complete milestones on Pragati.', 'প্রগতিতে ধাপে ধাপে স্কিল রোডম্যাপ, অফিসিয়াল রিসোর্স ও মাইলস্টোন সম্পন্ন করুন।'),
        canonical: `${origin}/roadmap`,
      };
    }

    if (pathname.startsWith('/leaderboard')) {
      return {
        title: t('Campus Leaderboard & Student Rankings | Pragati', 'ক্যাম্পাস লিডারবোর্ড ও শিক্ষার্থী র‍্যাংকিং | প্রগতি'),
        description: t('View live student rankings, earned points, and learning streaks across skill challenges on Pragati.', 'প্রগতিতে স্কিল চ্যালেঞ্জে লাইভ শিক্ষার্থী র‍্যাংকিং, অর্জিত পয়েন্ট ও লার্নিং স্ট্রিক দেখুন।'),
        canonical: `${origin}/leaderboard`,
      };
    }

    if (pathname.startsWith('/login')) {
      return {
        title: t('Log In to Pragati – Skill Roadmaps & Challenges', 'প্রগতিতে লগ ইন করুন – স্কিল রোডম্যাপ ও চ্যালেঞ্জ'),
        description: t('Log in to your Pragati account to continue your skill roadmaps, timed challenges, and progress tracking.', 'আপনার স্কিল রোডম্যাপ, সময়ভিত্তিক চ্যালেঞ্জ ও অগ্রগতি ট্র্যাক করতে লগ ইন করুন।'),
        canonical: `${origin}/login`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/signup')) {
      return {
        title: t('Sign Up for Pragati – Start Learning Roadmaps', 'প্রগতিতে সাইন আপ করুন – রোডম্যাপ শেখা শুরু করুন'),
        description: t('Create a Pragati student account to follow skill roadmaps, set learning deadlines, and join the leaderboard.', 'স্কিল রোডম্যাপ অনুসরণ করতে, ডেডলাইন সেট করতে ও লিডারবোর্ডে যোগ দিতে অ্যাকাউন্ট তৈরি করুন।'),
        canonical: `${origin}/signup`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/dashboard')) {
      return {
        title: t('Learning Dashboard & Active Challenge | Pragati', 'লার্নিং ড্যাশবোর্ড ও সক্রিয় চ্যালেঞ্জ | প্রগতি'),
        description: t('Manage your active timed skill challenge, track milestone progress, and view earned badges on Pragati.', 'আপনার সক্রিয় সময়ভিত্তিক স্কিল চ্যালেঞ্জ, মাইলস্টোন অগ্রগতি ও অর্জিত ব্যাজ পরিচালনা করুন।'),
        canonical: `${origin}/dashboard`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/profile-setup')) {
      return {
        title: t('Complete Profile Setup | Pragati', 'প্রোফাইল সেটআপ সম্পন্ন করুন | প্রগতি'),
        description: t('Complete your Pragati student profile with department, roll, batch, and contact details.', 'ডিপার্টমেন্ট, রোল, ব্যাচ ও যোগাযোগের তথ্য দিয়ে আপনার প্রগতি প্রোফাইল সম্পন্ন করুন।'),
        canonical: `${origin}/profile-setup`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/profile')) {
      return {
        title: t('Student Profile & Progress | Pragati', 'শিক্ষার্থী প্রোফাইল ও অগ্রগতি | প্রগতি'),
        description: t('View student profile details, completed skill roadmaps, badges, and learning progress on Pragati.', 'শিক্ষার্থী প্রোফাইলের তথ্য, সম্পন্ন স্কিল রোডম্যাপ, ব্যাজ ও অগ্রগতি দেখুন।'),
        canonical: `${origin}${pathname}`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/admin')) {
      return {
        title: t('Admin Portal | Pragati', 'অ্যাডমিন পোর্টাল | প্রগতি'),
        description: t('Manage Pragati fields, skill roadmaps, roadmap steps, users, and student feedback.', 'প্রগতির ক্ষেত্র, স্কিল রোডম্যাপ, ধাপ, ব্যবহারকারী ও মতামত পরিচালনা করুন।'),
        canonical: `${origin}/admin`,
        noindex: true,
      };
    }

    if (pathname.startsWith('/ai-teacher')) {
      return {
        title: t('AI Teacher Workspace | Pragati', 'AI টিচার ওয়ার্কস্পেস | প্রগতি'),
        description: t('Interactive Pragati AI Teacher classroom for Computer Science concepts, roadmaps, and coding help.', 'কম্পিউটার সায়েন্স ধারণা, রোডম্যাপ ও কোডিং সহায়তার জন্য প্রগতি AI টিচার ক্লাসরুম।'),
        canonical: `${origin}/ai-teacher`,
        noindex: true,
      };
    }

    return {
      title: t('Pragati – Skill Roadmaps & Challenges for Students', 'প্রগতি – শিক্ষার্থীদের জন্য স্কিল রোডম্যাপ ও চ্যালেঞ্জ'),
      description: t('Explore CSE skill roadmaps, start timed learning challenges, and track your progress on Pragati.', 'CSE স্কিল রোডম্যাপ ঘুরে দেখুন, সময়ভিত্তিক চ্যালেঞ্জ শুরু করুন ও অগ্রগতি ট্র্যাক করুন।'),
      canonical: `${origin}/discover`,
    };
  }, [location.pathname, skills, isBn, t, td]);

  useRouteSeo(routeSeo);

  // Deep-link to specific roadmap milestone if stepId is provided in URL query
  useEffect(() => {
    if (!location.pathname.startsWith('/roadmap')) return;
    const params = new URLSearchParams(location.search);
    const targetStepId = params.get('stepId');
    if (!targetStepId) return;

    // Security & data integrity check: ensure the step belongs to the active skill
    const stepBelongsToSkill = currentSkillSteps.some(s => s.id === targetStepId);
    if (!stepBelongsToSkill) return;

    const timeout = setTimeout(() => {
      const el = document.getElementById(`step-card-${targetStepId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedStepId(targetStepId);
        const clearHighlight = setTimeout(() => {
          setHighlightedStepId(prev => (prev === targetStepId ? null : prev));
        }, 2600);
        return () => clearTimeout(clearHighlight);
      }
    }, 150);

    return () => clearTimeout(timeout);
  }, [location.pathname, location.search, currentSkillSteps]);

  // Target profile for Public Profile view
  const targetProfile = useMemo(() => {
    return profiles.find(p => p.id === selectedUserId) || currentUser;
  }, [profiles, selectedUserId, currentUser]);

  const targetBatchRank = useMemo(() => {
    if (!targetProfile || !targetProfile.id) return '—';
    const batchList = profiles
      .filter(p => !targetProfile.batch_number || p.batch_number === targetProfile.batch_number)
      .sort((a, b) => (b.points || 0) - (a.points || 0));
    const idx = batchList.findIndex(p => p.id === targetProfile.id);
    if (idx === -1) return '—';
    return `#${idx + 1}`;
  }, [profiles, targetProfile]);

  // Leaderboard Qualified Profiles (must have completed at least one challenge, or points > 0)
  const filteredLeaderboardProfiles = useMemo(() => {
    const completedUserIds = new Set(allCompletedProgress.map(cp => cp.user_id));
    let list = profiles.filter(p => completedUserIds.has(p.id) || p.points > 0);

    if (selectedBatchFilter !== 'All departments') {
      list = list.filter(p => p.batch_number === selectedBatchFilter);
    }

    return list.sort((a, b) => (b.points || 0) - (a.points || 0));
  }, [profiles, allCompletedProgress, selectedBatchFilter]);

  const top1 = filteredLeaderboardProfiles[0];
  const top2 = filteredLeaderboardProfiles[1];
  const top3 = filteredLeaderboardProfiles[2];

  // Admin Portal filtered and sorted users (Newest user first, oldest last)
  const filteredAdminProfiles = useMemo(() => {
    // Ensure sorted: newest created_at / registered first, oldest last
    let list = [...profiles].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeA && timeB) {
        return timeB - timeA; // Newest first
      }
      if (timeB && !timeA) return 1;
      if (timeA && !timeB) return -1;
      return 0;
    });

    const q = adminUserSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter(p => {
      const name = (p.full_name || '').toLowerCase();
      const email = (p.email || '').toLowerCase();
      const roll = (p.roll_number || '').toLowerCase();
      const dept = (p.department || '').toLowerCase();
      const batch = (p.batch_number || '').toLowerCase();
      return name.includes(q) || email.includes(q) || roll.includes(q) || dept.includes(q) || batch.includes(q);
    });
  }, [profiles, adminUserSearch]);

  // ==========================================
  // HANDLERS
  // ==========================================

  // Authentication Submission
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      if (authMode === 'signup') {
        if (!authName.trim()) {
          setAuthError('Please enter your full name.');
          setAuthLoading(false);
          return;
        }

        console.log('[Supabase Auth] Initiating signUp for email:', authEmail.trim());

        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: {
              full_name: authName.trim()
            }
          }
        });

        if (error) {
          console.error('[Supabase Auth] signUp request failed:', {
            message: error.message,
            status: error.status,
            name: error.name,
            error
          });
          if (error.message.toLowerCase().includes('already registered')) {
            setAuthError('An account with this email already exists. Please switch to Log in.');
          } else {
            setAuthError(error.message);
          }
          setAuthLoading(false);
          return;
        }

        console.log('[Supabase Auth] signUp successful:', data);

        if (data.user) {
          const isUserAdmin = authEmail.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
          const newProfile: Profile = {
            id: data.user.id,
            email: authEmail.trim().toLowerCase(),
            full_name: authName.trim(),
            department: '',
            roll_number: '',
            batch_number: '',
            profile_completed: false,
            points: 0,
            current_streak: 0,
            longest_streak: 0,
            is_admin: isUserAdmin,
            is_banned: false
          };

          await updateProfile(data.user.id, newProfile);
          setCurrentUser(newProfile);
          setProfiles(prev => [newProfile, ...prev.filter(p => p.id !== newProfile.id)]);

          // Initialize Profile Setup form with empty/blank fields
          setSetupFullName(authName.trim());
          setSetupDepartment('');
          setSetupRoll('');
          setSetupBatch('');
          setSetupFb('');
          setSetupTelegram('');
          setSetupWhatsapp('');
          setSetupAvatarPreview(null);

          showToast('Account created successfully! Please complete your profile.');
          navigate('/profile-setup');
          await refreshAppData(data.user.id);
        }
      } else {
        // Login Mode
        console.log('[Supabase Auth] Initiating signIn for email:', authEmail.trim());

        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword
        });

        if (error) {
          console.error('[Supabase Auth] signIn failed:', {
            message: error.message,
            status: error.status,
            name: error.name,
            error
          });
          if (error.message.toLowerCase().includes('invalid login credentials')) {
            setAuthError('Invalid email or password. If you have not created an account yet, please click "Create an account" to Sign up first.');
          } else {
            setAuthError(error.message);
          }
          setAuthLoading(false);
          return;
        }

        console.log('[Supabase Auth] signIn successful:', data);

        if (data.user) {
          let userProf = await getProfile(data.user.id);
          const loginEmail = data.user.email || authEmail.trim();
          if (!userProf) {
            userProf = await ensureProfile({
              id: data.user.id,
              email: loginEmail,
              full_name: data.user.user_metadata?.full_name
            });
          }
          if (loginEmail && (!userProf.email || userProf.email !== loginEmail)) {
            userProf.email = loginEmail;
            const isAdmin = loginEmail.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase();
            userProf.is_admin = isAdmin;
            await updateProfile(data.user.id, { email: loginEmail, is_admin: isAdmin });
          }

          setCurrentUser(userProf);
          await refreshAppData(data.user.id);
          showToast(`Welcome back, ${userProf.full_name || 'Student'}!`);

          const pending = intendedAction || (() => {
            try {
              const raw = sessionStorage.getItem('pragatii_intended_action');
              return raw ? JSON.parse(raw) : null;
            } catch (e) {
              return null;
            }
          })();

          if (!userProf.profile_completed) {
            navigate('/profile-setup');
          } else if (pending) {
            fulfillIntendedAction(pending, userProf);
          } else {
            navigate('/discover');
          }
        }
      }
    } catch (err: any) {
      console.error('[Supabase Auth] Unexpected exception during auth submit:', err);
      setAuthError(err.message || 'An unexpected error occurred.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Sign Out Handler
  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setCurrentUser(null);
      setActiveProgress(null);
      setUserBadgeIds([]);
      setAuthEmail('');
      setAuthPassword('');
      setAuthName('');
      saveIntendedAction(null);
      navigate('/discover');
      showToast('You have been signed out. Browsing as guest.');
    } catch (err) {
      console.error('Error signing out:', err);
    }
  };

  // Profile Setup Submission
  const handleSaveProfileSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);

    const hasAtLeastOneSocial = Boolean(setupFb.trim() || setupTelegram.trim() || setupWhatsapp.trim());
    const isMandatoryComplete = 
      Boolean(setupFullName.trim()) && 
      Boolean(setupDepartment.trim()) && 
      Boolean(setupBatch.trim()) && 
      Boolean(setupRoll.trim()) && 
      hasAtLeastOneSocial;

    if (!isMandatoryComplete) {
      setSetupError('সব ইনফো দেওয়া হয়নি। (All required mandatory information has not been provided)');
      setSetupLoading(false);
      return;
    }

    setSetupLoading(true);

    if (!currentUser || !currentUser.id) {
      setSetupError('Session expired. Please log in again.');
      setSetupLoading(false);
      navigate('/login');
      return;
    }

    let finalAvatarUrl = currentUser.avatar_url;
    if (setupAvatarPreview && setupAvatarPreview.startsWith('data:')) {
      finalAvatarUrl = await uploadAvatarImage(currentUser.id, setupAvatarPreview);
    } else if (setupAvatarPreview) {
      finalAvatarUrl = setupAvatarPreview;
    }

    const payload: Partial<Profile> = {
      email: currentUser.email || undefined,
      full_name: setupFullName.trim() || currentUser.full_name,
      department: setupDepartment.trim() || currentUser.department,
      roll_number: setupRoll.trim() || currentUser.roll_number,
      batch_number: setupBatch.trim() || currentUser.batch_number,
      avatar_url: finalAvatarUrl,
      fb_link: setupFb.trim() || undefined,
      telegram_link: setupTelegram.trim() || undefined,
      whatsapp_link: setupWhatsapp.trim() || undefined,
      profile_completed: true
    };

    const { success, error } = await updateProfile(currentUser.id, payload);
    if (!success) {
      setSetupError(error || 'Failed to save profile to database.');
      setSetupLoading(false);
      return;
    }

    // Verify by re-fetching the updated profile from Supabase
    const freshProfile = await getProfile(currentUser.id);
    const verifiedProfile: Profile = freshProfile || {
      ...currentUser,
      ...payload,
      profile_completed: true
    };

    setCurrentUser(verifiedProfile);
    setProfiles(prev => {
      const idx = prev.findIndex(p => p.id === currentUser.id);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = verifiedProfile;
        return copy;
      }
      return [verifiedProfile, ...prev];
    });

    setSetupLoading(false);
    showToast('Profile setup completed successfully!');
    await refreshAppData(currentUser.id);

    const pending = intendedAction || (() => {
      try {
        const raw = sessionStorage.getItem('pragatii_intended_action');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    })();

    if (pending) {
      fulfillIntendedAction(pending, verifiedProfile);
    } else {
      navigate('/discover');
    }
  };

  // Avatar Upload Handler with Automatic Optimization
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Resize & compress to ~256x256 max for instant Supabase syncing
          const canvas = document.createElement('canvas');
          const maxDim = 280;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const optimizedBase64 = canvas.toDataURL('image/jpeg', 0.85);
            setSetupAvatarPreview(optimizedBase64);
          } else {
            setSetupAvatarPreview(event.target?.result as string);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Start Skill Challenge
  const handleStartSkill = async (days: number, hours: number) => {
    const targetSkill = skills.find(s => s.id === selectedSkillId) || skills[0];

    if (!currentUser || !currentUser.id) {
      openAuthModal({
        title: 'Login Required',
        message: 'Create an account or log in to start this challenge and track your progress.',
        intendedAction: {
          type: 'start_challenge',
          skillId: targetSkill.id,
          challengeName: targetSkill.name
        }
      });
      setIsDeadlineModalOpen(false);
      return;
    }

    if (!currentUser.profile_completed) {
      saveIntendedAction({
        type: 'start_challenge',
        skillId: targetSkill.id,
        challengeName: targetSkill.name
      });
      showToast('Please complete your profile setup before starting a skill challenge!');
      setIsDeadlineModalOpen(false);
      navigate('/profile-setup');
      return;
    }

    if (currentUserCompletedSkillIds.has(targetSkill.id)) {
      showToast(`You have already completed the ${targetSkill.name} challenge and claimed its points! You cannot retake this challenge.`);
      setIsDeadlineModalOpen(false);
      return;
    }

    if (activeProgress && activeProgress.status === 'in_progress') {
      showToast('You already have an active challenge. Complete or cancel it before starting another.');
      setIsDeadlineModalOpen(false);
      navigate('/dashboard');
      return;
    }

    const totalHours = Math.max(1, days * 24 + hours);

    const progress = await startSkillChallenge(currentUser.id, targetSkill.id, totalHours);
    if (progress) {
      setActiveProgress(progress);
      setIsDeadlineModalOpen(false);
      showToast(`Started ${targetSkill.name} challenge! Deadline: ${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h` : ''}`);
      navigate('/dashboard');
    } else {
      showToast('Could not start challenge. Please try again.');
    }
  };

  // Unified challenge initiation flow: validates auth, profile completion, and active sprints before opening DeadlineModal
  const handleStartChallengeClick = (targetSkill: Skill) => {
    if (!targetSkill) return;
    setSelectedSkillId(targetSkill.id);

    if (!currentUser || !currentUser.id) {
      openAuthModal({
        title: 'Login Required',
        message: 'Create an account or log in to start this challenge and track your progress.',
        intendedAction: {
          type: 'start_challenge',
          skillId: targetSkill.id,
          challengeName: targetSkill.name
        }
      });
      return;
    }

    if (!currentUser.profile_completed) {
      saveIntendedAction({
        type: 'start_challenge',
        skillId: targetSkill.id,
        challengeName: targetSkill.name
      });
      showToast('Please complete your profile setup before starting a skill challenge!');
      navigate('/profile-setup');
      return;
    }

    if (currentUserCompletedSkillIds.has(targetSkill.id)) {
      showToast(`You have already completed the ${targetSkill.name} challenge and claimed its points! You cannot retake this challenge.`);
      return;
    }

    if (activeProgress && activeProgress.status === 'in_progress') {
      showToast('You already have an active challenge. Complete or cancel it before starting another.');
      navigate('/dashboard');
      return;
    }

    setIsDeadlineModalOpen(true);
  };

  // Handler for AI Recommended Next Action: View Milestone
  const handleViewMilestone = (skillId: string, stepId?: string) => {
    setSelectedSkillId(skillId);
    if (stepId) {
      navigate(`/roadmap/${skillId}?stepId=${encodeURIComponent(stepId)}`);
    } else {
      navigate(`/roadmap/${skillId}`);
    }
  };

  // Cancel Active Challenge
  const handleCancelChallenge = async () => {
    if (!activeProgress) return;
    const progressId = activeProgress.id;
    const targetSkill = skills.find(s => s.id === activeProgress.skill_id);
    const skillName = targetSkill?.name || 'Skill';

    setActiveProgress(null);
    setIsCancelModalOpen(false);
    showToast(`Challenge for ${skillName} has been cancelled.`);

    await cancelProgress(progressId);
    await refreshAppData(currentUser.id);
  };

  // Complete Active Challenge
  const handleCompleteActiveChallenge = async () => {
    if (!activeProgress || activeProgress.status !== 'in_progress') return;

    const skill = skills.find(s => s.id === activeProgress.skill_id) || skills[0];
    const progressId = activeProgress.id;

    const { success, newPoints, newStreak } = await completeChallenge(
      progressId,
      currentUser.id,
      currentUser.points,
      currentUser.current_streak,
      activeProgress.skill_id
    );

    setActiveProgress(null);

    const updatedUser = {
      ...currentUser,
      points: newPoints,
      current_streak: newStreak
    };
    setCurrentUser(updatedUser);
    setProfiles(prev => prev.map(p => p.id === currentUser.id ? updatedUser : p));

    showToast(`🎉 Congratulations! You completed ${skill.name} and earned +10 points!`);
    await refreshAppData(currentUser.id);
  };

  // Add Extra Time to Active Challenge
  const handleAddExtraTime = async (extraDays: number, extraHours: number) => {
    if (!activeProgress || activeProgress.status !== 'in_progress') return;

    const currentDeadline = new Date(activeProgress.deadline_at);
    const extraMs = (extraDays * 24 + extraHours) * 60 * 60 * 1000;
    const newDeadline = new Date(currentDeadline.getTime() + extraMs);
    const newDeadlineIso = newDeadline.toISOString();

    const updatedProgress: UserProgress = {
      ...activeProgress,
      deadline_at: newDeadlineIso
    };

    setActiveProgress(updatedProgress);
    showToast(`Added ${extraDays > 0 ? `${extraDays}d ` : ''}${extraHours > 0 ? `${extraHours}h` : ''} to your active challenge!`);

    await addExtraTimeToProgress(activeProgress.id, newDeadlineIso);
  };

  // Toggle Step Checkmark in Active Challenge
  const handleToggleStep = async (stepOrder: number) => {
    if (!activeProgress) return;
    const currentSteps = activeProgress.steps_completed || [];
    const newSteps = currentSteps.includes(stepOrder)
      ? currentSteps.filter(s => s !== stepOrder)
      : [...currentSteps, stepOrder];

    const updated = {
      ...activeProgress,
      steps_completed: newSteps
    };
    setActiveProgress(updated);

    try {
      await supabase
        .from('user_progress')
        .update({ steps_completed: newSteps })
        .eq('id', activeProgress.id);
    } catch (e) {
      console.error(e);
    }
  };

  // Open Public Profile
  const handleOpenUserProfile = (userId: string) => {
    setSelectedUserId(userId);
    navigate(`/profile/${userId}`);
  };

  // Admin Ban Toggle
  const handleBanToggle = async (userId: string) => {
    const userToToggle = profiles.find(p => p.id === userId);
    if (!userToToggle) return;

    // Prevent banning self or any admin
    if (
      userToToggle.id === currentUser?.id ||
      userToToggle.is_admin ||
      (userToToggle.email || '').toLowerCase().trim() === ADMIN_EMAIL.toLowerCase()
    ) {
      showToast('Admin accounts cannot be banned.');
      return;
    }

    const newStatus = !userToToggle.is_banned;
    setProfiles(prev => prev.map(p => p.id === userId ? { ...p, is_banned: newStatus } : p));
    showToast(`${userToToggle.full_name || 'User'} is now ${newStatus ? 'Banned' : 'Active'}`);

    await toggleUserBanStatus(userId, userToToggle.email, newStatus);
  };

  // Admin Add/Edit Skill
  const handleSaveSkill = async (skillData: Partial<Skill>) => {
    let targetSkill: Skill;
    const targetFieldIds = (skillData.field_ids && skillData.field_ids.length > 0)
      ? skillData.field_ids
      : (skillData.field_id ? [skillData.field_id] : (fields[0]?.id ? [fields[0].id] : ['field-1']));
    const primaryFieldId = targetFieldIds[0] || skillData.field_id || (fields[0]?.id || 'field-1');

    if (editingSkill) {
      targetSkill = { 
        ...editingSkill, 
        ...skillData,
        field_id: primaryFieldId,
        field_ids: targetFieldIds
      } as Skill;
    } else {
      targetSkill = {
        id: `skill-${Date.now()}`,
        field_id: primaryFieldId,
        field_ids: targetFieldIds,
        name: skillData.name || 'New Skill',
        description: skillData.description || '',
        order_index: skills.length + 1,
        icon: skillData.icon || '★',
        bg_color: skillData.bg_color || '#6c5ce7',
        difficulty: skillData.difficulty || 'Beginner',
        avg_days: skillData.avg_days || '3 days',
        learner_count: 0,
        step_count: 3
      };
    }

    const result = await saveSkillToDb(targetSkill);
    if (!result.success) {
      showToast(`Failed to save skill: ${result.error || 'Database error'}`);
      return;
    }

    const updatedSkills = editingSkill
      ? skills.map(s => s.id === editingSkill.id ? targetSkill : s)
      : [...skills, targetSkill];

    setSkills(updatedSkills);
    showToast(editingSkill ? `Updated skill: ${targetSkill.name}` : `Added new skill: ${targetSkill.name}`);
    setIsSkillModalOpen(false);
    setEditingSkill(null);
  };

  const handleDeleteSkill = (skillId: string) => {
    const skillToDelete = skills.find(s => s.id === skillId);
    if (!skillToDelete) return;
    setDeleteConfirmState({
      isOpen: true,
      title: 'Delete Skill Track',
      itemTitle: skillToDelete.name,
      message: `Are you sure you want to permanently delete "${skillToDelete.name}" from Supabase database and UI?`,
      confirmLabel: 'Delete Skill',
      onConfirm: async () => {
        const result = await deleteSkillFromDb(skillId);
        if (!result.success) {
          showToast(`Failed to delete skill: ${result.error || 'Database error'}`);
          return;
        }

        const updatedSkills = skills.filter(s => s.id !== skillId);
        setSkills(updatedSkills);

        // Clean up roadmap steps for this skill
        const updatedSteps = { ...roadmapSteps };
        delete updatedSteps[skillId];
        setRoadmapSteps(updatedSteps);
        saveStoredRoadmapSteps(updatedSteps);

        showToast(`Skill "${skillToDelete.name}" deleted successfully.`);
      }
    });
  };

  const handleSaveField = async (fieldData: Partial<Field>) => {
    let targetField: Field;
    if (editingField) {
      targetField = { ...editingField, ...fieldData } as Field;
    } else {
      targetField = {
        id: fieldData.id || `field-${Date.now()}`,
        name: fieldData.name || 'New Field',
        description: fieldData.description || '',
        icon: fieldData.icon || '💻',
        color: fieldData.color || '#00b894'
      };
    }

    const result = await saveFieldToDb(targetField);
    if (!result.success) {
      showToast(`Failed to save field category: ${result.error || 'Database error'}`);
      return;
    }

    const updatedFields = editingField
      ? fields.map(f => f.id === editingField.id ? targetField : f)
      : [...fields, targetField];

    setFields(updatedFields);
    showToast(editingField ? `Updated field: ${targetField.name}` : `Added new field: ${targetField.name}`);
    setIsFieldModalOpen(false);
    setEditingField(null);
  };

  const handleDeleteField = (fieldId: string) => {
    const fieldToDelete = fields.find(f => f.id === fieldId);
    if (!fieldToDelete) return;

    const hasDependentSkills = skills.some(s => skillBelongsToField(s, fieldId));
    if (hasDependentSkills) {
      showToast('This field contains skills. Move or delete those skills first.');
      return;
    }

    setDeleteConfirmState({
      isOpen: true,
      title: 'Delete Field Category',
      itemTitle: fieldToDelete.name,
      message: `Are you sure you want to permanently delete category "${fieldToDelete.name}" from Supabase database?`,
      confirmLabel: 'Delete Category',
      onConfirm: async () => {
        const result = await deleteFieldFromDb(fieldId);
        if (!result.success) {
          showToast(result.error || 'Failed to delete field category from Supabase database.');
          return;
        }

        const updatedFields = fields.filter(f => f.id !== fieldId);
        setFields(updatedFields);
        showToast(`Field category "${fieldToDelete.name}" deleted successfully.`);
      }
    });
  };

  // Admin Add/Edit Step
  const handleSaveStep = async (stepData: Partial<RoadmapStep>) => {
    if (editingStep) {
      const updated: RoadmapStep = {
        ...editingStep,
        ...stepData,
        title: stepData.title || editingStep.title,
        description: stepData.description || editingStep.description,
        resource_link: stepData.resource_link,
        drive_link: stepData.drive_link
      };
      const saved = await updateRoadmapStepInDb(updated);
      const targetSkillId = updated.skill_id || currentSkill.id;
      const list = (roadmapSteps[targetSkillId] || []).map(st => st.id === updated.id ? saved : st);
      const updatedSteps = {
        ...roadmapSteps,
        [targetSkillId]: list
      };
      setRoadmapSteps(updatedSteps);
      saveStoredRoadmapSteps(updatedSteps);
      setIsStepModalOpen(false);
      setEditingStep(null);
      showToast(`Updated step "${saved.title}"`);
    } else {
      const targetSkillId = currentSkill.id;
      const newStep: RoadmapStep = {
        id: `step-${Date.now()}`,
        skill_id: targetSkillId,
        title: stepData.title || 'New Step',
        description: stepData.description || '',
        step_order: (roadmapSteps[targetSkillId] || []).length + 1,
        resource_link: stepData.resource_link,
        drive_link: stepData.drive_link
      };

      const saved = await addRoadmapStepToDb(newStep);
      const updatedSteps = {
        ...roadmapSteps,
        [targetSkillId]: [...(roadmapSteps[targetSkillId] || []), saved]
      };
      setRoadmapSteps(updatedSteps);
      saveStoredRoadmapSteps(updatedSteps);

      setIsStepModalOpen(false);
      showToast(`Added step "${saved.title}" to ${currentSkill.name}`);
    }
  };

  const handleDeleteStep = (skillId: string, stepId: string) => {
    const stepToDelete = (roadmapSteps[skillId] || []).find(st => st.id === stepId);
    setDeleteConfirmState({
      isOpen: true,
      title: 'Delete Roadmap Step',
      itemTitle: stepToDelete?.title || 'Roadmap Step',
      message: `Are you sure you want to delete step "${stepToDelete?.title || ''}"?`,
      confirmLabel: 'Delete Step',
      onConfirm: async () => {
        const result = await deleteRoadmapStepFromDb(stepId, skillId);
        if (!result.success) {
          showToast(`Failed to delete step from database: ${result.error || 'Unknown error'}`);
          return;
        }
        const updatedSteps = {
          ...roadmapSteps,
          [skillId]: (roadmapSteps[skillId] || []).filter(st => st.id !== stepId)
        };
        setRoadmapSteps(updatedSteps);
        saveStoredRoadmapSteps(updatedSteps);
        showToast(`Roadmap step deleted successfully`);
      }
    });
  };

  // Admin Add/Edit Document / Reference Resource
  const handleSaveResource = async (resData: Partial<SkillResource>) => {
    try {
      if (editingResource) {
        const updated: SkillResource = {
          ...editingResource,
          ...resData,
          title: resData.title || editingResource.title,
          url: resData.url || editingResource.url,
          type: resData.type || editingResource.type,
          format: resData.format || editingResource.format,
          description: resData.description !== undefined ? resData.description : editingResource.description
        };
        const saved = await updateSkillResourceInDb(updated);
        const targetSkillId = updated.skill_id || currentSkill.id;
        const list = (skillResources[targetSkillId] || []).map(r => r.id === updated.id ? saved : r);
        const updatedResources = {
          ...skillResources,
          [targetSkillId]: list
        };
        setSkillResources(updatedResources);
        saveStoredSkillResources(updatedResources);
        setIsResourceModalOpen(false);
        setEditingResource(null);
        showToast(`Updated "${saved.title}" successfully!`);
      } else {
        const created = await addSkillResource(resData as Omit<SkillResource, 'id'>);
        const targetSkillId = created.skill_id;
        const updated = {
          ...skillResources,
          [targetSkillId]: [...(skillResources[targetSkillId] || []), created]
        };
        setSkillResources(updated);
        saveStoredSkillResources(updated);
        setIsResourceModalOpen(false);
        showToast(`Added "${created.title}" successfully!`);
      }
    } catch (err: any) {
      showToast(`Error saving resource: ${err?.message || 'Unknown'}`);
    }
  };

  // Admin Delete Document / Reference Resource
  const handleDeleteResource = (resourceId: string, skillId: string) => {
    const resToDelete = (skillResources[skillId] || []).find(r => r.id === resourceId);
    setDeleteConfirmState({
      isOpen: true,
      title: 'Delete Learning Resource',
      itemTitle: resToDelete?.title || 'Resource Material',
      message: `Are you sure you want to delete "${resToDelete?.title || ''}"? Learners will no longer see this material.`,
      confirmLabel: 'Delete Resource',
      onConfirm: async () => {
        const result = await deleteSkillResource(resourceId, skillId);
        if (!result.success) {
          showToast(`Failed to delete resource: ${result.error || 'Unknown error'}`);
          return;
        }
        const updated = {
          ...skillResources,
          [skillId]: (skillResources[skillId] || []).filter(r => r.id !== resourceId)
        };
        setSkillResources(updated);
        saveStoredSkillResources(updated);
        showToast('Resource deleted successfully.');
      }
    });
  };

  const handleResetToDefaults = () => {
    setDeleteConfirmState({
      isOpen: true,
      title: 'Reset to Defaults',
      itemTitle: 'All categories, skills, and roadmaps',
      message: 'Are you sure you want to restore all categories, skills, and roadmap steps to default seed data? All custom additions and deletions will be reset to default.',
      confirmLabel: 'Reset All',
      onConfirm: () => {
        resetAllDataToDefaults();
        setFields(initialFields);
        setSkills(initialSkills);
        setRoadmapSteps(initialRoadmapSteps);
        setSkillResources(initialSkillResources);
        showToast('All fields, skills, and roadmaps have been reset to defaults.');
      }
    });
  };

  if (isAuthLoading) {
    return <AuthLoadingScreen />;
  }

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#f4f5f8] dark:bg-[#0b0d17] text-[#1a1c2e] dark:text-[#f1f5f9] transition-colors duration-200 font-sans antialiased w-full">
      {/* Route-level window scroll restoration */}
      <ScrollToTop />
      
      {currentUser && currentUser.is_banned && !currentUser.is_admin && (
        <div className="fixed inset-0 z-[100] bg-[#111322] flex items-center justify-center p-3 sm:p-6 text-white font-sans antialiased overflow-y-auto">
          <div className="bg-[#1a1c2e] border border-red-500/30 rounded-3xl p-5 sm:p-8 max-w-lg w-full text-center shadow-2xl relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-red-500/10 rounded-full blur-2xl" />
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-red-500/20 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-5 sm:mb-6 ring-4 ring-red-500/10">
              <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black mb-2 text-white">{t('Account Suspended', 'অ্যাকাউন্ট স্থগিত করা হয়েছে')}</h1>
            <p className="text-slate-300 text-xs sm:text-sm mb-6 leading-relaxed">
              {isBn ? (
                <>আপনার অ্যাকাউন্ট (<span className="text-[#37f0ff] font-semibold">{currentUser.full_name}</span>) সিস্টেম অ্যাডমিনিস্ট্রেটর কর্তৃক স্থগিত করা হয়েছে। আনব্যান না হওয়া পর্যন্ত আপনি প্রগতির রিসোর্স, রোডম্যাপ বা লিডারবোর্ড ব্যবহার করতে পারবেন না।</>
              ) : (
                <>Your account (<span className="text-[#37f0ff] font-semibold">{currentUser.full_name}</span>) has been banned and suspended by the system administrator. You cannot access Pragatii resources, roadmaps, or leaderboards until your account is unbanned.</>
              )}
            </p>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 text-xs text-slate-400 space-y-1">
              <div>{t('Contact DIU Admin / Support:', 'DIU অ্যাডমিন / সাপোর্টে যোগাযোগ করুন:')}</div>
              <div className="text-white font-bold break-all">{ADMIN_EMAIL}</div>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-red-600/30 cursor-pointer"
            >
              {t('Sign Out', 'সাইন আউট')}
            </button>
          </div>
        </div>
      )}
      
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-8 left-4 right-4 sm:left-auto sm:right-6 max-w-md z-50 bg-[#1a1c2e] text-white px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-white/15 animate-fade-in text-xs sm:text-sm font-medium">
          <div className="w-2.5 h-2.5 rounded-full bg-[#00b894] shrink-0" />
          <span className="min-w-0 break-words">{td(toastMessage)}</span>
        </div>
      )}

      {/* Main App Navigation Bar */}
      {currentPage !== 'login' && currentPage !== 'signup' && (
        <Navbar 
          currentPage={currentPage}
          setCurrentPage={(page) => {
            if (page === 'discover') {
              setDiscoverView('main');
              setSelectedFieldId(null);
              navigate('/discover');
            } else if (page === 'profile') {
              if (!currentUser) {
                openAuthModal({
                  title: 'Login Required',
                  message: 'Log in to view your Pragati profile.',
                  intendedAction: { type: 'view_profile' }
                });
              } else {
                setSelectedUserId(currentUser.id);
                navigate(`/profile/${currentUser.id}`);
              }
            } else if (page === 'roadmap') {
              navigate(`/roadmap/${selectedSkillId || 'skill-html'}`);
            } else if (page === 'dashboard') {
              if (!currentUser) {
                openAuthModal({
                  title: 'Login Required',
                  message: 'Log in to access your personal learning dashboard.',
                  intendedAction: { type: 'view_dashboard' }
                });
              } else {
                navigate('/dashboard');
              }
            } else {
              navigate(`/${page}`);
            }
          }}
          onNavigate={(page) => {
            if (page === 'discover') {
              setDiscoverView('main');
              setSelectedFieldId(null);
              navigate('/discover');
            } else if (page === 'profile') {
              if (!currentUser) {
                openAuthModal({
                  title: 'Login Required',
                  message: 'Log in to view your Pragati profile.',
                  intendedAction: { type: 'view_profile' }
                });
              } else {
                setSelectedUserId(currentUser.id);
                navigate(`/profile/${currentUser.id}`);
              }
            } else if (page === 'roadmap') {
              navigate(`/roadmap/${selectedSkillId || 'skill-html'}`);
            } else if (page === 'dashboard') {
              if (!currentUser) {
                openAuthModal({
                  title: 'Login Required',
                  message: 'Log in to access your personal learning dashboard.',
                  intendedAction: { type: 'view_dashboard' }
                });
              } else {
                navigate('/dashboard');
              }
            } else {
              navigate(`/${page}`);
            }
          }}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onSelectUserForProfile={(userId) => {
            setSelectedUserId(userId);
            navigate(`/profile/${userId}`);
          }}
          onOpenSendFeedback={() => {
            if (!currentUser) {
              openAuthModal({
                title: 'Login Required',
                message: 'Log in to send feedback to the Pragati team.'
              });
            } else {
              setIsFeedbackModalOpen(true);
            }
          }}
          onOpenMyFeedback={() => {
            if (!currentUser) {
              openAuthModal({
                title: 'Login Required',
                message: 'Log in to view your submitted feedback.'
              });
            } else {
              setIsMyFeedbackModalOpen(true);
            }
          }}
          onOpenChangePassword={() => {
            if (!currentUser) {
              openAuthModal({
                title: 'Login Required',
                message: 'Log in to manage your password settings.'
              });
            } else {
              setIsChangePasswordModalOpen(true);
            }
          }}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAiTeacher={() => handleOpenAiTeacher()}
          onOpenAuthModal={(opts) => openAuthModal(opts || {})}
          onNavigateAuth={(mode) => {
            setAuthMode(mode);
            navigate(`/${mode}`);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* PAGE 1 — LOGIN / SIGNUP */}
      {/* ========================================================================= */}
      {(currentPage === 'login' || currentPage === 'signup') && (
        <LandingPage 
          authMode={authMode}
          setAuthMode={setAuthMode}
          authEmail={authEmail}
          setAuthEmail={setAuthEmail}
          authPassword={authPassword}
          setAuthPassword={setAuthPassword}
          authName={authName}
          setAuthName={setAuthName}
          authLoading={authLoading}
          authError={authError}
          setAuthError={setAuthError}
          handleAuthSubmit={handleAuthSubmit}
          onContinueExploring={() => navigate('/discover')}
          onForgotPassword={async (email) => {
            console.log('[Supabase Auth] Requesting resetPasswordForEmail for:', email);
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
              redirectTo: window.location.origin
            });
            if (error) {
              console.error('[Supabase Auth] resetPasswordForEmail failed:', error);
              if (error.message.toLowerCase().includes('security purposes') || error.message.toLowerCase().includes('rate_limit') || (error as any).status === 429) {
                const friendlyMsg = 'A reset email was already sent recently. Please check your inbox (including spam) or wait 60 seconds.';
                setAuthError(friendlyMsg);
                throw new Error(friendlyMsg);
              }
              setAuthError(error.message);
              throw error;
            }
            console.log('[Supabase Auth] resetPasswordForEmail success for:', email);
            setAuthError(null);
            showToast('Password reset email sent! Check your inbox.');
          }}
          onSendMagicLink={async (email) => {
            console.log('[Supabase Auth] Requesting signInWithOtp for:', email);
            const { error } = await supabase.auth.signInWithOtp({
              email,
              options: {
                emailRedirectTo: window.location.origin
              }
            });
            if (error) {
              console.error('[Supabase Auth] signInWithOtp failed:', error);
              if (error.message.toLowerCase().includes('security purposes') || error.message.toLowerCase().includes('rate_limit') || (error as any).status === 429) {
                const friendlyMsg = 'A login email was already sent recently. Please check your inbox (including spam) or wait 60 seconds.';
                setAuthError(friendlyMsg);
                throw new Error(friendlyMsg);
              }
              setAuthError(error.message);
              throw error;
            }
            console.log('[Supabase Auth] signInWithOtp success for:', email);
            setAuthError(null);
            showToast('Magic login link sent to your email!');
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* PAGE 2 — PROFILE SETUP & SETTINGS */}
      {/* ========================================================================= */}
      {currentPage === 'profile-setup' && (() => {
        const step1Done = Boolean(setupFullName.trim());
        const step2Done = Boolean(setupDepartment.trim() && setupBatch.trim() && setupRoll.trim());
        const step3Done = Boolean(setupFb.trim() || setupTelegram.trim() || setupWhatsapp.trim());
        
        let activeStepNum = 1;
        if (step1Done && !step2Done) activeStepNum = 2;
        else if (step1Done && step2Done && !step3Done) activeStepNum = 3;
        else if (step1Done && step2Done && step3Done) activeStepNum = 3;

        const progressPercent = (step1Done ? 33.3 : 0) + (step2Done ? 33.3 : 0) + (step3Done ? 33.4 : 0);

        return (
        <div className="page" id="page-profile-setup">
          <div className="page-tag">PAGE 2 — STUDENT PROFILE SETTINGS</div>

          <div className="profile-edit-wrapper w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
            
            {/* Header / Breadcrumb Bar with 3D Identity Visual */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                {currentUser.profile_completed && (
                  <button 
                    onClick={() => navigate(`/profile/${currentUser.id}`)}
                    className="text-xs font-bold text-[#6c5ce7] hover:underline flex items-center gap-1.5 mb-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> {t('Back to My Profile', 'আমার প্রোফাইলে ফিরুন')}
                  </button>
                )}
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#6c5ce7] to-[#8477f3] text-white flex items-center justify-center shadow-md shadow-[#6c5ce7]/30 shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#1a1c2e] tracking-tight">
                      {currentUser.profile_completed ? t('Edit Profile & Settings', 'প্রোফাইল ও সেটিংস সম্পাদনা') : t('Complete Your Profile', 'আপনার প্রোফাইল সম্পন্ন করুন')}
                    </h1>
                    <p className="text-xs text-[#8a8ca3] mt-0.5">
                      {t('Keep your academic credentials and peer contact channels accurate for leaderboard rankings.', 'লিডারবোর্ড র‍্যাংকিংয়ের জন্য আপনার অ্যাকাডেমিক তথ্য ও যোগাযোগের মাধ্যম সঠিক রাখুন।')}
                    </p>
                  </div>
                </div>
              </div>

              {currentUser.email && (
                <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white border border-[#e2e8f0] text-xs font-semibold text-[#64748b] shadow-xs self-start sm:self-auto max-w-full">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate max-w-[210px] sm:max-w-xs">{currentUser.email}</span>
                </div>
              )}
            </div>

            {/* 2.5D Step / Journey Indicator Bar */}
            <div className="setup-journey-card-3d mb-6 sm:mb-8 p-3.5 sm:p-5 rounded-2xl bg-white border border-[#e4e5ee] shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#6c5ce7] bg-[#f1eefe] px-2.5 py-0.5 rounded-md border border-[#6c5ce7]/20">
                    {isBn ? `ধাপ ${fmtNum(activeStepNum)} / ৩` : `Step ${activeStepNum} of 3`}
                  </span>
                  <span className="text-xs font-bold text-[#1a1c2e] hidden min-[420px]:inline">
                    {activeStepNum === 1 ? t('Personal Info & Avatar', 'ব্যক্তিগত তথ্য ও ছবি') : activeStepNum === 2 ? t('Academic Credentials', 'অ্যাকাডেমিক তথ্য') : t('Peer Social Channels', 'সামাজিক যোগাযোগ')}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#64748b]">
                  <span className="font-mono text-[#6c5ce7]">{fmtNum(Math.round(progressPercent))}%</span> {t('Completed', 'সম্পন্ন')}
                </div>
              </div>

              {/* Progress Connection Line */}
              <div className="relative w-full h-2 rounded-full bg-[#e2e8f0] overflow-hidden mb-4 sm:mb-5">
                <div 
                  className="h-full bg-gradient-to-r from-[#6c5ce7] via-[#8477f3] to-[#00b894] rounded-full transition-all duration-500 ease-out shadow-xs"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* 3D Step Pills Grid */}
              <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2 sm:gap-4">
                {/* Step 1 */}
                <div className={`step-badge-3d ${step1Done ? 'step-done' : activeStepNum === 1 ? 'step-active' : 'step-upcoming'}`}>
                  <div className="step-circle-3d">
                    {step1Done ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <span>{fmtNum(1)}</span>}
                  </div>
                  <div className="step-label-group">
                    <span className="step-num-text">{t('Step 1', 'ধাপ ১')}</span>
                    <span className="step-title-text">{t('Personal Info', 'ব্যক্তিগত তথ্য')}</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className={`step-badge-3d ${step2Done ? 'step-done' : activeStepNum === 2 ? 'step-active' : 'step-upcoming'}`}>
                  <div className="step-circle-3d">
                    {step2Done ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <span>{fmtNum(2)}</span>}
                  </div>
                  <div className="step-label-group">
                    <span className="step-num-text">{t('Step 2', 'ধাপ ২')}</span>
                    <span className="step-title-text">{t('Academic ID', 'অ্যাকাডেমিক আইডি')}</span>
                  </div>
                </div>

                {/* Step 3 */}
                <div className={`step-badge-3d ${step3Done ? 'step-done' : activeStepNum === 3 ? 'step-active' : 'step-upcoming'}`}>
                  <div className="step-circle-3d">
                    {step3Done ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <span>{fmtNum(3)}</span>}
                  </div>
                  <div className="step-label-group">
                    <span className="step-num-text">{t('Step 3', 'ধাপ ৩')}</span>
                    <span className="step-title-text">{t('Peer Contacts', 'যোগাযোগ মাধ্যম')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Error Banner */}
            {setupError && (
              <div className="mb-6 p-4 rounded-2xl bg-red-50/95 border-1.5 border-red-300 text-red-700 text-xs sm:text-sm font-bold flex items-center gap-3 shadow-md shadow-red-500/10">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
                <span>{td(setupError)}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfileSetup}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Column: Identity Preview & Avatar (4 cols) */}
                <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
                  <div className="profile-edit-card text-center">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#8a8ca3] mb-4 flex items-center justify-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#6c5ce7]" />
                      {t('Profile Avatar', 'প্রোফাইল ছবি')}
                    </div>

                    {/* Interactive 3D Avatar Upload */}
                    <div className="relative inline-block mb-3">
                      <div className="profile-avatar-uploader profile-avatar-uploader-3d">
                        {setupAvatarPreview ? (
                          <img src={setupAvatarPreview} alt={t('Student profile avatar preview', 'শিক্ষার্থী প্রোফাইল ছবি')} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-white text-3xl font-black">
                            {setupFullName ? setupFullName.split(' ').map(n => n[0]).join('').slice(0, 2) : 'DIU'}
                          </span>
                        )}
                        <label 
                          htmlFor="avatar-file-input" 
                          className="avatar-overlay"
                        >
                          <Camera className="w-5 h-5 mb-1" />
                          <span className="text-[10px] font-bold">{t('Change Photo', 'ছবি পরিবর্তন')}</span>
                        </label>
                      </div>

                      <input 
                        id="avatar-file-input"
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleAvatarFileChange}
                      />
                    </div>

                    <div className="flex items-center justify-center gap-2 mb-4">
                      <label 
                        htmlFor="avatar-file-input"
                        className="text-xs font-bold text-[#6c5ce7] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" /> {t('Upload New', 'নতুন আপলোড')}
                      </label>
                      {setupAvatarPreview && (
                        <>
                          <span className="text-slate-300">·</span>
                          <button
                            type="button"
                            onClick={() => setSetupAvatarPreview(null)}
                            className="text-xs font-semibold text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> {t('Remove', 'সরান')}
                          </button>
                        </>
                      )}
                    </div>

                    {/* Preview Student Identity Card */}
                    <div className="pt-4 border-t border-[#f1f5f9] text-left space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#8a8ca3]">
                        <span>{t('Live Preview', 'লাইভ প্রিভিউ')}</span>
                        <span className="text-[9px] font-bold bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded border border-emerald-200">
                          {t('Live Sync', 'লাইভ সিঙ্ক')}
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] shadow-2xs">
                        <div className="font-bold text-sm text-[#1a1c2e] truncate">
                          {setupFullName || t('Student Name', 'শিক্ষার্থীর নাম')}
                        </div>
                        <div className="text-xs text-[#64748b] mt-0.5 flex items-center gap-1.5">
                          <span className="font-semibold text-[#6c5ce7]">{setupDepartment || t('Department', 'ডিপার্টমেন্ট')}</span>
                          <span>·</span>
                          <span>{setupBatch || t('Batch', 'ব্যাচ')}</span>
                        </div>
                        <div className="text-[11px] font-mono text-[#8a8ca3] mt-1.5 flex items-center gap-1">
                          <span className="text-[9.5px] uppercase font-bold bg-slate-200/80 px-1 py-0.5 rounded text-slate-700">ID</span>
                          <span>{setupRoll || t('Not Set', 'সেট করা হয়নি')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Academic Stat Pill */}
                    <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-purple-50/90 border border-purple-100/90 shadow-2xs">
                        <div className="text-xs font-black text-[#6c5ce7]">⚡ {fmtNum(currentUser?.points ?? 0)}</div>
                        <div className="text-[10px] text-[#64748b] font-semibold">{t('Total Points', 'মোট পয়েন্ট')}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-orange-50/90 border border-orange-100/90 shadow-2xs">
                        <div className="text-xs font-black text-orange-600">🔥 {fmtNum(currentUser?.current_streak ?? 0)}{isBn ? ' দিন' : 'd'}</div>
                        <div className="text-[10px] text-[#64748b] font-semibold">{t('Active Streak', 'সক্রিয় স্ট্রিক')}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Academic & Social Forms (8 cols) */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Card 1: Academic Credentials */}
                  <div className="profile-edit-card space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-[#f1f5f9]">
                      <div className="w-8 h-8 rounded-xl bg-indigo-50 text-[#6c5ce7] flex items-center justify-center shadow-xs">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#1a1c2e]">{t('Academic Credentials', 'অ্যাকাডেমিক তথ্য')}</h3>
                        <p className="text-[11px] text-[#8a8ca3]">{t('Official university details verified for batch-wise leaderboards.', 'ব্যাচভিত্তিক লিডারবোর্ডের জন্য বিশ্ববিদ্যালয়ের সঠিক তথ্য দিন।')}</p>
                      </div>
                    </div>

                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                        {t('Full Name', 'পূর্ণ নাম')} <span className="text-rose-500">*</span>
                      </label>
                      <div className="input-with-icon-wrap">
                        <div className="icon-leading-box">
                          <User className="w-4 h-4 text-[#6c5ce7]" />
                        </div>
                        <input 
                          type="text" 
                          className="input-styled" 
                          placeholder={t('e.g. Md. Sohan Ali', 'যেমন: মো. সোহান আলী')}
                          value={setupFullName}
                          onChange={(e) => setSetupFullName(e.target.value)}
                          required
                          id="input-setup-fullname"
                        />
                      </div>
                    </div>

                    {/* Department & Batch Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                          {t('Department', 'ডিপার্টমেন্ট')} <span className="text-rose-500">*</span>
                        </label>
                        <div className="input-with-icon-wrap">
                          <div className="icon-leading-box">
                            <Building2 className="w-4 h-4 text-[#6c5ce7]" />
                          </div>
                          <input 
                            type="text"
                            className="input-styled" 
                            placeholder={t('e.g. Department of CSE, SWE, EEE...', 'যেমন: CSE, SWE, EEE...')}
                            value={setupDepartment}
                            onChange={(e) => setSetupDepartment(e.target.value)}
                            required
                            id="input-setup-dept"
                            autoComplete="off"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                          {t('Batch Number', 'ব্যাচ নম্বর')} <span className="text-rose-500">*</span>
                        </label>
                        <div className="input-with-icon-wrap">
                          <div className="icon-leading-box">
                            <Hash className="w-4 h-4 text-[#6c5ce7]" />
                          </div>
                          <input 
                            type="text"
                            className="input-styled" 
                            placeholder={t('e.g. Batch 55, Batch 56, 63...', 'যেমন: Batch 55, Batch 56, 63...')}
                            value={setupBatch}
                            onChange={(e) => setSetupBatch(e.target.value)}
                            required
                            id="input-setup-batch"
                            autoComplete="off"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Student ID */}
                    <div>
                      <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                        {t('Student ID / Roll Number', 'স্টুডেন্ট আইডি / রোল নম্বর')} <span className="text-rose-500">*</span>
                      </label>
                      <div className="input-with-icon-wrap">
                        <div className="icon-leading-box">
                          <Hash className="w-4 h-4 text-[#6c5ce7]" />
                        </div>
                        <input 
                          type="text" 
                          className="input-styled" 
                          placeholder="e.g. 221-15-5001"
                          value={setupRoll}
                          onChange={(e) => setSetupRoll(e.target.value)}
                          required
                          id="input-setup-roll"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Social & Peer Communication Contacts */}
                  <div className="profile-edit-card space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-[#f1f5f9]">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
                        <Share2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#1a1c2e]">{t('Peer Contact & Social Links', 'যোগাযোগ ও সোশ্যাল লিংক')}</h3>
                        <p className="text-[11px] text-[#8a8ca3]">
                          {t('Provide at least one channel so study peers and faculty can reach you directly.', 'অন্তত একটি মাধ্যম দিন যেন সহপাঠী ও শিক্ষকরা সরাসরি যোগাযোগ করতে পারেন।')}
                        </p>
                      </div>
                    </div>

                    {/* Facebook */}
                    <div>
                      <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                        {t('Facebook Profile URL or Username', 'Facebook প্রোফাইল URL বা ইউজারনেম')}
                      </label>
                      <div className="input-with-icon-wrap">
                        <div className="icon-leading-box bg-[#1877f2]/10 text-[#1877f2]">
                          <span className="font-black text-sm">f</span>
                        </div>
                        <input 
                          type="text" 
                          className="input-styled" 
                          placeholder="e.g. facebook.com/sohanali or @sohanali"
                          value={setupFb}
                          onChange={(e) => setSetupFb(e.target.value)}
                          id="input-setup-fb"
                        />
                      </div>
                    </div>

                    {/* Telegram & WhatsApp Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                          {t('Telegram Handle / Username', 'Telegram হ্যান্ডেল / ইউজারনেম')}
                        </label>
                        <div className="input-with-icon-wrap">
                          <div className="icon-leading-box bg-[#0088cc]/10 text-[#0088cc]">
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <input 
                            type="text" 
                            className="input-styled" 
                            placeholder="e.g. @sohanali or t.me/sohanali"
                            value={setupTelegram}
                            onChange={(e) => setSetupTelegram(e.target.value)}
                            id="input-setup-telegram"
                          />
                        </div>
                        <p className="text-[10px] text-[#8a8ca3] mt-1">{t('Accepts username, @handle or link', 'ইউজারনেম, @হ্যান্ডেল বা লিংক গ্রহণযোগ্য')}</p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                          {t('WhatsApp Number or Username', 'WhatsApp নম্বর বা ইউজারনেম')}
                        </label>
                        <div className="input-with-icon-wrap">
                          <div className="icon-leading-box bg-[#25d366]/10 text-[#25d366]">
                            <Phone className="w-4 h-4" />
                          </div>
                          <input 
                            type="text" 
                            className="input-styled" 
                            placeholder="e.g. +8801700000000 or @username / wa.me/..."
                            value={setupWhatsapp}
                            onChange={(e) => setSetupWhatsapp(e.target.value)}
                            id="input-setup-whatsapp"
                          />
                        </div>
                        <p className="text-[10px] text-[#8a8ca3] mt-1">{t('Accepts phone number, username or link', 'ফোন নম্বর, ইউজারনেম বা লিংক গ্রহণযোগ্য')}</p>
                      </div>
                    </div>
                  </div>

                  {/* Prominent 3D Action Card & Buttons */}
                  <div className="profile-edit-card mb-16 sm:mb-20 flex flex-col items-center justify-center gap-5 text-center">
                    <div className="text-xs sm:text-sm text-[#64748b] font-medium flex items-center gap-2 justify-center">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{t('Changes are saved securely and synced live to your Supabase cloud profile.', 'পরিবর্তনগুলো নিরাপদে আপনার ক্লাউড প্রোফাইলে সংরক্ষণ ও সিঙ্ক করা হয়।')}</span>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto">
                      {currentUser.profile_completed && (
                        <button
                          type="button"
                          onClick={() => navigate(`/profile/${currentUser.id}`)}
                          className="btn-setup-discard-3d w-full sm:w-auto sm:min-w-[160px] px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl text-sm sm:text-base font-bold text-[#475569] cursor-pointer"
                        >
                          {t('Discard', 'বাতিল')}
                        </button>
                      )}
                      <button 
                        type="submit" 
                        className="btn-setup-save-3d w-full sm:w-auto sm:min-w-[240px] px-6 sm:px-10 py-3.5 sm:py-4 text-white text-sm sm:text-base font-extrabold rounded-2xl flex items-center justify-center gap-3 cursor-pointer"
                        disabled={setupLoading}
                        id="btn-save-profile-setup"
                      >
                        {setupLoading ? (
                          <div className="w-5 h-5 sm:w-6 sm:h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Save className="w-5 h-5 sm:w-6 sm:h-6" />
                        )}
                        <span>{currentUser.profile_completed ? t('Save Changes', 'পরিবর্তন সংরক্ষণ করুন') : t('Save & Enter Skill Hub →', 'সংরক্ষণ করে স্কিল হাবে যান →')}</span>
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* PAGE 3 — DISCOVER SKILLS & FIELDS */}
      {/* ========================================================================= */}
      {currentPage === 'discover' && (
        <div className="page" id="page-discover">
          <div className="page-tag">PAGE 3 — DISCOVER SKILLS &amp; FIELDS</div>

          <div className="content">
            
            {/* Real Dynamic Hero Banner */}
            <div className="hero-banner shadow-lg">
              <div className="hero-text">
                <h1>
                  {isBn
                    ? `আপনার স্কিল আরও উন্নত করুন${currentUser ? `, ${getMainName(currentUser.full_name)}` : ''}।`
                    : `Level up your skills${currentUser ? `, ${getMainName(currentUser.full_name)}` : ''}.`}
                </h1>
                <p>{t('Pick a roadmap, challenge your limits, beat the deadline and earn points to rank #1 in your batch.', 'একটি রোডম্যাপ বেছে নিন, নিজেকে চ্যালেঞ্জ করুন, ডেডলাইনের মধ্যে শেষ করে পয়েন্ট অর্জন করুন এবং আপনার ব্যাচে #১ হোন।')}</p>
              </div>
              <HeroProgressCore3D 
                points={currentUser?.points ?? 0}
                streak={currentUser?.current_streak ?? 0}
                batchRank={userBatchRank || '—'}
              />
              <div className="hero-stats">
                <div className="stat">
                  <b>{fmtNum(currentUser?.points ?? 0)}</b>
                  <span>{t('points', 'পয়েন্ট')}</span>
                </div>
                <div className="stat">
                  <b>{fmtNum(currentUser?.current_streak ?? 0)}</b>
                  <span>{t('day streak', 'দিনের স্ট্রিক')}</span>
                </div>
                <div className="stat">
                  <b>{userBatchRank ? fmtNum(userBatchRank) : '—'}</b>
                  <span>{t('in batch', 'ব্যাচে অবস্থান')}</span>
                </div>
              </div>
            </div>

            {/* Active Challenge Banner in Discover (If user has an active challenge) */}
            {activeProgress && activeProgress.status === 'in_progress' && (
              <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#6c5ce7] to-[#8075ff] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
                <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-xl bg-white/20 flex items-center justify-center text-xl font-bold backdrop-blur-sm">
                    {skills.find(s => s.id === activeProgress.skill_id)?.icon || '⚡'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/80">{t('Active Timed Challenge', 'সক্রিয় সময়ভিত্তিক চ্যালেঞ্জ')}</div>
                    <div className="text-base font-bold truncate">{td(skills.find(s => s.id === activeProgress.skill_id)?.name || 'Active Skill')}</div>
                    <div className="text-xs text-white/90 flex items-center gap-2 mt-0.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {timeRemaining.isExpired 
                          ? t('Expired', 'মেয়াদ শেষ') 
                          : (isBn
                              ? `${fmtNum(timeRemaining.days)} দিন ${fmtNum(timeRemaining.hours)} ঘণ্টা ${fmtNum(timeRemaining.minutes)} মিনিট বাকি`
                              : `${timeRemaining.days}d ${timeRemaining.hours}h ${timeRemaining.minutes}m remaining`)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2 w-full sm:w-auto shrink-0">
                  <button 
                    onClick={() => navigate('/dashboard')}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-white text-[#6c5ce7] text-xs font-bold rounded-xl hover:bg-white/95 transition-colors shadow-sm text-center"
                  >
                    {t('Go to Challenge →', 'চ্যালেঞ্জে যান →')}
                  </button>
                  <button
                    onClick={handleCompleteActiveChallenge}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-[#00b894] text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm text-center"
                  >
                    {t('Complete (+10 pts)', 'সম্পন্ন করুন (+১০ পয়েন্ট)')}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-view switcher for Discover */}
            {discoverView === 'main' && (
              <>
                {/* 2 Main Choice Cards: Browse by Field & Browse by Skill */}
                <div className="choice-grid" id="discover-choice-grid">
                  <div 
                    className="choice-card c1 cursor-pointer"
                    onClick={() => setDiscoverView('fields')}
                    id="card-browse-by-field"
                  >
                    <div className="icon-badge">🧭</div>
                    <h2>{t('Browse by Field', 'ক্ষেত্র অনুযায়ী খুঁজুন')}</h2>
                    <p>{t('Explore roadmap tracks organized by software fields — Web, AI, DevOps, Mobile & more.', 'ওয়েব, AI, DevOps, মোবাইলসহ সফটওয়্যার ক্ষেত্র অনুযায়ী সাজানো রোডম্যাপ ঘুরে দেখুন।')}</p>
                  </div>

                  <div 
                    className="choice-card c2 cursor-pointer"
                    onClick={() => setDiscoverView('all-skills')}
                    id="card-browse-by-skill"
                  >
                    <div className="icon-badge">⚡</div>
                    <h2>{t('Browse by Skill', 'স্কিল অনুযায়ী খুঁজুন')}</h2>
                    <p>{t('Pick a specific technology roadmap like React, Node.js, Python, Flutter & more.', 'React, Node.js, Python, Flutter ইত্যাদি নির্দিষ্ট প্রযুক্তির রোডম্যাপ বেছে নিন।')}</p>
                  </div>
                </div>

                {/* AI Skill Gap Analyzer & Personalized Roadmap Banner */}
                <div 
                  onClick={() => handleOpenAiFeature('AI Skill Gap Analyzer')}
                  className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 dark:from-[#161a2e] dark:via-[#1e233d] dark:to-[#161a2e] border-2 border-indigo-100 dark:border-purple-800/40 hover:border-[#6c5ce7] dark:hover:border-[#6c5ce7] shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                  id="banner-ai-skill-analyzer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6c5ce7] to-[#8075ff] text-white flex items-center justify-center text-lg shadow-md shadow-[#6c5ce7]/25 shrink-0 group-hover:scale-105 group-hover:rotate-3 transition-transform">
                      <Sparkles className="w-5 h-5 fill-white/20" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm sm:text-base font-black text-[#22252E] dark:text-white group-hover:text-[#6c5ce7] dark:group-hover:text-purple-300 transition-colors">
                          {t('AI Skill Gap Analyzer & Personalized Roadmap', 'AI স্কিল গ্যাপ বিশ্লেষক ও ব্যক্তিগত রোডম্যাপ')}
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#6c5ce7]/10 dark:bg-purple-900/50 text-[#6c5ce7] dark:text-purple-300 border border-[#6c5ce7]/20 uppercase">
                          {t('AI Mentor', 'AI মেন্টর')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {t('Analyze your completed milestones, detect curriculum gaps, and get instant personalized AI sprint recommendations.', 'সম্পন্ন মাইলস্টোন বিশ্লেষণ করুন, ঘাটতি চিহ্নিত করুন এবং তাৎক্ষণিক AI স্প্রিন্ট পরামর্শ পান।')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAiTeacher();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 text-xs font-black transition-all flex items-center gap-1.5 shrink-0 select-none cursor-pointer w-full sm:w-auto justify-center shadow-xs hover:shadow-md"
                      id="btn-open-ai-teacher-discover"
                      title={t('Open interactive AI Teacher classroom', 'ইন্টারেক্টিভ AI টিচার ক্লাসরুম খুলুন')}
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>{t('Ask AI Teacher', 'AI টিচারকে জিজ্ঞাসা করুন')}</span>
                    </button>

                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAiFeature('AI Skill Gap Analyzer');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#6c5ce7] hover:bg-[#5b4bc4] text-white text-xs font-black shadow-md shadow-[#6c5ce7]/30 transition-all flex items-center gap-1.5 shrink-0 select-none cursor-pointer w-full sm:w-auto justify-center"
                      id="btn-run-ai-analyzer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t('Run AI Gap Analysis', 'AI গ্যাপ বিশ্লেষণ করুন')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Search Bar (Line 1) */}
                <div className="search-wrapper w-full mb-3">
                  <span className="search-icon-inside">
                    <Search className="w-4 h-4" />
                  </span>
                  <input 
                    type="text" 
                    placeholder={t('Search skills (HTML, React, Python, C++, Docker)...', 'স্কিল খুঁজুন (HTML, React, Python, C++, Docker)...')}
                    className="search-input-field"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    id="input-search-skills"
                  />
                </div>

                {/* Category / Fields Filter Row (Line 2) */}
                <div className="flex items-center gap-2 mb-2.5 overflow-hidden">
                  <div className="filter-pills-row flex-1">
                    <button 
                      onClick={() => setFieldFilter(null)}
                      className={`filter-pill-btn ${!fieldFilter ? 'active' : 'inactive'}`}
                      id="pill-filter-all-fields"
                    >
                      {t('All Fields', 'সব ক্ষেত্র')}
                    </button>
                    {fields.map(f => (
                      <button 
                        key={f.id}
                        onClick={() => setFieldFilter(f.id === fieldFilter ? null : f.id)}
                        className={`filter-pill-btn ${fieldFilter === f.id ? 'active-accent' : 'inactive'}`}
                        id={`pill-filter-${f.id}`}
                      >
                        {td(f.name)}
                      </button>
                    ))}
                    <button 
                      onClick={() => setDiscoverView('fields')}
                      className="filter-pill-link"
                      id="btn-view-all-fields-link"
                    >
                      {t('View all fields →', 'সব ক্ষেত্র দেখুন →')}
                    </button>
                  </div>
                </div>

                {/* Skills Row with All Skills option (Line 3) */}
                <div className="flex items-center gap-2 mb-6 overflow-hidden">
                  <div className="filter-pills-row flex-1">
                    <button 
                      onClick={() => setSkillFilter(null)}
                      className={`filter-pill-btn ${!skillFilter ? 'active-accent' : 'inactive'}`}
                      id="pill-all-skills-option"
                    >
                      {t('All Skills', 'সব স্কিল')}
                    </button>
                    {skills.slice(0, 10).map(s => (
                      <button
                        key={s.id}
                        onClick={() => setSkillFilter(skillFilter === s.id ? null : s.id)}
                        className={`filter-pill-btn ${skillFilter === s.id ? 'active-accent' : 'inactive'}`}
                        id={`pill-quick-skill-${s.id}`}
                      >
                        {td(s.name)}
                      </button>
                    ))}
                    <button 
                      onClick={() => setDiscoverView('all-skills')}
                      className="filter-pill-link"
                      id="btn-view-all-skills-link"
                    >
                      {isBn ? `সব ${fmtNum(skills.length)}টি স্কিল দেখুন →` : `Explore all ${skills.length} skills →`}
                    </button>
                  </div>
                </div>

                {/* Popular Skill Tracks Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="section-title" style={{ margin: 0 }}>
                    {skillFilter 
                      ? (isBn ? `নির্বাচিত স্কিল: ${td(skills.find(s => s.id === skillFilter)?.name || '')}` : `Selected Skill: ${skills.find(s => s.id === skillFilter)?.name || ''}`)
                      : fieldFilter 
                        ? (isBn ? `${td(fields.find(f => f.id === fieldFilter)?.name || '')} রোডম্যাপ` : `${fields.find(f => f.id === fieldFilter)?.name || ''} Roadmaps`)
                        : t('Popular Roadmap Tracks', 'জনপ্রিয় রোডম্যাপ ট্র্যাক')}
                  </h2>
                  <div className="flex items-center gap-3 flex-wrap">
                    {(skillFilter || fieldFilter || searchQuery) && (
                      <button
                        onClick={() => {
                          setSkillFilter(null);
                          setFieldFilter(null);
                          setSearchQuery('');
                        }}
                        className="text-xs text-[#e84393] font-bold cursor-pointer hover:underline"
                      >
                        {t('Reset filters', 'ফিল্টার রিসেট করুন')}
                      </button>
                    )}
                    <span 
                      onClick={() => setDiscoverView('all-skills')}
                      className="text-xs text-[#6c5ce7] font-bold cursor-pointer hover:underline whitespace-nowrap"
                    >
                      {isBn ? `সব ${fmtNum(skills.length)}টি স্কিল দেখুন →` : `View all ${skills.length} skills →`}
                    </span>
                  </div>
                </div>

                <div className="skills-grid">
                  {skills
                    .filter(s => !fieldFilter || skillBelongsToField(s, fieldFilter))
                    .filter(s => !skillFilter || s.id === skillFilter)
                    .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.description.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((s) => {
                      const isActive = activeProgress?.skill_id === s.id && activeProgress?.status === 'in_progress';
                      const isCompleted = currentUserCompletedSkillIds.has(s.id);
                      return (
                        <div 
                          key={s.id} 
                          className={`skill-card group hover:shadow-md transition-all cursor-pointer relative ${isCompleted ? 'border-emerald-200/80 bg-emerald-50/10' : ''}`}
                          onClick={() => {
                            setSelectedSkillId(s.id);
                            navigate(`/roadmap/${s.id}`);
                          }}
                          id={`skill-card-${s.id}`}
                        >
                          <div className="icon" style={{ background: s.bg_color || '#6c5ce7' }}>
                            {s.icon}
                          </div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <h3 className="truncate">{td(s.name)}</h3>
                            {isCompleted && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0 flex items-center gap-1">
                                <Check className="w-2.5 h-2.5" /> {t('Done', 'সম্পন্ন')}
                              </span>
                            )}
                          </div>
                          <p>{td(s.description)}</p>
                          <div className="meta">
                            <span className="diff">{td(s.difficulty || 'Beginner')}</span>
                            <span className={`learners ${isCompleted ? 'text-emerald-600 font-bold' : ''}`}>
                              {isCompleted
                                ? t('✓ Completed (+10 XP)', '✓ সম্পন্ন (+১০ XP)')
                                : isActive
                                  ? t('⚡ In progress', '⚡ চলমান')
                                  : (isBn ? `${fmtNum(roadmapSteps[s.id]?.length || s.step_count || 3)}টি ধাপ` : `${roadmapSteps[s.id]?.length || s.step_count || 3} Steps`)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {skills.filter(s => (!fieldFilter || skillBelongsToField(s, fieldFilter)) && (!skillFilter || s.id === skillFilter) && (s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.description.toLowerCase().includes(searchQuery.toLowerCase()))).length === 0 && (
                  <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-[#e4e5ee] my-4">
                    <span className="text-3xl block mb-2">⚡</span>
                    <div className="text-sm font-bold text-[#1a1c2e]">{t('No skills available yet.', 'এখনও কোনো স্কিল পাওয়া যায়নি।')}</div>
                    <p className="text-xs text-[#8a8ca3] mt-1">
                      {skills.length === 0
                        ? t('Skills will appear here once configured in the database.', 'ডাটাবেজে যুক্ত করা হলে এখানে স্কিলগুলো দেখাবে।')
                        : t('No skills matched your filter criteria.', 'আপনার ফিল্টারের সাথে কোনো স্কিল মেলেনি।')}
                    </p>
                  </div>
                )}

                {/* Category Exploration Banner */}
                <h2 className="mt-10 mb-4 section-title">{t('Explore by Domain', 'ডোমেইন অনুযায়ী ঘুরে দেখুন')}</h2>
                {fields.length === 0 ? (
                  <div className="p-6 text-center bg-white rounded-2xl border border-dashed border-[#e4e5ee]">
                    <span className="text-2xl block mb-1">🧭</span>
                    <div className="text-sm font-bold text-[#1a1c2e]">{t('No fields available yet.', 'এখনও কোনো ক্ষেত্র নেই।')}</div>
                    <p className="text-xs text-[#8a8ca3] mt-1">{t('Field categories will appear once created in the database.', 'ডাটাবেজে তৈরি করা হলে ক্ষেত্রের বিভাগগুলো দেখাবে।')}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {fields.map(f => (
                      <div 
                        key={f.id}
                        onClick={() => {
                          setSelectedFieldId(f.id);
                          setDiscoverView('field-skills');
                        }}
                        className="domain-card-item p-4 sm:p-5 rounded-2xl bg-white border border-[#e4e5ee] hover:border-[#6c5ce7] transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="domain-card-icon text-2xl shrink-0">{f.icon}</span>
                          <div className="min-w-0">
                            <h3 className="font-bold text-sm text-[#1a1c2e] truncate">{td(f.name)}</h3>
                            <div className="text-xs text-[#8a8ca3]">
                              {isBn
                                ? `${fmtNum(skills.filter(s => skillBelongsToField(s, f.id)).length)}টি রোডম্যাপ`
                                : `${skills.filter(s => skillBelongsToField(s, f.id)).length} Roadmaps`}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#8a8ca3] shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Sub-view: All Fields */}
            {discoverView === 'fields' && (
              <div>
                <button 
                  onClick={() => setDiscoverView('main')}
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 mb-5 rounded-xl bg-white dark:bg-[#141726] text-slate-800 dark:text-slate-100 hover:text-[#6c5ce7] dark:hover:text-[#a29bfe] font-bold text-xs sm:text-sm border-2 border-indigo-100/90 dark:border-[#23273e] hover:border-[#6c5ce7] dark:hover:border-[#6c5ce7] shadow-xs hover:shadow-md hover:-translate-x-1 transition-all duration-200 group cursor-pointer"
                  id="btn-back-to-discover-fields"
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-[#1e2238] text-[#6c5ce7] dark:text-[#a29bfe] group-hover:bg-[#6c5ce7] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                    <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                  </div>
                  <span className="tracking-tight">{t('Back to Discover', 'ডিসকাভারে ফিরুন')}</span>
                  <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2238] text-slate-600 dark:text-slate-300 group-hover:bg-indigo-50 group-hover:text-[#6c5ce7] transition-colors ml-0.5">
                    {t('Overview', 'সংক্ষিপ্ত')}
                  </span>
                </button>
                <h2 className="section-title">{t('All Engineering Disciplines', 'সব ইঞ্জিনিয়ারিং ক্ষেত্র')}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fields.map(f => (
                    <div 
                      key={f.id}
                      onClick={() => {
                        setSelectedFieldId(f.id);
                        setDiscoverView('field-skills');
                      }}
                      className="p-5 rounded-2xl bg-white dark:bg-[#141726] border border-[#e4e5ee] dark:border-[#23273e] hover:border-[#6c5ce7] dark:hover:border-[#6c5ce7] transition-all cursor-pointer shadow-xs hover:shadow-md"
                    >
                      <span className="text-3xl block mb-2">{f.icon}</span>
                      <h3 className="font-bold text-base text-[#1a1c2e] dark:text-white mb-1">{td(f.name)}</h3>
                      <div className="text-xs text-[#8a8ca3] dark:text-slate-400 mb-3">{td(f.description)}</div>
                      <div className="text-xs font-bold text-[#6c5ce7] dark:text-[#a29bfe] flex items-center gap-1">
                        {isBn
                          ? `${fmtNum(skills.filter(s => skillBelongsToField(s, f.id)).length)}টি ট্র্যাক দেখুন`
                          : `View ${skills.filter(s => skillBelongsToField(s, f.id)).length} Tracks`} <ArrowRight className="w-3 h-3" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-view: Skills in Selected Field */}
            {discoverView === 'field-skills' && (
              <div>
                <button 
                  onClick={() => setDiscoverView('fields')}
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 mb-5 rounded-xl bg-white dark:bg-[#141726] text-slate-800 dark:text-slate-100 hover:text-[#6c5ce7] dark:hover:text-[#a29bfe] font-bold text-xs sm:text-sm border-2 border-indigo-100/90 dark:border-[#23273e] hover:border-[#6c5ce7] dark:hover:border-[#6c5ce7] shadow-xs hover:shadow-md hover:-translate-x-1 transition-all duration-200 group cursor-pointer"
                  id="btn-back-to-disciplines"
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-[#1e2238] text-[#6c5ce7] dark:text-[#a29bfe] group-hover:bg-[#6c5ce7] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                    <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                  </div>
                  <span className="tracking-tight">{t('Back to Disciplines', 'ক্ষেত্রসমূহে ফিরুন')}</span>
                  <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2238] text-slate-600 dark:text-slate-300 group-hover:bg-indigo-50 group-hover:text-[#6c5ce7] transition-colors ml-0.5">
                    {t('Fields', 'ক্ষেত্র')}
                  </span>
                </button>
                <h2 className="section-title">
                  {isBn
                    ? `${td(fields.find(f => f.id === selectedFieldId)?.name || 'ক্ষেত্র')} রোডম্যাপ`
                    : `${fields.find(f => f.id === selectedFieldId)?.name || 'Field'} Roadmaps`}
                </h2>
                <div className="skills-grid">
                  {skills.filter(s => skillBelongsToField(s, selectedFieldId)).map(s => {
                    const isCompleted = currentUserCompletedSkillIds.has(s.id);
                    const isActive = activeProgress?.skill_id === s.id && activeProgress?.status === 'in_progress';
                    return (
                      <div 
                        key={s.id}
                        className={`skill-card cursor-pointer hover:shadow-md transition-all ${isCompleted ? 'border-emerald-200/80 bg-emerald-50/10' : ''}`}
                        onClick={() => {
                          setSelectedSkillId(s.id);
                          navigate(`/roadmap/${s.id}`);
                        }}
                      >
                        <div className="icon" style={{ background: s.bg_color || '#6c5ce7' }}>
                          {s.icon}
                        </div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <h3 className="truncate">{td(s.name)}</h3>
                          {isCompleted && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 shrink-0 flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" /> {t('Done', 'সম্পন্ন')}
                            </span>
                          )}
                        </div>
                        <p>{td(s.description)}</p>
                        <div className="meta">
                          <span className="diff">{td(s.difficulty || 'Beginner')}</span>
                          <span className={`learners ${isCompleted ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}`}>
                            {isCompleted
                              ? t('✓ Completed (+10 XP)', '✓ সম্পন্ন (+১০ XP)')
                              : isActive
                                ? t('⚡ In progress', '⚡ চলমান')
                                : (isBn ? `${fmtNum(roadmapSteps[s.id]?.length || s.step_count || 3)}টি ধাপ` : `${roadmapSteps[s.id]?.length || s.step_count || 3} Steps`)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sub-view: All Skills */}
            {discoverView === 'all-skills' && (
              <div>
                <button 
                  onClick={() => setDiscoverView('main')}
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 mb-5 rounded-xl bg-white dark:bg-[#141726] text-slate-800 dark:text-slate-100 hover:text-[#6c5ce7] dark:hover:text-[#a29bfe] font-bold text-xs sm:text-sm border-2 border-indigo-100/90 dark:border-[#23273e] hover:border-[#6c5ce7] dark:hover:border-[#6c5ce7] shadow-xs hover:shadow-md hover:-translate-x-1 transition-all duration-200 group cursor-pointer"
                  id="btn-back-to-discover-all"
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-[#1e2238] text-[#6c5ce7] dark:text-[#a29bfe] group-hover:bg-[#6c5ce7] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                    <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                  </div>
                  <span className="tracking-tight">{t('Back to Discover', 'ডিসকাভারে ফিরুন')}</span>
                  <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2238] text-slate-600 dark:text-slate-300 group-hover:bg-indigo-50 group-hover:text-[#6c5ce7] transition-colors ml-0.5">
                    {t('Overview', 'সংক্ষিপ্ত')}
                  </span>
                </button>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
                  <h2 className="section-title" style={{ margin: 0 }}>
                    {isBn ? `সকল রোডম্যাপ ট্র্যাক (${fmtNum(skills.length)})` : `All Available Roadmap Tracks (${skills.length})`}
                  </h2>
                  <div className="search-wrapper w-full sm:max-w-sm">
                    <span className="search-icon-inside">
                      <Search className="w-4 h-4" />
                    </span>
                    <input 
                      type="text" 
                      placeholder={t('Filter all roadmaps...', 'সব রোডম্যাপ ফিল্টার করুন...')}
                      className="search-input-field"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="skills-grid">
                  {skills
                    .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.description.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map(s => {
                      const isCompleted = currentUserCompletedSkillIds.has(s.id);
                      const isActive = activeProgress?.skill_id === s.id && activeProgress?.status === 'in_progress';
                      return (
                        <div 
                          key={s.id}
                          className={`skill-card cursor-pointer hover:shadow-md transition-all ${isCompleted ? 'border-emerald-200/80 bg-emerald-50/10' : ''}`}
                          onClick={() => {
                            setSelectedSkillId(s.id);
                            navigate(`/roadmap/${s.id}`);
                          }}
                        >
                          <div className="icon" style={{ background: s.bg_color || '#6c5ce7' }}>
                            {s.icon}
                          </div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <h3 className="truncate">{td(s.name)}</h3>
                            {isCompleted && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0 flex items-center gap-1">
                                <Check className="w-2.5 h-2.5" /> {t('Done', 'সম্পন্ন')}
                              </span>
                            )}
                          </div>
                          <p>{td(s.description)}</p>
                          <div className="meta">
                            <span className="diff">{td(s.difficulty || 'Beginner')}</span>
                            <span className={`learners ${isCompleted ? 'text-emerald-600 font-bold' : ''}`}>
                              {isCompleted
                                ? t('✓ Completed (+10 XP)', '✓ সম্পন্ন (+১০ XP)')
                                : isActive
                                  ? t('⚡ In progress', '⚡ চলমান')
                                  : (isBn ? `${fmtNum(roadmapSteps[s.id]?.length || s.step_count || 3)}টি ধাপ` : `${roadmapSteps[s.id]?.length || s.step_count || 3} Steps`)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PAGE 4 & 5 — ROADMAP STEPS & OVERVIEW */}
      {/* ========================================================================= */}
      {currentPage === 'roadmap' && (
        <div className="page bg-[#FAF8F5] dark:bg-[#0b0d17]" id="page-roadmap">
          <div className="page-tag">PAGE 4 &amp; 5 — ROADMAP STEPS &amp; OVERVIEW</div>

          <div className="content">
            
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <button 
                onClick={() => navigate('/discover')}
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#141726] text-[#22252E] dark:text-slate-100 hover:text-[#6C5CE7] dark:hover:text-[#a29bfe] font-bold text-xs sm:text-sm border border-[#E8E4DC] dark:border-[#23273e] hover:border-[#6C5CE7] dark:hover:border-[#6c5ce7] shadow-xs hover:shadow-md hover:-translate-x-1 transition-all duration-200 group cursor-pointer"
                id="btn-back-to-discover"
              >
                <div className="w-6 h-6 rounded-lg bg-[#F3F1EC] dark:bg-[#1e2238] text-[#6C5CE7] dark:text-[#a29bfe] group-hover:bg-[#6C5CE7] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                </div>
                <span className="tracking-tight">{t('Back to Discover & Roadmaps', 'ডিসকাভার ও রোডম্যাপে ফিরুন')}</span>
              </button>
              <div className="roadmap-track-badge text-xs text-[#8B8A86] dark:text-slate-400 font-medium hidden sm:block bg-white dark:bg-[#141726] border border-[#E8E4DC] dark:border-[#23273e]">
                {t('Skill Track:', 'স্কিল ট্র্যাক:')} <span className="font-bold text-[#22252E] dark:text-white">{td(currentSkill.name)}</span> ({isBn ? `${fmtNum(currentSkillSteps.length)}টি মাইলস্টোন` : `${currentSkillSteps.length} milestones`})
              </div>
            </div>

            <div className="w-full max-w-7xl mx-auto flex flex-col gap-6 sm:gap-8">
              
              {/* 1. Top Header Info Card */}
              <div className="roadmap-header-card relative overflow-hidden p-4 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-5 bg-white dark:bg-[#141726] border border-[#E8E4DC] dark:border-[#23273e] rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-md transition-all duration-300">
                {/* Background decorative glow blobs */}
                <div className="absolute -top-24 -right-24 w-60 h-60 bg-[#6C5CE7]/10 dark:bg-[#6C5CE7]/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-[#1B9C63]/10 dark:bg-[#1B9C63]/15 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col min-[420px]:flex-row items-start min-[420px]:items-center gap-3 sm:gap-4 relative z-10 w-full sm:w-auto min-w-0">
                  <div 
                    className="skill-3d-badge w-12 h-12 min-w-12 sm:w-14 sm:h-14 sm:min-w-14 rounded-2xl text-white font-extrabold flex items-center justify-center text-xl sm:text-2xl shadow-md transition-transform duration-300 hover:scale-110 hover:-rotate-3 cursor-pointer"
                    style={{ background: currentSkill.bg_color || '#6c5ce7' }}
                  >
                    {currentSkill.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 sm:gap-2.5 mb-1.5 flex-wrap">
                      <h3 className="font-extrabold text-xl sm:text-2xl text-[#22252E] dark:text-white leading-tight tracking-tight">{td(currentSkill.name)}</h3>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#F3F1EC] dark:bg-purple-950/60 text-[#6C5CE7] dark:text-purple-300 border border-[#E8E4DC] dark:border-purple-800/50 shadow-2xs">
                        {td(currentSkill.difficulty || 'Beginner')}
                      </span>
                      {currentUserCompletedSkillIds.has(currentSkill.id) && (
                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-md bg-[#E3F7EC] dark:bg-emerald-950/60 text-[#1B9C63] dark:text-emerald-300 border border-[#1B9C63]/30 dark:border-emerald-800/50 shadow-2xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1B9C63] dark:text-emerald-400" /> {t('Completed (+10 XP)', 'সম্পন্ন (+১০ XP)')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#8B8A86] dark:text-slate-400 max-w-2xl leading-relaxed whitespace-normal break-words">{td(currentSkill.description)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto relative z-10 flex-wrap sm:flex-nowrap">
                  <button 
                    type="button"
                    onClick={() => handleOpenAiTeacher(currentSkill.id)}
                    className="px-3.5 py-3 rounded-2xl bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 font-extrabold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto shrink-0"
                    title={t('Open Pragati AI Teacher for this skill', 'এই স্কিলের জন্য প্রগতি AI টিচার খুলুন')}
                    id="btn-ask-ai-teacher-roadmap"
                  >
                    <Bot className="w-4 h-4 text-[#6c5ce7] dark:text-purple-300" />
                    <span>{t('Ask AI Teacher', 'AI টিচারকে জিজ্ঞাসা করুন')}</span>
                  </button>

                  {currentUserCompletedSkillIds.has(currentSkill.id) ? (
                    <div className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-[#E3F7EC] dark:bg-emerald-950/60 text-[#1B9C63] dark:text-emerald-300 border border-[#1B9C63]/30 dark:border-emerald-800/50 font-extrabold text-xs sm:text-sm shadow-xs select-none hover:shadow-md transition-all w-full sm:w-auto">
                      <CheckCircle2 className="w-5 h-5 text-[#1B9C63] dark:text-emerald-400 shrink-0" />
                      <span>{t('Challenge Completed (+10 XP)', 'চ্যালেঞ্জ সম্পন্ন (+১০ XP)')}</span>
                    </div>
                  ) : activeProgress?.skill_id === currentSkill.id && activeProgress?.status === 'in_progress' ? (
                    <button 
                      onClick={() => navigate('/dashboard')}
                      className="btn-challenge-active w-full sm:w-auto"
                      id="btn-active-challenge-dashboard"
                    >
                      <Zap className="w-5 h-5 fill-white" />
                      <span>{t('⚡ Active Challenge (Go to Dashboard)', '⚡ সক্রিয় চ্যালেঞ্জ (ড্যাশবোর্ডে যান)')}</span>
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleStartChallengeClick(currentSkill)}
                      className="btn-challenge-cta w-full sm:w-auto group hover:shadow-lg transition-all"
                      id="btn-start-challenge-roadmap"
                    >
                      <Zap className="w-5 h-5 fill-white group-hover:scale-110 transition-transform" />
                      <span>{t('Start Timed Challenge', 'সময়ভিত্তিক চ্যালেঞ্জ শুরু করুন')}</span>
                      <ArrowRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Completed Challenge Status Banner with animated badge & glow */}
              {currentUserCompletedSkillIds.has(currentSkill.id) && (
                <div className="relative overflow-hidden p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#E3F7EC] via-[#EAFBF2] to-[#E3F7EC] dark:from-emerald-950/50 dark:via-emerald-950/30 dark:to-emerald-950/50 border border-[#1B9C63]/35 dark:border-emerald-800/60 shadow-xs flex items-center justify-between gap-4 sm:gap-5 flex-wrap hover:shadow-md transition-all duration-300">
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white dark:bg-emerald-900/70 text-[#1B9C63] dark:text-emerald-300 border border-[#1B9C63]/30 dark:border-emerald-700/60 flex items-center justify-center font-black shrink-0 shadow-xs">
                      <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#1B9C63] dark:text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="text-sm sm:text-lg font-black text-[#22252E] dark:text-emerald-100 tracking-tight">
                          {isBn
                            ? `আপনি ${td(currentSkill.name)} চ্যালেঞ্জ সম্পন্ন করেছেন!`
                            : `You have completed the ${currentSkill.name} challenge!`}
                        </h5>
                        <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                      </div>
                      <p className="text-xs sm:text-sm text-[#1B9C63] dark:text-emerald-300 font-medium mt-0.5">
                        {t('You earned +10 points. You cannot retake or add extra time to this completed skill.', 'আপনি +১০ পয়েন্ট অর্জন করেছেন। সম্পন্ন হওয়া স্কিলে পুনরায় সময় বাড়ানো বা অংশগ্রহণ করা যাবে না।')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/discover')}
                    className="w-full sm:w-auto justify-center text-xs sm:text-sm font-extrabold px-5 py-2.5 rounded-xl bg-[#1B9C63] hover:bg-[#15804f] text-white transition-all cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 shrink-0 flex items-center gap-2 group"
                  >
                    <span>{t('Explore Other Skills', 'অন্যান্য স্কিল দেখুন')}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              )}

              {/* 3. Side-by-Side Two Columns: Roadmap Curriculum (Left) & Official Resources (Right) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
                
                {/* Column 1: Roadmap Curriculum & Milestones */}
                <div className="bg-white dark:bg-[#141726] rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-[#E8E4DC] dark:border-[#23273e] shadow-xs hover:shadow-md flex flex-col gap-5 sm:gap-6 transition-all duration-300">
                  {/* Header Bar with clean separation */}
                  <div className="flex items-center justify-between gap-3 flex-wrap pb-4 sm:pb-5 border-b border-[#E8E4DC] dark:border-[#23273e]">
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#F3F1EC] dark:bg-purple-950/50 text-[#6C5CE7] dark:text-purple-400 border border-[#E8E4DC] dark:border-purple-800/50 flex items-center justify-center font-bold shrink-0 shadow-2xs transition-transform duration-300 hover:rotate-6 hover:scale-105">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-base sm:text-lg font-black text-[#22252E] dark:text-white tracking-tight">
                          {t('Roadmap Curriculum & Milestones', 'রোডম্যাপ কারিকুলাম ও মাইলস্টোন')}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#8B8A86] dark:text-slate-400 mt-1 font-medium">
                          {isBn ? `${td(currentSkill.name)} শেখার ধাপে ধাপে মাইলস্টোন` : `Step-by-step milestones to master ${currentSkill.name}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/40 shadow-2xs" title={t('Topic PDF notes and curriculum updates sync in real time across all users', 'টপিক PDF নোট ও কারিকুলাম আপডেট রিয়েল-টাইমে সিঙ্ক হয়')}>
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>{t('Live Sync', 'লাইভ সিঙ্ক')}</span>
                      </span>
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F3F1EC] dark:bg-purple-950/60 text-[#22252E] dark:text-purple-300 border border-[#E8E4DC] dark:border-purple-800/50 shadow-2xs whitespace-nowrap">
                        {isBn ? `${fmtNum(currentSkillSteps.length)}টি ধাপ` : `${currentSkillSteps.length} Steps`}
                      </span>
                    </div>
                  </div>

                  {currentSkillSteps.length === 0 ? (
                    <div className="bg-[#F3F1EC]/60 dark:bg-[#101320] rounded-2xl p-8 sm:p-10 text-center text-[#8B8A86] dark:text-slate-500 text-xs sm:text-sm border border-dashed border-[#E8E4DC] dark:border-[#23273e]">
                      {t('No roadmap steps listed yet for this skill track.', 'এই স্কিল ট্র্যাকের জন্য এখনও কোনো রোডম্যাপ ধাপ যুক্ত করা হয়নি।')}
                    </div>
                  ) : (
                    <div className="roadmap-journey-track relative flex flex-col gap-3.5 max-h-[620px] overflow-y-auto pr-1">
                      {/* Interactive Milestone Indicator Line on Left */}
                      <div className="absolute left-[17px] top-6 bottom-6 w-[3px] bg-gradient-to-b from-[#6C5CE7] via-[#a29bfe] to-[#6C5CE7]/20 dark:from-[#6C5CE7] dark:via-purple-500/50 dark:to-transparent rounded-full z-0 opacity-40 pointer-events-none" />

                      {currentSkillSteps.map((st, idx) => {
                        const hasDelimiters = st.description && st.description.includes('||');
                        const subtopics = hasDelimiters
                          ? st.description.split('||').map(s => s.trim()).filter(Boolean)
                          : [];
                        const isHighlighted = highlightedStepId === st.id;

                        return (
                          <div 
                            key={st.id} 
                            className={`group relative z-10 bg-white dark:bg-[#181c30] hover:bg-[#FAF8F5] dark:hover:bg-[#1e223d] border ${
                              isHighlighted 
                                ? 'border-[#6c5ce7] ring-4 ring-[#6c5ce7]/30 dark:ring-[#6c5ce7]/40 shadow-xl shadow-[#6c5ce7]/20 -translate-y-1 scale-[1.01] bg-indigo-50/40 dark:bg-purple-950/40' 
                                : 'border-[#E8E4DC] dark:border-[#262b47] hover:border-[#6C5CE7] dark:hover:border-[#6c5ce7] shadow-2xs hover:shadow-lg hover:-translate-y-1'
                            } rounded-2xl p-3.5 sm:p-5 transition-all duration-300 flex gap-3 sm:gap-4 items-start cursor-default`} 
                            id={`step-card-${st.id}`}
                          >
                            <div className={`step-num w-9 h-9 min-w-9 rounded-xl ${
                              isHighlighted ? 'bg-[#6c5ce7] text-white scale-110 -rotate-3 ring-2 ring-white dark:ring-[#141726]' : 'bg-[#F3F1EC] dark:bg-[#121424] text-[#6C5CE7] dark:text-[#a29bfe]'
                            } font-extrabold text-sm flex items-center justify-center border border-[#E8E4DC] dark:border-purple-800/50 shadow-2xs shrink-0 mt-0.5 group-hover:bg-[#6C5CE7] group-hover:text-white group-hover:border-[#6C5CE7] group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300`}>
                              {fmtNum(idx + 1)}
                            </div>
                            <div className="step-body flex-1 min-w-0">
                              <div className="flex flex-col min-[480px]:flex-row items-start justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h5 className="font-extrabold text-sm sm:text-base text-[#22252E] dark:text-white group-hover:text-[#6C5CE7] dark:group-hover:text-purple-300 leading-snug transition-colors">
                                    {td(st.title)}
                                  </h5>
                                  {isHighlighted && (
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#6c5ce7] text-white shadow-xs">
                                      {t('AI Recommended', 'AI প্রস্তাবিত')}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap min-[480px]:justify-end">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAiTeacher(currentSkill.id, st.id)}
                                    className="text-[11px] font-extrabold text-[#6c5ce7] dark:text-purple-300 hover:text-white hover:bg-[#6c5ce7] dark:hover:bg-[#6c5ce7] inline-flex items-center gap-1 bg-purple-50 dark:bg-purple-950/60 px-2 py-1 rounded-lg border border-purple-200 dark:border-purple-800/40 transition-all duration-200 shrink-0 shadow-2xs hover:shadow-xs hover:scale-105 active:scale-95 cursor-pointer"
                                    title={isBn ? `${td(st.title)} সম্পর্কে AI টিচারকে জিজ্ঞাসা করুন` : `Ask Pragati AI Teacher about ${st.title}`}
                                  >
                                    <Bot className="w-3 h-3 text-[#6c5ce7] dark:text-purple-300" />
                                    <span>{t('Ask AI', 'AI জিজ্ঞাসা')}</span>
                                  </button>

                                  {st.resource_link && (
                                    <a
                                      href={st.resource_link}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] font-bold text-[#6C5CE7] dark:text-purple-300 hover:text-white hover:bg-[#6C5CE7] dark:hover:bg-[#6C5CE7] inline-flex items-center gap-1 bg-[#F3F1EC] dark:bg-purple-950/60 px-2.5 py-1 rounded-lg border border-[#E8E4DC] dark:border-purple-800/40 transition-all duration-200 shrink-0 shadow-2xs hover:shadow-xs hover:scale-105 active:scale-95"
                                      title={t('Official Documentation / Guide Reference', 'অফিসিয়াল ডকুমেন্টেশন / গাইড রেফারেন্স')}
                                    >
                                      <span>{t('Doc', 'ডক')}</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                  {st.drive_link && (
                                    <a
                                      href={st.drive_link}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 hover:text-white hover:bg-amber-600 dark:hover:bg-amber-600 inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-200/80 dark:border-amber-800/40 transition-all duration-200 shrink-0 shadow-2xs hover:shadow-xs hover:scale-105 active:scale-95"
                                      title={t('Open Google Drive PDF / Lecture Notes for this topic', 'এই টপিকের Google Drive PDF / লেকচার নোট খুলুন')}
                                    >
                                      <FileText className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                      <span>{t('Drive PDF', 'Drive PDF')}</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  )}
                                </div>
                              </div>

                              {hasDelimiters ? (
                                <div className="flex flex-wrap gap-1.5 mt-2.5">
                                  {subtopics.map((sub, sIdx) => (
                                    <span 
                                      key={sIdx}
                                      className="step-subtopic-tag inline-flex items-center text-xs font-semibold bg-[#F3F1EC] dark:bg-[#121424] text-[#22252E] dark:text-slate-200 px-2.5 py-1 rounded-lg border border-[#E8E4DC] dark:border-[#262b47] hover:border-[#6C5CE7] hover:text-[#6C5CE7] dark:hover:text-purple-300 dark:hover:border-purple-500/50 hover:bg-white dark:hover:bg-[#1e2238] transition-all duration-200 shadow-2xs hover:scale-105"
                                    >
                                      {td(sub)}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs sm:text-sm text-[#8B8A86] dark:text-slate-300 mt-1.5 leading-relaxed">
                                  {td(st.description)}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Column 2: Dedicated Official Documentation & References Section */}
                <SkillResourcesSection
                  skill={currentSkill}
                  resources={skillResources[currentSkill.id] || []}
                  isAdmin={Boolean(currentUser?.is_admin)}
                  onAddResource={() => setIsResourceModalOpen(true)}
                  onDeleteResource={(resId) => handleDeleteResource(resId, currentSkill.id)}
                />

              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PAGE 6 — DASHBOARD / ACTIVE CHALLENGE */}
      {/* ========================================================================= */}
      {currentPage === 'dashboard' && (!currentUser ? (
        <div className="page" id="page-dashboard-guest">
          <div className="content w-full max-w-xl mx-auto py-8 sm:py-12 px-3 sm:px-4">
            <div className="bg-white dark:bg-[#141726] border-2 border-indigo-100 dark:border-[#23273e] text-slate-900 dark:text-white rounded-3xl p-6 sm:p-10 shadow-xl flex flex-col items-center text-center gap-5 sm:gap-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#6c5ce7]/20 via-[#6c5ce7]/10 to-indigo-500/20 border border-[#6c5ce7]/30 flex items-center justify-center text-[#6c5ce7] dark:text-purple-400">
                <LayoutDashboard className="w-8 h-8" />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-indigo-50 dark:bg-purple-950/60 text-[#6c5ce7] dark:text-purple-300 border border-indigo-100 dark:border-purple-800/40 mb-3 inline-block shadow-2xs">
                  {t('Authentication Required', 'লগ ইন প্রয়োজন')}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-[#22252E] dark:text-white tracking-tight">
                  {t('Dashboard Access', 'ড্যাশবোর্ড অ্যাক্সেস')}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 font-medium mt-2 leading-relaxed">
                  {t('Log in to access your personal learning dashboard.', 'আপনার ব্যক্তিগত লার্নিং ড্যাশবোর্ড দেখতে লগ ইন করুন।')}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => {
                    saveIntendedAction({ type: 'view_dashboard' });
                    setAuthMode('login');
                    navigate('/login');
                  }}
                  className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-[#F3F1EC] dark:bg-[#1c2035] hover:bg-[#eae7e0] dark:hover:bg-[#252a45] text-slate-800 dark:text-white border border-[#E8E4DC] dark:border-[#2a2f4c] font-extrabold text-sm tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2"
                  id="dashboard-guest-login-btn"
                >
                  <LogIn className="w-4 h-4 text-[#6c5ce7]" />
                  <span>{t('Log In', 'লগ ইন')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveIntendedAction({ type: 'view_dashboard' });
                    setAuthMode('signup');
                    navigate('/signup');
                  }}
                  className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-[#6c5ce7] via-[#7d6dfa] to-[#8075ff] hover:from-[#5b4bc4] hover:to-[#6c5ce7] text-white font-black text-sm tracking-wide shadow-lg shadow-[#6c5ce7]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                  id="dashboard-guest-signup-btn"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t('Sign Up', 'সাইন আপ')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Compass className="w-4 h-4" />
                <span>{t('Continue Exploring', 'ঘুরে দেখা চালিয়ে যান')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="page" id="page-dashboard">
          <div className="page-tag">PAGE 6 — DASHBOARD / ACTIVE CHALLENGE</div>

          <div className="content w-full max-w-7xl mx-auto">
            
            {/* Real Stats Mini Grid */}
            <div className="stat-mini-grid mb-6">
              <div className="stat-mini stat-mini-points">
                <div className="stat-mini-top">
                  <div className="stat-mini-icon-3d stat-icon-points">
                    <Zap className="w-4 h-4 text-purple-600 fill-purple-500/20" />
                  </div>
                  <div className="stat-mini-tag">XP</div>
                </div>
                <div className="val">{fmtNum(currentUser.points)}</div>
                <div className="lbl">{t('total points', 'মোট পয়েন্ট')}</div>
              </div>

              <div className="stat-mini stat-mini-streak">
                <div className="stat-mini-top">
                  <div className="stat-mini-icon-3d stat-icon-streak">
                    <Flame className="w-4 h-4 text-amber-500 fill-amber-500/30" />
                  </div>
                  <div className="stat-mini-tag stat-tag-streak">{t('STREAK', 'স্ট্রিক')}</div>
                </div>
                <div className="val">{isBn ? `${fmtNum(currentUser.current_streak)} দিন` : `${currentUser.current_streak} days`}</div>
                <div className="lbl">{t('current streak', 'বর্তমান স্ট্রিক')}</div>
              </div>

              <div className="stat-mini stat-mini-skills">
                <div className="stat-mini-top">
                  <div className="stat-mini-icon-3d stat-icon-skills">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="stat-mini-tag stat-tag-skills">{t('NODES', 'নোড')}</div>
                </div>
                <div className="val">
                  {fmtNum(allCompletedProgress.filter(cp => cp.user_id === currentUser.id).length)}
                </div>
                <div className="lbl">{t('skills completed', 'সম্পন্ন স্কিল')}</div>
              </div>

              <div className="stat-mini stat-mini-rank">
                <div className="stat-mini-top">
                  <div className="stat-mini-icon-3d stat-icon-rank">
                    <Trophy className="w-4 h-4 text-amber-600 fill-amber-500/20" />
                  </div>
                  <div className="stat-mini-tag stat-tag-rank">{t('CAMPUS', 'ক্যাম্পাস')}</div>
                </div>
                <div className="val">{userBatchRank ? fmtNum(userBatchRank) : '—'}</div>
                <div className="lbl">{t('batch rank', 'ব্যাচ র‍্যাংক')}</div>
              </div>
            </div>

            {/* Active Challenge Card */}
            {activeProgress && activeProgress.status === 'in_progress' ? (
              <>
                {/* 1. Timer & Header Card */}
                <div className="active-card shadow-xs border border-[#e4e5ee] mb-6" id="dashboard-active-challenge-card">
                  
                  {/* Header info */}
                  <div className="active-card-top pb-4 border-b border-[#f0f1f7]">
                    <div className="active-card-title min-w-0 flex-1">
                      <span 
                        className="skill-3d-badge w-12 h-12 min-w-12 rounded-xl text-white font-extrabold flex items-center justify-center text-xl"
                        style={{ background: skills.find(s => s.id === activeProgress.skill_id)?.bg_color || '#6c5ce7' }}
                      >
                        {skills.find(s => s.id === activeProgress.skill_id)?.icon || '⚡'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-extrabold text-lg text-[#1a1c2e] leading-tight truncate">
                            {td(skills.find(s => s.id === activeProgress.skill_id)?.name || 'Active Skill')}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#f1eefe] text-[#6c5ce7] border border-[#6c5ce7]/20 shadow-2xs">
                            {t('Active Challenge', 'সক্রিয় চ্যালেঞ্জ')}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#e6faf5] text-[#00b894] border border-[#00b894]/20 shadow-2xs">
                            {td(skills.find(s => s.id === activeProgress.skill_id)?.difficulty || 'Sprint')}
                          </span>
                        </div>
                        <p className="text-xs text-[#8a8ca3] whitespace-normal break-words leading-relaxed">
                          {td(skills.find(s => s.id === activeProgress.skill_id)?.description || 'Finish all checkpoints before the deadline to earn points & streak!')}
                        </p>
                      </div>
                    </div>
                    <div className="active-badge self-start sm:self-auto shrink-0">
                      <span className="w-2 h-2 rounded-full bg-[#00b894]"></span>
                      <span>{t('LIVE CHALLENGE', 'চলমান চ্যালেঞ্জ')}</span>
                    </div>
                  </div>

                  {/* Real Live Countdown Timer */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                      <span className="text-xs font-bold text-[#8a8ca3] uppercase tracking-wider">{t('Time Remaining:', 'বাকি সময়:')}</span>
                      <span className="text-xs font-extrabold text-[#6c5ce7] bg-[#f1eefe] px-2.5 py-0.5 rounded-full border border-[#6c5ce7]/20">
                        {isBn ? `${fmtNum(timeRemaining.percent)}% সময় বাকি` : `${timeRemaining.percent}% time left`}
                      </span>
                    </div>
                    
                    <div className="countdown-grid">
                      <div className="count-unit">
                        <b>{fmtNum(String(timeRemaining.days).padStart(2, '0'))}</b>
                        <span>{t('Days', 'দিন')}</span>
                      </div>
                      <div className="count-unit">
                        <b>{fmtNum(String(timeRemaining.hours).padStart(2, '0'))}</b>
                        <span>{t('Hours', 'ঘণ্টা')}</span>
                      </div>
                      <div className="count-unit">
                        <b>{fmtNum(String(timeRemaining.minutes).padStart(2, '0'))}</b>
                        <span>{t('Mins', 'মিনিট')}</span>
                      </div>
                      <div className="count-unit">
                        <b>{fmtNum(String(timeRemaining.seconds).padStart(2, '0'))}</b>
                        <span>{t('Secs', 'সেকেন্ড')}</span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-[#f0f1f7] h-3 rounded-full overflow-hidden border border-[#e4e5ee] mt-3.5 p-0.5 shadow-inner">
                      <div 
                        className="bg-linear-to-r from-[#6c5ce7] via-[#8477f3] to-[#a29bfe] h-full rounded-full transition-all duration-1000 shadow-xs"
                        style={{ width: `${timeRemaining.percent}%` }}
                      />
                    </div>
                  </div>

                </div>

                {/* 2. Side-by-Side: Active Milestones Checklist (Left) & Official Resources (Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start mb-8">
                  
                  {/* Left Column: Roadmap Milestones Checklist & Action Buttons */}
                  <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      {/* Header */}
                      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 flex-wrap gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center font-bold shrink-0 shadow-2xs">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                              {t('Roadmap Curriculum & Milestones', 'রোডম্যাপ কারিকুলাম ও মাইলস্টোন')}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {t('Check off each milestone as you build', 'শেষ করার সাথে সাথে প্রতিটি মাইলস্টোনে টিক দিন')}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs font-bold px-2.5 py-1 bg-[#f7f8fc] border border-[#e4e5ee] rounded-md text-[#1a1c2e] shadow-2xs">
                          {isBn
                            ? `${fmtNum((activeProgress.steps_completed || []).length)} / ${fmtNum((roadmapSteps[activeProgress.skill_id] || []).length)} সম্পন্ন`
                            : `${(activeProgress.steps_completed || []).length} / ${(roadmapSteps[activeProgress.skill_id] || []).length} Completed`}
                        </span>
                      </div>

                      {/* Interactive Step Checkcards */}
                      <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                        {(roadmapSteps[activeProgress.skill_id] || []).map((step, idx) => {
                          const isChecked = (activeProgress.steps_completed || []).includes(step.step_order);
                          return (
                            <div 
                              key={step.id}
                              onClick={() => handleToggleStep(step.step_order)}
                              className={`milestone-check-card p-3.5 sm:p-4 rounded-xl border flex items-start gap-3 sm:gap-3.5 cursor-pointer transition-all ${isChecked ? 'milestone-checked bg-[#00b894]/8 border-[#00b894]/40 shadow-xs' : 'bg-white border-[#e4e5ee] hover:border-[#6c5ce7] hover:bg-[#fafbff]'}`}
                            >
                              <div className={`milestone-checkbox w-5 h-5 min-w-5 rounded-md mt-0.5 flex items-center justify-center text-xs font-extrabold transition-all ${isChecked ? 'bg-[#00b894] text-white shadow-2xs' : 'border-2 border-[#c8cad6] text-transparent'}`}>
                                ✓
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                                  <div className={`text-sm font-bold ${isChecked ? 'text-[#00b894] line-through' : 'text-[#1a1c2e]'}`}>
                                    {isBn ? `ধাপ ${fmtNum(idx + 1)}: ${td(step.title)}` : `Step ${idx + 1}: ${step.title}`}
                                  </div>
                                  {isChecked && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#00b894]/15 text-[#00b894] border border-[#00b894]/30 shadow-2xs">
                                      {t('Completed', 'সম্পন্ন')}
                                    </span>
                                  )}
                                </div>

                                {step.description && (
                                  <p className={`text-xs leading-relaxed whitespace-normal break-words mt-1 ${isChecked ? 'text-[#00b894]/80' : 'text-[#5a5c73]'}`}>
                                    {td(step.description)}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Challenge Action Controls */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-5 mt-5 border-t border-slate-100">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                        <button 
                          onClick={handleCompleteActiveChallenge}
                          className="btn-complete-3d w-full sm:w-auto min-h-[44px] px-4 py-3 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer select-none"
                          id="btn-complete-challenge"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t('Complete Challenge (+10 pts)', 'চ্যালেঞ্জ সম্পন্ন করুন (+১০ পয়েন্ট)')}</span>
                        </button>

                        <button 
                          onClick={() => setIsAddTimeModalOpen(true)}
                          className="btn-secondary-3d w-full sm:w-auto min-h-[44px] px-3.5 py-3 bg-white border border-[#e4e5ee] text-[#1a1c2e] hover:bg-[#f4f5f8] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer select-none"
                          id="btn-add-extra-time"
                        >
                          <Clock className="w-4 h-4 text-[#6c5ce7]" />
                          <span>{t('Add Extra Time', 'অতিরিক্ত সময় যোগ করুন')}</span>
                        </button>
                      </div>

                      <button 
                        onClick={() => setIsCancelModalOpen(true)}
                        className="btn-cancel-3d w-full sm:w-auto min-h-[44px] px-3.5 py-2.5 text-red-500 hover:bg-red-50 border border-transparent hover:border-red-200 text-xs font-bold rounded-xl transition-all text-center cursor-pointer select-none"
                        id="btn-cancel-challenge"
                      >
                        {t('Cancel Challenge', 'চ্যালেঞ্জ বাতিল করুন')}
                      </button>
                    </div>

                  </div>

                  {/* Right Column: Official Documentation & References */}
                  {(() => {
                    const activeSkillObj = skills.find(s => s.id === activeProgress.skill_id) || currentSkill;
                    return (
                      <SkillResourcesSection
                        skill={activeSkillObj}
                        resources={skillResources[activeProgress.skill_id] || []}
                        isAdmin={Boolean(currentUser?.is_admin)}
                        onAddResource={() => {
                          setSelectedSkillId(activeProgress.skill_id);
                          setIsResourceModalOpen(true);
                        }}
                        onDeleteResource={(resId) => handleDeleteResource(resId, activeProgress.skill_id)}
                      />
                    );
                  })()}

                </div>
              </>
            ) : (
              <div className="empty-state-3d bg-white border border-[#e4e5ee] rounded-2xl p-6 sm:p-8 mb-8 text-center shadow-xs">
                <div className="empty-icon-3d w-14 h-14 rounded-2xl bg-linear-to-br from-[#6c5ce7]/15 to-[#a29bfe]/20 text-[#6c5ce7] mx-auto flex items-center justify-center mb-3.5 border border-[#6c5ce7]/20 shadow-2xs">
                  <Flame className="w-7 h-7 text-[#6c5ce7]" />
                </div>
                <h4 className="font-extrabold text-lg text-[#1a1c2e] mb-1.5">{t('No Active Timed Challenge', 'কোনো সক্রিয় চ্যালেঞ্জ নেই')}</h4>
                <p className="text-xs text-[#8a8ca3] max-w-sm mx-auto mb-5 whitespace-normal leading-relaxed">
                  {t('Select a skill track from the discover roadmaps and set your custom sprint deadline to earn +10 points and build your streak.', 'ডিসকাভার রোডম্যাপ থেকে একটি স্কিল ট্র্যাক বেছে নিয়ে সময়সীমা সেট করুন এবং +১০ পয়েন্ট অর্জন করুন।')}
                </p>
                <button 
                  onClick={() => navigate('/discover')}
                  className="btn-challenge-cta w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  <span>{t('Pick a Skill to Learn', 'শেখার জন্য একটি স্কিল বেছে নিন')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Badges & History Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left: Badges Unlocked */}
              <div>
                <div className="section-title">{t('Milestones & Badges', 'মাইলস্টোন ও ব্যাজ')}</div>
                <div className="badge-grid">
                  {badges.map((badge) => {
                    const isUnlocked = userBadgeIds.includes(badge.id);

                    return (
                      <div 
                        key={badge.id}
                        className={`badge-item ${isUnlocked ? 'badge-unlocked' : 'badge-locked'}`}
                      >
                        <div 
                          className="badge-circle" 
                          style={{ background: isUnlocked ? (badge.bg_color || '#6c5ce7') : '#b2bec3' }}
                        >
                          {isUnlocked ? (badge.icon_symbol || '★') : '🔒'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="flex items-center gap-1.5">
                            <span>{td(badge.name)}</span>
                            {isUnlocked && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm bg-emerald-50 text-emerald-600 border border-emerald-200 uppercase">
                                {t('Unlocked', 'আনলকড')}
                              </span>
                            )}
                          </h5>
                          <p className="whitespace-normal break-words">{td(badge.description)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Completed Skills History */}
              <div>
                <div className="section-title">{t('Completed Skills History', 'সম্পন্ন স্কিলের ইতিহাস')}</div>
                {allCompletedProgress.filter(cp => cp.user_id === currentUser.id).length > 0 ? (
                  allCompletedProgress
                    .filter(cp => cp.user_id === currentUser.id)
                    .map((cs) => {
                      const sk = skills.find(s => s.id === cs.skill_id) || { name: 'Skill', icon: 'S', bg_color: '#6c5ce7' };
                      return (
                        <div key={cs.id} className="completed-skill-card">
                          <div className="icon skill-3d-badge" style={{ background: sk.bg_color || '#e84393' }}>
                            {sk.icon || 'S'}
                          </div>
                          <div className="info min-w-0 flex-1">
                            <h5>{td(sk.name)}</h5>
                            <p className="whitespace-normal break-words">{t('Finished on time (+10 pts)', 'সময়মতো সম্পন্ন (+১০ পয়েন্ট)')}</p>
                          </div>
                          <div className="time-badge rounded-md shadow-2xs font-extrabold">{t('Completed', 'সম্পন্ন')}</div>
                        </div>
                      );
                    })
                ) : (
                  <div className="bg-white border border-[#e4e5ee] rounded-2xl p-6 text-center text-xs text-[#8a8ca3] shadow-2xs">
                    {t('No completed challenges yet. Finish your active sprint to earn your first completion badge!', 'এখনও কোনো চ্যালেঞ্জ সম্পন্ন হয়নি। প্রথম ব্যাজ অর্জন করতে একটি স্প্রিন্ট সম্পন্ন করুন!')}
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      ))}

      {/* ========================================================================= */}
      {/* PAGE 7 — LEADERBOARD */}
      {/* ========================================================================= */}
      {currentPage === 'leaderboard' && (() => {
        const userRank = currentUser ? filteredLeaderboardProfiles.findIndex(p => p.id === currentUser.id) + 1 : 0;
        const batchTabs = [
          { id: 'All departments', label: t('All Students', 'সব শিক্ষার্থী') },
        ];

        return (
          <div className="page" id="page-leaderboard">
            <div className="page-tag">PAGE 7 — LEADERBOARD</div>

            <div className="content w-full max-w-5xl mx-auto">
              
              {/* Leaderboard Header Banner */}
              <div className="lb-header-banner bg-white border border-[#e4e5ee] rounded-2xl p-4 sm:p-6 mb-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <div className="lb-trophy-icon-3d w-9 h-9 shrink-0 rounded-xl bg-linear-to-br from-amber-400/20 to-amber-500/10 text-amber-500 flex items-center justify-center font-bold border border-amber-400/30 shadow-2xs">
                      <Trophy className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#1a1c2e] tracking-tight">
                      {t('Campus Leaderboard', 'ক্যাম্পাস লিডারবোর্ড')}
                    </h2>
                  </div>
                  <p className="text-xs text-[#8a8ca3] max-w-md leading-relaxed">
                    {t('Live peer rankings based on completed skill challenges and streak consistency.', 'সম্পন্ন স্কিল চ্যালেঞ্জ ও স্ট্রিক ধারাবাহিকতার ভিত্তিতে লাইভ শিক্ষার্থী র‍্যাংকিং।')}
                  </p>
                </div>

                {/* User's quick rank status */}
                {currentUser ? (
                  <div className="lb-user-status-card flex flex-wrap items-center gap-2.5 bg-[#f8fafc] border border-[#e2e8f0] px-3.5 sm:px-4 py-2.5 rounded-xl self-stretch sm:self-auto justify-between sm:justify-start shadow-2xs">
                    <div className="text-left">
                      <div className="text-[10px] uppercase font-bold text-[#8a8ca3] tracking-wider">{t('Your Position', 'আপনার অবস্থান')}</div>
                      <div className="text-sm font-black text-[#1a1c2e] flex items-center gap-1.5">
                        {userRank > 0 ? (
                          <span className="text-[#6c5ce7] font-extrabold">
                            {isBn ? `তালিকায় #${fmtNum(userRank)}` : `#${userRank} on Board`}
                          </span>
                        ) : (
                          <span className="text-[#8a8ca3]">{t('Unranked', 'র‍্যাংক হয়নি')}</span>
                        )}
                      </div>
                    </div>
                    <div className="w-[1px] h-7 bg-[#e2e8f0] mx-1 hidden min-[340px]:block" />
                    <div className="text-right sm:text-left">
                      <div className="text-[10px] uppercase font-bold text-[#8a8ca3] tracking-wider">{t('Total Score', 'মোট স্কোর')}</div>
                      <div className="text-sm font-black text-[#6c5ce7] flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#6c5ce7] fill-[#6c5ce7]/20" />
                        {isBn ? `${fmtNum(currentUser.points)} পয়েন্ট` : `${currentUser.points} pts`}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="lb-user-status-card flex flex-wrap items-center gap-3 bg-[#f8fafc] border border-[#e2e8f0] px-3.5 sm:px-4 py-2.5 rounded-xl self-stretch sm:self-auto justify-between sm:justify-start shadow-2xs">
                    <div className="text-left">
                      <div className="text-[10px] uppercase font-bold text-[#8a8ca3] tracking-wider">{t('Compete & Rank', 'প্রতিযোগিতা ও র‍্যাংক')}</div>
                      <div className="text-xs text-slate-700 font-bold">{t('Log in to track your rank', 'র‍্যাংক দেখতে লগ ইন করুন')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAuthModal({
                        title: t('Login Required', 'লগ ইন প্রয়োজন'),
                        message: t('Log in or sign up to compete on the leaderboard and rank among your peers.', 'লিডারবোর্ডে অংশগ্রহণ ও র‍্যাংক দেখতে লগ ইন বা সাইন আপ করুন।')
                      })}
                      className="px-3.5 py-2 rounded-lg bg-[#6c5ce7] text-white text-xs font-bold shadow-xs hover:bg-[#5b4bc4] transition-all cursor-pointer shrink-0"
                      id="leaderboard-guest-login-btn"
                    >
                      {t('Log In', 'লগ ইন')}
                    </button>
                  </div>
                )}
              </div>

              {/* Filter Tabs */}
              <div className="lb-filter-row">
                {batchTabs.map(tab => {
                  const isActive = selectedBatchFilter === tab.id;

                  return (
                    <button 
                      key={tab.id}
                      type="button"
                      className={`lb-filter-btn cursor-pointer select-none ${isActive ? 'active' : ''}`}
                      onClick={() => setSelectedBatchFilter(tab.id)}
                      id={`btn-lb-filter-${tab.id.replace(/\s+/g, '-').toLowerCase()}`}
                    >
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Top 3 3D Podium */}
              {filteredLeaderboardProfiles.length > 0 && (
                <div className="podium-container">
                  
                  {/* #2 Silver (Left) */}
                  {top2 && (
                    <div 
                      className="podium-col silver"
                      onClick={() => handleOpenUserProfile(top2.id)}
                      id="podium-rank-2"
                    >
                      <div className="podium-avatar-wrap">
                        <div className="podium-medal-icon medal-silver">🥈</div>
                        <div className="avatar-big">
                          {top2.avatar_url ? (
                            <img src={top2.avatar_url} alt={`${top2.full_name} profile avatar`} className="w-full h-full object-cover" />
                          ) : (
                            currentUser && top2.id === currentUser.id ? t('YO', 'তু') : top2.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)
                          )}
                        </div>
                      </div>
                      
                      <div className="podium-block">
                        <span className="podium-tier-label">{t('SILVER', 'রৌপ্য')}</span>
                        <div className="podium-rank-num">{fmtNum(2)}</div>
                      </div>

                      <div className="pname">
                        {currentUser && top2.id === currentUser.id ? (isBn ? `${top2.full_name} (আপনি)` : `${top2.full_name} (You)`) : top2.full_name}
                      </div>
                      <div className="pmeta">
                        {top2.department} · {top2.batch_number}
                      </div>
                      <div className="ppts-pill">
                        🥈 {isBn ? `${fmtNum(top2.points)} পয়েন্ট` : `${top2.points} pts`}
                      </div>
                    </div>
                  )}

                  {/* #1 Gold (Center) */}
                  {top1 && (
                    <div 
                      className="podium-col gold"
                      onClick={() => handleOpenUserProfile(top1.id)}
                      id="podium-rank-1"
                    >
                      <div className="podium-avatar-wrap">
                        <div className="podium-crown-icon">👑</div>
                        <div className="avatar-big">
                          {top1.avatar_url ? (
                            <img src={top1.avatar_url} alt={`${top1.full_name} profile avatar`} className="w-full h-full object-cover" />
                          ) : (
                            currentUser && top1.id === currentUser.id ? t('YO', 'তু') : top1.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)
                          )}
                        </div>
                      </div>
                      
                      <div className="podium-block">
                        <span className="podium-tier-label">{t('CHAMPION', 'চ্যাম্পিয়ন')}</span>
                        <div className="podium-rank-num">{fmtNum(1)}</div>
                      </div>

                      <div className="pname">
                        {currentUser && top1.id === currentUser.id ? (isBn ? `${top1.full_name} (আপনি)` : `${top1.full_name} (You)`) : top1.full_name}
                      </div>
                      <div className="pmeta">
                        {top1.department} · {top1.batch_number}
                      </div>
                      <div className="ppts-pill">
                        🥇 {isBn ? `${fmtNum(top1.points)} পয়েন্ট` : `${top1.points} pts`}
                      </div>
                    </div>
                  )}

                  {/* #3 Bronze (Right) */}
                  {top3 && (
                    <div 
                      className="podium-col bronze"
                      onClick={() => handleOpenUserProfile(top3.id)}
                      id="podium-rank-3"
                    >
                      <div className="podium-avatar-wrap">
                        <div className="podium-medal-icon medal-bronze">🥉</div>
                        <div className="avatar-big">
                          {top3.avatar_url ? (
                            <img src={top3.avatar_url} alt={`${top3.full_name} profile avatar`} className="w-full h-full object-cover" />
                          ) : (
                            currentUser && top3.id === currentUser.id ? t('YO', 'তু') : top3.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)
                          )}
                        </div>
                      </div>
                      
                      <div className="podium-block">
                        <span className="podium-tier-label">{t('BRONZE', 'ব্রোঞ্জ')}</span>
                        <div className="podium-rank-num">{fmtNum(3)}</div>
                      </div>

                      <div className="pname">
                        {currentUser && top3.id === currentUser.id ? (isBn ? `${top3.full_name} (আপনি)` : `${top3.full_name} (You)`) : top3.full_name}
                      </div>
                      <div className="pmeta">
                        {top3.department} · {top3.batch_number}
                      </div>
                      <div className="ppts-pill">
                        🥉 {isBn ? `${fmtNum(top3.points)} পয়েন্ট` : `${top3.points} pts`}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* Ranked List Table */}
              {filteredLeaderboardProfiles.length === 0 ? (
                <div className="bg-white border border-[#e4e5ee] rounded-2xl p-10 text-center shadow-xs">
                  <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-[#1a1c2e]">{t('No students in this batch yet', 'এই ব্যাচে এখনও কোনো শিক্ষার্থী নেই')}</h3>
                  <p className="text-xs text-[#8a8ca3] max-w-sm mx-auto mt-1 mb-4">
                    {t('Be the first in this cohort to finish a skill challenge and take the top spot!', 'প্রথম হিসেবে একটি স্কিল চ্যালেঞ্জ শেষ করে শীর্ষস্থান দখল করুন!')}
                  </p>
                  <button 
                    onClick={() => navigate('/discover')} 
                    className="px-5 py-2.5 bg-[#6c5ce7] text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity shadow-md shadow-[#6c5ce7]/20"
                  >
                    {t('Explore Roadmaps →', 'রোডম্যাপ দেখুন →')}
                  </button>
                </div>
              ) : (
                <div className="lb-table-card">
                  {/* Table Header */}
                  <div className="lb-table-header">
                    <div>{t('Rank', 'র‍্যাংক')}</div>
                    <div>{t('Student', 'শিক্ষার্থী')}</div>
                    <div className="hidden sm:block">{t('Cohort & Track', 'ব্যাচ ও বিভাগ')}</div>
                    <div className="hidden sm:block text-center">{t('Streak', 'স্ট্রিক')}</div>
                    <div className="text-right">{t('Points', 'পয়েন্ট')}</div>
                  </div>

                  {/* Table Rows */}
                  {filteredLeaderboardProfiles.map((p, idx) => {
                    const rank = idx + 1;
                    const isYou = currentUser ? p.id === currentUser.id : false;
                    const initials = isYou ? t('YO', 'তু') : p.full_name.split(' ').map(n => n[0]).join('').slice(0, 2);

                    return (
                      <div 
                        key={p.id} 
                        className={`lb-row-item ${isYou ? 'is-current-user' : ''}`}
                        onClick={() => handleOpenUserProfile(p.id)}
                        id={`lb-row-rank-${rank}`}
                      >
                        {/* Rank Badge */}
                        <div>
                          <div className={`lb-rank-badge ${
                            rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : 'rank-other'
                          }`}>
                            {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${fmtNum(rank)}`}
                          </div>
                        </div>

                        {/* Student Name & Avatar */}
                        <div className="lb-student-info">
                          <div 
                            className="lb-student-avatar"
                            style={{ 
                              background: rank === 1 ? '#f59e0b' : (isYou ? '#6c5ce7' : '#1e293b')
                            }}
                          >
                            {p.avatar_url ? (
                              <img src={p.avatar_url} alt={`${p.full_name} profile avatar`} className="w-full h-full object-cover" />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="lb-student-name">
                              <span>{p.full_name}</span>
                              {isYou && <span className="lb-you-tag">{t('YOU', 'আপনি')}</span>}
                            </div>
                            <div className="text-[11px] text-[#8a8ca3] sm:hidden truncate">
                              {p.department} · {p.batch_number}
                            </div>
                          </div>
                        </div>

                        {/* Department / Batch (Desktop) */}
                        <div className="hidden sm:block lb-dept-pill truncate">
                          {p.department} · <span className="text-[#1a1c2e] font-bold">{p.batch_number}</span>
                        </div>

                        {/* Streak (Desktop) */}
                        <div className="hidden sm:flex items-center justify-center">
                          {p.current_streak > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold border border-orange-200/60">
                              🔥 {isBn ? `${fmtNum(p.current_streak)} দিন` : `${p.current_streak}d`}
                            </span>
                          ) : (
                            <span className="text-xs text-[#cbd5e1]">-</span>
                          )}
                        </div>

                        {/* Total Points */}
                        <div className="lb-points-val justify-end">
                          <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>{fmtNum(p.points)}</span>
                          <span className="text-[11px] text-[#8a8ca3] font-normal hidden sm:inline">{t('pts', 'পয়েন্ট')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* PAGE 8 — PUBLIC PROFILE */}
      {/* ========================================================================= */}
      {currentPage === 'profile' && (() => {
        if (!targetProfile) {
          return (
            <div className="page" id="page-profile-guest">
              <div className="content w-full max-w-xl mx-auto py-8 sm:py-12 px-3 sm:px-4">
                <div className="bg-white dark:bg-[#141726] border-2 border-indigo-100 dark:border-[#23273e] text-slate-900 dark:text-white rounded-3xl p-6 sm:p-10 shadow-xl flex flex-col items-center text-center gap-5 sm:gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#6c5ce7]/20 via-[#6c5ce7]/10 to-indigo-500/20 border border-[#6c5ce7]/30 flex items-center justify-center text-[#6c5ce7] dark:text-purple-400">
                    <User className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-indigo-50 dark:bg-purple-950/60 text-[#6c5ce7] dark:text-purple-300 border border-indigo-100 dark:border-purple-800/40 mb-3 inline-block shadow-2xs">
                      {t('Authentication Required', 'লগ ইন প্রয়োজন')}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-[#22252E] dark:text-white tracking-tight">
                      {t('Log in to view your Pragati profile', 'আপনার প্রগতি প্রোফাইল দেখতে লগ ইন করুন')}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-medium mt-2 leading-relaxed">
                      {t('Access your verified credentials, achievements, completed roadmap milestones, and batch rankings.', 'আপনার তথ্য, অর্জন, সম্পন্ন রোডম্যাপ মাইলস্টোন ও ব্যাচ র‍্যাংকিং দেখুন।')}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        saveIntendedAction({ type: 'view_profile' });
                        setAuthMode('login');
                        navigate('/login');
                      }}
                      className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-[#F3F1EC] dark:bg-[#1c2035] hover:bg-[#eae7e0] dark:hover:bg-[#252a45] text-slate-800 dark:text-white border border-[#E8E4DC] dark:border-[#2a2f4c] font-extrabold text-sm tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2"
                      id="profile-guest-login-btn"
                    >
                      <LogIn className="w-4 h-4 text-[#6c5ce7]" />
                      <span>{t('Log In', 'লগ ইন')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveIntendedAction({ type: 'view_profile' });
                        setAuthMode('signup');
                        navigate('/signup');
                      }}
                      className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-[#6c5ce7] via-[#7d6dfa] to-[#8075ff] hover:from-[#5b4bc4] hover:to-[#6c5ce7] text-white font-black text-sm tracking-wide shadow-lg shadow-[#6c5ce7]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                      id="profile-guest-signup-btn"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{t('Sign Up', 'সাইন আপ')}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/discover')}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Compass className="w-4 h-4" />
                    <span>{t('Continue Exploring', 'ঘুরে দেখা চালিয়ে যান')}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        }

        const isOwn = targetProfile.id === currentUser?.id;
        
        // Dynamically compute targetCompletedSkills ensuring points align with completed skills
        let targetCompletedSkills = selectedUserCompletedProgress;
        if (!targetCompletedSkills || targetCompletedSkills.length === 0) {
          targetCompletedSkills = allCompletedProgress.filter(p => p.user_id === targetProfile.id && p.status === 'completed');
        }
        if (!targetCompletedSkills || targetCompletedSkills.length === 0) {
          targetCompletedSkills = getStoredCompletedProgress().filter(p => p.user_id === targetProfile.id && p.status === 'completed');
        }

        const earnedCount = Math.floor((targetProfile.points || 0) / 10);
        if (targetCompletedSkills.length < earnedCount) {
          const existingIds = new Set(targetCompletedSkills.map(l => l.skill_id));
          const available = skills.filter(s => !existingIds.has(s.id));
          const needed = earnedCount - targetCompletedSkills.length;
          const added = available.slice(0, needed).map((s, idx) => ({
            id: `profile-earned-${targetProfile.id}-${s.id}-${idx}`,
            user_id: targetProfile.id,
            skill_id: s.id,
            started_at: new Date().toISOString(),
            deadline_at: new Date().toISOString(),
            status: 'completed' as const,
            completed_at: new Date().toISOString(),
            points_awarded: 10,
            skill: s
          }));
          targetCompletedSkills = [...targetCompletedSkills, ...added];
        }

        return (
          <div className="page" id="page-profile">
            <div className="page-tag">PAGE 8 — PUBLIC PROFILE</div>

            <div className="content w-full max-w-5xl mx-auto">
              
              {/* Back Navigation Bar */}
              <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
                <button 
                  onClick={() => navigate('/leaderboard')}
                  className="btn-secondary-3d px-3.5 py-2 bg-white border border-[#e4e5ee] text-[#1a1c2e] hover:bg-[#f4f5f8] text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs select-none"
                  id="btn-back-to-leaderboard"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('Back to Leaderboard', 'লিডারবোর্ডে ফিরুন')}</span>
                </button>

                <div className="flex items-center gap-2">
                  {isOwn && (
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#6c5ce7]/10 text-[#6c5ce7] border border-[#6c5ce7]/20 shadow-2xs">
                      {t('✨ Your Public Profile', '✨ আপনার পাবলিক প্রোফাইল')}
                    </span>
                  )}
                  {targetProfile.is_admin && (
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200 shadow-2xs flex items-center gap-1">
                      <Shield className="w-3 h-3 text-amber-600" /> {t('Admin', 'অ্যাডমিন')}
                    </span>
                  )}
                </div>
              </div>

              {/* Profile Hero Card 2.5D */}
              <div className="profile-hero shadow-lg relative overflow-hidden" id="profile-hero-card">
                {/* 3D Elevated Avatar Frame */}
                <div className="profile-avatar-3d-wrap">
                  <div className="profile-avatar-big" id="profile-hero-avatar">
                    {targetProfile.avatar_url ? (
                      <img src={targetProfile.avatar_url} alt={`${targetProfile.full_name} profile avatar`} className="w-full h-full object-cover rounded-full" />
                    ) : (
                      targetProfile.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  {isOwn && (
                    <button
                      onClick={() => navigate('/profile-setup')}
                      className="profile-avatar-edit-badge"
                      title={t('Change avatar & details', 'ছবি ও তথ্য পরিবর্তন করুন')}
                    >
                      <Camera className="w-3 h-3 text-white" />
                    </button>
                  )}
                </div>

                {/* Profile Hero Info */}
                <div className="profile-hero-info flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap justify-center sm:justify-start">
                    <h2 className="text-xl sm:text-2xl font-black text-white leading-tight break-words max-w-full">
                      {targetProfile.full_name}
                    </h2>
                    {isOwn && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-xs border border-white/30">
                        {t('YOU', 'আপনি')}
                      </span>
                    )}
                  </div>
                  
                  <div className="profile-hero-subline flex items-center gap-2 mt-1.5 justify-center sm:justify-start flex-wrap text-white/90 text-xs sm:text-sm">
                    <span className="font-semibold">{targetProfile.department || t('DIU Student', 'DIU শিক্ষার্থী')}</span>
                    <span>·</span>
                    <span>{targetProfile.batch_number || t('General Batch', 'সাধারণ ব্যাচ')}</span>
                    {targetProfile.roll_number && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-white/80">{t('ID:', 'আইডি:')} {targetProfile.roll_number}</span>
                      </>
                    )}
                  </div>

                  {/* Action row on desktop hero */}
                  <div className="flex items-center gap-2 mt-3.5 justify-center sm:justify-start flex-wrap">
                    {isOwn ? (
                      <button
                        onClick={() => navigate('/profile-setup')}
                        className="profile-hero-btn-edit flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#6c5ce7] font-bold text-xs shadow-xs hover:bg-white/90 transition-all cursor-pointer select-none"
                        id="btn-hero-edit-profile"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{t('Edit Profile & Socials', 'প্রোফাইল ও সোশ্যাল সম্পাদনা')}</span>
                      </button>
                    ) : (
                      <div className="text-[11px] font-semibold text-white/80 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-white/90" />
                        <span>{t('Daffodil International University', 'ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3D Elevated Hero Stat Tiles */}
                <div className="profile-hero-stats">
                  <div className="profile-stat-3d stat">
                    <div className="profile-stat-icon">
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300/30" />
                    </div>
                    <b>{fmtNum(targetProfile.points)}</b>
                    <span>{t('points', 'পয়েন্ট')}</span>
                  </div>

                  <div className="profile-stat-3d stat">
                    <div className="profile-stat-icon">
                      <Flame className="w-4 h-4 text-orange-300 fill-orange-300/30" />
                    </div>
                    <b>{fmtNum(targetProfile.current_streak)}</b>
                    <span>{t('day streak', 'দিনের স্ট্রিক')}</span>
                  </div>

                  <div className="profile-stat-3d stat">
                    <div className="profile-stat-icon">
                      <Trophy className="w-4 h-4 text-yellow-300 fill-yellow-300/30" />
                    </div>
                    <b>{targetBatchRank ? fmtNum(targetBatchRank) : '—'}</b>
                    <span>{t('in batch', 'ব্যাচে অবস্থান')}</span>
                  </div>
                </div>
              </div>

              {/* Profile Grid (Left Details + Right Skills) */}
              <div className="profile-grid">
                
                {/* Left Column: Academic Credentials & Contact Channels */}
                <div>
                  <div className="info-card profile-card-3d" id="profile-details-card">
                    <div className="section-title flex items-center gap-2 mb-4">
                      <div className="w-7 h-7 rounded-lg bg-[#6c5ce7]/10 text-[#6c5ce7] flex items-center justify-center text-xs font-black">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <span>{t('Student Identity & Details', 'শিক্ষার্থীর পরিচয় ও বিবরণ')}</span>
                    </div>

                    <div className="profile-info-rows-list space-y-1">
                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <GraduationCap className="w-3.5 h-3.5 text-[#6c5ce7]" />
                          <span>{t('University', 'বিশ্ববিদ্যালয়')}</span>
                        </span>
                        <span className="text-xs font-bold text-[#1a1c2e] text-right">
                          {t('Daffodil Int. University', 'ড্যাফোডিল ইন্টা. ইউনিভার্সিটি')}
                        </span>
                      </div>

                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t('Department', 'ডিপার্টমেন্ট')}</span>
                        </span>
                        <span className="text-xs font-bold text-[#1a1c2e] text-right">
                          {targetProfile.department || 'CSE'}
                        </span>
                      </div>

                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <Hash className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t('Batch', 'ব্যাচ')}</span>
                        </span>
                        <span className="text-xs font-bold text-[#1a1c2e] text-right">
                          {targetProfile.batch_number || t('General', 'সাধারণ')}
                        </span>
                      </div>

                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <Hash className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t('Roll / Student ID', 'রোল / স্টুডেন্ট আইডি')}</span>
                        </span>
                        <span className="text-xs font-mono font-bold text-[#1a1c2e] text-right">
                          {targetProfile.roll_number || t('Not provided', 'দেওয়া হয়নি')}
                        </span>
                      </div>

                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{t('Skills completed', 'সম্পন্ন স্কিল')}</span>
                        </span>
                        <span className="text-xs font-extrabold text-[#6c5ce7] text-right">
                          {fmtNum(targetCompletedSkills.length)}
                        </span>
                      </div>

                      <div className="info-row">
                        <span className="flex items-center gap-1.5 text-xs text-[#8a8ca3]">
                          <Flame className="w-3.5 h-3.5 text-orange-500" />
                          <span>{t('Longest streak', 'সর্বোচ্চ স্ট্রিক')}</span>
                        </span>
                        <span className="text-xs font-extrabold text-orange-600 text-right">
                          {isBn
                            ? `${fmtNum(targetProfile.longest_streak || targetProfile.current_streak)} দিন`
                            : `${targetProfile.longest_streak || targetProfile.current_streak} days`}
                        </span>
                      </div>
                    </div>

                    {/* Social & Peer Communication Contacts */}
                    <div className="pt-4 mt-4 border-t border-[#f0f1f7]">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#8a8ca3] mb-3 flex items-center justify-between">
                        <span>{t('Peer Contact Channels', 'যোগাযোগের মাধ্যম')}</span>
                        {isOwn && (
                          <button
                            onClick={() => navigate('/profile-setup')}
                            className="text-[10px] text-[#6c5ce7] hover:underline font-bold"
                          >
                            {t('Edit', 'সম্পাদনা')}
                          </button>
                        )}
                      </div>

                      {(targetProfile.fb_link || targetProfile.telegram_link || targetProfile.whatsapp_link) ? (
                        <div className="social-links-row grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
                          {targetProfile.fb_link && (
                            <a 
                              href={formatSocialLink('facebook', targetProfile.fb_link)}
                              target="_blank"
                              rel="noreferrer"
                              className="social-icon-3d social-fb flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-white text-xs font-bold transition-all shadow-xs" 
                              title={t('Facebook Profile', 'Facebook প্রোফাইল')}
                              id="btn-social-fb"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-black text-sm">f</span>
                                <span className="text-xs">Facebook</span>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                            </a>
                          )}
                          {targetProfile.telegram_link && (
                            <a 
                              href={formatSocialLink('telegram', targetProfile.telegram_link)}
                              target="_blank"
                              rel="noreferrer"
                              className="social-icon-3d social-tg flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-white text-xs font-bold transition-all shadow-xs" 
                              title={t('Telegram Profile', 'Telegram প্রোফাইল')}
                              id="btn-social-tg"
                            >
                              <div className="flex items-center gap-2">
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span className="text-xs">Telegram</span>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                            </a>
                          )}
                          {targetProfile.whatsapp_link && (
                            <a 
                              href={formatSocialLink('whatsapp', targetProfile.whatsapp_link)}
                              target="_blank"
                              rel="noreferrer"
                              className="social-icon-3d social-wa flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-white text-xs font-bold transition-all shadow-xs" 
                              title={t('WhatsApp Contact', 'WhatsApp যোগাযোগ')}
                              id="btn-social-wa"
                            >
                              <div className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5" />
                                <span className="text-xs">WhatsApp</span>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] text-center text-xs text-[#8a8ca3]">
                          {t('No public contact links added yet.', 'এখনও কোনো যোগাযোগের লিংক যুক্ত করা হয়নি।')}
                          {isOwn && (
                            <div className="mt-1.5">
                              <button
                                onClick={() => navigate('/profile-setup')}
                                className="text-xs font-bold text-[#6c5ce7] hover:underline"
                              >
                                {t('+ Add Social Contacts', '+ যোগাযোগের লিংক যোগ করুন')}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Completed Skills */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="section-title" style={{ margin: 0 }}>
                      {isBn ? `সম্পন্ন স্কিল (${fmtNum(targetCompletedSkills.length)})` : `Completed skills (${targetCompletedSkills.length})`}
                    </div>
                  </div>
                  
                  {targetCompletedSkills.length > 0 ? (
                    <div className="space-y-3">
                      {targetCompletedSkills.map((cs) => {
                        const sk = skills.find(s => s.id === cs.skill_id) || { name: 'Skill Track', icon: '⚡', bg_color: '#6c5ce7', difficulty: 'Sprint' };
                        return (
                          <div 
                            key={cs.id} 
                            className="completed-skill-card profile-skill-3d-card group cursor-pointer hover:border-[#6c5ce7] transition-all"
                            onClick={() => {
                              setSelectedSkillId(cs.skill_id);
                              navigate(`/roadmap/${cs.skill_id}`);
                            }}
                          >
                            <div className="icon skill-3d-badge" style={{ background: sk.bg_color || '#e84393' }}>
                              {sk.icon || '⚡'}
                            </div>
                            <div className="info min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="text-sm font-bold text-[#1a1c2e] group-hover:text-[#6c5ce7] transition-colors truncate">
                                  {td(sk.name)}
                                </h5>
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#f1eefe] text-[#6c5ce7] border border-[#6c5ce7]/20">
                                  {t('+10 pts', '+১০ পয়েন্ট')}
                                </span>
                              </div>
                              <p className="text-xs text-[#8a8ca3] mt-0.5">{t('Finished timed challenge curriculum on schedule', 'সময়মতো চ্যালেঞ্জ কারিকুলাম সম্পন্ন হয়েছে')}</p>
                            </div>
                            <div className="time-badge 3d-badge-pill flex items-center gap-1">
                              <Check className="w-3 h-3 text-[#00b894]" />
                              <span>{t('Completed', 'সম্পন্ন')}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="empty-profile-skills-card bg-white border border-[#e4e5ee] rounded-2xl p-8 text-center text-xs text-[#8a8ca3] shadow-xs">
                      <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#6c5ce7] mx-auto flex items-center justify-center mb-3">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold text-sm text-[#1a1c2e] mb-1">{t('No Completed Challenges Yet', 'এখনও কোনো সম্পন্ন চ্যালেঞ্জ নেই')}</h4>
                      <p className="max-w-xs mx-auto text-xs text-[#8a8ca3] mb-4">
                        {isOwn 
                          ? t("You haven't completed any timed challenges yet. Pick a skill track to start learning!", 'আপনি এখনও কোনো চ্যালেঞ্জ সম্পন্ন করেননি। শেখা শুরু করতে একটি স্কিল ট্র্যাক বেছে নিন!')
                          : t('This student is currently working on their roadmap milestones.', 'এই শিক্ষার্থী বর্তমানে তার রোডম্যাপ মাইলস্টোনে কাজ করছেন।')}
                      </p>
                      {isOwn && (
                        <button
                          onClick={() => navigate('/discover')}
                          className="btn-challenge-cta px-4 py-2 text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
                        >
                          <span>{t('Explore Roadmaps', 'রোডম্যাপ দেখুন')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

              </div>

            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* PAGE 9 — ADMIN PANEL */}
      {/* ========================================================================= */}
      {currentPage === 'admin' && (
        <div className="page" id="page-admin">
          <div className="page-tag">PAGE 9 — ADMIN PANEL</div>

          {!currentUser ? (
            <div className="content py-10 sm:py-16 text-center px-3">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center mb-4">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#1a1c2e] dark:text-white mb-2">{t('Admin Authentication Required', 'অ্যাডমিন লগ ইন প্রয়োজন')}</h2>
              <p className="text-[#8a8ca3] text-sm max-w-md mx-auto mb-6">
                {t('Please log in with an administrator account to access platform management and student controls.', 'প্ল্যাটফর্ম ব্যবস্থাপনা ও শিক্ষার্থী নিয়ন্ত্রণের জন্য অ্যাডমিন অ্যাকাউন্ট দিয়ে লগ ইন করুন।')}
              </p>
              <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center justify-center gap-3 max-w-sm mx-auto">
                <button
                  onClick={() => {
                    saveIntendedAction({ type: 'navigate', path: '/admin' });
                    setAuthMode('login');
                    navigate('/login');
                  }}
                  className="px-6 py-2.5 bg-[#6c5ce7] hover:opacity-90 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-[#6c5ce7]/20 cursor-pointer"
                  id="admin-guest-login-btn"
                >
                  {t('Log In', 'লগ ইন')}
                </button>
                <button
                  onClick={() => navigate('/discover')}
                  className="px-6 py-2.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-sm rounded-xl transition-all cursor-pointer"
                >
                  {t('Return to Home', 'হোমে ফিরুন')}
                </button>
              </div>
            </div>
          ) : !currentUser.is_admin ? (
            <div className="content py-10 sm:py-16 text-center px-3">
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 mx-auto flex items-center justify-center mb-4">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#1a1c2e] dark:text-white mb-2">{t('Admin Access Restricted', 'অ্যাডমিন অ্যাক্সেস সীমিত')}</h2>
              <p className="text-[#8a8ca3] text-sm max-w-md mx-auto mb-6 break-words">
                {isBn ? (
                  <>শুধুমাত্র নির্ধারিত সিস্টেম অ্যাডমিনিস্ট্রেটর (<span className="text-[#6c5ce7] font-semibold break-all">{ADMIN_EMAIL}</span>) প্ল্যাটফর্মের স্কিল, ট্র্যাক ও শিক্ষার্থী অ্যাকাউন্ট পরিচালনা করতে পারবেন।</>
                ) : (
                  <>Only the designated system administrator (<span className="text-[#6c5ce7] font-semibold break-all">{ADMIN_EMAIL}</span>) has permission to manage platform skills, tracks, and student accounts.</>
                )}
              </p>
              <button
                onClick={() => navigate('/discover')}
                className="px-6 py-2.5 bg-[#6c5ce7] hover:opacity-90 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-[#6c5ce7]/20 cursor-pointer"
              >
                {t('Return to Home', 'হোমে ফিরুন')}
              </button>
            </div>
          ) : (
            <div className="content">
              
              <div className="admin-header-row flex items-center justify-between flex-wrap gap-3">
                <div className="section-title" style={{ margin: 0 }}>{t('Admin dashboard', 'অ্যাডমিন ড্যাশবোর্ড')}</div>
                <div className="flex items-center gap-2">
                  <div 
                    className="admin-add-btn cursor-pointer hover:opacity-90 transition-opacity flex items-center gap-1.5 select-none"
                    onClick={() => {
                      setEditingSkill(null);
                      setIsSkillModalOpen(true);
                    }}
                    id="btn-admin-add-skill"
                  >
                    <Plus className="w-4 h-4" />
                    {t('Add new skill', 'নতুন স্কিল যোগ করুন')}
                  </div>
                </div>
              </div>

              {/* Real Admin Stats Grid */}
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="icon-wrap" style={{ background: '#6c5ce7' }}>👥</div>
                  <div className="val">{fmtNum(adminStats.totalUsers)}</div>
                  <div className="lbl">{t('Total users', 'মোট ব্যবহারকারী')}</div>
                </div>
                <div className="admin-stat-card">
                  <div className="icon-wrap" style={{ background: '#00b894' }}>⚡</div>
                  <div className="val">{fmtNum(adminStats.activeChallenges)}</div>
                  <div className="lbl">{t('Active challenges right now', 'চলমান চ্যালেঞ্জ')}</div>
                </div>
                <div className="admin-stat-card">
                  <div className="icon-wrap" style={{ background: '#e17055' }}>🔥</div>
                  <div className="val">{td(adminStats.mostPopularSkillName)}</div>
                  <div className="lbl">{t('Most popular skill', 'সবচেয়ে জনপ্রিয় স্কিল')}</div>
                </div>
                <div className="admin-stat-card">
                  <div className="icon-wrap" style={{ background: '#fdcb6e' }}>🏆</div>
                  <div className="val">{fmtNum(adminStats.totalCompletions)}</div>
                  <div className="lbl">{t('Total completions', 'মোট সম্পন্ন')}</div>
                </div>
              </div>

              {/* Admin Tabs */}
              <div className="admin-tabs flex flex-wrap gap-1.5 sm:gap-2 mb-4">
                <div 
                  className={`admin-tab cursor-pointer select-none ${adminTab === 'users' ? 'active' : ''}`}
                  onClick={() => setAdminTab('users')}
                >
                  {isBn ? `ব্যবহারকারী (${fmtNum(profiles.length)})` : `Users (${profiles.length})`}
                </div>
                <div 
                  className={`admin-tab cursor-pointer select-none ${adminTab === 'fields' ? 'active' : ''}`}
                  onClick={() => setAdminTab('fields')}
                >
                  {isBn ? `ক্ষেত্র ও বিভাগ (${fmtNum(fields.length)})` : `Fields & Categories (${fields.length})`}
                </div>
                <div 
                  className={`admin-tab cursor-pointer select-none ${adminTab === 'skills' ? 'active' : ''}`}
                  onClick={() => setAdminTab('skills')}
                >
                  {isBn ? `স্কিল ট্র্যাক (${fmtNum(skills.length)})` : `Skill Tracks (${skills.length})`}
                </div>
                <div 
                  className={`admin-tab cursor-pointer select-none ${adminTab === 'steps' ? 'active' : ''}`}
                  onClick={() => setAdminTab('steps')}
                >
                  {t('Roadmaps & Resources', 'রোডম্যাপ ও রিসোর্স')}
                </div>
                <div 
                  className={`admin-tab cursor-pointer select-none flex items-center gap-1.5 ${adminTab === 'feedback' ? 'active' : ''}`}
                  onClick={() => setAdminTab('feedback')}
                  id="admin-tab-feedback"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t('Feedback', 'মতামত')}</span>
                </div>
              </div>

              {/* TAB: FIELDS / CATEGORIES */}
              {adminTab === 'fields' && (
                <div className="bg-white dark:bg-[#141726] border border-[#e4e5ee] dark:border-[#23273e] rounded-2xl p-4 sm:p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="text-sm font-bold text-[#1a1c2e] dark:text-white">{t('Browse by Field Categories', 'ক্ষেত্রের বিভাগসমূহ')}</div>
                    <button
                      onClick={() => {
                        setEditingField(null);
                        setIsFieldModalOpen(true);
                      }}
                      className="px-3.5 py-2 bg-[#6c5ce7] text-white text-xs font-bold rounded-lg hover:opacity-90 flex items-center gap-1.5 cursor-pointer shadow-xs w-full min-[420px]:w-auto justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('Add Field Category', 'নতুন ক্ষেত্র যোগ করুন')}
                    </button>
                  </div>
                  {fields.length === 0 ? (
                    <div className="p-8 text-center bg-[#f8f9fc] dark:bg-[#101321] rounded-xl border border-dashed border-[#e4e5ee] dark:border-[#23273e] my-2">
                      <span className="text-3xl block mb-2">🧭</span>
                      <div className="text-sm font-bold text-[#1a1c2e] dark:text-white">{t('No field categories available yet.', 'এখনও কোনো ক্ষেত্র নেই।')}</div>
                      <p className="text-xs text-[#8a8ca3] dark:text-slate-400 mt-1 mb-4">{t('Add your first engineering field category to organize skill tracks.', 'স্কিল ট্র্যাক সাজাতে প্রথম ক্ষেত্রের বিভাগ যোগ করুন।')}</p>
                      <button
                        onClick={() => {
                          setEditingField(null);
                          setIsFieldModalOpen(true);
                        }}
                        className="px-4 py-2 bg-[#6c5ce7] text-white text-xs font-bold rounded-lg hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t('Add First Field', 'প্রথম ক্ষেত্র যোগ করুন')}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Stacked Field Cards */}
                      <div className="md:hidden space-y-3">
                        {fields.map((f) => (
                          <div key={f.id} className="p-3.5 rounded-xl bg-[#f8f9fc] dark:bg-[#101321] border border-[#e4e5ee] dark:border-[#23273e] space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xl shrink-0">{f.icon || '💻'}</span>
                                <span className="font-bold text-sm text-[#1a1c2e] dark:text-white truncate">{td(f.name)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button 
                                  className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                  onClick={() => {
                                    setEditingField(f);
                                    setIsFieldModalOpen(true);
                                  }}
                                >
                                  {t('Edit', 'সম্পাদনা')}
                                </button>
                                <button 
                                  className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                  onClick={() => handleDeleteField(f.id)}
                                >
                                  {t('Delete', 'মুছুন')}
                                </button>
                              </div>
                            </div>
                            <div className="text-xs text-[#8a8ca3] dark:text-slate-400 leading-relaxed">
                              {f.description ? td(f.description) : t('No description', 'কোনো বিবরণ নেই')}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                      <div className="admin-table">
                        <div className="admin-table-head">
                          <div>{t('Field Category', 'ক্ষেত্রের বিভাগ')}</div>
                          <div>{t('Description', 'বিবরণ')}</div>
                          <div>{t('Icon', 'আইকন')}</div>
                          <div>{t('Actions', 'অ্যাকশন')}</div>
                        </div>
                        {fields.map((f) => (
                          <div key={f.id} className="admin-table-row">
                            <div className="font-bold flex items-center gap-2 text-[#1a1c2e] dark:text-white">
                              <span className="text-lg">{f.icon || '💻'}</span>
                              {td(f.name)}
                            </div>
                            <div className="text-xs text-[#8a8ca3] dark:text-slate-400 truncate max-w-xs">{f.description ? td(f.description) : t('No description', 'কোনো বিবরণ নেই')}</div>
                            <div>{f.icon || '💻'}</div>
                            <div>
                              <button 
                                className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                onClick={() => {
                                  setEditingField(f);
                                  setIsFieldModalOpen(true);
                                }}
                              >
                                {t('Edit', 'সম্পাদনা')}
                              </button>
                              <button 
                                className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                onClick={() => handleDeleteField(f.id)}
                              >
                                {t('Delete', 'মুছুন')}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 1: REAL USERS TABLE */}
              {adminTab === 'users' && (
                <div className="bg-white dark:bg-[#141726] border border-[#e4e5ee] dark:border-[#23273e] rounded-2xl p-4 sm:p-6 shadow-sm">
                  {/* Search Bar & Header */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
                    <div>
                      <div className="text-sm font-bold text-[#1a1c2e] dark:text-white flex items-center gap-2 flex-wrap">
                        <span>{t('Registered Students & Users', 'নিবন্ধিত শিক্ষার্থী ও ব্যবহারকারী')}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold border border-purple-100 dark:border-purple-800/40">
                          {adminUserSearch.trim()
                            ? (isBn ? `${fmtNum(filteredAdminProfiles.length)} / ${fmtNum(profiles.length)}` : `${filteredAdminProfiles.length} of ${profiles.length}`)
                            : (isBn ? `মোট ${fmtNum(profiles.length)}` : `${profiles.length} total`)}
                        </span>
                      </div>
                      <p className="text-xs text-[#8a8ca3] dark:text-slate-400 mt-0.5">
                        {t('Newest accounts appear at the top. Search instantly by name, email, or student roll.', 'নতুন অ্যাকাউন্টগুলো উপরে দেখায়। নাম, ইমেইল বা রোল দিয়ে দ্রুত খুঁজুন।')}
                      </p>
                    </div>

                    {/* Search Input Box */}
                    <div className="w-full sm:w-80">
                      <div className="search-wrapper">
                        <span className="search-icon-inside text-slate-400 dark:text-slate-500">
                          <Search className="w-4 h-4" />
                        </span>
                        <input 
                          type="text"
                          value={adminUserSearch}
                          onChange={(e) => setAdminUserSearch(e.target.value)}
                          placeholder={t('Search by name, email, or roll...', 'নাম, ইমেইল বা রোল দিয়ে খুঁজুন...')}
                          className="search-input-field !h-10.5 !text-sm"
                          style={{ paddingLeft: '44px', paddingRight: adminUserSearch ? '36px' : '16px' }}
                          id="admin-user-search-input"
                        />
                        {adminUserSearch && (
                          <button
                            type="button"
                            onClick={() => setAdminUserSearch('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-full cursor-pointer z-10 transition-colors"
                            title={t('Clear search', 'অনুসন্ধান মুছুন')}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {filteredAdminProfiles.length === 0 ? (
                    <div className="border border-dashed border-slate-200 dark:border-[#23273e] bg-slate-50/50 dark:bg-[#101321] rounded-xl p-8 text-center my-2">
                      <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{t('No matching users found', 'কোনো মিল থাকা ব্যবহারকারী পাওয়া যায়নি')}</div>
                      <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
                        {isBn
                          ? `"${adminUserSearch}" এর সাথে কোনো ব্যবহারকারী মেলেনি।`
                          : `No user matched "${adminUserSearch}". You can search by partial name, full email address, or student roll number.`}
                      </p>
                      <button
                        onClick={() => setAdminUserSearch('')}
                        className="mt-3 px-3.5 py-1.5 bg-[#6c5ce7] hover:bg-[#5b4bc4] text-xs font-semibold text-white rounded-lg transition-colors shadow-xs cursor-pointer"
                      >
                        {t('Clear Search Filter', 'অনুসন্ধান ফিল্টার মুছুন')}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Stacked User Cards */}
                      <div className="md:hidden space-y-3">
                        {filteredAdminProfiles.map((p) => {
                          const displayName = p.full_name?.trim() || (p.email ? p.email.split('@')[0] : (p.roll_number && p.roll_number !== 'N/A' ? (isBn ? `শিক্ষার্থী (${p.roll_number})` : `Student (${p.roll_number})`) : t('Student', 'শিক্ষার্থী')));
                          return (
                            <div key={p.id} className="p-3.5 rounded-xl bg-[#f8f9fc] dark:bg-[#101321] border border-[#e4e5ee] dark:border-[#23273e] space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-purple-100 dark:bg-purple-950/70 text-[#6c5ce7] dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800/40">
                                    {p.avatar_url ? (
                                      <img src={p.avatar_url} alt={`${displayName} profile avatar`} className="w-full h-full object-cover" />
                                    ) : (
                                      displayName.slice(0, 2).toUpperCase()
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-bold text-sm text-[#1a1c2e] dark:text-white flex items-center gap-1.5 flex-wrap">
                                      <span className="truncate">{displayName}</span>
                                      {p.is_admin && (
                                        <span className="text-[10px] bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-full font-extrabold inline-flex items-center gap-0.5 shrink-0">
                                          <Shield className="w-2.5 h-2.5" /> {t('Admin', 'অ্যাডমিন')}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#8a8ca3] dark:text-slate-400 truncate">
                                      {p.email || (p.roll_number && p.roll_number !== 'N/A' ? `${t('Roll:', 'রোল:')} ${p.roll_number}` : t('Email syncing...', 'ইমেইল সিঙ্ক হচ্ছে...'))}
                                    </div>
                                  </div>
                                </div>
                                <span className={`admin-badge-role shrink-0 ${p.is_banned ? 'banned' : ''}`}>
                                  {p.is_banned ? t('Banned', 'নিষিদ্ধ') : t('Active', 'সক্রিয়')}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                                <span>{p.department || 'N/A'} · {p.batch_number || 'N/A'}</span>
                                {p.roll_number && p.roll_number !== 'N/A' && <span>{t('Roll:', 'রোল:')} {p.roll_number}</span>}
                                <span className="font-bold text-[#6c5ce7] dark:text-purple-300">{isBn ? `${fmtNum(p.points)} পয়েন্ট` : `${p.points} pts`}</span>
                              </div>

                              <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[#e4e5ee]/70 dark:border-[#23273e]">
                                <div className="flex items-center gap-2">
                                  {p.fb_link && (
                                    <a href={p.fb_link.startsWith('http') ? p.fb_link : `https://${p.fb_link}`} target="_blank" rel="noreferrer" className="text-blue-500 text-[11px] font-semibold">FB ↗</a>
                                  )}
                                  {p.whatsapp_link && (
                                    <a href={p.whatsapp_link.startsWith('http') ? p.whatsapp_link : `https://wa.me/${p.whatsapp_link.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="text-emerald-600 text-[11px] font-semibold">WA ↗</a>
                                  )}
                                  {p.telegram_link && (
                                    <a href={p.telegram_link.startsWith('http') ? p.telegram_link : `https://t.me/${p.telegram_link.replace('@', '')}`} target="_blank" rel="noreferrer" className="text-sky-500 text-[11px] font-semibold">TG ↗</a>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button 
                                    className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                    onClick={() => handleOpenUserProfile(p.id)}
                                  >
                                    {t('View', 'দেখুন')}
                                  </button>
                                  {p.is_admin || p.id === currentUser?.id || (p.email || '').toLowerCase().trim() === ADMIN_EMAIL.toLowerCase() ? (
                                    <span className="text-[11px] text-[#8a8ca3] dark:text-slate-500 font-medium italic px-2 py-1 select-none">
                                      {t('Protected', 'সুরক্ষিত')}
                                    </span>
                                  ) : (
                                    <button 
                                      className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                      onClick={() => handleBanToggle(p.id)}
                                    >
                                      {p.is_banned ? t('Unban', 'আনব্যান') : t('Ban', 'ব্যান')}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Users Table */}
                      <div className="hidden md:block overflow-x-auto">
                      <div className="admin-table">
                        <div className="admin-table-head">
                          <div>{t('Name & Email', 'নাম ও ইমেইল')}</div>
                          <div>{t('Department', 'ডিপার্টমেন্ট')}</div>
                          <div>{t('Batch', 'ব্যাচ')}</div>
                          <div>{t('Points', 'পয়েন্ট')}</div>
                          <div>{t('Status', 'অবস্থা')}</div>
                          <div>{t('Actions', 'অ্যাকশন')}</div>
                        </div>

                        {filteredAdminProfiles.map((p) => {
                          const displayName = p.full_name?.trim() || (p.email ? p.email.split('@')[0] : (p.roll_number && p.roll_number !== 'N/A' ? (isBn ? `শিক্ষার্থী (${p.roll_number})` : `Student (${p.roll_number})`) : t('Student', 'শিক্ষার্থী')));
                          return (
                          <div key={p.id} className="admin-table-row">
                            <div className="flex items-center gap-3">
                              {/* Avatar Thumbnail */}
                              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-purple-100 dark:bg-purple-950/70 text-[#6c5ce7] dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800/40">
                                {p.avatar_url ? (
                                  <img src={p.avatar_url} alt={`${displayName} profile avatar`} className="w-full h-full object-cover" />
                                ) : (
                                  displayName.slice(0, 2).toUpperCase()
                                )}
                              </div>

                              <div className="flex flex-col min-w-0">
                                <div className="font-bold flex items-center gap-2 text-[#1a1c2e] dark:text-white">
                                  <span className="truncate">{displayName}</span>
                                  {p.is_admin && (
                                    <span className="text-[10px] bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-extrabold flex items-center gap-0.5 shrink-0 border border-purple-200 dark:border-purple-800/40">
                                      <Shield className="w-3 h-3" /> {t('Admin', 'অ্যাডমিন')}
                                    </span>
                                  )}
                                </div>
                                {p.email ? (
                                  <div className="text-[11px] text-[#8a8ca3] dark:text-slate-400 font-normal truncate">{p.email}</div>
                                ) : p.roll_number && p.roll_number !== 'N/A' ? (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">{t('Roll:', 'রোল:')} {p.roll_number}</div>
                                ) : (
                                  <div className="text-[11px] text-slate-400 dark:text-slate-500 font-normal italic">{t('Email syncing...', 'ইমেইল সিঙ্ক হচ্ছে...')}</div>
                                )}
                                {(p.fb_link || p.whatsapp_link || p.telegram_link) && (
                                  <div className="flex items-center gap-2 mt-1">
                                    {p.fb_link && (
                                      <a href={p.fb_link.startsWith('http') ? p.fb_link : `https://${p.fb_link}`} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-400 text-[10px] flex items-center gap-0.5">
                                        FB ↗
                                      </a>
                                    )}
                                    {p.whatsapp_link && (
                                      <a href={p.whatsapp_link.startsWith('http') ? p.whatsapp_link : `https://wa.me/${p.whatsapp_link.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="text-emerald-600 hover:text-emerald-400 text-[10px] flex items-center gap-0.5">
                                        WA ↗
                                      </a>
                                    )}
                                    {p.telegram_link && (
                                      <a href={p.telegram_link.startsWith('http') ? p.telegram_link : `https://t.me/${p.telegram_link.replace('@', '')}`} target="_blank" rel="noreferrer" className="text-sky-500 hover:text-sky-400 text-[10px] flex items-center gap-0.5">
                                        TG ↗
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="text-slate-700 dark:text-slate-300">
                              <div>{p.department || 'N/A'}</div>
                              {p.roll_number && p.roll_number !== 'N/A' && (
                                <div className="text-[10px] text-slate-400 dark:text-slate-500">{t('Roll:', 'রোল:')} {p.roll_number}</div>
                              )}
                            </div>
                            <div className="text-slate-700 dark:text-slate-300">{p.batch_number || 'N/A'}</div>
                            <div className="font-bold text-[#1a1c2e] dark:text-white">{fmtNum(p.points)}</div>
                            <div>
                              <span className={`admin-badge-role ${p.is_banned ? 'banned' : ''}`}>
                                {p.is_banned ? t('Banned', 'নিষিদ্ধ') : t('Active', 'সক্রিয়')}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button 
                                className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                onClick={() => handleOpenUserProfile(p.id)}
                              >
                                {t('View', 'দেখুন')}
                              </button>
                              {p.is_admin || p.id === currentUser?.id || (p.email || '').toLowerCase().trim() === ADMIN_EMAIL.toLowerCase() ? (
                                <span className="text-[11px] text-[#8a8ca3] dark:text-slate-500 font-medium italic px-2 py-1 select-none">
                                  {t('Protected', 'সুরক্ষিত')}
                                </span>
                              ) : (
                                <button 
                                  className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                  onClick={() => handleBanToggle(p.id)}
                                >
                                  {p.is_banned ? t('Unban', 'আনব্যান') : t('Ban', 'ব্যান')}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                        })}
                      </div>
                      </div>
                    </>
                  )}
                </div>
              )}

            {/* TAB 2: SKILL TRACKS */}
            {adminTab === 'skills' && (
              <div className="bg-white dark:bg-[#141726] border border-[#e4e5ee] dark:border-[#23273e] rounded-2xl p-4 sm:p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="text-sm font-bold text-[#1a1c2e] dark:text-white">{t('Global Skill Tracks', 'সকল স্কিল ট্র্যাক')}</div>
                    <div className="text-xs text-[#8a8ca3] dark:text-slate-400">{t('Centrally synchronized in Supabase database', 'কেন্দ্রীয়ভাবে Supabase ডাটাবেজে সিঙ্ককৃত')}</div>
                  </div>
                  <button
                    onClick={() => {
                      setEditingSkill(null);
                      setIsSkillModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-[#6c5ce7] text-white text-xs font-bold rounded-lg hover:opacity-90 flex items-center gap-1.5 cursor-pointer shadow-xs w-full min-[420px]:w-auto justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('Add Skill Track', 'নতুন স্কিল ট্র্যাক যোগ করুন')}
                  </button>
                </div>

                {skills.length === 0 ? (
                  <div className="p-8 text-center bg-[#f8f9fc] dark:bg-[#101321] rounded-xl border border-dashed border-[#e4e5ee] dark:border-[#23273e] my-2">
                    <span className="text-3xl block mb-2">⚡</span>
                    <div className="text-sm font-bold text-[#1a1c2e] dark:text-white">{t('No skills available yet.', 'এখনও কোনো স্কিল নেই।')}</div>
                    <p className="text-xs text-[#8a8ca3] dark:text-slate-400 mt-1 mb-4">{t('Add your first skill track to populate the Supabase database.', 'ডাটাবেজ সাজাতে প্রথম স্কিল ট্র্যাক যোগ করুন।')}</p>
                    <button
                      onClick={() => {
                        setEditingSkill(null);
                        setIsSkillModalOpen(true);
                      }}
                      className="px-4 py-2 bg-[#6c5ce7] text-white text-xs font-bold rounded-lg hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('Add First Skill', 'প্রথম স্কিল যোগ করুন')}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Mobile Stacked Skill Cards */}
                    <div className="md:hidden space-y-3">
                      {skills.map((s) => {
                        const assigned = fields.filter(f => skillBelongsToField(s, f.id));
                        const stepsCount = roadmapSteps[s.id]?.length || 3;
                        return (
                          <div key={s.id} className="p-3.5 rounded-xl bg-[#f8f9fc] dark:bg-[#101321] border border-[#e4e5ee] dark:border-[#23273e] space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-bold flex items-center gap-2 text-[#1a1c2e] dark:text-white min-w-0">
                                <span 
                                  className="w-8 h-8 rounded-lg text-white font-bold flex items-center justify-center text-xs shrink-0"
                                  style={{ background: s.bg_color || '#6c5ce7' }}
                                >
                                  {s.icon}
                                </span>
                                <span className="truncate text-sm">{td(s.name)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button 
                                  className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                  onClick={() => {
                                    setEditingSkill(s);
                                    setIsSkillModalOpen(true);
                                  }}
                                >
                                  {t('Edit', 'সম্পাদনা')}
                                </button>
                                <button 
                                  className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                  onClick={() => handleDeleteSkill(s.id)}
                                >
                                  {t('Delete', 'মুছুন')}
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                              <span className="font-semibold">{td(s.difficulty || 'Beginner')}</span>
                              <span>·</span>
                              <span className="font-bold text-[#1a1c2e] dark:text-white">{isBn ? `${fmtNum(stepsCount)}টি ধাপ` : `${stepsCount} steps`}</span>
                              {assigned.length > 0 ? (
                                assigned.map(f => (
                                  <span 
                                    key={f.id} 
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/40"
                                  >
                                    <span>{f.icon}</span>
                                    <span>{td(f.name)}</span>
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 text-xs italic">{t('General', 'সাধারণ')}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Skills Table */}
                    <div className="hidden md:block overflow-x-auto">
                    <div className="admin-table">
                      <div className="admin-table-head">
                        <div>{t('Skill Track', 'স্কিল ট্র্যাক')}</div>
                        <div>{t('Assigned Fields', 'নির্ধারিত ক্ষেত্র')}</div>
                        <div>{t('Difficulty', 'কঠিনতার স্তর')}</div>
                        <div>{t('Steps Count', 'ধাপ সংখ্যা')}</div>
                        <div>{t('Actions', 'অ্যাকশন')}</div>
                      </div>

                      {skills.map((s) => {
                        const assigned = fields.filter(f => skillBelongsToField(s, f.id));
                        const stepsCount = roadmapSteps[s.id]?.length || 3;
                        return (
                          <div key={s.id} className="admin-table-row">
                            <div className="font-bold flex items-center gap-2 text-[#1a1c2e] dark:text-white">
                              <span 
                                className="w-7 h-7 rounded-lg text-white font-bold flex items-center justify-center text-xs shrink-0"
                                style={{ background: s.bg_color || '#6c5ce7' }}
                              >
                                {s.icon}
                              </span>
                              <span className="truncate">{td(s.name)}</span>
                            </div>
                            <div className="flex flex-wrap gap-1 items-center">
                              {assigned.length > 0 ? (
                                assigned.map(f => (
                                  <span 
                                    key={f.id} 
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-[#6c5ce7] dark:text-purple-300 border border-purple-200 dark:border-purple-800/40"
                                  >
                                    <span>{f.icon}</span>
                                    <span>{td(f.name)}</span>
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 text-xs italic">{t('General', 'সাধারণ')}</span>
                              )}
                            </div>
                            <div className="text-slate-700 dark:text-slate-300">{td(s.difficulty || 'Beginner')}</div>
                            <div className="font-bold text-[#1a1c2e] dark:text-white">{isBn ? `${fmtNum(stepsCount)}টি ধাপ` : `${stepsCount} steps`}</div>
                            <div>
                              <button 
                                className="admin-action-btn hover:bg-slate-100 dark:hover:bg-[#282e4b]"
                                onClick={() => {
                                  setEditingSkill(s);
                                  setIsSkillModalOpen(true);
                                }}
                              >
                                {t('Edit', 'সম্পাদনা')}
                              </button>
                              <button 
                                className="admin-action-btn danger hover:bg-red-50 dark:hover:bg-red-950/40"
                                onClick={() => handleDeleteSkill(s.id)}
                              >
                                {t('Delete', 'মুছুন')}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: ROADMAP STEPS & RESOURCES */}
            {adminTab === 'steps' && (
              <AdminRoadmapSection
                skills={skills}
                fields={fields}
                selectedSkillId={selectedSkillId}
                onSelectSkillId={(id) => setSelectedSkillId(id)}
                roadmapSteps={roadmapSteps}
                skillResources={skillResources}
                onOpenAddStep={() => {
                  setEditingStep(null);
                  setIsStepModalOpen(true);
                }}
                onOpenAddResource={() => {
                  setEditingResource(null);
                  setIsResourceModalOpen(true);
                }}
                onOpenEditStep={(step) => {
                  setEditingStep(step);
                  setIsStepModalOpen(true);
                }}
                onOpenEditResource={(res) => {
                  setEditingResource(res);
                  setIsResourceModalOpen(true);
                }}
                onDeleteStep={handleDeleteStep}
                onDeleteResource={handleDeleteResource}
              />
            )}

            {/* TAB: FEEDBACK */}
            {adminTab === 'feedback' && (
              <AdminFeedbackSection 
                profiles={profiles}
                onOpenUserProfile={(userId) => {
                  setSelectedUserId(userId);
                  navigate(`/profile/${userId}`);
                }}
                showToast={showToast}
              />
            )}

            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* PAGE 10 — CLAUDE DEDICATED AI TEACHER FULL-PAGE WORKSPACE */}
      {/* ========================================================================= */}
      {currentPage === 'ai-teacher' && (
        <div className="fixed inset-0 z-40 bg-[#F5F5F8] dark:bg-[#0D0E1A] overflow-hidden h-[100dvh]" id="page-ai-teacher">
          <AiTeacher 
            userName={currentUser?.full_name || 'Student'}
            storageKey={currentUser?.id ? `pragati-ai-teacher:${currentUser.id}` : 'pragati-ai-teacher:guest'}
            skillId={new URLSearchParams(location.search).get('skill') || teacherFocusSkillId || selectedSkillId}
            stepId={new URLSearchParams(location.search).get('step') || teacherFocusStepId}
            theme={theme}
            onToggleTheme={toggleTheme}
            onClose={() => {
              const savedRoute =
                lastNonAiRouteRef.current ||
                (() => {
                  try {
                    const r = sessionStorage.getItem('pragatii_last_route');
                    return r && !r.startsWith('/ai-teacher') ? r : null;
                  } catch {
                    return null;
                  }
                })();
              if (savedRoute) {
                navigate(savedRoute);
              } else if (typeof window.history.state?.idx === 'number' && window.history.state.idx > 0) {
                navigate(-1);
              } else {
                navigate(currentUser?.id ? '/dashboard' : '/discover');
              }
            }}
          />
        </div>
      )}

      {/* Main Website Footer */}
      {currentUser && currentUser.id && currentPage !== 'login' && currentPage !== 'signup' && currentPage !== 'ai-teacher' && (
        <Footer 
          currentUser={currentUser}
          onNavigate={(page) => {
            if (page === 'discover') {
              setDiscoverView('main');
              setSelectedFieldId(null);
              navigate('/discover');
            } else if (page === 'profile') {
              setSelectedUserId(currentUser.id);
              navigate(`/profile/${currentUser.id}`);
            } else if (page === 'roadmap') {
              navigate(`/roadmap/${selectedSkillId || 'skill-html'}`);
            } else {
              navigate(`/${page}`);
            }
          }}
          onOpenSendFeedback={() => setIsFeedbackModalOpen(true)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}
      {/* Deadline Picker Modal */}
      <DeadlineModal
        skill={currentSkill}
        isOpen={isDeadlineModalOpen}
        onClose={() => setIsDeadlineModalOpen(false)}
        onConfirm={handleStartSkill}
        isCompleted={currentUserCompletedSkillIds.has(currentSkill.id)}
      />

      {/* Add Extra Time Modal */}
      {activeProgress && (
        <AddTimeModal
          isOpen={isAddTimeModalOpen}
          onClose={() => setIsAddTimeModalOpen(false)}
          onConfirm={handleAddExtraTime}
          currentDeadline={activeProgress.deadline_at}
          skillName={skills.find(s => s.id === activeProgress.skill_id)?.name || 'Active Skill'}
        />
      )}

      {/* Cancel Challenge Confirmation Modal */}
      {activeProgress && (
        <CancelChallengeModal
          isOpen={isCancelModalOpen}
          onClose={() => setIsCancelModalOpen(false)}
          onConfirm={handleCancelChallenge}
          skillName={skills.find(s => s.id === activeProgress.skill_id)?.name || 'Skill'}
        />
      )}

      {/* Admin Skill Add/Edit Modal */}
      <SkillModal 
        isOpen={isSkillModalOpen}
        onClose={() => {
          setIsSkillModalOpen(false);
          setEditingSkill(null);
        }}
        onSave={handleSaveSkill}
        fields={fields}
        initialData={editingSkill}
      />

      {/* Admin Field Add/Edit Modal */}
      <FieldModal 
        isOpen={isFieldModalOpen}
        onClose={() => {
          setIsFieldModalOpen(false);
          setEditingField(null);
        }}
        onSave={handleSaveField}
        initialData={editingField}
      />

      {/* Admin Step Add/Edit Modal */}
      <StepModal 
        isOpen={isStepModalOpen}
        onClose={() => {
          setIsStepModalOpen(false);
          setEditingStep(null);
        }}
        onSave={handleSaveStep}
        skillId={editingStep?.skill_id || currentSkill.id}
        skillName={skills.find(s => s.id === (editingStep?.skill_id || currentSkill.id))?.name || currentSkill.name}
        nextOrder={editingStep?.step_order || (roadmapSteps[currentSkill.id] || []).length + 1}
        initialData={editingStep}
      />

      {/* Admin Resource / Document / Reference Add/Edit Modal */}
      <ResourceModal
        isOpen={isResourceModalOpen}
        onClose={() => {
          setIsResourceModalOpen(false);
          setEditingResource(null);
        }}
        onSave={handleSaveResource}
        skillId={editingResource?.skill_id || currentSkill.id}
        skillName={skills.find(s => s.id === (editingResource?.skill_id || currentSkill.id))?.name || currentSkill.name}
        initialData={editingResource}
      />

      {/* Supabase SQL Code Schema Modal */}
      <SqlCodeModal
        isOpen={isSqlModalOpen}
        onClose={() => setIsSqlModalOpen(false)}
      />

      {/* Password Recovery Modal */}
      <PasswordRecoveryModal
        isOpen={isPasswordRecoveryMode}
        onClose={() => setIsPasswordRecoveryMode(false)}
        onSaveNewPassword={handleSaveNewPassword}
        newPassword={newRecoveryPassword}
        setNewPassword={setNewRecoveryPassword}
        confirmPassword={confirmRecoveryPassword}
        setConfirmPassword={setConfirmRecoveryPassword}
        isLoading={isUpdatingPassword}
        onPasteRecoveryLink={handlePasteRecoveryLink}
      />

      {/* Send Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* User Feedback History Modal */}
      {currentUser && currentUser.id && (
        <UserFeedbackHistoryModal
          isOpen={isMyFeedbackModalOpen}
          onClose={() => setIsMyFeedbackModalOpen(false)}
          userId={currentUser.id}
          onOpenSendFeedback={() => setIsFeedbackModalOpen(true)}
        />
      )}

      {/* Change Password Modal */}
      <ChangePasswordModal 
        isOpen={isChangePasswordModalOpen}
        onClose={() => setIsChangePasswordModalOpen(false)}
        userEmail={currentUser?.email}
        onSuccessToast={(msg) => showToast(msg)}
      />

      {/* Admin Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteConfirmState.isOpen}
        onClose={() => setDeleteConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={deleteConfirmState.onConfirm}
        title={deleteConfirmState.title}
        itemTitle={deleteConfirmState.itemTitle}
        message={deleteConfirmState.message}
        confirmLabel={deleteConfirmState.confirmLabel}
      />

      {/* AI Skill Gap Analyzer & Career Mentor Modal */}
      <AiSkillGapModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        currentUser={currentUser}
        completedProgress={currentUserCompletedProgress}
        allSkills={skills}
        initialSkillId={selectedSkillId}
        onOpenAuthModal={(opts) => openAuthModal(opts)}
        onSelectSkill={(skillId) => {
          setSelectedSkillId(skillId);
          navigate(`/roadmap/${skillId}`);
        }}
        onViewMilestone={handleViewMilestone}
        onStartChallenge={handleStartChallengeClick}
        onAskTeacher={(skillId, stepId) => {
          setIsAiModalOpen(false);
          handleOpenAiTeacher(skillId, stepId);
        }}
      />

      {/* Pragati AI Teacher Classroom Modal */}
      <AiTeacherModal
        isOpen={isAiTeacherOpen}
        onClose={() => setIsAiTeacherOpen(false)}
        currentUser={currentUser}
        allSkills={skills}
        initialSkillId={teacherFocusSkillId || selectedSkillId}
        initialStepId={teacherFocusStepId}
        roadmapSteps={roadmapSteps}
        completedProgress={currentUserCompletedProgress}
        onOpenAuthModal={(opts) => openAuthModal(opts)}
        onViewMilestone={handleViewMilestone}
        onStartChallenge={handleStartChallengeClick}
      />

      {/* Reusable Login Required Gate Modal */}
      <LoginRequiredModal
        isOpen={authModalState.isOpen}
        onClose={closeAuthModal}
        onLogin={handleAuthModalLogin}
        onSignUp={handleAuthModalSignUp}
        title={authModalState.title}
        description={authModalState.message}
      />

      {/* Mobile Floating Bottom Navigation (Native App Style for screens < 768px) */}
      <BottomNav
        currentPage={currentPage}
        onNavigate={(page) => {
          if (page === 'discover') {
            setDiscoverView('main');
            setSelectedFieldId(null);
            navigate('/discover');
          } else if (page === 'profile') {
            if (currentUser) {
              setSelectedUserId(currentUser.id);
              navigate(`/profile/${currentUser.id}`);
            } else {
              openAuthModal({
                title: 'Login Required',
                message: 'Please log in to your Pragati account to view your profile.',
                intendedAction: { type: 'view_profile' }
              });
            }
          } else if (page === 'dashboard') {
            if (currentUser) {
              navigate('/dashboard');
            } else {
              openAuthModal({
                title: 'Login Required',
                message: 'Please log in to access your personal learning dashboard.',
                intendedAction: { type: 'view_dashboard' }
              });
            }
          } else {
            navigate(`/${page}`);
          }
        }}
        currentUser={currentUser}
        activeProgress={activeProgress}
      />

    </div>
  );
}
