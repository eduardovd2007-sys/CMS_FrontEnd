import type {
  BlogLifestyleSection,
  BlogPost,
  BlogProject,
  CmsArchivo,
  CmsContacto,
  CmsPost,
  CmsProyecto,
  CmsSeccion,
  CmsSeccionCustom,
  ManagedCmsSite,
} from '@core/model/app.model';
import type {
  AddSiteFormInput,
  GlobalQuadrantSummary,
  HistogramBarItem,
  HistogramMode,
  ManagedArticle,
  ManagedSite,
  PeriodConfig,
  PeriodKey,
  PieSliceItem,
  PieStyle,
  RankingRow,
  SiteComputedStats,
} from '@dashboard/model/dashboard.model';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

export const DASHBOARD_PERIODS: Record<PeriodKey, PeriodConfig> = {
  '1d': {
    key: '1d',
    shortLabel: '1 día',
    label: 'Último día (24h)',
    tooltip: 'Muestra actividad de las últimas 24 horas',
    factor: 0.16,
    uniqueRatio: 0.84,
    retOffset: -0.2,
  },
  '1w': {
    key: '1w',
    shortLabel: '1 semana',
    label: 'Última semana (7 días)',
    tooltip: 'Muestra actividad de los últimos 7 días',
    factor: 1.0,
    uniqueRatio: 0.76,
    retOffset: 0,
  },
  '2w': {
    key: '2w',
    shortLabel: '2 semanas',
    label: 'Últimas 2 semanas (14 días)',
    tooltip: 'Muestra actividad de las últimas 2 semanas',
    factor: 1.94,
    uniqueRatio: 0.72,
    retOffset: 0.15,
  },
  '1m': {
    key: '1m',
    shortLabel: '1 mes',
    label: 'Último mes (30 días)',
    tooltip: 'Muestra actividad del último mes',
    factor: 4.15,
    uniqueRatio: 0.68,
    retOffset: 0.3,
  },
  '3m': {
    key: '3m',
    shortLabel: '3 meses',
    label: 'Últimos 3 meses (90 días)',
    tooltip: 'Muestra actividad del último trimestre',
    factor: 11.8,
    uniqueRatio: 0.63,
    retOffset: 0.45,
  },
  '1y': {
    key: '1y',
    shortLabel: '1 año',
    label: 'Último año (365 días)',
    tooltip: 'Muestra actividad acumulada de 1 año',
    factor: 46.2,
    uniqueRatio: 0.58,
    retOffset: 0.6,
  },
};

export const INITIAL_MANAGED_SITES: ManagedSite[] = [
  {
    id: 'proyectos',
    name: 'Proyectos (#proyectos)',
    domain: 'danielvazquez.dev/#proyectos',
    color: '#0038ff',
    weeklyVisits: 1840,
    delta: '+18.2%',
    retentionMin: 5.4,
    retentionDelta: '+0.8 min',
    articles: [
      {
        id: 'seed_p1',
        title: 'DEVMATCH',
        category: 'PROYECTO · ONLINE',
        weeklyViews: 1020,
        retentionMin: 6.1,
        trend: '+22%',
      },
      {
        id: 'seed_p2',
        title: 'NASA SPACE APPS 2026',
        category: 'PROYECTO · GLOBAL CERTAMEN',
        weeklyViews: 820,
        retentionMin: 4.7,
        trend: '+14%',
      },
    ],
  },
  {
    id: 'archivo',
    name: 'Archivo Ingeniería (#archivo)',
    domain: 'danielvazquez.dev/#archivo',
    color: '#111111',
    weeklyVisits: 1290,
    delta: '+11.5%',
    retentionMin: 4.8,
    retentionDelta: '+0.5 min',
    articles: [
      {
        id: 'seed_a1',
        title: 'DESARROLLO FRONT-END & DEPLOY EN LA NUBE',
        category: 'ARCHIVO · ACTIVO',
        weeklyViews: 460,
        retentionMin: 5.2,
        trend: '+15%',
      },
      {
        id: 'seed_a2',
        title: 'DISEÑO Y MODELADO DE BASES DE DATOS',
        category: 'ARCHIVO · ACTIVO',
        weeklyViews: 430,
        retentionMin: 4.9,
        trend: '+12%',
      },
      {
        id: 'seed_a3',
        title: 'LÓGICA ANALÍTICA (CÁLCULO INTEGRAL)',
        category: 'ARCHIVO · ACTIVO',
        weeklyViews: 400,
        retentionMin: 4.3,
        trend: '+8%',
      },
    ],
  },
  {
    id: 'contacto',
    name: 'Contacto (#contacto)',
    domain: 'danielvazquez.dev/#contacto',
    color: '#047857',
    weeklyVisits: 960,
    delta: '+9.4%',
    retentionMin: 2.8,
    retentionDelta: '+0.3 min',
    articles: [
      {
        id: 'seed_c1',
        title: 'GITHUB',
        category: 'CONTACTO · GITHUB',
        weeklyViews: 440,
        retentionMin: 3.2,
        trend: '+16%',
      },
      {
        id: 'seed_c2',
        title: 'LINKEDIN',
        category: 'CONTACTO · LINKEDIN',
        weeklyViews: 290,
        retentionMin: 2.6,
        trend: '+9%',
      },
      {
        id: 'seed_c3',
        title: 'CORREO: contacto@example.com',
        category: 'CONTACTO · EMAIL',
        weeklyViews: 230,
        retentionMin: 2.4,
        trend: '+6%',
      },
    ],
  },
  {
    id: 'secciones',
    name: 'Manifiesto & Blog (#manifiesto)',
    domain: 'danielvazquez.dev/#manifiesto',
    color: '#b45309',
    weeklyVisits: 1120,
    delta: '+12.8%',
    retentionMin: 4.2,
    retentionDelta: '+0.4 min',
    articles: [
      {
        id: 'seed_s1',
        title: 'HERO — DANIEL VAZQUEZ',
        category: 'SECCIÓN · ACTIVA',
        weeklyViews: 640,
        retentionMin: 3.8,
        trend: '+14%',
      },
      {
        id: 'seed_s2',
        title: '// MANIFIESTO',
        category: 'SECCIÓN · ACTIVA',
        weeklyViews: 480,
        retentionMin: 4.6,
        trend: '+10%',
      },
    ],
  },
];

