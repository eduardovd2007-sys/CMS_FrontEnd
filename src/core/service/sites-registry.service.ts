import type { AddManagedSiteInput, ManagedCmsSite } from '@core/model/app.model';

const SITES_STORAGE_KEY = 'dv_cms_managed_sites_v1';
const ACTIVE_SITE_STORAGE_KEY = 'dv_cms_active_site_id_v1';

export function isLocalHostRuntime(): boolean {
  if (typeof window === 'undefined') return true;
  return window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
}

export type BuiltinSiteKey = 'landing' | 'blog' | 'promo';

export function resolveBuiltinSiteKey(site: Pick<ManagedCmsSite, 'id' | 'driver'>): BuiltinSiteKey {
  if (site.id === 'site_blog') return 'blog';
  if (site.id === 'site_promo') return 'promo';
  return site.driver === 'blog' ? 'blog' : 'landing';
}

export function resolveDefaultApiBaseUrl(siteKey: BuiltinSiteKey): string {
  if (isLocalHostRuntime()) {
    if (siteKey === 'blog') return 'http://127.0.0.1:8002';
    if (siteKey === 'promo') return 'http://127.0.0.1:8004';
    return 'http://127.0.0.1:8000';
  }
  const prefix = siteKey === 'blog' ? 'blog-api' : siteKey === 'promo' ? 'promo-api' : 'landing-api';
  return `${window.location.origin}/${prefix}`;
}

export function resolveDefaultPublicUrl(siteKey: BuiltinSiteKey): string {
  const folder = siteKey === 'blog' ? 'blog' : siteKey === 'promo' ? 'cms-promo' : 'landing';
  const prodFolder = siteKey === 'blog' ? 'blog' : siteKey === 'promo' ? 'promo' : 'landing';
  if (typeof window === 'undefined') {
    return `../../${folder}/index.html`;
  }
  if (!isLocalHostRuntime()) {
    return `${window.location.origin}/${prodFolder}/index.html`;
  }
  if (window.location.port === '5173' || window.location.port === '4173') {
    return `http://127.0.0.1:3000/${folder}/index.html`;
  }
  return `../../${folder}/index.html`;
}

export function getDefaultManagedSites(): ManagedCmsSite[] {
  return [
    {
      id: 'site_landing',
      name: 'Mi Landing (Portafolio)',
      domain: 'danielvazquez.dev',
      publicUrl: resolveDefaultPublicUrl('landing'),
      apiBaseUrl: resolveDefaultApiBaseUrl('landing'),
      driver: 'landing',
      token: '',
      color: '#0038ff',
      isBuiltin: true,
    },
    {
      id: 'site_blog',
      name: 'Mi Blog (eduardo.dev)',
      domain: 'eduardo.dev',
      publicUrl: resolveDefaultPublicUrl('blog'),
      apiBaseUrl: resolveDefaultApiBaseUrl('blog'),
      driver: 'blog',
      token: '',
      color: '#047857',
      isBuiltin: true,
    },
    {
      id: 'site_promo',
      name: 'CMS Promo (Editorial)',
      domain: 'cms-promo.dev',
      publicUrl: resolveDefaultPublicUrl('promo'),
      apiBaseUrl: resolveDefaultApiBaseUrl('promo'),
      driver: 'landing',
      token: '',
      color: '#D94E28',
      isBuiltin: true,
    },
  ];
}

export const DEFAULT_MANAGED_SITES: ManagedCmsSite[] = getDefaultManagedSites();

export const sitesRegistryService = {
  loadSites(): ManagedCmsSite[] {
    try {
      const defaults = getDefaultManagedSites();
      const raw = window.localStorage.getItem(SITES_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as ManagedCmsSite[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return defaults;
      }
      const mapped = parsed.map((site) => {
        if (site.isBuiltin || site.id === 'site_landing' || site.id === 'site_blog' || site.id === 'site_promo') {
          const siteKey = resolveBuiltinSiteKey(site);
          return {
            ...site,
            apiBaseUrl: resolveDefaultApiBaseUrl(siteKey),
            publicUrl: resolveDefaultPublicUrl(siteKey),
          };
        }
        return site;
      });
      const promoDefault = defaults.find((d) => d.id === 'site_promo');
      if (promoDefault && !mapped.some((s) => s.id === 'site_promo')) {
        const next = [...mapped, promoDefault];
        this.saveSites(next);
        return next;
      }
      return mapped;
    } catch {
      return getDefaultManagedSites();
    }
  },

  saveSites(sites: ManagedCmsSite[]): void {
    try {
      window.localStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(sites));
    } catch {
      // Ignore quota errors
    }
  },

  loadActiveSiteId(): string {
    try {
      return window.sessionStorage.getItem(ACTIVE_SITE_STORAGE_KEY) || 'site_landing';
    } catch {
      return 'site_landing';
    }
  },

  saveActiveSiteId(siteId: string): void {
    try {
      window.sessionStorage.setItem(ACTIVE_SITE_STORAGE_KEY, siteId);
    } catch {
      // Ignore storage errors
    }
  },

  addSite(current: ManagedCmsSite[], input: AddManagedSiteInput): ManagedCmsSite[] {
    const newSite: ManagedCmsSite = {
      id: `site_${Date.now()}`,
      name: input.name.trim(),
      domain: input.domain.trim() || 'mi-web.dev',
      publicUrl: input.publicUrl.trim() || '../../index.html',
      apiBaseUrl: input.apiBaseUrl.trim().replace(/\/+$/, ''),
      driver: input.driver,
      token: input.token.trim(),
      color: input.color || '#0038ff',
      isBuiltin: false,
    };
    const next = [...current, newSite];
    this.saveSites(next);
    return next;
  },

  removeSite(current: ManagedCmsSite[], siteId: string): ManagedCmsSite[] {
    const target = current.find((s) => s.id === siteId);
    if (!target || target.isBuiltin) return current;
    const next = current.filter((s) => s.id !== siteId);
    this.saveSites(next);
    return next;
  },

  updateSiteToken(current: ManagedCmsSite[], siteId: string, token: string): ManagedCmsSite[] {
    const next = current.map((s) => (s.id === siteId ? { ...s, token: token.trim() } : s));
    this.saveSites(next);
    return next;
  },

  resolvePublicUrl(site: ManagedCmsSite): string {
    if (typeof window === 'undefined') return site.publicUrl;
    if (site.isBuiltin) {
      return resolveDefaultPublicUrl(resolveBuiltinSiteKey(site));
    }
    if (/^https?:\/\//i.test(site.publicUrl)) return site.publicUrl;
    if (!isLocalHostRuntime() && site.publicUrl.startsWith('/')) {
      return `${window.location.origin}${site.publicUrl}`;
    }
    return site.publicUrl;
  },
};
