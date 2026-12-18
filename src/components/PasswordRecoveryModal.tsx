import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, Lock, X, RefreshCcw, Link2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface PasswordRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveNewPassword: (e: React.FormEvent) => Promise<void>;
  newPassword: string;
  setNewPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  isLoading: boolean;
  onPasteRecoveryLink: (url: string) => Promise<void>;
}

export const PasswordRecoveryModal: React.FC<PasswordRecoveryModalProps> = ({
  isOpen,
  onClose,
  onSaveNewPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  isLoading,
  onPasteRecoveryLink
}) => {
  const { t, td } = useLanguage();
  const [showPass, setShowPass] = useState(false);
  const [pastedUrl, setPastedUrl] = useState('');
  const [isVerifyingLink, setIsVerifyingLink] = useState(false);
  const [pasteError, setPasteError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleVerifyPasted = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedUrl.trim()) return;
    setIsVerifyingLink(true);
    setPasteError(null);
    try {
      await onPasteRecoveryLink(pastedUrl.trim());
      setPastedUrl('');
    } catch (err: any) {
      setPasteError(err.message || t('Could not verify link', 'লিঙ্কটি যাচাই করা যায়নি'));
    } finally {
      setIsVerifyingLink(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/80 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white dark:bg-[#0d0e17] border border-slate-200 dark:border-cyan-500/30 rounded-2xl p-5 sm:p-7 shadow-2xl dark:shadow-cyan-500/10 text-slate-900 dark:text-[#e8ecff]">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          title={t('Close', 'বন্ধ করুন')}
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 mx-auto mb-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-xs">
            <KeyRound size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t('Set New Password', 'নতুন পাসওয়ার্ড সেট করুন')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('Choose a secure new password for your account.', 'আপনার অ্যাকাউন্টের জন্য একটি নিরাপদ নতুন পাসওয়ার্ড দিন।')}
          </p>
        </div>

        {/* Main Password Form */}
        <form onSubmit={onSaveNewPassword} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              {t('New Password', 'নতুন পাসওয়ার্ড')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <Lock size={15} />
              </div>
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder={t('At least 6 characters', 'কমপক্ষে ৬ অক্ষরের')}
                className="w-full pl-9 pr-9 py-2.5 bg-slate-50 dark:bg-[#131524] border border-slate-300 dark:border-slate-700/80 focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500 rounded-xl text-slate-900 dark:text-white text-xs sm:text-sm outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                tabIndex={-1}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              {t('Confirm New Password', 'নতুন পাসওয়ার্ড নিশ্চিত করুন')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <Lock size={15} />
              </div>
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder={t('Re-type new password', 'নতুন পাসওয়ার্ড আবার লিখুন')}
                className="w-full pl-9 pr-9 py-2.5 bg-slate-50 dark:bg-[#131524] border border-slate-300 dark:border-slate-700/80 focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500 rounded-xl text-slate-900 dark:text-white text-xs sm:text-sm outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <RefreshCcw className="animate-spin" size={15} /> {t('Saving Password...', 'পাসওয়ার্ড সংরক্ষণ হচ্ছে...')}
              </>
            ) : (
              t('Save New Password & Log In', 'নতুন পাসওয়ার্ড সংরক্ষণ ও লগ ইন')
            )}
          </button>
        </form>

        {/* Fallback Section: If email opened localhost or did not link automatically */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
            <Link2 size={13} className="text-cyan-600 dark:text-cyan-400" /> {t('Did the Gmail link redirect to localhost?', 'ইমেইলের লিঙ্ক কি localhost-এ রিডাইরেক্ট হয়েছে?')}
          </p>
          <form onSubmit={handleVerifyPasted} className="flex flex-col min-[380px]:flex-row gap-2">
            <input
              type="text"
              value={pastedUrl}
              onChange={e => setPastedUrl(e.target.value)}
              placeholder={t('Paste link from email URL bar here...', 'ইমেইলের URL লিঙ্ক এখানে পেস্ট করুন...')}
              className="flex-1 min-w-0 px-3 py-2 sm:py-1.5 bg-slate-50 dark:bg-[#131524] border border-slate-300 dark:border-slate-700/60 rounded-xl text-xs text-slate-900 dark:text-slate-200 outline-none focus:border-cyan-500 dark:focus:border-cyan-400 placeholder:text-slate-400 dark:placeholder:text-slate-600"
            />
            <button
              type="submit"
              disabled={isVerifyingLink || !pastedUrl.trim()}
              className="px-3 py-2 sm:py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-300 text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-50 border border-slate-200 dark:border-transparent"
            >
              {isVerifyingLink ? t('Verifying...', 'যাচাই হচ্ছে...') : t('Activate', 'সক্রিয় করুন')}
            </button>
          </form>
          {pasteError && (
            <p className="text-[10px] text-rose-500 dark:text-rose-400 mt-1 flex items-center gap-1">
              <AlertCircle size={10} /> {td(pasteError)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