const EXTRA_SITE_PALETTE = ['#0038ff', '#111111', '#047857', '#b45309', '#b91c1c'];

export const dashboardDataService = {
  buildSitesFromCmsData(
    proyectos: CmsProyecto[],
    archivo: CmsArchivo[],
    contacto: CmsContacto[],
    secciones: CmsSeccion[],
    posts: CmsPost[],
    seccionesCustom: CmsSeccionCustom[] = [],
  ): ManagedSite[] {
    const proyArticles: ManagedArticle[] = proyectos.map((p, idx) => ({
      id: `proy_${p.id}`,
      title: `${p.es_destacado ? '★ ' : ''}${p.titulo}`,
      category: `PROYECTO · ${p.activo ? p.badge_estado || 'ACTIVO' : 'OCULTO'}`,
      weeklyViews: p.activo ? Math.max(320, 980 - idx * 140) : 120,
      retentionMin: Number((p.activo ? 5.8 - idx * 0.35 : 2.1).toFixed(1)),
      trend: p.activo ? `+${18 - Math.min(idx * 3, 12)}%` : '-4%',
    }));

    const archArticles: ManagedArticle[] = archivo.map((a, idx) => ({
      id: `arch_${a.id}`,
      title: a.dominio,
      category: `ARCHIVO · ${a.activo ? 'ACTIVO' : 'OCULTO'}`,
      weeklyViews: a.activo ? Math.max(220, 520 - idx * 55) : 95,
      retentionMin: Number((a.activo ? 4.9 - idx * 0.25 : 1.9).toFixed(1)),
      trend: a.activo ? `+${14 - Math.min(idx * 2, 10)}%` : '-3%',
    }));

    const contArticles: ManagedArticle[] = contacto.map((c, idx) => ({
      id: `cont_${c.id}`,
      title: c.titulo,
      category: `CONTACTO · ${c.tipo.toUpperCase()}${c.activo ? '' : ' (OCULTO)'}`,
      weeklyViews: c.activo ? Math.max(180, 460 - idx * 75) : 70,
      retentionMin: Number((c.activo ? 3.1 - idx * 0.2 : 1.2).toFixed(1)),
      trend: c.activo ? `+${15 - Math.min(idx * 3, 10)}%` : '-2%',
    }));

    const secAndPostArticles: ManagedArticle[] = [
      ...secciones.map((s, idx) => ({
        id: `sec_${s.id}`,
        title: `${s.clave_seccion.toUpperCase()} — ${s.titulo}`,
        category: `SECCIÓN · ${s.activo ? 'ACTIVA' : 'OCULTA'}`,
        weeklyViews: s.activo ? Math.max(240, 620 - idx * 70) : 80,
        retentionMin: Number((s.activo ? 4.4 - idx * 0.25 : 1.5).toFixed(1)),
        trend: s.activo ? '+12%' : '-2%',
      })),
      ...seccionesCustom.map((sc, idx) => ({
        id: `seccustom_${sc.id}`,
        title: `[${sc.numero_etiqueta}] ${sc.titulo}`,
        category: `SECCIÓN CUSTOM · ${sc.items.length} items`,
        weeklyViews: sc.activo ? Math.max(260, 560 - idx * 50) : 85,
        retentionMin: 4.8,
        trend: '+14%',
      })),
      ...posts.map((post, idx) => ({
        id: `post_${post.id}`,
        title: post.titulo,
        category: `BLOG · ${post.estado}`,
        weeklyViews: post.estado === 'PUBLICADO' ? Math.max(280, 540 - idx * 60) : 110,
        retentionMin: Number((post.estado === 'PUBLICADO' ? 5.1 : 2.3).toFixed(1)),
        trend: post.estado === 'PUBLICADO' ? '+16%' : 'BORRADOR',
      })),
    ];

    const sumViews = (items: ManagedArticle[], fallback: number) =>
      items.length ? items.reduce((acc, item) => acc + item.weeklyViews, 0) : fallback;

    const avgRet = (items: ManagedArticle[], fallback: number) =>
      items.length
        ? Number((items.reduce((acc, item) => acc + item.retentionMin, 0) / items.length).toFixed(1))
        : fallback;

    return [
      {
        id: 'proyectos',
        name: 'Landing · Proyectos',
        domain: 'danielvazquez.dev/#proyectos',
        color: '#0038ff',
        weeklyVisits: sumViews(proyArticles, 900),
        delta: `${proyectos.filter((p) => p.activo).length}/${proyectos.length} activos`,
        retentionMin: avgRet(proyArticles, 5.4),
        retentionDelta: 'Fichas técnicas',
        articles: proyArticles,
      },
      {
        id: 'archivo',
        name: 'Landing · Archivo TIID',
        domain: 'danielvazquez.dev/#archivo',
        color: '#111111',
        weeklyVisits: sumViews(archArticles, 700),
        delta: `${archivo.filter((a) => a.activo).length}/${archivo.length} activos`,
        retentionMin: avgRet(archArticles, 4.7),
        retentionDelta: 'Dominios TIID',
        articles: archArticles,
      },
      {
        id: 'contacto',
        name: 'Landing · Contacto',
        domain: 'danielvazquez.dev/#contacto',
        color: '#047857',
        weeklyVisits: sumViews(contArticles, 500),
        delta: `${contacto.filter((c) => c.activo).length}/${contacto.length} activos`,
        retentionMin: avgRet(contArticles, 2.8),
        retentionDelta: 'Canales directos',
        articles: contArticles,
      },
      {
        id: 'secciones',
        name: 'Landing · Secciones & Custom',
        domain: 'danielvazquez.dev/#manifiesto',
        color: '#b45309',
        weeklyVisits: sumViews(secAndPostArticles, 800),
        delta: `${seccionesCustom.length} custom · ${posts.filter((p) => p.estado === 'PUBLICADO').length} posts`,
        retentionMin: avgRet(secAndPostArticles, 4.1),
        retentionDelta: 'Hero · Custom · Blog',
        articles: secAndPostArticles,
      },
    ];
  },

  buildBlogSiteSummary(
    site: ManagedCmsSite,
    posts: BlogPost[],
    projects: BlogProject[],
    sections: BlogLifestyleSection[],
  ): ManagedSite {
    const articles: ManagedArticle[] = [
      ...posts.map((p, idx) => ({
        id: `${site.id}_post_${p.id}`,
        title: `${p.is_featured_home ? '★ ' : ''}${p.title}`,
        category: `ESCRITO · ${p.category_label || p.category}`,
        weeklyViews: p.is_published ? Math.max(300, 740 - idx * 80) : 90,
        retentionMin: Number((p.is_published ? 5.6 - idx * 0.2 : 2.0).toFixed(1)),
        trend: p.is_published ? '+17%' : 'BORRADOR',
      })),
      ...projects.map((pr, idx) => ({
        id: `${site.id}_proj_${pr.id}`,
        title: `${pr.is_flagship ? '★ ' : ''}${pr.title}`,
        category: `PROYECTO BLOG · ${pr.tech_stack}`,
        weeklyViews: Math.max(250, 610 - idx * 70),
        retentionMin: 4.9,
        trend: '+14%',
      })),
      ...sections.map((sec) => ({
        id: `${site.id}_sec_${sec.id}`,
        title: `[${sec.number_label}] ${sec.title}`,
        category: `SECCIÓN /USES · ${sec.items.length} items`,
        weeklyViews: Math.max(190, sec.items.length * 140),
        retentionMin: 4.3,
        trend: '+11%',
      })),
    ];

    const weeklyVisits = articles.length
      ? articles.reduce((sum, a) => sum + a.weeklyViews, 0)
      : 650;
    const retentionMin = articles.length
      ? Number((articles.reduce((sum, a) => sum + a.retentionMin, 0) / articles.length).toFixed(1))
      : 4.8;

    return {
      id: site.id,
      name: site.name,
      domain: site.domain,
      color: site.color || '#047857',
      weeklyVisits,
      delta: `${posts.length} posts · ${projects.length} proy`,
      retentionMin,
      retentionDelta: `${sections.length} secciones /uses`,
      articles,
    };
  },

  computeSiteStats(sites: ManagedSite[], periodKey: PeriodKey): SiteComputedStats[] {
    const period = DASHBOARD_PERIODS[periodKey];
    const prelim = sites.map((site) => {
      const visits = Math.round(site.weeklyVisits * period.factor);
      const unique = Math.round(visits * period.uniqueRatio);
      const retention = Math.max(0.8, Number((site.retentionMin + period.retOffset).toFixed(1)));
      return { ...site, visits, unique, retention };
    });

    const totalAllVisits = prelim.reduce((sum, s) => sum + s.visits, 0);
    return prelim.map((s) => ({
      ...s,
      sharePct: totalAllVisits > 0 ? (s.visits / totalAllVisits) * 100 : 0,
    }));
  },

  computeGlobalSummary(allSiteStats: SiteComputedStats[]): GlobalQuadrantSummary {
    const totalVisits = allSiteStats.reduce((sum, s) => sum + s.visits, 0);
    const totalUnique = allSiteStats.reduce((sum, s) => sum + s.unique, 0);
    const articlesCount = allSiteStats.reduce((sum, s) => sum + s.articles.length, 0);
    const weightedRetention =
      totalVisits > 0
        ? allSiteStats.reduce((sum, s) => sum + s.retention * s.visits, 0) / totalVisits
        : 0;

    return {
      sitesCount: allSiteStats.length,
      articlesCount,
      totalVisits,
      totalUnique,
      weightedRetention,
    };
  },

  buildHistogramBars(
    allSiteStats: SiteComputedStats[],
    selectedSiteId: string,
    periodKey: PeriodKey,
    mode: HistogramMode,
  ): HistogramBarItem[] {
    const period = DASHBOARD_PERIODS[periodKey];
    if (mode === 'blogs') {
      return allSiteStats.map((s) => ({
        id: s.id,
        pickSiteId: s.id,
        label: s.name.split(' (')[0],
        fullTitle: s.name,
        sub: s.domain,
        value: s.retention,
        color: s.color,
        dimmed: selectedSiteId !== 'all' && selectedSiteId !== s.id,
      }));
    }

    const scopeSites =
      selectedSiteId === 'all'
        ? allSiteStats
        : allSiteStats.filter((s) => s.id === selectedSiteId);

    return scopeSites
      .flatMap((s) =>
        s.articles.map((a) => ({
          id: a.id,
          pickSiteId: null,
          label: a.title.length > 22 ? `${a.title.slice(0, 20)}…` : a.title,
          fullTitle: a.title,
          sub: s.name,
          value: Math.max(0.8, Number((a.retentionMin + period.retOffset).toFixed(1))),
          color: s.color,
          dimmed: false,
        })),
      )
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  },

  buildPieSlices(
    allSiteStats: SiteComputedStats[],
    totalAllVisits: number,
    selectedSiteId: string,
    pieStyle: PieStyle,
  ): PieSliceItem[] {
    const cx = 107.5;
    const cy = 107.5;
    const R = 95;
    const rInner = pieStyle === 'donut' ? 54 : 0;
    let startAngle = -Math.PI / 2;

    return allSiteStats.map((s) => {
      const pct = totalAllVisits > 0 ? s.visits / totalAllVisits : 0;
      const angle = pct * Math.PI * 2;
      const endAngle = startAngle + angle;

      const x1 = cx + R * Math.cos(startAngle);
      const y1 = cy + R * Math.sin(startAngle);
      const x2 = cx + R * Math.cos(endAngle);
      const y2 = cy + R * Math.sin(endAngle);
      const largeArc = angle > Math.PI ? 1 : 0;

      let pathD = '';
      if (rInner === 0) {
        pathD = `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      } else {
        const ix1 = cx + rInner * Math.cos(endAngle);
        const iy1 = cy + rInner * Math.sin(endAngle);
        const ix2 = cx + rInner * Math.cos(startAngle);
        const iy2 = cy + rInner * Math.sin(startAngle);
        pathD = `M ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${rInner} ${rInner} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
      }

      startAngle = endAngle;
      const isSelected = selectedSiteId === s.id;
      const dimmed = selectedSiteId !== 'all' && !isSelected;

      return {
        id: s.id,
        name: s.name,
        color: s.color,
        visits: s.visits,
        pct: pct * 100,
        pathD,
        isSelected,
        dimmed,
        tooltip: `${s.name}: ${sharedUtilsService.formatNumber(s.visits)} interacciones (${(pct * 100).toFixed(1)}% del total)`,
      };
    });
  },

  buildRankingRows(
    activeSites: SiteComputedStats[],
    periodKey: PeriodKey,
    searchQuery: string,
    limit: number,
  ): RankingRow[] {
    const period = DASHBOARD_PERIODS[periodKey];
    const query = searchQuery.trim().toLowerCase();

    let rows = activeSites.flatMap((site) =>
      site.articles.map((article) => ({
        id: article.id,
        title: article.title,
        category: article.category,
        siteId: site.id,
        siteName: site.name,
        siteColor: site.color,
        views: Math.round(article.weeklyViews * period.factor),
        barPct: 0,
        retention: Math.max(0.8, Number((article.retentionMin + period.retOffset).toFixed(1))),
        trend: article.trend,
      })),
    );

    if (query) {
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.category.toLowerCase().includes(query) ||
          r.siteName.toLowerCase().includes(query),
      );
    }

    rows.sort((a, b) => b.views - a.views);
    const sliced = rows.slice(0, limit);
    const maxViews = sliced[0]?.views || 1;
    return sliced.map((r) => ({
      ...r,
      barPct: Math.round((r.views / maxViews) * 100),
    }));
  },

  createNewSite(input: AddSiteFormInput, existingCount: number): ManagedSite {
    const newId = `modulo_${Date.now()}`;
    const name = input.name.trim();
    const domain = input.domain.trim() || `danielvazquez.dev/#${sharedUtilsService.slugify(name)}`;
    const weeklyVisits = Math.max(100, Number(input.weeklyVisits) || 900);
    const retentionMin = Math.max(0.5, Number(input.retentionMin) || 4.5);
    const color = EXTRA_SITE_PALETTE[existingCount % EXTRA_SITE_PALETTE.length];

    return {
      id: newId,
      name,
      domain,
      color,
      weeklyVisits,
      delta: '+12.0%',
      retentionMin,
      retentionDelta: '+0.4 min',
      articles: [
        {
          id: `${newId}_1`,
          title: `Entrada principal de ${name}`,
          category: 'LANDING · PERSONALIZADO',
          weeklyViews: Math.round(weeklyVisits * 0.6),
          retentionMin,
          trend: '+12%',
        },
      ],
    };
  },

  buildCsvReport(
    activeSites: SiteComputedStats[],
    periodKey: PeriodKey,
  ): string {
    const period = DASHBOARD_PERIODS[periodKey];
    const header = [
      'Posicion',
      'Elemento_Landing',
      'Tipo_Estado',
      'Seccion',
      'Periodo',
      'Interacciones',
      'Retencion_Min_Usuario',
      'Tendencia',
    ];
    const rows = this.buildRankingRows(activeSites, periodKey, '', 999);
    const lines = [
      header.join(','),
      ...rows.map((r, idx) =>
        [
          idx + 1,
          `"${r.title.replace(/"/g, '""')}"`,
          `"${r.category.replace(/"/g, '""')}"`,
          `"${r.siteName.replace(/"/g, '""')}"`,
          period.label,
          r.views,
          r.retention,
          r.trend,
        ].join(','),
      ),
    ];
    return lines.join('\n');
  },
};
