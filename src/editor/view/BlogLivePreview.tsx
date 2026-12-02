import { Fragment } from 'react';
import type {
  BlogLifestyleItem,
  BlogLifestyleSection,
  BlogPost,
  BlogProfile,
  BlogProject,
} from '@core/model/app.model';

export type BlogPreviewTab = 'profile' | 'posts' | 'projects' | 'lifestyle';

interface BlogLivePreviewProps {
  baseUrl: string;
  activeTab: BlogPreviewTab;
  profile: BlogProfile | null;
  postDraft: Partial<BlogPost>;
  posts: BlogPost[];
  projectDraft: Partial<BlogProject>;
  projects: BlogProject[];
  sectionDraft: Partial<BlogLifestyleSection>;
  activeSectionItems: BlogLifestyleItem[];
  editingItemDraft?: Partial<BlogLifestyleItem> | null;
  vpWidth?: string;
  vpHeight?: string;
  mode: 'live' | 'iframe';
  iframeUrl: string;
  iframeKey: number;
}

function resolveBlogAsset(baseUrl: string, raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  if (val.startsWith('/')) return `${baseUrl.replace(/\/+$/, '')}${val}`;
  return val;
}

function renderSimpleMarkdown(markdown: string) {
  const chunks = (markdown || '')
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (chunks.length === 0) {
    return <p className="bp-muted">Empieza a escribir en Markdown para ver la vista previa...</p>;
  }

  return chunks.map((chunk, idx) => {
    if (chunk.startsWith('```')) {
      const lines = chunk.split('\n');
      const lang = lines[0].replace(/^```/, '').trim() || 'code';
      const body = lines
        .slice(1, lines[lines.length - 1] === '```' ? -1 : undefined)
        .join('\n');
      return (
        <div key={idx} className="bp-code-card">
          <div className="bp-code-head">
            <span className="bp-dot-cyan" />
            <span>{lang.toUpperCase()}</span>
          </div>
          <pre>
            <code>{body}</code>
          </pre>
        </div>
      );
    }

    if (chunk.startsWith('## ')) {
      return (
        <h2 key={idx} className="bp-h2">
          {chunk.slice(3)}
        </h2>
      );
    }

    if (chunk.startsWith('### ')) {
      return (
        <h3 key={idx} className="bp-h3">
          {chunk.slice(4)}
        </h3>
      );
    }

    if (chunk.startsWith('> ')) {
      return (
        <blockquote key={idx} className="bp-quote">
          {chunk.replace(/^>\s?/gm, '')}
        </blockquote>
      );
    }

    if (chunk.split('\n').every((l) => /^[-*]\s+/.test(l.trim()))) {
      return (
        <ul key={idx} className="bp-list">
          {chunk.split('\n').map((l, i) => (
            <li key={i}>{l.replace(/^[-*]\s+/, '')}</li>
          ))}
        </ul>
      );
    }

    const parts = chunk.split(/(`[^`]+`)/g);
    return (
      <p key={idx} className="bp-p">
        {parts.map((part, i) =>
          part.startsWith('`') && part.endsWith('`') ? (
            <code key={i} className="bp-inline-code">
              {part.slice(1, -1)}
            </code>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
      </p>
    );
  });
}

export function BlogLivePreview({
  baseUrl,
  activeTab,
  profile,
  postDraft,
  posts,
  projectDraft,
  projects,
  sectionDraft,
  activeSectionItems,
  editingItemDraft,
  vpWidth = '100%',
  vpHeight = 'auto',
  mode,
  iframeUrl,
  iframeKey,
}: BlogLivePreviewProps) {
  if (mode === 'iframe') {
    return (
      <div className="blog-preview-scroll">
        <div
          className="blog-iframe-frame"
          style={{
            width: vpWidth || '100%',
            height: vpHeight === 'auto' ? '760px' : vpHeight,
          }}
        >
          <iframe
            key={`${iframeUrl}-${iframeKey}`}
            src={iframeUrl}
            title="Vista Web Real del Blog"
            className="blog-real-iframe"
          />
        </div>
      </div>
    );
  }

  const featuredPostsList = profile?.featured_post_ids?.length
    ? posts.filter((p) => profile.featured_post_ids.includes(p.id))
    : posts.slice(0, 4);

  const flagshipProject =
    projects.find((p) => p.id === profile?.featured_project_id || p.is_flagship) || projects[0];

  return (
    <div className="blog-preview-scroll">
      <div
        className="blog-terminal-canvas"
        style={{
          maxWidth: vpWidth === '100%' ? '820px' : vpWidth,
          minHeight: vpHeight === 'auto' ? undefined : vpHeight,
        }}
      >
        {/* Header Replica ~/eduardo _ */}
        <div className="bp-navbar">
          <div className="bp-brand">
            <span className="bp-muted">~/</span>
            <span>eduardo</span>
            <span className="bp-cursor" />
          </div>
          <div className="bp-nav-items">
            <span className={activeTab === 'profile' ? 'active' : ''}>Inicio</span>
            <span className={activeTab === 'posts' ? 'active' : ''}>Escritos</span>
            <span className={activeTab === 'projects' ? 'active' : ''}>Proyectos</span>
            <span className={activeTab === 'lifestyle' ? 'active' : ''}>Estilo &amp; /uses</span>
          </div>
        </div>

        <div className="bp-body">
          {/* TAB: ESCRITOS */}
          {activeTab === 'posts' && (
            <article className="bp-article">
              <div className="bp-article-topbar">
                <span>← cd .. /escritos</span>
                <span>{postDraft.read_time || '5 min read'}</span>
              </div>

              <div className="bp-overline">
                <span className="bp-cyan">{postDraft.date_display || 'Nov 2026'}</span>
                <span>•</span>
                <span>{(postDraft.category_label || postDraft.category || 'GENERAL').toUpperCase()}</span>
                {!postDraft.is_published && <span className="bp-draft-badge">BORRADOR</span>}
              </div>

              <h1 className="bp-title-xl">{postDraft.title || 'Título del escrito...'}</h1>

              {postDraft.excerpt && <p className="bp-excerpt">{postDraft.excerpt}</p>}

              <div className="bp-divider" />

              {postDraft.image_url && (
                <div className="bp-media-box">
                  <img
                    src={resolveBlogAsset(baseUrl, postDraft.image_url)}
                    alt={postDraft.title || 'Imagen del artículo'}
                  />
                </div>
              )}

              {postDraft.video_url && (
                <div className="bp-media-box">
                  <video src={resolveBlogAsset(baseUrl, postDraft.video_url)} controls />
                </div>
              )}

              {postDraft.link_url && (
                <div style={{ marginBottom: '16px' }}>
                  <span className="bp-link-pill">
                    {postDraft.link_label || 'Recurso / Demo'} ↗
                  </span>
                </div>
              )}

              {postDraft.code_snippet && (
                <div className="bp-code-card">
                  <div className="bp-code-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="bp-dot-cyan" />
                      <span>{postDraft.code_file || 'snippet.py'}</span>
                    </div>
                    <span>{(postDraft.code_lang || 'python').toUpperCase()}</span>
                  </div>
                  <pre>
                    <code>{postDraft.code_snippet}</code>
                  </pre>
                </div>
              )}

              <div className="bp-markdown-body">
                {renderSimpleMarkdown(postDraft.content || '')}
              </div>
            </article>
          )}

          {/* TAB: PROYECTOS */}
          {activeTab === 'projects' && (
            <div className="bp-projects-preview">
              <div className="bp-section-kicker">
                <span>~/proyectos</span>
                <span className="bp-cyan">/índice</span>
              </div>
              <div className="bp-project-flagship-card">
                <div className="bp-project-left">
                  <div className="bp-overline" style={{ paddingTop: 0 }}>
                    <span>0{projectDraft.display_order ?? 1}</span>
                    <span>/</span>
                    <span className="bp-cyan">
                      {projectDraft.is_flagship ? 'destacado (flagship)' : 'proyecto'}
                    </span>
                  </div>
                  <h2 className="bp-title-lg">{projectDraft.title || 'Nombre del Proyecto'}</h2>
                  <p className="bp-p">{projectDraft.description || 'Descripción del proyecto...'}</p>
                  <div className="bp-tech-row">
                    {(projectDraft.tech_stack || 'Python, FastAPI')
                      .split(',')
                      .map((tech, idx, arr) => (
                        <Fragment key={`${tech}-${idx}`}>
                          <span>{tech.trim()}</span>
                          {idx < arr.length - 1 && <span className="bp-muted">·</span>}
                        </Fragment>
                      ))}
                  </div>
                  <div className="bp-project-links">
                    {projectDraft.case_study_url && <span>Caso de Estudio →</span>}
                    {projectDraft.code_url && <span>Código [↗]</span>}
                    {projectDraft.demo_url && <span>Demo en vivo [↗]</span>}
                  </div>
                </div>
                {(projectDraft.image_url || projectDraft.video_url) && (
                  <div className="bp-project-media">
                    {projectDraft.image_url && (
                      <img
                        src={resolveBlogAsset(baseUrl, projectDraft.image_url)}
                        alt={projectDraft.title || 'Proyecto'}
                      />
                    )}
                    {projectDraft.video_url && !projectDraft.image_url && (
                      <video src={resolveBlogAsset(baseUrl, projectDraft.video_url)} controls />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: LIFESTYLE /USES */}
          {activeTab === 'lifestyle' && (
            <div className="bp-lifestyle-preview">
              <div className="bp-section-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    className="bp-dot-amber"
                    style={{ background: sectionDraft.accent_color || '#F59E0B' }}
                  />
                  <span>{sectionDraft.number_label || '01'}</span>
                  <span>/</span>
                  <span style={{ color: '#F4F4F5', fontWeight: 700 }}>
                    {(sectionDraft.title || 'SECCIÓN PERSONALIZADA').toUpperCase()}
                  </span>
                </div>
                <span>/{sectionDraft.slug || 'uses'}</span>
              </div>

              {sectionDraft.subtitle && (
                <p className="bp-excerpt" style={{ marginBottom: '14px' }}>
                  {sectionDraft.subtitle}
                </p>
              )}

              {sectionDraft.image_url && (
                <div className="bp-media-box">
                  <img
                    src={resolveBlogAsset(baseUrl, sectionDraft.image_url)}
                    alt={sectionDraft.title || 'Sección'}
                  />
                </div>
              )}

              {sectionDraft.video_url && (
                <div className="bp-media-box">
                  <video src={resolveBlogAsset(baseUrl, sectionDraft.video_url)} controls />
                </div>
              )}

              <div className="bp-uses-grid">
                {activeSectionItems.map((it) => (
                  <div key={it.id} className="bp-uses-row">
                    <div className="bp-uses-key">
                      {it.subtitle || 'ITEM'}
                      {it.extra_badge && <span className="bp-mini-tag">{it.extra_badge}</span>}
                    </div>
                    <div className="bp-uses-val">
                      <strong>{it.title}</strong>
                      {it.description && <p>{it.description}</p>}
                      {it.image_url && (
                        <img
                          src={resolveBlogAsset(baseUrl, it.image_url)}
                          alt={it.title}
                          className="bp-uses-thumb"
                        />
                      )}
                      {it.link_url && (
                        <span className="bp-cyan" style={{ fontSize: '12px' }}>
                          {it.link_label || 'Abrir recurso'} ↗
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {editingItemDraft && editingItemDraft.title && (
                  <div className="bp-uses-row bp-uses-row-draft">
                    <div className="bp-uses-key">
                      {editingItemDraft.subtitle || 'BORRADOR'}
                      {editingItemDraft.extra_badge && (
                        <span className="bp-mini-tag">{editingItemDraft.extra_badge}</span>
                      )}
                    </div>
                    <div className="bp-uses-val">
                      <strong>{editingItemDraft.title} (Editando...)</strong>
                      {editingItemDraft.description && <p>{editingItemDraft.description}</p>}
                    </div>
                  </div>
                )}

                {activeSectionItems.length === 0 && !editingItemDraft?.title && (
                  <div className="bp-muted" style={{ fontSize: '13px', padding: '12px 0' }}>
                    Agrega elementos a esta sección para verlos aquí como tabla de especificaciones.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: INICIO & PERFIL */}
          {activeTab === 'profile' && (
            <div className="bp-home-preview">
              {profile ? (
                <>
                  <header className="bp-hero">
                    {profile.banner_url && (
                      <div className="bp-media-box" style={{ marginBottom: '12px' }}>
                        <img
                          src={resolveBlogAsset(baseUrl, profile.banner_url)}
                          alt="Banner Blog"
                        />
                      </div>
                    )}
                    {profile.avatar_url && (
                      <img
                        src={resolveBlogAsset(baseUrl, profile.avatar_url)}
                        alt="Avatar"
                        className="bp-avatar"
                      />
                    )}
                    <h1 className="bp-title-xl">{profile.headline}</h1>
                    <p className="bp-excerpt">{profile.bio}</p>
                    <div className="bp-status-row">
                      <span className="bp-dot-cyan" />
                      <span>{profile.status_text}</span>
                    </div>
                  </header>

                  <section className="bp-home-section">
                    <div className="bp-section-head">
                      <span>01 / ESCRITOS SELECCIONADOS ({featuredPostsList.length})</span>
                      <span className="bp-cyan">ver todos →</span>
                    </div>
                    <div className="bp-featured-list">
                      {featuredPostsList.map((fp) => (
                        <div key={fp.id} className="bp-featured-row">
                          <div>
                            <strong>{fp.title}</strong>
                            <span className="bp-muted"> #{fp.category}</span>
                          </div>
                          <span className="bp-muted">{fp.date_display}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {flagshipProject && (
                    <section className="bp-home-section">
                      <div className="bp-section-head">
                        <span>02 / PROYECTO DESTACADO</span>
                        <span className="bp-cyan">ver portafolio →</span>
                      </div>
                      <div className="bp-flagship-box">
                        <span className="bp-cyan" style={{ fontSize: '12px' }}>
                          01 / destacado
                        </span>
                        <h3 className="bp-title-lg">{flagshipProject.title}</h3>
                        <p className="bp-p">{flagshipProject.description}</p>
                        <div className="bp-tech-row">{flagshipProject.tech_stack}</div>
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <p className="bp-muted">Cargando perfil del Blog...</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
