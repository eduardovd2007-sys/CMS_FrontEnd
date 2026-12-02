import { useCallback, useEffect, useState } from 'react';
import type {
  AddManagedSiteInput,
  AppModuleId,
  ManagedCmsSite,
  ThemeMode,
  ToastMessage,
} from '@core/model/app.model';
import { coreStorageService } from '@core/service/core-storage.service';
import { cmsApiService } from '@core/service/cms-api.service';
import { blogApiService } from '@core/service/blog-api.service';
import { sitesRegistryService } from '@core/service/sites-registry.service';

export function useCoreViewModel() {
  const [activeModule, setActiveModule] = useState<AppModuleId>(() =>
    coreStorageService.resolveInitialModule(),
  );
  const [theme, setTheme] = useState<ThemeMode>(() => coreStorageService.loadTheme());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(false);

  const [sites, setSites] = useState<ManagedCmsSite[]>(() => sitesRegistryService.loadSites());
  const [activeSiteId, setActiveSiteId] = useState<string>(() =>
    sitesRegistryService.loadActiveSiteId(),
  );

  const activeSite: ManagedCmsSite =
    sites.find((s) => s.id === activeSiteId) || sites[0];

  const [token, setToken] = useState<string>(
    () => coreStorageService.loadToken() || activeSite?.token || '',
  );
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [isAddSiteModalOpen, setIsAddSiteModalOpen] = useState<boolean>(false);

  useEffect(() => {
    coreStorageService.applyTheme(theme);
    coreStorageService.saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    coreStorageService.syncHash(activeModule);
  }, [activeModule]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveModule(coreStorageService.resolveInitialModule());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshHealth = useCallback(
    async (siteOverride?: ManagedCmsSite) => {
      const target = siteOverride || activeSite;
      if (!target) return false;
      const online =
        target.driver === 'blog'
          ? await blogApiService.checkHealth(target.apiBaseUrl)
          : await cmsApiService.checkHealth({ restBase: target.apiBaseUrl });
      setBackendOnline(online);
      return online;
    },
    [activeSite],
  );

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleNavCollapsed = useCallback(() => {
    setNavCollapsed((prev) => !prev);
  }, []);

  const navigateTo = useCallback((moduleId: AppModuleId) => {
    setActiveModule(moduleId);
  }, []);

  const notify = useCallback((text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2600);
  }, []);

  const selectSite = useCallback(
    (siteId: string) => {
      const next = sites.find((s) => s.id === siteId);
      if (!next) return;
      setActiveSiteId(next.id);
      sitesRegistryService.saveActiveSiteId(next.id);
      setToken(next.token || '');
      if (next.token) {
        coreStorageService.saveToken(next.token);
      }
      setAuthError('');
      void refreshHealth(next);
      notify(`Sitio activo: ${next.name}`);
    },
    [sites, notify, refreshHealth],
  );

  const addManagedSite = useCallback(
    (input: AddManagedSiteInput) => {
      if (!input.name.trim() || !input.apiBaseUrl.trim()) {
        notify('Nombre y URL del API son obligatorios');
        return;
      }
      const nextList = sitesRegistryService.addSite(sites, input);
      setSites(nextList);
      const created = nextList[nextList.length - 1];
      setActiveSiteId(created.id);
      sitesRegistryService.saveActiveSiteId(created.id);
      setToken(created.token || '');
      if (created.token) {
        coreStorageService.saveToken(created.token);
      }
      setIsAddSiteModalOpen(false);
      void refreshHealth(created);
      notify(`Sitio "${created.name}" agregado y seleccionado`);
    },
    [sites, notify, refreshHealth],
  );

  const removeManagedSite = useCallback(
    (siteId: string) => {
      const target = sites.find((s) => s.id === siteId);
      if (!target || target.isBuiltin) return;
      const nextList = sitesRegistryService.removeSite(sites, siteId);
      setSites(nextList);
      if (activeSiteId === siteId && nextList[0]) {
        setActiveSiteId(nextList[0].id);
        sitesRegistryService.saveActiveSiteId(nextList[0].id);
        setToken(nextList[0].token);
      }
      notify(`Sitio "${target.name}" eliminado del registro`);
    },
    [sites, activeSiteId, notify],
  );

  const login = useCallback(
    async (candidateToken: string) => {
      setAuthLoading(true);
      setAuthError('');
      try {
        const res =
          activeSite.driver === 'blog'
            ? await blogApiService.validateKey(activeSite.apiBaseUrl, candidateToken)
            : await cmsApiService.validateToken(candidateToken, {
                restBase: activeSite.apiBaseUrl,
              });

        if (res.ok) {
          const clean = candidateToken.trim();
          coreStorageService.saveToken(clean);
          const updatedSites = sitesRegistryService.updateSiteToken(sites, activeSite.id, clean);
          setSites(updatedSites);
          setToken(clean);
          setBackendOnline(!res.offlineFallback);
          notify(res.message);
          return true;
        }
        setAuthError(res.message);
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [activeSite, sites, notify],
  );

  const logout = useCallback(
    (reason?: string) => {
      coreStorageService.saveToken('');
      setToken('');
      setAuthError(reason || '');
      if (!reason) {
        notify('Sesión administrativa cerrada');
      }
    },
    [notify],
  );

  return {
    activeModule,
    theme,
    toasts,
    navCollapsed,
    sites,
    activeSite,
    activeSiteId,
    selectSite,
    addManagedSite,
    removeManagedSite,
    isAddSiteModalOpen,
    setIsAddSiteModalOpen,
    token: token || activeSite?.token || '',
    isAuthenticated: Boolean(token),
    backendOnline,
    authError,
    authLoading,
    toggleTheme,
    toggleNavCollapsed,
    navigateTo,
    notify,
    login,
    logout,
    refreshHealth,
  };
}
