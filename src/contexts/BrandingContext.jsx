import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import settingsService from '@/services/settings.service';
import { getMediaUrl } from '@/config/api';

const DEFAULT_LOGO = '/favicon-96x96.png';
const DEFAULT_FAVICON = '/favicon-96x96.png';

const BrandingContext = createContext({
  logoUrl: DEFAULT_LOGO,
  faviconUrl: DEFAULT_FAVICON,
  rawLogo: '',
  rawFavicon: '',
  loading: true,
  refreshBranding: async () => {},
});

function applyFavicon(href) {
  if (typeof document === 'undefined' || !href) return;

  const selectors = ['link[rel="icon"]', 'link[rel="shortcut icon"]', 'link[rel="apple-touch-icon"]'];
  selectors.forEach((selector) => {
    const link = document.querySelector(selector);
    if (link) {
      link.setAttribute('href', href);
    }
  });
}

export function BrandingProvider({ children }) {
  const [rawLogo, setRawLogo] = useState('');
  const [rawFavicon, setRawFavicon] = useState('');
  const [loading, setLoading] = useState(true);

  const refreshBranding = useCallback(async () => {
    try {
      setLoading(true);
      const response = await settingsService.getBranding();
      const data = response.data || {};
      setRawLogo(data.SITE_LOGO || '');
      setRawFavicon(data.SITE_FAVICON || '');
    } catch {
      // Keep defaults if branding endpoint is unavailable
      setRawLogo('');
      setRawFavicon('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

  const logoUrl = useMemo(() => getMediaUrl(rawLogo, DEFAULT_LOGO), [rawLogo]);
  const faviconUrl = useMemo(
    () => getMediaUrl(rawFavicon, DEFAULT_FAVICON),
    [rawFavicon],
  );

  useEffect(() => {
    applyFavicon(faviconUrl);
  }, [faviconUrl]);

  const value = useMemo(
    () => ({
      logoUrl,
      faviconUrl,
      rawLogo,
      rawFavicon,
      loading,
      refreshBranding,
    }),
    [logoUrl, faviconUrl, rawLogo, rawFavicon, loading, refreshBranding],
  );

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  return useContext(BrandingContext);
}

export default BrandingContext;
