import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { signInWithGoogle, ensureUserProfile } from '../firebase';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (userProfile: UserProfile) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  showToast
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const user = await signInWithGoogle();
      const profile = await ensureUserProfile(user);
      showToast(`স্বাগতম, ${profile.name}`);
      onAuthSuccess(profile);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setErrorMsg('লগইন উইন্ডো বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else if (msg.includes('popup-blocked')) {
        setErrorMsg('ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
      } else {
        setErrorMsg('Google দিয়ে লগইন করা যায়নি। একটু পরে আবার চেষ্টা করুন।');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#141C18]/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl border border-[#E2E6E1] overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 pb-4 flex items-start justify-between border-b border-[#E2E6E1]">
          <div>
            <p className="text-xs font-medium text-[#0F5C3F] mb-1">সামসুল'স গ্রোসরি অ্যাকাউন্ট</p>
            <h3 className="font-display text-2xl text-[#141C18]">সহজেই লগইন করুন</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#6C7771] hover:text-[#141C18] hover:bg-[#F1F3EF] transition-colors"
            aria-label="বন্ধ করুন"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-[#4B5751] leading-relaxed">
            আপনার Google অ্যাকাউন্ট দিয়ে এক ক্লিকেই লগইন করে ডেলিভারি ঠিকানা সংরক্ষণ করুন এবং অর্ডারের সর্বশেষ অবস্থা ট্র্যাক করুন।
          </p>

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm flex items-start gap-2.5">
              <AlertCircle size={18} className="shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full h-12 bg-[#141C18] hover:bg-[#0F5C3F] text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-3 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.94 0 3.68.67 5.05 1.98l3.78-3.78C18.54 1.07 15.56 0 12 0 7.31 0 3.26 2.69 1.28 6.61l4.41 3.42C6.73 7.03 9.15 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.69 14.03a7.21 7.21 0 010-4.06L1.28 6.55a11.99 11.99 0 000 10.9l4.41-3.42z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.73-2.9c-1.08.72-2.45 1.16-4.2 1.16-2.85 0-5.27-1.99-6.31-4.68l-4.41 3.42C3.26 21.31 7.31 24 12 24z"
                />
              </svg>
            )}
            <span>{loading ? 'যাচাই করা হচ্ছে...' : 'Google দিয়ে এগিয়ে যান'}</span>
          </button>

          <div className="pt-4 border-t border-[#E2E6E1] flex items-center gap-2 text-xs text-[#6C7771]">
            <ShieldCheck size={16} className="text-[#0F5C3F] shrink-0" />
            <span>আপনার ব্যক্তিগত তথ্য ও ঠিকানা নিরাপদে সংরক্ষিত থাকে।</span>
          </div>
        </div>
      </div>
    </div>
  );
};
