import type { CmsElementoSeccion } from '@core/model/app.model';
import { REST_BASE_URL } from '@core/service/cms-api.service';
import type { EditorTarget, PostDocument } from '@editor/model/editor.model';

interface LandingLivePreviewProps {
  doc: PostDocument;
  targetKind: EditorTarget['kind'];
  restBase?: string;
  customSectionItems?: CmsElementoSeccion[];
  onUpdateDoc: (updater: (prev: PostDocument) => PostDocument) => void;
}

function resolveMediaUrl(raw?: string, restBase = REST_BASE_URL): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^(https?:|data:|blob:)/i.test(clean)) return clean;
  if (clean.startsWith('/')) return `${restBase.replace(/\/+$/, '')}${clean}`;
  return clean;
}

export function LandingLivePreview({
  doc,
  targetKind,
  restBase = REST_BASE_URL,
  customSectionItems = [],
  onUpdateDoc,
}: LandingLivePreviewProps) {
  const coverSrc = resolveMediaUrl(doc.coverImage, restBase);
  const videoSrc = resolveMediaUrl(doc.videoUrl, restBase);

  return (
    <div className="landing-preview-canvas">
      {/* Replica de Header Superior de index.html */}
      <div className="landing-preview-navbar">
        <span className="lp-nav-links">PROYECTOS · ARCHIVO · CONTACTO</span>
        <div className="lp-nav-right">
          <span className="lp-pill-status">
            <span className="lp-dot-blue" />
            DISPONIBLE PARA PROYECTOS
          </span>
          <span className="lp-btn-black">CONTACTAR</span>
        </div>
      </div>

      {/* Sub-barra institucional UPCHIAPAS */}
      <div className="landing-preview-subbar">
        <span>■ UPCHIAPAS · INGENIERÍA TIID</span>
        <span>[ 4TO CUATRIMESTRE ]</span>
        <span>SAN CRISTOBAL DE LAS CASAS, CHIAPAS, MX</span>
      </div>

      {/* PROYECTOS */}
      {(targetKind === 'proyecto' || targetKind === 'new-proyecto') && (
        <div className="lp-section-wrap">
          <div className="lp-section-head">
            <span>■ // [02] PROYECTOS SELECCIONADOS — VISTA PREVIA EN VIVO</span>
            <span>{doc.esDestacado ? '★ DESTACADO EN PORTADA' : 'EXPEDIENTE TÉCNICO'}</span>
          </div>

          <div className="lp-project-split">
            {/* Fila Trigger Izquierda */}
            <div className="lp-project-trigger">
              <div className="lp-trigger-meta">
                <span>EXPEDIENTE // {doc.esDestacado ? '★ FLAGSHIP' : 'ACTIVO'}</span>
                <span style={{ color: '#0038ff', fontWeight: 700 }}>[CLIC / HOVER ACTIVO]</span>
              </div>
              <div className="lp-trigger-title-row">
                <h2
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => {
                    const next = e.currentTarget.innerText.replace(/\n+/g, ' ');
                    onUpdateDoc((prev) => ({ ...prev, title: next }));
                  }}
                >
                  {doc.title || 'NOMBRE DEL PROYECTO'}
                </h2>
                <span className="lp-arrow">↗</span>
              </div>
              <div
                className="lp-trigger-sub"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => {
                  const next = e.currentTarget.innerText.replace(/\n+/g, ' ');
                  onUpdateDoc((prev) => ({ ...prev, excerpt: next }));
                }}
              >
                {doc.excerpt || 'PLATAFORMA / SUBTÍTULO DEL PROYECTO'}
              </div>
            </div>

            {/* Ficha Técnica Derecha */}
            <div className="lp-project-spec">
              <div className="lp-spec-top">
                <span style={{ color: '#0038ff' }}>// DETALLES TÉCNICOS DESTACADOS</span>
                <span className="lp-badge-solid">{doc.category || 'ONLINE'}</span>
              </div>

              {coverSrc && (
                <div className="lp-media-frame">
                  <img src={coverSrc} alt={doc.title || 'Preview proyecto'} />
                </div>
              )}

              {videoSrc && (
                <div className="lp-media-frame">
                  <video src={videoSrc} controls />
                </div>
              )}

              <h3 className="lp-spec-title">{doc.title || 'PROYECTO SIN TÍTULO'}</h3>
              <p className="lp-spec-sub">{doc.excerpt || 'Subtítulo descriptivo...'}</p>

              <div className="lp-blocks-list">
                {doc.blocks.map((block, idx) => {
                  if (block.type === 'h2' || block.type === 'h3') {
                    return (
                      <div key={block.id} className="lp-block-heading">
                        {block.text || `[0${idx + 1}] BLOQUE //`}
                      </div>
                    );
                  }
                  return (
                    <div key={block.id} className="lp-detail-card">
                      <p>{block.text || block.code || ''}</p>
                    </div>
                  );
                })}
              </div>

              {(doc.tags || []).length > 0 && (
                <div className="lp-tags-row">
                  {doc.tags.map((t) => (
                    <span key={t} className="lp-tag-chip">
                      [{t}]
                    </span>
                  ))}
                </div>
              )}

              <div className="lp-spec-footer">
                <span>REVISIÓN &gt;&gt;</span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {doc.demoUrl && <span className="lp-btn-outline">VER DEMO [↗]</span>}
                  <span className="lp-btn-black">{doc.seoTitle || 'VER CÓDIGO [↗]'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECCION HERO / MANIFIESTO */}
      {targetKind === 'seccion' && (
        <div className="lp-hero-preview">
          <div className="lp-hero-status">
            <span className="lp-dot-blue" />
            ESTADO: {doc.status === 'published' ? 'PRODUCCIÓN ACTIVA' : 'OCULTA / BORRADOR'}
          </div>
          <h1
            className="lp-hero-title"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) => {
              const next = e.currentTarget.innerText.replace(/\n+/g, ' ');
              onUpdateDoc((prev) => ({ ...prev, title: next }));
            }}
          >
            {doc.title || 'DANIEL VAZQUEZ'}
          </h1>
          <div className="lp-hero-bottom">
            <div>
              <p className="lp-manifesto-label">// {doc.slug?.toUpperCase() || 'MANIFIESTO'} :</p>
              <div className="lp-manifesto-body">
                {doc.blocks.map((b) => (
                  <p key={b.id}>{b.text || b.code || ''}</p>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span className="lp-cta-btn">
                {doc.excerpt || 'INICIAR CONVERSACIÓN'} <span>→</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVO DE INGENIERIA */}
      {(targetKind === 'archivo' || targetKind === 'new-archivo') && (
        <div className="lp-section-wrap">
          <div className="lp-archive-header">
            <span>ID</span>
            <span>DOMINIO DE INGENIERÍA</span>
            <span>ESPECIFICACIÓN OPERATIVA &amp; IMPLEMENTACIÓN</span>
          </div>
          <div className="lp-archive-row">
            <div>
              <span className="lp-archive-id">[01]</span>
            </div>
            <div>
              <h3
                className="lp-archive-title"
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => {
                  const next = e.currentTarget.innerText.replace(/\n+/g, ' ');
                  onUpdateDoc((prev) => ({ ...prev, title: next }));
                }}
              >
                {doc.title || 'DOMINIO DE INGENIERÍA'}
              </h3>
              <span className="lp-archive-sub">
                {doc.excerpt || 'SUBDISCIPLINA · STACK OPERATIVO'}
              </span>
            </div>
            <div className="lp-archive-desc">
              {doc.blocks.map((b) => (
                <p key={b.id}>{b.text || b.code || ''}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTACTO */}
      {(targetKind === 'contacto' || targetKind === 'new-contacto') && (
        <div className="lp-section-wrap">
          <div className="lp-section-head">
            <span>■ // CONTACTO DIRECTO — BLOQUE EN VIVO</span>
            <span>TIPO: {(doc.category || 'otro').toUpperCase()}</span>
          </div>
          <div className="lp-contact-row">
            <span className="lp-contact-title">
              {doc.title || 'CANAL DE CONTACTO'} [↗]
            </span>
            <span className="lp-contact-sub">{doc.excerpt || '// CANAL DIRECTO'}</span>
          </div>
          <div className="lp-contact-url">Destino: {doc.slug || 'https://...'}</div>
        </div>
      )}

      {/* SECCION PERSONALIZADA (+ ITEMS) */}
      {(targetKind === 'seccion-custom' || targetKind === 'new-seccion-custom') && (
        <div className="lp-section-wrap">
          <div
            className="lp-custom-header"
            style={{ borderBottomColor: doc.accentColor || '#111111' }}
          >
            <div>
              <span className="lp-custom-num" style={{ color: doc.accentColor || '#0038ff' }}>
                {doc.category || '04'} // SECCIÓN DINÁMICA
              </span>
              <h2 className="lp-custom-title">{doc.title || 'TÍTULO DE SECCIÓN PERSONALIZADA'}</h2>
              {doc.excerpt && <p className="lp-custom-sub">{doc.excerpt}</p>}
            </div>
            {doc.slug && <span className="lp-btn-black">{doc.seoTitle || 'VER MÁS [↗]'}</span>}
          </div>

          {coverSrc && (
            <div className="lp-media-frame" style={{ maxHeight: '220px' }}>
              <img src={coverSrc} alt={doc.title || 'Sección portada'} />
            </div>
          )}

          {videoSrc && (
            <div className="lp-media-frame">
              <video src={videoSrc} controls />
            </div>
          )}

          <div className="lp-custom-items-grid">
            {customSectionItems.length > 0 ? (
              customSectionItems
                .filter((it) => it.activo !== false)
                .map((it) => {
                  const itImg = resolveMediaUrl(it.imagen_url, restBase);
                  return (
                    <div key={it.id} className="lp-custom-item-card">
                      <div className="lp-custom-item-top">
                        <strong>{it.titulo}</strong>
                        {it.badge_extra && (
                          <span className="lp-tag-chip">{it.badge_extra}</span>
                        )}
                      </div>
                      {it.subtitulo && (
                        <div className="lp-custom-item-sub">{it.subtitulo}</div>
                      )}
                      {itImg && (
                        <img src={itImg} alt={it.titulo} className="lp-custom-item-img" />
                      )}
                      {it.descripcion && <p>{it.descripcion}</p>}
                      {it.enlace_url && (
                        <span className="lp-custom-item-link">
                          {it.enlace_texto || 'VER RECURSO [↗]'}
                        </span>
                      )}
                    </div>
                  );
                })
            ) : (
              <div className="lp-custom-empty">
                Aquí aparecerán en grid brutalista los elementos que agregues a esta sección.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
