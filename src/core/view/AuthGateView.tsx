import { useState } from 'react';
import type { ManagedCmsSite, ThemeMode } from '@core/model/app.model';
import { sitesRegistryService } from '@core/service/sites-registry.service';
import {
  IconArrowRight,
  IconExternalLink,
  IconEye,
  IconLock,
  IconThemeContrast,
} from '@shared/view/SvgIcons';

interface AuthGateViewProps {
  sites: ManagedCmsSite[];
  activeSite: ManagedCmsSite;
  backendOnline: boolean;
  theme: ThemeMode;
  loading: boolean;
  error: string;
  onSelectSite: (siteId: string) => void;
  onToggleTheme: () => void;
  onSubmitToken: (token: string) => Promise<boolean>;
}

export function AuthGateView({
  sites,
  activeSite,
  backendOnline,
  theme,
  loading,
  error,
  onSelectSite,
  onToggleTheme,
  onSubmitToken,
}: AuthGateViewProps) {
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmitToken(tokenInput);
  };

  return (
    <div className="auth-gate-shell">
      <div className="auth-gate-card">
        <div className="auth-gate-topbar">
          <div className="auth-gate-badge">
            <span className="status-pulse-dot" />
            <span>// ACCESO RESTRINGIDO</span>
          </div>
          <div className="auth-gate-topbar-actions">
            <span className="auth-tag">[MULTI-SITE AUTH]</span>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            >
              <IconThemeContrast size={14} />
            </button>
          </div>
        </div>

        <div className="auth-gate-header">
          <div className="auth-gate-icon">
            <IconLock size={20} />
          </div>
          <div>
            <span className="auth-eyebrow">CMS STUDIO MULTI-SITIO // LANDING + BLOG</span>
            <h1>CONTROL CENTRALIZADO</h1>
          </div>
        </div>

        <p className="auth-gate-desc">
          Selecciona el sitio web que deseas administrar e ingresa su token/clave para acceder a{' '}
          <strong>Editor Visual</strong>, <strong>Dashboard</strong> y <strong>Plantillas</strong>.
        </p>

        <form className="auth-gate-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="auth-site-select">SITIO A ADMINISTRAR:</label>
            <select
              id="auth-site-select"
              className="control-select"
              value={activeSite.id}
              onChange={(e) => onSelectSite(e.target.value)}
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.domain} ({s.driver.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="studio-token-input">
              {activeSite.driver === 'blog'
                ? 'CLAVE DE ADMINISTRACIÓN DEL BLOG:'
                : 'TOKEN DE ACCESO ADMINISTRATIVO:'}
            </label>
            <div className="auth-input-wrap">
              <input
                id="studio-token-input"
                type={showToken ? 'text' : 'password'}
                className="form-input"
                placeholder="Introduce tu clave o token..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                autoFocus
                required
              />
              <button
                type="button"
                className="btn btn-sm auth-toggle-vis"
                onClick={() => setShowToken((prev) => !prev)}
              >
                <IconEye size={13} />
                <span>{showToken ? 'OCULTAR' : 'VER'}</span>
              </button>
            </div>
          </div>

          {error && <div className="auth-feedback error">✕ [ACCESO DENEGADO] {error}</div>}

          <button type="submit" className="btn btn-primary auth-submit-btn" disabled={loading}>
            <span>{loading ? '[VALIDANDO CREDENCIALES...]' : '[VALIDAR Y DESBLOQUEAR STUDIO]'}</span>
            <IconArrowRight size={15} />
          </button>
        </form>

        <div className="auth-gate-footer">
          <span className={`backend-status-pill ${backendOnline ? 'online' : 'offline'}`}>
            <span className="status-dot-mini" />
            {backendOnline
              ? `SERVIDOR EN LÍNEA (${activeSite.apiBaseUrl})`
              : `OFFLINE (${activeSite.apiBaseUrl})`}
          </span>
          <a href={sitesRegistryService.resolvePublicUrl(activeSite)} className="auth-back-link">
            <span>IR A {activeSite.domain.toUpperCase()}</span>
            <IconExternalLink size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}
