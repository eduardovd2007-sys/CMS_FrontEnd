import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CmsOverviewStats,
  ManagedCmsSite,
} from '@core/model/app.model';
import { blogApiService } from '@core/service/blog-api.service';
import { cmsApiService, UnauthorizedCmsError } from '@core/service/cms-api.service';
import type {
  AddSiteFormInput,
  HistogramMode,
  ManagedSite,
  PeriodKey,
  PieStyle,
} from '@dashboard/model/dashboard.model';
import {
  DASHBOARD_PERIODS,
  INITIAL_MANAGED_SITES,
  dashboardDataService,
} from '@dashboard/service/dashboard-data.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

export interface MultiSiteHealthCard {
  site: ManagedCmsSite;
  online: boolean;
  summaryText: string;
  secondaryText: string;
  totalItems: number;
}

export function useDashboardViewModel(
  onNotify: (text: string) => void,
  token: string,
  managedSites: ManagedCmsSite[],
  activeSite: ManagedCmsSite,
  onUnauthorized: (msg: string) => void,
) {
  const [sites, setSites] = useState<ManagedSite[]>(INITIAL_MANAGED_SITES);
  const [siteHealthCards, setSiteHealthCards] = useState<MultiSiteHealthCard[]>([]);
  const [cmsOverview, setCmsOverview] = useState<CmsOverviewStats | null>(null);
  const [loadingSync, setLoadingSync] = useState<boolean>(false);

  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>('1w');
  const [histMode, setHistMode] = useState<HistogramMode>('blogs');
  const [pieStyle, setPieStyle] = useState<PieStyle>('pie');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rankingLimit, setRankingLimit] = useState<number>(10);
  const [isAddSiteOpen, setIsAddSiteOpen] = useState<boolean>(false);

  const syncFromBackend = useCallback(async () => {
    setLoadingSync(true);
    try {
      const aggregatedModules: ManagedSite[] = [];
      const cards: MultiSiteHealthCard[] = [];
      let landingOverview: CmsOverviewStats | null = null;

      await Promise.all(
        managedSites.map(async (site) => {
          const siteToken = site.token || token;
          if (site.driver === 'landing') {
            try {
              const cfg = { restBase: site.apiBaseUrl };
              const [proyectos, archivo, contacto, secciones, seccionesCustom, posts] =
                await Promise.all([
                  cmsApiService.listProyectos(siteToken, cfg),
                  cmsApiService.listArchivo(siteToken, cfg),
                  cmsApiService.listContacto(siteToken, cfg),
                  cmsApiService.listSecciones(siteToken, cfg),
                  cmsApiService.listSeccionesCustom(siteToken, cfg).catch(() => []),
                  cmsApiService.listPosts(siteToken, cfg),
                ]);

              if (!landingOverview || site.id === activeSite.id) {
                landingOverview = {
                  online: true,
                  proyectosTotal: proyectos.length,
                  proyectosActivos: proyectos.filter((p) => p.activo).length,
                  archivoTotal: archivo.length,
                  archivoActivos: archivo.filter((a) => a.activo).length,
                  contactoTotal: contacto.length,
                  contactoActivos: contacto.filter((c) => c.activo).length,
                  postsTotal: posts.length,
                  postsPublicados: posts.filter((p) => p.estado === 'PUBLICADO').length,
                  seccionesTotal: secciones.length,
                  seccionesCustomTotal: seccionesCustom.length,
                };
              }

              const built = dashboardDataService.buildSitesFromCmsData(
                proyectos,
                archivo,
                contacto,
                secciones,
                posts,
                seccionesCustom,
              );
              aggregatedModules.push(...built);

              const totalItems =
                proyectos.length +
                archivo.length +
                contacto.length +
                secciones.length +
                seccionesCustom.length +
                posts.length;

              cards.push({
                site,
                online: true,
                summaryText: `${proyectos.length} proy · ${archivo.length} arch · ${seccionesCustom.length} custom`,
                secondaryText: `${posts.length} posts · ${contacto.length} enlaces`,
                totalItems,
              });
            } catch (err) {
              if (err instanceof UnauthorizedCmsError && site.id === activeSite.id) {
                onUnauthorized(err.message);
                return;
              }
              cards.push({
                site,
                online: false,
                summaryText: 'Backend Landing offline',
                secondaryText: site.apiBaseUrl,
                totalItems: 0,
              });
            }
          } else {
            try {
              const [blogPosts, blogProjects, blogSections] = await Promise.all([
                blogApiService.listPosts(site.apiBaseUrl),
                blogApiService.listProjects(site.apiBaseUrl),
                blogApiService.listLifestyleSections(site.apiBaseUrl),
              ]);
              const blogModule = dashboardDataService.buildBlogSiteSummary(
                site,
                blogPosts,
                blogProjects,
                blogSections,
              );
              aggregatedModules.push(blogModule);
              cards.push({
                site,
                online: true,
                summaryText: `${blogPosts.length} escritos · ${blogProjects.length} proyectos`,
                secondaryText: `${blogSections.length} secciones /uses`,
                totalItems: blogPosts.length + blogProjects.length + blogSections.length,
              });
            } catch {
              cards.push({
                site,
                online: false,
                summaryText: 'Backend Blog offline',
                secondaryText: site.apiBaseUrl,
                totalItems: 0,
              });
            }
          }
        }),
      );

      setSiteHealthCards(cards);
      if (landingOverview) {
        setCmsOverview(landingOverview);
      } else {
        setCmsOverview({
          online: cards.some((c) => c.online),
          proyectosTotal: 0,
          proyectosActivos: 0,
          archivoTotal: 0,
          archivoActivos: 0,
          contactoTotal: 0,
          contactoActivos: 0,
          postsTotal: 0,
          postsPublicados: 0,
          seccionesTotal: 0,
          seccionesCustomTotal: 0,
        });
      }

      if (aggregatedModules.length > 0) {
        setSites(aggregatedModules);
      }
    } finally {
      setLoadingSync(false);
    }
  }, [managedSites, activeSite.id, token, onUnauthorized]);

  useEffect(() => {
    void syncFromBackend();
  }, [syncFromBackend]);

  const periodInfo = DASHBOARD_PERIODS[selectedPeriod];

  const allSiteStats = useMemo(
    () => dashboardDataService.computeSiteStats(sites, selectedPeriod),
    [sites, selectedPeriod],
  );

  const globalSummary = useMemo(
    () => dashboardDataService.computeGlobalSummary(allSiteStats),
    [allSiteStats],
  );

  const activeSites = useMemo(
    () =>
      selectedSiteId === 'all'
        ? allSiteStats
        : allSiteStats.filter((s) => s.id === selectedSiteId),
    [allSiteStats, selectedSiteId],
  );

  const focusSite = useMemo(
    () =>
      selectedSiteId === 'all'
        ? allSiteStats[0] || null
        : activeSites[0] || allSiteStats[0] || null,
    [allSiteStats, activeSites, selectedSiteId],
  );

  const activeScopeLabel = useMemo(() => {
    const siteName =
      selectedSiteId === 'all'
        ? 'Daniel Vazquez · Toda la Landing'
        : activeSites[0]?.name || 'Toda la Landing';
    return `${siteName} · ${periodInfo.label}`;
  }, [selectedSiteId, activeSites, periodInfo.label]);

  const histogramBars = useMemo(
    () =>
      dashboardDataService.buildHistogramBars(
        allSiteStats,
        selectedSiteId,
        selectedPeriod,
        histMode,
      ),
    [allSiteStats, selectedSiteId, selectedPeriod, histMode],
  );

  const pieSlices = useMemo(
    () =>
      dashboardDataService.buildPieSlices(
        allSiteStats,
        globalSummary.totalVisits,
        selectedSiteId,
        pieStyle,
      ),
    [allSiteStats, globalSummary.totalVisits, selectedSiteId, pieStyle],
  );

  const rankingRows = useMemo(
    () =>
      dashboardDataService.buildRankingRows(
        activeSites,
        selectedPeriod,
        searchQuery,
        rankingLimit,
      ),
    [activeSites, selectedPeriod, searchQuery, rankingLimit],
  );

  const togglePickSite = useCallback((siteId: string) => {
    setSelectedSiteId((prev) => (siteId === 'all' || prev === siteId ? 'all' : siteId));
  }, []);

  const addManagedSite = useCallback(
    (input: AddSiteFormInput) => {
      if (!input.name.trim()) return;
      const newSite = dashboardDataService.createNewSite(input, sites.length);
      setSites((prev) => [...prev, newSite]);
      setSelectedSiteId(newSite.id);
      setIsAddSiteOpen(false);
      onNotify(`Módulo "${newSite.name}" agregado al dashboard`);
    },
    [sites.length, onNotify],
  );

  const exportCsv = useCallback(() => {
    const csv = dashboardDataService.buildCsvReport(activeSites, selectedPeriod);
    sharedUtilsService.downloadFile(
      csv,
      `danielvazquez-landing-${selectedSiteId}-${selectedPeriod}.csv`,
      'text/csv;charset=utf-8',
    );
    onNotify('Reporte CSV de tu Landing exportado');
  }, [activeSites, selectedPeriod, selectedSiteId, onNotify]);

  return {
    sites,
    siteHealthCards,
    cmsOverview,
    loadingSync,
    syncFromBackend,
    selectedSiteId,
    setSelectedSiteId,
    togglePickSite,
    selectedPeriod,
    setSelectedPeriod,
    periodInfo,
    histMode,
    setHistMode,
    pieStyle,
    setPieStyle,
    searchQuery,
    setSearchQuery,
    rankingLimit,
    setRankingLimit,
    isAddSiteOpen,
    setIsAddSiteOpen,
    allSiteStats,
    globalSummary,
    activeSites,
    focusSite,
    activeScopeLabel,
    histogramBars,
    pieSlices,
    rankingRows,
    addManagedSite,
    exportCsv,
  };
}
