'use client';

import React, { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../../lib/msalConfig';
import { useUserStore, POST_LOGIN_REDIRECT_KEY } from '../../store/useUserStore';

function isSafeRedirectPath(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/login');
}

export default function LoginPage() {
  const { instance } = useMsal();
  const authError = useUserStore((state) => state.authError);
  const clearAuthError = useUserStore((state) => state.clearAuthError);
  const [localError, setLocalError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const error = localError || authError;

  const handleSSOLogin = async () => {
    try {
      setIsLoading(true);
      setLocalError('');
      clearAuthError();

      // Preserve any ?redirect=... target across the Microsoft Entra ID redirect back to "/"
      if (typeof window !== 'undefined') {
        const redirectParam = new URLSearchParams(window.location.search).get('redirect');
        if (isSafeRedirectPath(redirectParam)) {
          try {
            window.sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, redirectParam);
          } catch {}
        }
      }

      // Navigates the current tab to Microsoft's login page.
      // MsalProviderWrapper captures the token when Entra ID redirects back to "/".
      await instance.loginRedirect(loginRequest);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
      if (e?.name !== 'BrowserAuthError') {
        setLocalError('Failed to sign in with Microsoft. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-50/70 via-white to-slate-50 px-4 py-10">
      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100 overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FA8B24] via-[#f79549] to-[#ff7f50]" />

        <div className="w-full flex flex-col items-center px-8 sm:px-10 py-10">
          {/* Brand Logo */}
          <div className="mb-5 h-10 flex items-center justify-center">
            <img
              src="/mainLogo.svg"
              alt="Betopia Daily"
              className="h-full w-auto object-contain"
            />
          </div>

          {/* Employee-only Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-100 text-[#E87A13] text-xs font-semibold mb-6">
            <Lock size={12} />
            Betopia Group Employees Only
          </div>

          {/* Divider */}
          <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-orange-300 to-transparent mb-6" />

          {/* Heading */}
          <h1 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight text-center">
            Welcome to Betopia Daily
          </h1>
          <p className="text-sm text-gray-500 text-center mb-8 leading-relaxed max-w-xs">
            Sign in with your organizational Microsoft account to access the store and place orders.
          </p>

          {error && (
            <div className="w-full mb-5 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          )}

          {/* SSO Button */}
          <button
            type="button"
            onClick={handleSSOLogin}
            disabled={isLoading}
            className="w-full bg-[#FA8B24] hover:bg-[#E87A13] text-white font-semibold text-base py-3.5 px-6 rounded-xl shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <span className="animate-pulse">Redirecting to Microsoft…</span>
            ) : (
              <>
                <svg viewBox="0 0 88 88" className="w-5 h-5 fill-current shrink-0" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 12.402l35.687-4.86v34.22H0V12.402zm35.687 33.155v34.406L0 75.14V45.557h35.687zM39.638 6.425L88 0v41.76H39.638V6.425zm0 39.132H88V88L39.638 81.65V45.557z" />
                </svg>
                Sign in with Betopia SSO
              </>
            )}
          </button>

          {/* Security Footer */}
          <div className="mt-8 flex items-center gap-2 text-gray-400">
            <ShieldCheck size={14} />
            <span className="text-xs font-medium">Secured by Microsoft Entra ID</span>
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs text-gray-400 text-center">
        © {new Date().getFullYear()} Betopia Daily · Internal Shop for Betopia Group Employees
      </p>
    </div>
  );
}
