"use client";

import React, { useEffect, useState } from "react";
import { MsalProvider } from "@azure/msal-react";
import { msalInstance } from "../../lib/msal";
import { useUserStore } from "../../store/useUserStore";
import { useSidebarStore } from "../../store/useSidebarStore";

// Ensure initialize + handleRedirectPromise runs once even under React StrictMode
let msalInitPromise = null;

function initMsal() {
  if (!msalInitPromise) {
    msalInitPromise = msalInstance
      .initialize()
      .then(() => msalInstance.handleRedirectPromise())
      .then(async (response) => {
        // Back from the Microsoft login page
        if (response?.account) {
          msalInstance.setActiveAccount(response.account);
          const result = await useUserStore.getState().ssoLogin(response.accessToken);
          if (result.success) {
            useSidebarStore.getState().closeLoginModal?.();
          } else {
            useUserStore.getState().setAuthError(result.error || "Sign-in failed. Please try again.");
          }
        } else {
          // Drop incomplete persisted sessions so AuthGuard shows the login page
          const state = useUserStore.getState();
          if (state.isAuthenticated && (!state.user || !state.msalToken)) {
            state.logout();
          }
        }
      })
      .catch((err) => {
        console.error("MSAL Redirect Error:", err);
        if (err?.errorCode !== "user_cancelled") {
          useUserStore.getState().setAuthError("Microsoft sign-in failed. Please try again.");
        }
      });
  }
  return msalInitPromise;
}

export default function MsalProviderWrapper({ children }) {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    let active = true;
    initMsal().finally(() => {
      if (active) setIsInitialized(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Don't render the app until MSAL is initialized and any SSO redirect is processed
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-[#FA8B24] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <MsalProvider instance={msalInstance}>{children}</MsalProvider>;
}
