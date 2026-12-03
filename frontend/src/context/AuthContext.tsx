'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuthenticatedUserSummary,
  MeResponse,
  Permission,
  StaffProfile,
} from '@citystar/shared';
import { supabase } from '@/lib/supabase';
import { ApiClientError, fetchMe } from '@/lib/api';

interface AuthContextValue {
  user: AuthenticatedUserSummary | null;
  staffProfile: StaffProfile | null;
  permissions: Permission[];
  defaultDashboard: string;
  loading: boolean;
  authError: string | null;
  refreshMe: (explicitToken?: string) => Promise<MeResponse | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUserSummary | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [defaultDashboard, setDefaultDashboard] = useState<string>('/');
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const resetState = useCallback(() => {
    setUser(null);
    setStaffProfile(null);
    setPermissions([]);
    setDefaultDashboard('/');
  }, []);

  const refreshMe = useCallback(
    async (explicitToken?: string): Promise<MeResponse | null> => {
      setAuthError(null);
      try {
        const token =
          explicitToken ?? (await supabase.auth.getSession()).data.session?.access_token;

        if (!token) {
          resetState();
          return null;
        }

        const me = await fetchMe(token);
        setUser(me.user);
        setStaffProfile(me.staffProfile);
        setPermissions(me.permissions);
        setDefaultDashboard(me.defaultDashboard);
        return me;
      } catch (err) {
        resetState();
        if (err instanceof ApiClientError && err.code === 'STAFF_DEACTIVATED') {
          setAuthError(err.message);
          await supabase.auth.signOut();
        }
        return null;
      }
    },
    [resetState]
  );

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      (window.location.hash.includes('type=invite') ||
        window.location.hash.includes('type=recovery')) &&
      !window.location.pathname.startsWith('/accept-invite')
    ) {
      window.location.replace(`/accept-invite${window.location.hash}`);
      return;
    }

    let active = true;

    const bootstrap = async () => {
      setLoading(true);
      await refreshMe();
      if (active) setLoading(false);
    };

    bootstrap();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        resetState();
        setLoading(false);
        return;
      }
      refreshMe(session.access_token).finally(() => {
        if (active) setLoading(false);
      });
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [refreshMe, resetState]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    resetState();
  }, [resetState]);

  return (
    <AuthContext.Provider
      value={{
        user,
        staffProfile,
        permissions,
        defaultDashboard,
        loading,
        authError,
        refreshMe,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
