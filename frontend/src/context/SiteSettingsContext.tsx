'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SITE_SETTINGS, SiteSettingsConfig, normalizeSiteSettings } from '@citystar/shared';
import { fetchSiteSettings } from '@/lib/api';

interface SiteSettingsContextValue {
  settings: SiteSettingsConfig;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  setSettingsState: (next: SiteSettingsConfig) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: DEFAULT_SITE_SETTINGS,
  loading: false,
  refreshSettings: async () => {},
  setSettingsState: () => {},
});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettingsConfig>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const live = normalizeSiteSettings(await fetchSiteSettings());
      setSettings(live);
      if (typeof document !== 'undefined' && live.websiteName) {
        document.title = `${live.websiteName} — ${live.tagline}`;
      }
    } catch {
      // Keep clean default settings if API is momentarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const setSettingsState = useCallback((next: SiteSettingsConfig) => {
    const normalized = normalizeSiteSettings(next);
    setSettings(normalized);
    if (typeof document !== 'undefined' && normalized.websiteName) {
      document.title = `${normalized.websiteName} — ${normalized.tagline}`;
    }
  }, []);

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings,
        setSettingsState,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  return useContext(SiteSettingsContext);
}
