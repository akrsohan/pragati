import React, { useState, useRef, useEffect } from 'react';
import { PageType, Profile } from '../types';
import { getMainName } from '../lib/nameHelper';
import { PragatiiLogo } from './PragatiiLogo';
import { 
  Shield, 
  User, 
  LogOut, 
  CheckCircle, 
  Settings, 
  Flame, 
  Zap, 
  ChevronDown, 
  Compass, 
  LayoutDashboard, 
  Trophy, 
  Monitor, 
  MessageSquare,
  Sun,
  Moon,
  KeyRound,
  Bot,
  Sparkles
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
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleNav = (page: PageType) => {
    if (page === 'dashboard' && !currentUser) {
      if (onOpenAuthModal) {
        onOpenAuthModal({
          title: 'Login Required',
          message: 'Log in to access your personal learning dashboard.',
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
          title: 'Login Required',
          message: 'Log in to view your Pragati profile.',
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
          title: 'Admin Access Required',
          message: 'Please log in with an administrator account to view the admin portal.',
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
    { id: 'discover' as PageType, label: 'Discover', icon: Compass },
    { id: 'dashboard' as PageType, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'leaderboard' as PageType, label: 'Leaderboard', icon: Trophy },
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
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4 min-h-[60px] sm:min-h-[76px]">
        
        {/* Brand Logo & Title */}
        <div 
          className="logo cursor-pointer hover:opacity-95 transition-all group flex items-center gap-2 sm:gap-3.5 select-none shrink min-w-0" 
          onClick={() => {
            handleNav('discover');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          role="button"
          tabIndex={0}
          title="Go to Pragatii Home (Discover)"
          id="navbar-brand-logo"
        >
          <div className="shrink-0 flex items-center justify-center transition-transform group-hover:scale-105 duration-200 [&>svg]:w-9 [&>svg]:h-9 sm:[&>svg]:w-12 sm:[&>svg]:h-12">
            <PragatiiLogo size={48} theme={theme} />
          </div>
          <div className="flex flex-col justify-center min-w-0">
            <span className={`font-black text-base sm:text-2xl tracking-tight leading-tight truncate ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              Pragatii
            </span>
            <span className={`text-[9px] sm:text-xs uppercase font-extrabold tracking-wider mt-0.5 hidden min-[375px]:block truncate ${
              isDark ? 'text-[#37f0ff]' : 'text-blue-600'
            }`}>
              Skill &amp; Growth Hub
            </span>
          </div>
        </div>

        {/* Main Desktop Navigation Links (Spacious, Single Line, Crisp Separation) */}
        <div 
          className={`hidden md:flex items-center gap-1 lg:gap-2 p-1 lg:p-1.5 rounded-2xl border transition-colors ${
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
                className={`px-2.5 lg:px-5 py-2 lg:py-2.5 rounded-xl text-xs lg:text-sm font-extrabold transition-all flex items-center gap-1.5 lg:gap-2 select-none whitespace-nowrap cursor-pointer ${
                  isActive 
                    ? 'bg-[#6c5ce7] text-white shadow-md shadow-[#6c5ce7]/40 ring-1 ring-white/20' 
                    : isDark 
                      ? 'text-[#9ca3af] hover:text-white hover:bg-white/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
                onClick={() => handleNav(item.id)}
                id={`nav-link-${item.id}`}
              >
                <Icon className={`w-4 h-4 lg:w-4.5 lg:h-4.5 shrink-0 ${
                  isActive ? 'text-white' : (isDark ? 'text-[#8a8ca3]' : 'text-slate-500')
                }`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {currentUser?.is_admin && (
            <button 
              type="button"
              className={`px-2.5 lg:px-5 py-2 lg:py-2.5 rounded-xl text-xs lg:text-sm font-extrabold transition-all flex items-center gap-1.5 lg:gap-2 select-none whitespace-nowrap cursor-pointer ${
                currentPage === 'admin' 
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40 ring-1 ring-purple-300/30' 
                  : isDark
                    ? 'text-purple-300 hover:text-white hover:bg-purple-500/15'
                    : 'text-purple-700 hover:text-purple-900 hover:bg-purple-100/70'
              }`}
              onClick={() => handleNav('admin')}
              id="nav-link-admin"
            >
              <Shield className="w-4 h-4 lg:w-4.5 lg:h-4.5 text-purple-400 shrink-0" />
              <span>Admin</span>
            </button>
          )}
        </div>

        {/* Right Controls: AI Teacher, Theme Toggle & User Avatar Dropdown or Guest Auth */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {/* AI Teacher Header Action Button */}
          {onOpenAiTeacher && (
            <button
              type="button"
              onClick={onOpenAiTeacher}
              className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 h-9 sm:h-11 rounded-xl sm:rounded-2xl border transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-[#6c5ce7] cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 ${
                isDark 
                  ? 'bg-[#181c2e] hover:bg-[#20253e] border-[#2b304c] text-purple-300' 
                  : 'bg-purple-50/80 hover:bg-purple-100 border-purple-200/80 text-[#6c5ce7]'
              }`}
              title="Learn with Pragati AI Teacher"
              id="navbar-ai-teacher-btn"
            >
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-[#6c5ce7] dark:text-purple-300 group-hover:scale-110 transition-transform" />
              <span className="text-xs sm:text-sm font-extrabold tracking-tight hidden lg:inline">AI Teacher</span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </button>
          )}

          {/* Dark / Light Mode Toggle Button (Kept next to profile per user request) */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className={`relative flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border shadow-inner transition-all group focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer ${
                isDark 
                  ? 'bg-[#0e101a] hover:bg-white/10 border-white/10 text-white' 
                  : 'bg-slate-100 hover:bg-slate-200/80 border-slate-200 text-slate-700'
              }`}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme mode"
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
              className="flex items-center gap-1.5 sm:gap-2.5 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#3b82f6] hover:from-[#1e40af] hover:to-[#2563eb] text-white border border-white/20 rounded-full pl-1.5 pr-2 sm:pl-2 sm:pr-4 py-1.5 sm:py-2 transition-all shadow-lg shadow-blue-600/30 group focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer h-9 sm:h-11"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              id="navbar-user-avatar-btn"
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
            >
              {/* Avatar Icon */}
              {currentUser.avatar_url ? (
                <img 
                  src={currentUser.avatar_url} 
                  alt={currentUser.full_name} 
                  className="w-6 h-6 sm:w-9 sm:h-9 rounded-full object-cover ring-2 ring-white/60 shadow-inner group-hover:scale-105 transition-transform shrink-0" 
                />
              ) : (
                <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-full bg-white/20 text-white flex items-center justify-center font-black text-[11px] sm:text-sm shadow-inner ring-2 ring-white/50 group-hover:scale-105 transition-transform shrink-0">
                  {getInitials(currentUser.full_name)}
                </div>
              )}
              
              {/* Name */}
              <span className="hidden min-[400px]:inline text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase leading-none select-none truncate max-w-[80px] sm:max-w-[140px]">
                {getMainName(currentUser.full_name)}
              </span>

              <ChevronDown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/90 group-hover:text-white transition-transform duration-200 shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Clean Modern White Dropdown Menu (Matches Reference) */}
            {dropdownOpen && (
              <div 
                className="absolute right-0 mt-3 w-[calc(100vw-24px)] max-w-[320px] sm:w-[320px] max-h-[calc(100dvh-80px)] overflow-y-auto bg-white border border-slate-100 rounded-[24px] sm:rounded-[28px] shadow-2xl shadow-slate-950/25 p-4 sm:p-6 z-50 text-slate-900 animate-in fade-in zoom-in-95 duration-150"
                id="navbar-user-dropdown"
              >
                {/* User Profile Header */}
                <div className="pb-4 border-b border-slate-100">
                  <h3 className="text-xl font-extrabold text-slate-900 tracking-tight lowercase truncate">
                    {getMainName(currentUser.full_name)}
                  </h3>
                  <p className="text-[11px] font-bold text-slate-400 lowercase tracking-wider mt-0.5 font-mono truncate">
                    {currentUser.email || 'mdsohanali636@gmail.com'}
                  </p>
                  
                  {/* Badges row: ADMIN, VERIFIED */}
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {currentUser.is_admin && (
                      <span className="px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-[11px] font-black uppercase tracking-wider shadow-2xs">
                        ADMIN
                      </span>
                    )}
                    {currentUser.profile_completed ? (
                      <span className="px-3 py-1 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-[11px] font-black uppercase tracking-wider shadow-2xs">
                        VERIFIED
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-600 text-[11px] font-bold uppercase tracking-wider">
                        SETUP REQUIRED
                      </span>
                    )}
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-3 space-y-1.5">
                  {/* My Dashboard */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    handleNav('dashboard');
                    setDropdownOpen(false);
                  }}
                  id="dropdown-dashboard"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                    My Dashboard
                  </div>
                </button>

                {/* Leaderboard */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    handleNav('leaderboard');
                    setDropdownOpen(false);
                  }}
                  id="dropdown-leaderboard"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                    Leaderboard
                  </div>
                </button>

                {/* Admin Portal (if admin) */}
                {currentUser.is_admin && (
                  <button 
                    type="button"
                    className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                    onClick={() => {
                      handleNav('admin');
                      setDropdownOpen(false);
                    }}
                    id="dropdown-admin-portal"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                      <Settings className="w-5 h-5" />
                    </div>
                    <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                      Admin Portal
                    </div>
                  </button>
                )}

                {/* My Public Profile */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    if (onSelectUserForProfile) onSelectUserForProfile(currentUser.id);
                    handleNav('profile');
                    setDropdownOpen(false);
                  }}
                  id="dropdown-my-profile"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                    My Public Profile
                  </div>
                </button>

                {/* Edit Profile Setup */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    handleNav('profile-setup');
                    setDropdownOpen(false);
                  }}
                  id="dropdown-edit-profile"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                    Edit Profile Setup
                  </div>
                </button>

                {/* Change Password */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    setDropdownOpen(false);
                    if (onOpenChangePassword) onOpenChangePassword();
                  }}
                  id="dropdown-change-password"
                >
                  <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-[#6c5ce7] flex items-center justify-center group-hover:bg-indigo-100 group-hover:text-[#5b4bc4] transition-colors shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                      Change Password
                    </span>
                    <span className="text-[11px] text-[#8a8ca3] font-medium">
                      Update account security
                    </span>
                  </div>
                </button>

                {/* Send Feedback */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-purple-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    setDropdownOpen(false);
                    if (onOpenSendFeedback) onOpenSendFeedback();
                  }}
                  id="dropdown-send-feedback"
                >
                  <div className="w-11 h-11 rounded-2xl bg-purple-50 text-[#6c5ce7] flex items-center justify-center group-hover:bg-purple-100 transition-colors shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                      Send Feedback
                    </span>
                    <span className="text-[11px] text-[#8a8ca3] font-medium">
                      Share suggestions or ideas
                    </span>
                  </div>
                </button>

                {/* My Feedback History */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-slate-50 text-slate-900 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    setDropdownOpen(false);
                    if (onOpenMyFeedback) onOpenMyFeedback();
                  }}
                  id="dropdown-my-feedback"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100/90 text-slate-800 flex items-center justify-center group-hover:bg-slate-200 group-hover:text-slate-900 transition-colors shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                    My Feedback
                  </div>
                </button>
              </div>

              {/* Divider */}
              <div className="pt-2 border-t border-slate-100">
                {/* LOG OUT */}
                <button 
                  type="button"
                  className="w-full flex items-center gap-3.5 p-2 rounded-2xl hover:bg-red-50/60 transition-all text-left group cursor-pointer"
                  onClick={() => {
                    setDropdownOpen(false);
                    onSignOut();
                  }}
                  id="dropdown-signout"
                >
                  <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center group-hover:bg-red-100 group-hover:text-red-600 transition-colors shrink-0">
                    <LogOut className="w-5 h-5" />
                  </div>
                  <div className="font-black text-red-600 text-sm sm:text-base tracking-wider uppercase">
                    LOG OUT
                  </div>
                </button>
              </div>
            </div>
          )}
          </div>
          ) : (
            /* Guest Auth Buttons: Log In & Sign Up */
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" id="navbar-guest-controls">
              <button
                type="button"
                onClick={() => onNavigateAuth ? onNavigateAuth('login') : (onNavigate && onNavigate('login'))}
                className={`px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  isDark 
                    ? 'text-white hover:bg-white/10 border border-white/10' 
                    : 'text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
                id="navbar-guest-login-btn"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onNavigateAuth ? onNavigateAuth('signup') : (onNavigate && onNavigate('signup'))}
                className="px-2.5 sm:px-5 py-1.5 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-black text-white bg-gradient-to-r from-[#6c5ce7] to-[#8075ff] hover:from-[#5b4bc4] hover:to-[#6c5ce7] shadow-md shadow-[#6c5ce7]/30 transition-all cursor-pointer whitespace-nowrap"
                id="navbar-guest-signup-btn"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Responsive Secondary Nav Bar (Spacious, beautifully proportioned segmented tab pills) */}
      <div 
        className={`md:hidden border-t px-2.5 sm:px-6 py-2 transition-colors ${
          isDark 
            ? 'border-white/10 bg-[#121422]/95' 
            : 'border-slate-200/80 bg-slate-50/95'
        }`} 
        id="mobile-navbar-links"
      >
        <div 
          className={`p-1 sm:p-1.5 rounded-2xl border flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto no-scrollbar shadow-inner transition-colors ${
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
                className={`flex-1 min-w-fit min-h-[40px] sm:min-h-[46px] px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1 sm:gap-2 select-none whitespace-nowrap cursor-pointer ${
                  isActive 
                    ? 'bg-[#6c5ce7] text-white shadow-md shadow-[#6c5ce7]/40 ring-1 ring-white/20 font-black' 
                    : isDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/80'
                }`}
                onClick={() => handleNav(item.id)}
                id={`mobile-nav-${item.id}`}
              >
                <Icon className={`w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0 ${isActive ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`} />
                <span className="tracking-tight">{item.label}</span>
              </button>
            );
          })}

          {currentUser?.is_admin && (
            <button 
              type="button"
              className={`flex-1 min-w-fit min-h-[40px] sm:min-h-[46px] px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1 sm:gap-2 select-none whitespace-nowrap cursor-pointer ${
                currentPage === 'admin' 
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40 ring-1 ring-purple-300/30 font-black' 
                  : isDark
                    ? 'text-purple-300 hover:text-white hover:bg-purple-500/15'
                    : 'text-purple-700 hover:text-purple-900 hover:bg-purple-100/80'
              }`}
              onClick={() => handleNav('admin')}
              id="mobile-nav-admin"
            >
              <Shield className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0 text-purple-400" />
              <span className="tracking-tight">Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

