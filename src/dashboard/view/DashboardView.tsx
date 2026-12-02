import '@dashboard/view/dashboard.css';
import type { ManagedCmsSite } from '@core/model/app.model';
import { sitesRegistryService } from '@core/service/sites-registry.service';
import type { PeriodConfig } from '@dashboard/model/dashboard.model';
import { DASHBOARD_PERIODS } from '@dashboard/service/dashboard-data.service';
import { useDashboardViewModel } from '@dashboard/viewmodel/useDashboardViewModel';
import { SummaryQuadrantsTable } from '@dashboard/view/SummaryQuadrantsTable';
import { RetentionHistogramCard } from '@dashboard/view/RetentionHistogramCard';
import { TrafficPieCard } from '@dashboard/view/TrafficPieCard';
import { RankingTableCard } from '@dashboard/view/RankingTableCard';
import {
  IconChartBar,
  IconDatabase,
  IconExternalLink,
  IconLayout,
  IconPlus,
  IconRefresh,
  IconThemeContrast,
} from '@shared/view/SvgIcons';

interface DashboardViewProps {
  token: string;
  sites: ManagedCmsSite[];
  activeSite: ManagedCmsSite;
  onSelectSite: (siteId: string) => void;
  onOpenAddSite: () => void;
  onToggleTheme: () => void;
  onNotify: (text: string) => void;
  onUnauthorized: (msg: string) => void;
  onOpenEditor: () => void;
}

const PERIOD_LIST: PeriodConfig[] = Object.values(DASHBOARD_PERIODS);

