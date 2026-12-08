'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUserStore, POST_LOGIN_REDIRECT_KEY } from '../store/useUserStore';
import Navbar from '../app/components/Navbar';
import Footer from '../app/components/Footer';
import ScrollToTop from '../app/components/ScrollToTop';

function isSafeRedirectPath(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/login');
}

function readSavedRedirect() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    return isSafeRedirectPath(saved) ? saved : null;
  } catch {
    return null;
  }
}

function consumeSavedRedirect() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    window.sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    return isSafeRedirectPath(saved) ? saved : null;
  } catch {
    return null;
  }
}

function FullScreenSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-8 h-8 border-4 border-[#FA8B24] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function AuthGuard({ children }) {
  const { isAuthenticated, user, msalToken, justLoggedOut, clearJustLoggedOut } = useUserStore();
  const router = useRouter();
  const pathname = usePathname();
  const isPublicPage = pathname === '/';
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useUserStore.persist?.onFinishHydration?.(onStoreChange) ?? (() => {}),
    () => useUserStore.persist?.hasHydrated?.() ?? true,
    () => false
  );

  const isLoggedIn = Boolean(isAuthenticated && user && msalToken);
  const isLoginPage = pathname === '/login';
  const pendingDeepLink = hydrated && isLoggedIn && pathname === '/' ? readSavedRedirect() : null;

  useEffect(() => {
    if (!hydrated) return;

    if (!isLoggedIn && !isLoginPage && !isPublicPage) {
      if (justLoggedOut) {
        clearJustLoggedOut();
      } else if (typeof window !== 'undefined' && pathname && pathname !== '/') {
        const fullPath = `${pathname}${window.location.search || ''}`;
        if (isSafeRedirectPath(fullPath)) {
          try {
            window.sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, fullPath);
          } catch {}
        }
      }
      router.replace('/login');
      return;
    }

    if (isLoggedIn && isLoginPage) {
      const target = consumeSavedRedirect();
      if (target) {
        router.replace(target);
      } else {
        const queryRedirect =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('redirect')
            : null;
        router.replace(isSafeRedirectPath(queryRedirect) ? queryRedirect : '/');
      }
      return;
    }

    // After Microsoft SSO redirects back to "/", restore any deep link the user originally visited
    if (isLoggedIn && pathname === '/' && pendingDeepLink) {
      const target = consumeSavedRedirect();
      if (target && target !== '/') {
        router.replace(target);
      }
    }
  }, [hydrated, isLoggedIn, isLoginPage, isPublicPage, pathname, router, justLoggedOut, clearJustLoggedOut, pendingDeepLink]);

  if (!hydrated && !isPublicPage) {
    return <FullScreenSpinner />;
  }

  if (!isLoggedIn) {
    // Keep the login page standalone and allow the public landing page without a session.
    if (isLoginPage) {
      return children;
    }
    if (!isPublicPage) {
      return <FullScreenSpinner />;
    }
  }

  if (isLoginPage || pendingDeepLink) {
    return <FullScreenSpinner />;
  }

  return (
    <>
      <Navbar />
      <main
        className={isPublicPage
          ? 'flex-1 w-full'
          : 'flex-1 w-full container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-10'}
      >
        {children}
      </main>
      {!isPublicPage && <Footer />}
      <ScrollToTop />
    </>
  );
}
