import type { ReactNode } from 'react';
import '@core/view/app-shell.css';
import { sitesRegistryService } from '@core/service/sites-registry.service';
import { HoverTooltipOverlay } from '@shared/view/HoverTooltipOverlay';
import { ToastStack } from '@shared/view/ToastStack';
import {
  IconChartBar,
  IconExternalLink,
  IconFileEdit,
  IconLayers,
  IconLogOut,
  IconPlus,
  IconSidebarPanel,
  IconThemeContrast,
  IconTrash,
} from '@shared/view/SvgIcons';
import type {
  AppModuleId,
  ManagedCmsSite,
  ThemeMode,
  ToastMessage,
} from '@core/model/app.model';

interface AppShellProps {
  activeModule: AppModuleId;
  theme: ThemeMode;
  navCollapsed: boolean;
  toasts: ToastMessage[];
  sites: ManagedCmsSite[];
  activeSite: ManagedCmsSite;
  backendOnline: boolean;
  onNavigate: (moduleId: AppModuleId) => void;
  onSelectSite: (siteId: string) => void;
  onOpenAddSite: () => void;
  onRemoveSite: (siteId: string) => void;
  onToggleTheme: () => void;
  onToggleNavCollapsed: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: AppModuleId;
  label: string;
  description: string;
  icon: typeof IconChartBar;
}[] = [
  {
    id: 'editor',
    label: 'Editor Visual',
    description: 'Crear, editar y eliminar contenido, multimedia y secciones del sitio activo',
    icon: IconFileEdit,
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Métricas combinadas e inventario vivo de todos tus sitios',
    icon: IconChartBar,
  },
  {
    id: 'templates',
    label: 'Plantillas',
    description: 'Estéticas jerárquicas por sección, artículo y block',
    icon: IconLayers,
  },
];

export function AppShell({
  activeModule,
  theme,
  navCollapsed,
  toasts,
  sites,
  activeSite,
  backendOnline,
  onNavigate,
  onSelectSite,
  onOpenAddSite,
  onRemoveSite,
  onToggleTheme,
  onToggleNavCollapsed,
  onLogout,
  children,
}: AppShellProps) {
  return (
    <div className={`app-shell-layout ${navCollapsed ? 'nav-collapsed' : ''}`}>
      <aside className="app-nav-sidebar" aria-label="Navegación de módulos">
        <div className="app-nav-top">
          <div className="app-nav-brand">
            <div className="brand-icon" style={{ background: activeSite.color }}>
              DV
            </div>
            {!navCollapsed && (
              <div className="app-nav-brand-text">
                <strong>CMS STUDIO</strong>
                <span>MULTI-SITIO // {sites.length} WEBS</span>
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            data-tooltip={navCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            onClick={onToggleNavCollapsed}
          >
            <IconSidebarPanel size={15} />
          </button>
        </div>

        <nav className="app-nav-links">
          {!navCollapsed && (
            <div className="app-engine-box" style={{ marginTop: 0, marginBottom: '10px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '4px',
                }}
              >
                <span className="app-nav-section-label" style={{ padding: 0 }}>
                  // SITIO ACTIVO
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ height: '22px', padding: '0 6px', fontSize: '10px' }}
                  onClick={onOpenAddSite}
                  data-tooltip="Registra un nuevo sitio web en el CMS"
                >
                  <IconPlus size={11} />
                  <span>Sitio</span>
                </button>
              </div>
              <select
                className="control-select"
                style={{ width: '100%', height: '32px', fontSize: '11px' }}
                value={activeSite.id}
                onChange={(e) => onSelectSite(e.target.value)}
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.driver.toUpperCase()})
                  </option>
                ))}
              </select>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeSite.domain}
                </span>
                {!activeSite.isBuiltin && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-ghost"
                    style={{ height: '20px', padding: '0 4px' }}
                    onClick={() => {
                      if (window.confirm(`¿Quitar "${activeSite.name}" del CMS?`)) {
                        onRemoveSite(activeSite.id);
                      }
                    }}
                    title="Eliminar este sitio del registro"
                  >
                    <IconTrash size={11} />
                  </button>
                )}
              </div>
            </div>
          )}

          {!navCollapsed && <span className="app-nav-section-label">// MÓDULOS</span>}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`app-nav-item ${isActive ? 'active' : ''}`}
                data-tooltip={
                  navCollapsed ? `${item.label}: ${item.description}` : item.description
                }
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={17} />
                {!navCollapsed && <span className="app-nav-item-label">{item.label}</span>}
              </button>
            );
          })}

          {!navCollapsed && (
            <div className="app-engine-box">
              <span className="app-nav-section-label">
                {activeSite.driver === 'blog' ? '// BLOG API REST' : '// LANDING API REST'}
              </span>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 6px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-surface)',
                }}
              >
                {activeSite.apiBaseUrl}
              </div>
              <div className={`backend-status-pill ${backendOnline ? 'online' : 'offline'}`}>
                <span className="status-dot-mini" />
                <span>{backendOnline ? 'BACKEND EN LÍNEA' : 'BACKEND OFFLINE'}</span>
              </div>
            </div>
          )}
        </nav>

        <div className="app-nav-footer">
          <a
            href={sitesRegistryService.resolvePublicUrl(activeSite)}
            target="_blank"
            rel="noopener noreferrer"
            className="app-nav-item"
            data-tooltip={`Abrir ${activeSite.name} en otra pestaña`}
          >
            <IconExternalLink size={17} />
            {!navCollapsed && <span className="app-nav-item-label">Ver {activeSite.domain}</span>}
          </a>

          <button
            type="button"
            className="app-nav-item"
            data-tooltip="Alternar entre tema claro y oscuro"
            onClick={onToggleTheme}
          >
            <IconThemeContrast size={17} />
            {!navCollapsed && (
              <span className="app-nav-item-label">
                {theme === 'dark' ? 'Tema Oscuro' : 'Tema Claro'}
              </span>
            )}
          </button>

          <button
            type="button"
            className="app-nav-item app-nav-logout"
            data-tooltip="Cerrar sesión de administrador"
            onClick={onLogout}
          >
            <IconLogOut size={17} />
            {!navCollapsed && <span className="app-nav-item-label">Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      <div className="app-shell-main">{children}</div>

      <HoverTooltipOverlay />
      <ToastStack toasts={toasts} />
    </div>
  );
}
