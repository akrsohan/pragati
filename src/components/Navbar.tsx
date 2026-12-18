import React, { useState, useRef, useEffect } from 'react';
import { PageType, Profile } from '../types';
import { getMainName } from '../lib/nameHelper';
import { useLanguage } from '../lib/i18n';
import { PragatiiLogo } from './PragatiiLogo';
import { LanguageToggle } from './LanguageToggle';
import { 
  Shield, 
  User, 
  LogOut, 
  Settings, 
  ChevronDown, 
  Compass, 
  LayoutDashboard, 
  Trophy, 
  Monitor, 
  MessageSquare,
  Sun,
  Moon,
  KeyRound,
  Bot
} from 'lucide-react';

interface NavbarProps {
  currentPage: PageType;
  setCurrentPage?: (page: PageType) => void;
  onNavigate?: (page: PageType) => void;
  currentUser: Profile | null;
  onSignOut: () => void;
  onSelectUserForProfile?: (userId: string) => void;
  onOpenSendFeedback?: () => void;
  onOpenMyFeedback?: () => void;
  onOpenChangePassword?: () => void;
  onOpenAiTeacher?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenAuthModal?: (reason?: { title?: string; message?: string; intendedAction?: any }) => void;
  onNavigateAuth?: (mode: 'login' | 'signup') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  setCurrentPage,
  onNavigate,
  currentUser,
  onSignOut,
  onSelectUserForProfile,
  onOpenSendFeedback,
  onOpenMyFeedback,
  onOpenChangePassword,
  onOpenAiTeacher,
  theme = 'light',
  onToggleTheme,
  onOpenAuthModal,
  onNavigateAuth
}) => {
  const { t } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleNav = (page: PageType) => {
    if (page === 'dashboard' && !currentUser) {
      if (onOpenAuthModal) {
        onOpenAuthModal({
          title: t('Login Required', 'লগইন প্রয়োজন'),
          message: t('Log in to access your personal learning dashboard.', 'আপনার ব্যক্তিগত লার্নিং ড্যাশবোর্ডে প্রবেশ করতে লগইন করুন।'),
          intendedAction: { type: 'view_dashboard' }
        });
      } else if (onNavigateAuth) {
        onNavigateAuth('login');
      }
      return;
    }
    if (page === 'profile' && !currentUser) {
      if (onOpenAuthModal) {
        onOpenAuthModal({
          title: t('Login Required', 'লগইন প্রয়োজন'),
          message: t('Log in to view your Pragati profile.', 'আপনার প্রগতি প্রোফাইল দেখতে লগইন করুন।'),
          intendedAction: { type: 'view_profile' }
        });
      } else if (onNavigateAuth) {
        onNavigateAuth('login');
      }
      return;
    }
    if (page === 'admin' && (!currentUser || !currentUser.is_admin)) {
      if (onOpenAuthModal) {
        onOpenAuthModal({
          title: t('Admin Access Required', 'অ্যাডমিন অ্যাক্সেস প্রয়োজন'),
          message: t('Please log in with an administrator account to view the admin portal.', 'অ্যাডমিন পোর্টাল দেখতে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'),
          intendedAction: { type: 'navigate', path: '/admin' }
        });
      }
      return;
    }
    if (onNavigate) {
      onNavigate(page);
    } else if (setCurrentPage) {
      setCurrentPage(page);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name: string) => {
    if (!name) return 'ST';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const navItems = [
    { id: 'discover' as PageType, label: t('Discover', 'খুঁজুন'), icon: Compass },
    { id: 'dashboard' as PageType, label: t('Dashboard', 'ড্যাশবোর্ড'), icon: LayoutDashboard },
    { id: 'leaderboard' as PageType, label: t('Leaderboard', 'লিডারবোর্ড'), icon: Trophy },
  ];

  const isDark = theme === 'dark';

  return (
    <header 
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isDark 
          ? 'bg-[#161828]/95 backdrop-blur-md border-b border-white/10 shadow-lg shadow-black/20' 
          : 'bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm shadow-slate-900/5'
      }`} 
      id="app-navbar-header"
    >
      {/* Top Navbar Row */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 xl:px-8 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 min-h-[58px] sm:min-h-[70px]">
        
        {/* Brand Logo & Title */}
        <div 
          className="logo cursor-pointer hover:opacity-95 transition-all group flex items-center gap-2 sm:gap-2.5 select-none shrink-0" 
          onClick={() => {
            handleNav('discover');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          role="button"
          tabIndex={0}
          title={t('Go to Pragatii Home (Discover)', 'প্রগতি হোম (খুঁজুন)-এ যান')}
          id="navbar-brand-logo"
        >
          <div className="shrink-0 flex items-center justify-center transition-transform group-hover:scale-105 duration-200 [&>svg]:w-8 [&>svg]:h-8 sm:[&>svg]:w-10 sm:[&>svg]:h-10 xl:[&>svg]:w-11 xl:[&>svg]:h-11">
            <PragatiiLogo size={44} theme={theme} />
          </div>
          <div className="flex flex-col justify-center shrink-0">
            <span className={`font-black text-[15px] sm:text-xl xl:text-2xl tracking-tight leading-tight whitespace-nowrap ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              {t('Pragatii', 'প্রগতি')}
            </span>
            <span className={`text-[9.5px] sm:text-[10.5px] xl:text-[11px] uppercase font-extrabold tracking-wider mt-0.5 whitespace-nowrap hidden sm:block lg:hidden xl:block ${
              isDark ? 'text-[#37f0ff]' : 'text-blue-600'
            }`}>
              {t('Skill & Growth Hub', 'দক্ষতা ও অগ্রগতি হাব')}
            </span>
          </div>
        </div>

        {/* Main Desktop Navigation Links (1024px+ so tablets never squeeze the brand) */}
        <div 
          className={`hidden lg:flex items-center gap-1 xl:gap-1.5 p-1 rounded-2xl border transition-colors shrink-0 ${
            isDark 
              ? 'bg-[#0e101a] border-white/10 shadow-inner' 
              : 'bg-slate-100/90 border-slate-200/90 shadow-inner'
          }`} 
          id="navbar-links"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button 
                key={item.id}
                type="button"
                className={`px-2.5 xl:px-4 py-2 xl:py-2.5 rounded-xl text-[13px] xl:text-sm font-extrabold transition-all flex items-center gap-1.5 xl:gap-2 select-none whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive 
                    ? 'bg-[#6c5ce7] text-white shadow-md shadow-[#6c5ce7]/40 ring-1 ring-white/20' 
                    : isDark 
                      ? 'text-[#9ca3af] hover:text-white hover:bg-white/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
                onClick={() => handleNav(item.id)}
                id={`nav-link-${item.id}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : (isDark ? 'text-[#8a8ca3]' : 'text-slate-500')
                }`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {currentUser?.is_admin && (
            <button 
              type="button"
              className={`px-2.5 xl:px-4 py-2 xl:py-2.5 rounded-xl text-[13px] xl:text-sm font-extrabold transition-all flex items-center gap-1.5 xl:gap-2 select-none whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'admin' 
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40 ring-1 ring-purple-300/30' 
                  : isDark
                    ? 'text-purple-300 hover:text-white hover:bg-purple-500/15'
                    : 'text-purple-700 hover:text-purple-900 hover:bg-purple-100/70'
              }`}
              onClick={() => handleNav('admin')}
              id="nav-link-admin"
            >
              <Shield className="w-4 h-4 text-purple-400 shrink-0" />
              <span>{t('Admin', 'অ্যাডমিন')}</span>
            </button>
          )}
        </div>

        {/* Right Controls: AI Teacher, Language Switcher, Theme Toggle & User Avatar Dropdown / Auth */}
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-2.5 shrink-0">
          
          {/* AI Teacher Header Action Button */}
          {onOpenAiTeacher && (
            <button
              type="button"
              onClick={onOpenAiTeacher}
              className={`relative flex items-center gap-1 sm:gap-2 px-2 sm:px-3 h-9 sm:h-11 rounded-xl sm:rounded-2xl border transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-[#6c5ce7] cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 shrink-0 whitespace-nowrap ${
                isDark 
                  ? 'bg-[#181c2e] hover:bg-[#20253e] border-[#2b304c] text-purple-300' 
                  : 'bg-purple-50/80 hover:bg-purple-100 border-purple-200/80 text-[#6c5ce7]'
              }`}
              title={t('Learn with Pragati AI Teacher', 'প্রগতি AI শিক্ষকের সাথে শিখুন')}
              id="navbar-ai-teacher-btn"
            >
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-[#6c5ce7] dark:text-purple-300 group-hover:scale-110 transition-transform shrink-0" />
              <span className="text-xs xl:text-sm font-extrabold tracking-tight hidden xl:inline">
                {t('AI Teacher', 'AI শিক্ষক')}
              </span>
            </button>
          )}

          {/* Language Switcher Button (English / বাংলা) */}
          <LanguageToggle theme={theme} compact />

          {/* Dark / Light Mode Toggle Button */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className={`relative flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border shadow-inner transition-all group focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer shrink-0 ${
                isDark 
                  ? 'bg-[#0e101a] hover:bg-white/10 border-white/10 text-white' 
                  : 'bg-slate-100 hover:bg-slate-200/80 border-slate-200 text-slate-700'
              }`}
              title={theme === 'dark' ? t('Switch to Light Mode', 'লাইট মোডে যান') : t('Switch to Dark Mode', 'ডার্ক মোডে যান')}
              aria-label={t('Toggle theme mode', 'থিম পরিবর্তন করুন')}
              id="navbar-theme-toggle-btn"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
              ) : (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 group-hover:-rotate-12 transition-transform duration-300" />
              )}
            </button>
          )}

          {currentUser ? (
            /* User Avatar & Profile Dropdown */
            <div className="relative shrink-0" ref={dropdownRef}>
            <button 
              type="button"
              className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#3b82f6] hover:from-[#1e40af] hover:to-[#2563eb] text-white border border-white/20 rounded-full pl-1 pr-1.5 sm:pl-1.5 sm:pr-3 py-1 sm:py-1.5 transition-all shadow-lg shadow-blue-600/30 group focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer h-9 sm:h-11"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              id="navbar-user-avatar-btn"
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
            >
              {currentUser.avatar_url ? (
                <img 
                  src={currentUser.avatar_url} 
                  alt={currentUser.full_name} 
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover ring-2 ring-white/60 shadow-inner group-hover:scale-105 transition-transform shrink-0" 
                />
              ) : (
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 text-white flex items-center justify-center font-black text-[11px] sm:text-xs shadow-inner ring-2 ring-white/50 group-hover:scale-105 transition-transform shrink-0">
                  {getInitials(currentUser.full_name)}
                </div>
              )}
              
              <span className="hidden xl:inline text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase leading-none select-none truncate max-w-[110px]">
                {getMainName(currentUser.full_name)}
              </span>

              <ChevronDown className={`w-3.5 h-3.5 text-white/90 group-hover:text-white transition-transform duration-200 shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Clean Modern Dropdown Menu */}
            {dropdownOpen && (
              <div 
                className="absolute right-0 mt-3 w-[calc(100vw-24px)] max-w-[320px] sm:w-[320px] max-h-[calc(100dvh-88px)] overflow-y-auto bg-white dark:bg-[#141726] border border-slate-100 dark:border-[#23273e] rounded-[24px] sm:rounded-[28px] shadow-2xl shadow-slate-950/25 p-4 sm:p-6 z-50 text-slate-900 dark:text-white animate-in fade-in zoom-in-95 duration-150"
                id="navbar-user-dropdown"
              >
                {/* User Profile Header */}
                <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                    {getMainName(currentUser.full_name)}
                  </h3>
                  <p className="text-[11px] font-bold text-slate-400 tracking-wider mt-0.5 font-mono truncate">
                    {currentUser.email || 'mdsohanali636@gmail.com'}
                  </p>
                  
                  {/* Status Metadata */}
                  <div className="flex items-center gap-2 mt-2.5 flex-wrap text-[11px] font-bold">
                    {currentUser.is_admin && (
                      <span className="text-[#2563eb] dark:text-blue-400">
                        {t('Admin', 'অ্যাডমিন')}
                      </span>
                    )}
                    {currentUser.is_admin && <span className="text-slate-300 dark:text-slate-600">·</span>}
                    {currentUser.profile_completed ? (
                      <span className="text-[#059669] dark:text-emerald-400">
                        {t('Verified Profile', 'যাচাইকৃত প্রোফাইল')}
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">
                        {t('Setup Required', 'সেটআপ প্রয়োজন')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-3 space-y-1">
                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      handleNav('dashboard');
                      setDropdownOpen(false);
                    }}
                    id="dropdown-dashboard"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <Monitor className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-bold text-sm tracking-tight">
                      {t('My Dashboard', 'আমার ড্যাশবোর্ড')}
                    </div>
                  </button>

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      handleNav('leaderboard');
                      setDropdownOpen(false);
                    }}
                    id="dropdown-leaderboard"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <Trophy className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-bold text-sm tracking-tight">
                      {t('Leaderboard', 'লিডারবোর্ড')}
                    </div>
                  </button>

                  {currentUser.is_admin && (
                    <button 
                      type="button"
                      className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                      onClick={() => {
                        handleNav('admin');
                        setDropdownOpen(false);
                      }}
                      id="dropdown-admin-portal"
                    >
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                        <Settings className="w-4.5 h-4.5" />
                      </div>
                      <div className="font-bold text-sm tracking-tight">
                        {t('Admin Portal', 'অ্যাডমিন পোর্টাল')}
                      </div>
                    </button>
                  )}

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      if (onSelectUserForProfile) onSelectUserForProfile(currentUser.id);
                      handleNav('profile');
                      setDropdownOpen(false);
                    }}
                    id="dropdown-my-profile"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <User className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-bold text-sm tracking-tight">
                      {t('My Public Profile', 'আমার পাবলিক প্রোফাইল')}
                    </div>
                  </button>

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      handleNav('profile-setup');
                      setDropdownOpen(false);
                    }}
                    id="dropdown-edit-profile"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <Settings className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-bold text-sm tracking-tight">
                      {t('Edit Profile Setup', 'প্রোফাইল তথ্য সম্পাদনা')}
                    </div>
                  </button>

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onOpenChangePassword) onOpenChangePassword();
                    }}
                    id="dropdown-change-password"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-[#6c5ce7] dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <KeyRound className="w-4.5 h-4.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm tracking-tight">
                        {t('Change Password', 'পাসওয়ার্ড পরিবর্তন')}
                      </span>
                      <span className="text-[11px] text-[#8a8ca3] font-medium">
                        {t('Update account security', 'অ্যাকাউন্ট নিরাপত্তা আপডেট করুন')}
                      </span>
                    </div>
                  </button>

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-purple-50 dark:hover:bg-purple-950/30 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onOpenSendFeedback) onOpenSendFeedback();
                    }}
                    id="dropdown-send-feedback"
                  >
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-[#6c5ce7] dark:text-purple-300 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4.5 h-4.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm tracking-tight">
                        {t('Send Feedback', 'মতামত পাঠান')}
                      </span>
                      <span className="text-[11px] text-[#8a8ca3] font-medium">
                        {t('Share suggestions or ideas', 'পরামর্শ বা ধারণা জানান')}
                      </span>
                    </div>
                  </button>

                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 text-slate-900 dark:text-white transition-all text-left group cursor-pointer"
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onOpenMyFeedback) onOpenMyFeedback();
                    }}
                    id="dropdown-my-feedback"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-bold text-sm tracking-tight">
                      {t('My Feedback', 'আমার মতামতসমূহ')}
                    </div>
                  </button>
                </div>

                {/* Divider & Sign Out */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-all text-left group cursor-pointer"
                    onClick={() => {
                      setDropdownOpen(false);
                      onSignOut();
                    }}
                    id="dropdown-signout"
                  >
                    <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-500 flex items-center justify-center shrink-0">
                      <LogOut className="w-4.5 h-4.5" />
                    </div>
                    <div className="font-extrabold text-red-600 dark:text-red-400 text-sm tracking-wide">
                      {t('Log Out', 'লগআউট')}
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
          ) : (
            /* Guest Auth Buttons: Log In & Sign Up */
            <div className="flex items-center gap-1 sm:gap-2 shrink-0" id="navbar-guest-controls">
              <button
                type="button"
                onClick={() => onNavigateAuth ? onNavigateAuth('login') : (onNavigate && onNavigate('login'))}
                className={`px-2 sm:px-3.5 h-9 sm:h-10 rounded-xl text-[11px] sm:text-xs lg:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  isDark 
                    ? 'text-white hover:bg-white/10 border border-white/15' 
                    : 'text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
                id="navbar-guest-login-btn"
              >
                {t('Log In', 'লগইন')}
              </button>
              <button
                type="button"
                onClick={() => onNavigateAuth ? onNavigateAuth('signup') : (onNavigate && onNavigate('signup'))}
                className="hidden min-[390px]:inline-flex items-center justify-center px-2.5 sm:px-4 h-9 sm:h-10 rounded-xl text-[11px] sm:text-xs lg:text-sm font-black text-white bg-gradient-to-r from-[#6c5ce7] to-[#8075ff] hover:from-[#5b4bc4] hover:to-[#6c5ce7] shadow-md shadow-[#6c5ce7]/30 transition-all cursor-pointer whitespace-nowrap"
                id="navbar-guest-signup-btn"
              >
                {t('Sign Up', 'সাইন আপ')}
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Responsive Secondary Nav Bar (Mobile & Tablet < 1024px) */}
      <div 
        className={`lg:hidden border-t px-2 sm:px-6 py-1.5 transition-colors ${
          isDark 
            ? 'border-white/10 bg-[#121422]/95' 
            : 'border-slate-200/80 bg-slate-50/95'
        }`} 
        id="mobile-navbar-links"
      >
        <div 
          className={`p-1 rounded-2xl border flex items-center justify-between gap-1 overflow-x-auto no-scrollbar shadow-inner transition-colors ${
            isDark 
              ? 'bg-[#0b0d17] border-white/10' 
              : 'bg-slate-200/70 border-slate-300/70'
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button 
                key={item.id}
                type="button"
                className={`flex-1 min-w-fit min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1.5 select-none whitespace-nowrap cursor-pointer ${
                  isActive 
                    ? 'bg-[#6c5ce7] text-white shadow-md shadow-[#6c5ce7]/40 ring-1 ring-white/20 font-black' 
                    : isDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/80'
                }`}
                onClick={() => handleNav(item.id)}
                id={`mobile-nav-${item.id}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`} />
                <span className="tracking-tight">{item.label}</span>
              </button>
            );
          })}

          {currentUser?.is_admin && (
            <button 
              type="button"
              className={`flex-1 min-w-fit min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1.5 select-none whitespace-nowrap cursor-pointer ${
                currentPage === 'admin' 
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40 ring-1 ring-purple-300/30 font-black' 
                  : isDark
                    ? 'text-purple-300 hover:text-white hover:bg-purple-500/15'
                    : 'text-purple-700 hover:text-purple-900 hover:bg-purple-100/80'
              }`}
              onClick={() => handleNav('admin')}
              id="mobile-nav-admin"
            >
              <Shield className="w-4 h-4 shrink-0 text-purple-400" />
              <span className="tracking-tight">{t('Admin', 'অ্যাডমিন')}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};