export function DashboardView({
  token,
  sites,
  activeSite,
  onSelectSite,
  onOpenAddSite,
  onToggleTheme,
  onNotify,
  onUnauthorized,
  onOpenEditor,
}: DashboardViewProps) {
  const vm = useDashboardViewModel(onNotify, token, sites, activeSite, onUnauthorized);

  const selectedSiteName =
    vm.selectedSiteId === 'all' ? null : vm.activeSites[0]?.name || null;

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-icon" style={{ background: activeSite.color }}>
              <IconChartBar size={15} />
            </div>
            <span>DASHBOARD MULTI-SITIO ({sites.length})</span>
          </div>

          <div className="site-selector-wrap">
            <span className="site-selector-label">Módulo / Sitio:</span>
            <select
              className="control-select"
              value={vm.selectedSiteId}
              data-tooltip="Filtra las métricas entre todos tus sitios administrados (Landing, Blog y personalizados)"
              onChange={(e) => vm.setSelectedSiteId(e.target.value)}
            >
              <option value="all">Todos los módulos ({vm.sites.length})</option>
              {vm.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.articles.length} registros
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm"
              data-tooltip="Agregar un nuevo sitio web (Blog o Landing) al CMS"
              onClick={onOpenAddSite}
            >
              <IconPlus size={12} />
              <span>+ Sitio</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              data-tooltip="Ir al Editor Visual del sitio activo"
              onClick={onOpenEditor}
            >
              <IconLayout size={13} />
              <span>Abrir Editor Visual</span>
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="btn"
            onClick={() => void vm.syncFromBackend()}
            disabled={vm.loadingSync}
          >
            <IconRefresh size={14} />
            <span>{vm.loadingSync ? 'Sincronizando...' : 'Sync SQLite'}</span>
          </button>
          <button
            type="button"
            className="btn btn-icon"
            data-tooltip="Alterna entre tema claro y oscuro"
            onClick={onToggleTheme}
          >
            <IconThemeContrast size={15} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-tooltip="Descarga un reporte CSV con los elementos reales de tu Landing"
            onClick={vm.exportCsv}
          >
            Exportar CSV
          </button>
        </div>
      </header>

      <main className="dashboard-container">
        <section className="cms-live-overview-card">
          <div className="cms-live-overview-head">
            <div className="cms-live-overview-title">
              <IconDatabase size={16} />
              <span>// SITIOS ADMINISTRADOS EN VIVO ({sites.length} CONECTADOS)</span>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={onOpenAddSite}>
              <IconPlus size={12} />
              <span>Agregar Nuevo Sitio</span>
            </button>
          </div>

          <div className="multisite-cards-grid">
            {vm.siteHealthCards.map(({ site, online, summaryText, secondaryText, totalItems }) => (
              <div
                key={site.id}
                className={`multisite-card ${site.id === activeSite.id ? 'is-active' : ''}`}
              >
                <div className="multisite-card-top">
                  <div className="multisite-card-id">
                    <span className="multisite-swatch" style={{ background: site.color }} />
                    <div>
                      <strong>{site.name}</strong>
                      <div className="multisite-domain">
                        {site.domain} · [{site.driver.toUpperCase()}]
                      </div>
                    </div>
                  </div>
                  <span className={`backend-status-pill ${online ? 'online' : 'offline'}`}>
                    <span className="status-dot-mini" />
                    <span>{online ? 'ONLINE' : 'OFFLINE'}</span>
                  </span>
                </div>

                <div className="multisite-card-stats">
                  <strong>{totalItems} registros</strong>
                  <span>{summaryText}</span>
                  <span className="muted">{secondaryText}</span>
                </div>

                <div className="multisite-card-actions">
                  <button
                    type="button"
                    className={`btn btn-sm ${site.id === activeSite.id ? 'btn-primary' : ''}`}
                    onClick={() => {
                      onSelectSite(site.id);
                      onOpenEditor();
                    }}
                  >
                    {site.id === activeSite.id ? 'Editando Ahora' : 'Administrar →'}
                  </button>
                  <a
                    href={sitesRegistryService.resolvePublicUrl(site)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    <IconExternalLink size={12} />
                    <span>Ver Web</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="cms-live-overview-card">
          <div className="cms-live-overview-head">
            <div className="cms-live-overview-title">
              <IconDatabase size={16} />
              <span>// INVENTARIO LANDING SQLITE (CMS.DB · API REST)</span>
            </div>
            <span
              className={`backend-status-pill ${vm.cmsOverview?.online ? 'online' : 'offline'}`}
            >
              <span className="status-dot-mini" />
              <span>{vm.cmsOverview?.online ? 'CONECTADO' : 'MODO OFFLINE'}</span>
            </span>
          </div>

          <div className="cms-live-overview-grid">
            <div className="cms-live-stat">
              <span className="cms-live-stat-label">PROYECTOS ACTIVOS</span>
              <strong className="cms-live-stat-value">
                {vm.cmsOverview?.proyectosActivos ?? 0} / {vm.cmsOverview?.proyectosTotal ?? 0}
              </strong>
              <span className="cms-live-stat-sub">Sección #proyectos</span>
            </div>
            <div className="cms-live-stat">
              <span className="cms-live-stat-label">ARCHIVO INGENIERÍA</span>
              <strong className="cms-live-stat-value">
                {vm.cmsOverview?.archivoActivos ?? 0} / {vm.cmsOverview?.archivoTotal ?? 0}
              </strong>
              <span className="cms-live-stat-sub">Sección #archivo</span>
            </div>
            <div className="cms-live-stat">
              <span className="cms-live-stat-label">ENLACES CONTACTO</span>
              <strong className="cms-live-stat-value">
                {vm.cmsOverview?.contactoActivos ?? 0} / {vm.cmsOverview?.contactoTotal ?? 0}
              </strong>
              <span className="cms-live-stat-sub">Sección #contacto</span>
            </div>
            <div className="cms-live-stat">
              <span className="cms-live-stat-label">SECCIONES &amp; CUSTOM</span>
              <strong className="cms-live-stat-value">
                {vm.cmsOverview?.seccionesTotal ?? 0} + {vm.cmsOverview?.seccionesCustomTotal ?? 0}{' '}
                sec
              </strong>
              <span className="cms-live-stat-sub">
                {vm.cmsOverview?.postsPublicados ?? 0}/{vm.cmsOverview?.postsTotal ?? 0} posts blog
              </span>
            </div>
          </div>
        </section>

        <section className="filter-bar">
          <div className="period-group">
            <span className="filter-title">Periodo de tiempo:</span>
            <div className="period-pills">
              {PERIOD_LIST.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={`period-pill ${vm.selectedPeriod === p.key ? 'active' : ''}`}
                  data-tooltip={p.tooltip}
                  onClick={() => vm.setSelectedPeriod(p.key)}
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="period-meta">
            <span>
              Alcance: <strong>{vm.activeScopeLabel}</strong>
            </span>
          </div>
        </section>

        <SummaryQuadrantsTable
          globalSummary={vm.globalSummary}
          periodLabel={vm.periodInfo.label}
          allSiteStats={vm.allSiteStats}
          focusSite={vm.focusSite}
          selectedSiteId={vm.selectedSiteId}
          onPickSite={vm.togglePickSite}
        />

        <section className="charts-grid">
          <RetentionHistogramCard
            items={vm.histogramBars}
            mode={vm.histMode}
            onModeChange={vm.setHistMode}
            onPickSite={vm.togglePickSite}
          />
          <TrafficPieCard
            slices={vm.pieSlices}
            totalVisits={vm.globalSummary.totalVisits}
            pieStyle={vm.pieStyle}
            onStyleChange={vm.setPieStyle}
            onPickSite={vm.togglePickSite}
          />
        </section>

        <RankingTableCard
          rows={vm.rankingRows}
          selectedSiteName={selectedSiteName}
          periodLabel={vm.periodInfo.label}
          searchQuery={vm.searchQuery}
          rankingLimit={vm.rankingLimit}
          onSearchChange={vm.setSearchQuery}
          onLimitChange={vm.setRankingLimit}
        />
      </main>
    </>
  );
}
