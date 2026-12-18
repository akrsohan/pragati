import React from 'react';
import { PageType, Profile, UserProgress } from '../types';
import { Compass, LayoutDashboard, Trophy, User, Shield } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface BottomNavProps {
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
  currentUser: Profile | null;
  activeProgress: UserProgress | null;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentPage,
  onNavigate,
  currentUser,
  activeProgress
}) => {
  const { t } = useLanguage();

  // Hide on login/signup/ai-teacher pages
  if (currentPage === 'login' || currentPage === 'signup' || currentPage === 'ai-teacher') {
    return null;
  }

  const hasActiveChallenge = activeProgress && activeProgress.status === 'in_progress';

  const navItems: {
    id: PageType;
    label: string;
    icon: typeof Compass;
    badge: string | null;
    isPulse?: boolean;
    isAvatar?: boolean;
  }[] = [
    {
      id: 'discover' as PageType,
      label: t('Discover', 'খুঁজুন'),
      icon: Compass,
      badge: null
    },
    {
      id: 'dashboard' as PageType,
      label: t('Challenge', 'চ্যালেঞ্জ'),
      icon: LayoutDashboard,
      badge: hasActiveChallenge ? t('Active', 'সক্রিয়') : null,
      isPulse: Boolean(hasActiveChallenge)
    },
    {
      id: 'leaderboard' as PageType,
      label: t('Leaderboard', 'লিডারবোর্ড'),
      icon: Trophy,
      badge: null
    },
    {
      id: 'profile' as PageType,
      label: currentUser ? t('My Profile', 'প্রোফাইল') : t('Profile', 'প্রোফাইল'),
      icon: User,
      badge: null,
      isAvatar: Boolean(currentUser)
    }
  ];

  if (currentUser?.is_admin) {
    navItems.push({
      id: 'admin' as PageType,
      label: t('Admin', 'অ্যাডমিন'),
      icon: Shield,
      badge: t('Admin', 'অ্যাডমিন')
    });
  }

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-[#141726]/95 backdrop-blur-xl border-t border-[#E8E4DC] dark:border-[#23273e] shadow-2xl transition-all pb-[env(safe-area-inset-bottom,0px)]"
      id="app-bottom-navbar"
      aria-label="Bottom Navigation"
    >
      <div className="w-full max-w-md md:max-w-xl mx-auto px-1.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-around gap-0.5 sm:gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id || (item.id === 'profile' && currentPage === 'profile-setup');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 px-1 sm:px-2.5 rounded-xl transition-all select-none cursor-pointer flex-1 group ${
                isActive 
                  ? 'text-[#6C5CE7] dark:text-purple-300 bg-[#6C5CE7]/10 dark:bg-purple-950/40 shadow-xs font-black' 
                  : 'text-[#8B8A86] dark:text-slate-400 hover:text-[#22252E] dark:hover:text-white hover:bg-[#F3F1EC] dark:hover:bg-[#1e2238]'
              }`}
              id={`bottom-nav-${item.id}`}
            >
              {/* Active Highlight Top Pip */}
              {isActive && (
                <span className="absolute -top-1.5 w-6 sm:w-8 h-1 bg-gradient-to-r from-[#6C5CE7] to-[#a29bfe] rounded-full shadow-sm shadow-[#6C5CE7]/50" />
              )}

              {/* Icon / Avatar Wrapper */}
              <div className="relative flex items-center justify-center mb-0.5">
                {item.isAvatar && currentUser?.avatar_url ? (
                  <img 
                    src={currentUser.avatar_url} 
                    alt={currentUser.full_name || 'User'} 
                    className={`w-5 h-5 rounded-full object-cover ring-2 ${
                      isActive ? 'ring-[#6C5CE7]' : 'ring-[#E8E4DC] dark:ring-[#23273e]'
                    }`}
                  />
                ) : (
                  <Icon 
                    className={`w-5 h-5 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-[#6C5CE7] dark:text-purple-300' : 'text-current'
                    }`} 
                  />
                )}

                {/* Active sprint indicator dot */}
                {item.isPulse && (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-1.5 ring-white dark:ring-[#141726]" />
                )}
              </div>

              {/* Label */}
              <span className={`text-[9.5px] sm:text-[11px] tracking-tight leading-tight truncate max-w-full px-0.5 text-center ${
                isActive ? 'text-[#6C5CE7] dark:text-purple-300 font-extrabold' : 'text-[#8B8A86] dark:text-slate-400 font-semibold'
              }`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
