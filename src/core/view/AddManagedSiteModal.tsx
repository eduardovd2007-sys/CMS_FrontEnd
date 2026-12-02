import { useState } from 'react';
import type { AddManagedSiteInput, SiteDriver } from '@core/model/app.model';
import { IconClose } from '@shared/view/SvgIcons';

interface AddManagedSiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: AddManagedSiteInput) => void;
}

export function AddManagedSiteModal({ isOpen, onClose, onSave }: AddManagedSiteModalProps) {
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [publicUrl, setPublicUrl] = useState('http://127.0.0.1:3000/');
  const [apiBaseUrl, setApiBaseUrl] = useState('http://127.0.0.1:8003');
  const [driver, setDriver] = useState<SiteDriver>('blog');
  const [token, setToken] = useState('');
  const [color, setColor] = useState('#0038ff');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apiBaseUrl.trim()) return;
    onSave({
      name,
      domain: domain || name.toLowerCase().replace(/\s+/g, '') + '.dev',
      publicUrl,
      apiBaseUrl,
      driver,
      token,
      color,
    });
    setName('');
    setDomain('');
    setToken('');
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Agregar sitio al CMS">
        <div className="modal-header">
          <span>// AGREGAR NUEVO SITIO AL CMS</span>
          <button type="button" className="btn btn-sm btn-icon" onClick={onClose}>
            <IconClose size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label className="form-field">
                Nombre del Sitio *
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="Ej. Mi Segundo Blog / Tienda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="form-field">
                Dominio visible
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ej. proyecto.eduardo.dev"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label className="form-field">
                Tipo de Arquitectura CMS *
                <select
                  className="control-select"
                  value={driver}
                  onChange={(e) => setDriver(e.target.value as SiteDriver)}
                >
                  <option value="blog">Blog Full API (Perfil, Posts, Proyectos, Secciones /uses)</option>
                  <option value="landing">Landing API (Proyectos, Archivo, Contacto, Secciones, Blog)</option>
                </select>
              </label>
              <label className="form-field">
                Token / Clave de Acceso *
                <input
                  type="text"
                  className="form-input"
                  placeholder="Clave de administrador del sitio"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label className="form-field">
                URL del API Backend (REST) *
                <input
                  type="url"
                  className="form-input"
                  required
                  placeholder="http://127.0.0.1:8002"
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                />
              </label>
              <label className="form-field">
                URL Web Pública (para "Ver Web")
                <input
                  type="text"
                  className="form-input"
                  placeholder="http://127.0.0.1:3000/blog/index.html"
                  value={publicUrl}
                  onChange={(e) => setPublicUrl(e.target.value)}
                />
              </label>
            </div>

            <label className="form-field">
              Color etiqueta
              <input
                type="color"
                className="form-input"
                style={{ padding: '4px', width: '90px' }}
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              [REGISTRAR Y ADMINISTRAR SITIO]
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
