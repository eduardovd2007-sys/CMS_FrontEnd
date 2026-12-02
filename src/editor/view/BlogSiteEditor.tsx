import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BlogLifestyleItem,
  BlogLifestyleSection,
  BlogPost,
  BlogProfile,
  BlogProject,
  ManagedCmsSite,
} from '@core/model/app.model';
import { blogApiService } from '@core/service/blog-api.service';
import { sitesRegistryService } from '@core/service/sites-registry.service';
import { UnauthorizedCmsError } from '@core/service/cms-api.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';
import { BlogLivePreview } from '@editor/view/BlogLivePreview';
import {
  IconExternalLink,
  IconEye,
  IconFileEdit,
  IconPlus,
  IconRefresh,
  IconThemeContrast,
  IconTrash,
} from '@shared/view/SvgIcons';

interface BlogSiteEditorProps {
  token: string;
  activeSite: ManagedCmsSite;
  onOpenAddSite: () => void;
  onToggleTheme: () => void;
  onNotify: (text: string) => void;
  onUnauthorized: (msg: string) => void;
}

type BlogSectionTab = 'profile' | 'posts' | 'projects' | 'lifestyle';

function resolveAssetUrl(baseUrl: string, rawUrl?: string): string {
  const val = (rawUrl || '').trim();
  if (!val) return '';
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  if (val.startsWith('/')) return `${baseUrl.replace(/\/+$/, '')}${val}`;
  return val;
}

export function BlogSiteEditor({
  token,
  activeSite,
  onOpenAddSite,
  onToggleTheme,
  onNotify,
  onUnauthorized,
}: BlogSiteEditorProps) {
  const baseUrl = activeSite.apiBaseUrl;
  const adminKey = token || activeSite.token || '';

  const [tab, setTab] = useState<BlogSectionTab>('posts');
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');
  const [previewEngine, setPreviewEngine] = useState<'live' | 'iframe'>('live');
  const [vpWidth, setVpWidth] = useState<string>('100%');
  const [vpHeight, setVpHeight] = useState<string>('auto');
  const [iframeRefreshKey, setIframeRefreshKey] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [online, setOnline] = useState<boolean>(false);

  const [profile, setProfile] = useState<BlogProfile | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [projects, setProjects] = useState<BlogProject[]>([]);
  const [lifestyleSections, setLifestyleSections] = useState<BlogLifestyleSection[]>([]);

  const [selectedPostId, setSelectedPostId] = useState<number | 'new'>('new');
  const [postDraft, setPostDraft] = useState<Partial<BlogPost>>({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    category: 'architecture',
    category_label: 'Architecture',
    read_time: '5 min read',
    date_display: new Date().toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }),
    code_file: '',
    code_lang: 'python',
    code_snippet: '',
    is_published: true,
    is_featured_home: false,
    image_url: '',
    video_url: '',
    link_url: '',
    link_label: '',
  });

  const [selectedProjectId, setSelectedProjectId] = useState<number | 'new'>('new');
  const [projectDraft, setProjectDraft] = useState<Partial<BlogProject>>({
    title: '',
    slug: '',
    description: '',
    tech_stack: 'Python, FastAPI, SQLite',
    case_study_url: '',
    code_url: '',
    image_url: '',
    video_url: '',
    demo_url: '',
    extra_link_url: '',
    extra_link_label: '',
    is_flagship: false,
    display_order: 1,
  });

  const [selectedSectionId, setSelectedSectionId] = useState<number | 'new'>('new');
  const [sectionDraft, setSectionDraft] = useState<Partial<BlogLifestyleSection>>({
    number_label: '01',
    title: '',
    slug: '',
    subtitle: '',
    accent_color: '#0038ff',
    image_url: '',
    video_url: '',
    link_url: '',
    link_label: '',
    display_order: 1,
  });

  const [itemModalSectionId, setItemModalSectionId] = useState<number | null>(null);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [itemDraft, setItemDraft] = useState<Partial<BlogLifestyleItem>>({
    title: '',
    subtitle: '',
    description: '',
    extra_badge: '',
    image_url: '',
    video_url: '',
    link_url: '',
    link_label: '',
    display_order: 1,
  });

  const initialAutoSelectedRef = useRef<string>('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prof, allPosts, allProjects, allSections] = await Promise.all([
        blogApiService.getProfile(baseUrl),
        blogApiService.listPosts(baseUrl),
        blogApiService.listProjects(baseUrl),
        blogApiService.listLifestyleSections(baseUrl),
      ]);
      setOnline(true);
      setProfile(prof);
      setPosts(allPosts);
      setProjects(allProjects);
      setLifestyleSections(allSections);

      if (initialAutoSelectedRef.current !== baseUrl) {
        initialAutoSelectedRef.current = baseUrl;
        if (allPosts.length > 0) {
          setSelectedPostId(allPosts[0].id);
          setPostDraft(allPosts[0]);
        }
        if (allProjects.length > 0) {
          setSelectedProjectId(allProjects[0].id);
          setProjectDraft(allProjects[0]);
        }
        if (allSections.length > 0) {
          setSelectedSectionId(allSections[0].id);
          setSectionDraft(allSections[0]);
        }
      }
    } catch (err) {
      setOnline(false);
      if (err instanceof UnauthorizedCmsError) {
        onUnauthorized(err.message);
      } else {
        onNotify(
          `No se pudo conectar con ${activeSite.name} (${baseUrl}). Ejecuta python blog/backend/run_server.py.`,
        );
      }
    } finally {
      setLoading(false);
    }
  }, [baseUrl, activeSite.name, onNotify, onUnauthorized]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeLifestyleSection = useMemo(
    () =>
      typeof selectedSectionId === 'number'
        ? lifestyleSections.find((s) => s.id === selectedSectionId) || null
        : null,
    [lifestyleSections, selectedSectionId],
  );

  const handleUpload = async (
    file: File,
    onUrl: (url: string) => void,
    label = 'Archivo',
  ) => {
    try {
      setSaving(true);
      const url = await blogApiService.uploadMedia(baseUrl, adminKey, file);
      onUrl(url);
      onNotify(`${label} subido a ${activeSite.name}`);
    } catch (err) {
      onNotify(`Error al subir archivo: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  // ── Profile Handlers ──────────────────────────────────────────────────

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await blogApiService.updateProfile(baseUrl, adminKey, profile);
      setProfile(updated);
      onNotify('Perfil e Inicio del Blog actualizados en SQLite');
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) onUnauthorized(err.message);
      else onNotify(`Error al guardar perfil: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleFeaturedPost = async (postId: number) => {
    if (!profile) return;
    const current = profile.featured_post_ids || [];
    const next = current.includes(postId)
      ? current.filter((id) => id !== postId)
      : [...current, postId];
    setSaving(true);
    try {
      await blogApiService.updateFeaturedPosts(baseUrl, adminKey, next);
      setProfile({ ...profile, featured_post_ids: next });
      onNotify('Escritos destacados en Home actualizados');
    } catch (err) {
      onNotify(`Error al actualizar destacados: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const selectFeaturedProject = async (projectId: number) => {
    setSaving(true);
    try {
      await blogApiService.setFeaturedProject(baseUrl, adminKey, projectId);
      setProfile((prev) => (prev ? { ...prev, featured_project_id: projectId } : prev));
      await loadAll();
      onNotify('Proyecto Flagship del Home actualizado');
    } catch (err) {
      onNotify(`Error al marcar flagship: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  // ── Posts Handlers ────────────────────────────────────────────────────

  const startNewPost = () => {
    setSelectedPostId('new');
    setPostDraft({
      title: '',
      slug: '',
      excerpt: '',
      content: '## Introducción\n\nEscribe aquí tu artículo en Markdown...',
      category: 'architecture',
      category_label: 'Architecture',
      read_time: '5 min read',
      date_display: new Date().toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }),
      code_file: '',
      code_lang: 'python',
      code_snippet: '',
      is_published: true,
      is_featured_home: false,
      image_url: '',
      video_url: '',
      link_url: '',
      link_label: '',
    });
  };

  const savePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postDraft.title?.trim() || !postDraft.content?.trim()) {
      onNotify('El título y el contenido son obligatorios');
      return;
    }
    setSaving(true);
    try {
      if (selectedPostId === 'new') {
        const created = await blogApiService.createPost(baseUrl, adminKey, {
          ...postDraft,
          title: postDraft.title.trim(),
          slug: (postDraft.slug || sharedUtilsService.slugify(postDraft.title)).trim(),
          content: postDraft.content,
        });
        setSelectedPostId(created.id);
        setPostDraft(created);
        onNotify(`Escrito "${created.title}" publicado en el Blog`);
      } else {
        const updated = await blogApiService.updatePost(
          baseUrl,
          adminKey,
          selectedPostId,
          postDraft,
        );
        setPostDraft(updated);
        onNotify(`Escrito "${updated.title}" guardado`);
      }
      await loadAll();
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) onUnauthorized(err.message);
      else onNotify(`Error al guardar escrito: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const removePost = async () => {
    if (selectedPostId === 'new') return;
    if (!window.confirm('¿Eliminar permanentemente este escrito?')) return;
    setSaving(true);
    try {
      await blogApiService.deletePost(baseUrl, adminKey, selectedPostId);
      onNotify('Escrito eliminado');
      startNewPost();
      await loadAll();
    } catch (err) {
      onNotify(`Error al eliminar escrito: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  // ── Projects Handlers ─────────────────────────────────────────────────

  const startNewProject = () => {
    setSelectedProjectId('new');
    setProjectDraft({
      title: '',
      slug: '',
      description: '',
      tech_stack: 'TypeScript, React, FastAPI',
      case_study_url: '',
      code_url: '',
      image_url: '',
      video_url: '',
      demo_url: '',
      extra_link_url: '',
      extra_link_label: '',
      is_flagship: false,
      display_order: projects.length + 1,
    });
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectDraft.title?.trim() || !projectDraft.description?.trim()) {
      onNotify('Título y descripción son obligatorios');
      return;
    }
    setSaving(true);
    try {
      if (selectedProjectId === 'new') {
        const created = await blogApiService.createProject(baseUrl, adminKey, {
          ...projectDraft,
          title: projectDraft.title.trim(),
          slug: (projectDraft.slug || sharedUtilsService.slugify(projectDraft.title)).trim(),
          description: projectDraft.description,
          tech_stack: projectDraft.tech_stack || 'Engineering',
        });
        setSelectedProjectId(created.id);
        setProjectDraft(created);
        onNotify(`Proyecto "${created.title}" agregado al Blog`);
      } else {
        const updated = await blogApiService.updateProject(
          baseUrl,
          adminKey,
          selectedProjectId,
          projectDraft,
        );
        setProjectDraft(updated);
        onNotify(`Proyecto "${updated.title}" guardado`);
      }
      await loadAll();
    } catch (err) {
      onNotify(`Error al guardar proyecto: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const removeProject = async () => {
    if (selectedProjectId === 'new') return;
    if (!window.confirm('¿Eliminar este proyecto del Blog?')) return;
    setSaving(true);
    try {
      await blogApiService.deleteProject(baseUrl, adminKey, selectedProjectId);
      onNotify('Proyecto eliminado');
      startNewProject();
      await loadAll();
    } catch (err) {
      onNotify(`Error al eliminar proyecto: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  // ── Lifestyle Sections & Items (/uses) ────────────────────────────────

  const startNewSection = () => {
    setSelectedSectionId('new');
    setSectionDraft({
      number_label: `0${lifestyleSections.length + 1}`,
      title: '',
      slug: '',
      subtitle: '',
      accent_color: '#0038ff',
      image_url: '',
      video_url: '',
      link_url: '',
      link_label: '',
      display_order: lifestyleSections.length + 1,
    });
  };

  const saveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionDraft.title?.trim()) {
      onNotify('El título de la sección es obligatorio');
      return;
    }
    setSaving(true);
    try {
      if (selectedSectionId === 'new') {
        const created = await blogApiService.createLifestyleSection(baseUrl, adminKey, {
          ...sectionDraft,
          title: sectionDraft.title.trim(),
          number_label: sectionDraft.number_label || '01',
          slug: (sectionDraft.slug || sharedUtilsService.slugify(sectionDraft.title)).trim(),
        });
        setSelectedSectionId(created.id);
        setSectionDraft(created);
        onNotify(`Sección "${created.title}" creada`);
      } else {
        const updated = await blogApiService.updateLifestyleSection(
          baseUrl,
          adminKey,
          selectedSectionId,
          sectionDraft,
        );
        setSectionDraft(updated);
        onNotify(`Sección "${updated.title}" actualizada`);
      }
      await loadAll();
    } catch (err) {
      onNotify(`Error al guardar sección: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const removeSection = async () => {
    if (selectedSectionId === 'new') return;
    if (!window.confirm('¿Eliminar esta sección y todos sus items?')) return;
    setSaving(true);
    try {
      await blogApiService.deleteLifestyleSection(baseUrl, adminKey, selectedSectionId);
      onNotify('Sección eliminada');
      startNewSection();
      await loadAll();
    } catch (err) {
      onNotify(`Error al eliminar sección: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const openNewItemForm = (sectionId: number) => {
    setItemModalSectionId(sectionId);
    setEditingItemId(null);
    setItemDraft({
      title: '',
      subtitle: '',
      description: '',
      extra_badge: '',
      image_url: '',
      video_url: '',
      link_url: '',
      link_label: '',
      display_order: (activeLifestyleSection?.items.length || 0) + 1,
    });
  };

  const openEditItemForm = (item: BlogLifestyleItem) => {
    setItemModalSectionId(item.section_id);
    setEditingItemId(item.id);
    setItemDraft({ ...item });
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemModalSectionId || !itemDraft.title?.trim()) return;
    setSaving(true);
    try {
      if (editingItemId) {
        await blogApiService.updateLifestyleItem(baseUrl, adminKey, editingItemId, itemDraft);
        onNotify('Elemento actualizado');
      } else {
        await blogApiService.createLifestyleItem(baseUrl, adminKey, itemModalSectionId, {
          ...itemDraft,
          title: itemDraft.title.trim(),
        });
        onNotify('Elemento agregado a la sección');
      }
      setItemModalSectionId(null);
      setEditingItemId(null);
      await loadAll();
    } catch (err) {
      onNotify(`Error al guardar elemento: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (itemId: number) => {
    if (!window.confirm('¿Eliminar este elemento?')) return;
    setSaving(true);
    try {
      await blogApiService.deleteLifestyleItem(baseUrl, adminKey, itemId);
      onNotify('Elemento eliminado');
      await loadAll();
    } catch (err) {
      onNotify(`Error al eliminar elemento: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-icon" style={{ background: activeSite.color }}>
              <IconFileEdit size={15} />
            </div>
            <span>EDITOR BLOG · {activeSite.name.toUpperCase()}</span>
          </div>

          <div className="segmented">
            <button
              type="button"
              className={tab === 'posts' ? 'active' : ''}
              onClick={() => setTab('posts')}
            >
              Escritos ({posts.length})
            </button>
            <button
              type="button"
              className={tab === 'projects' ? 'active' : ''}
              onClick={() => setTab('projects')}
            >
              Proyectos ({projects.length})
            </button>
            <button
              type="button"
              className={tab === 'lifestyle' ? 'active' : ''}
              onClick={() => setTab('lifestyle')}
            >
              Secciones /uses ({lifestyleSections.length})
            </button>
            <button
              type="button"
              className={tab === 'profile' ? 'active' : ''}
              onClick={() => setTab('profile')}
            >
              Inicio &amp; Perfil
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <div className="segmented">
            <button
              type="button"
              className={viewMode === 'split' ? 'active' : ''}
              onClick={() => setViewMode('split')}
              data-tooltip="Muestra editor a la izquierda y vista previa del Blog a la derecha"
            >
              Dividida
            </button>
            <button
              type="button"
              className={viewMode === 'editor' ? 'active' : ''}
              onClick={() => setViewMode('editor')}
            >
              Editor
            </button>
            <button
              type="button"
              className={viewMode === 'preview' ? 'active' : ''}
              onClick={() => setViewMode('preview')}
            >
              Vista Previa
            </button>
          </div>
          <span className={`backend-status-pill ${online ? 'online' : 'offline'}`}>
            <span className="status-dot-mini" />
            <span>{online ? 'BLOG ONLINE' : 'OFFLINE'}</span>
          </span>
          <button type="button" className="btn btn-sm" onClick={onOpenAddSite}>
            <IconPlus size={13} />
            <span>+ Sitio</span>
          </button>
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => void loadAll()}
            disabled={loading}
            title="Recargar datos del Blog"
          >
            <IconRefresh size={14} />
          </button>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onToggleTheme}
            title="Cambiar tema claro/oscuro"
          >
            <IconThemeContrast size={15} />
          </button>
          <a
            href={sitesRegistryService.resolvePublicUrl(activeSite)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <span>Ver {activeSite.domain}</span>
            <IconExternalLink size={13} />
          </a>
        </div>
      </header>

      <main className="blog-workspace" data-view={viewMode}>
        <div className="blog-editor-col">
        {tab === 'posts' && (
          <div className="blog-split-grid">
            <aside className="blog-list-col">
              <div className="blog-col-header">
                <span>// ESCRITOS ({posts.length})</span>
                <button type="button" className="btn btn-sm btn-primary" onClick={startNewPost}>
                  <IconPlus size={12} />
                  <span>Nuevo</span>
                </button>
              </div>
              <div className="blog-items-list">
                {posts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    className={`blog-list-item ${selectedPostId === post.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedPostId(post.id);
                      setPostDraft(post);
                    }}
                  >
                    <div className="blog-list-item-title">{post.title}</div>
                    <div className="blog-list-item-meta">
                      <span>{post.category_label || post.category}</span>
                      <span>
                        {post.is_featured_home ? '★ Home · ' : ''}
                        {post.is_published ? 'PUBLICADO' : 'OCULTO'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <form className="blog-form-col" onSubmit={savePost}>
              <div className="blog-form-header">
                <h3>
                  {selectedPostId === 'new'
                    ? '+ Crear nuevo escrito en el Blog'
                    : `Editando Escrito #${selectedPostId}`}
                </h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {selectedPostId !== 'new' && (
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => void removePost()}
                      disabled={saving}
                    >
                      <IconTrash size={13} />
                      <span>Eliminar</span>
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? 'Guardando...' : 'Guardar Escrito'}
                  </button>
                </div>
              </div>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Título *
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={postDraft.title || ''}
                    onChange={(e) => setPostDraft((p) => ({ ...p, title: e.target.value }))}
                  />
                </label>
                <label className="form-field">
                  Slug URL
                  <input
                    type="text"
                    className="form-input"
                    placeholder="auto-generado-del-titulo"
                    value={postDraft.slug || ''}
                    onChange={(e) => setPostDraft((p) => ({ ...p, slug: e.target.value }))}
                  />
                </label>
                <label className="form-field">
                  Categoría visible
                  <input
                    type="text"
                    className="form-input"
                    value={postDraft.category_label || ''}
                    onChange={(e) =>
                      setPostDraft((p) => ({
                        ...p,
                        category_label: e.target.value,
                        category: sharedUtilsService.slugify(e.target.value) || 'general',
                      }))
                    }
                  />
                </label>
                <label className="form-field">
                  Tiempo de lectura / Fecha
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="6 min read"
                      value={postDraft.read_time || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, read_time: e.target.value }))}
                    />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Nov 2026"
                      value={postDraft.date_display || ''}
                      onChange={(e) =>
                        setPostDraft((p) => ({ ...p, date_display: e.target.value }))
                      }
                    />
                  </div>
                </label>
              </div>

              <label className="form-field">
                Extracto / Resumen
                <textarea
                  className="form-input"
                  rows={2}
                  value={postDraft.excerpt || ''}
                  onChange={(e) => setPostDraft((p) => ({ ...p, excerpt: e.target.value }))}
                />
              </label>

              <label className="form-field">
                Contenido Markdown *
                <textarea
                  className="form-input"
                  rows={9}
                  required
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}
                  value={postDraft.content || ''}
                  onChange={(e) => setPostDraft((p) => ({ ...p, content: e.target.value }))}
                />
              </label>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Imagen de portada (URL o Subir)
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={postDraft.image_url || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, image_url: e.target.value }))}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setPostDraft((p) => ({ ...p, image_url: url })),
                              'Imagen de escrito',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  {postDraft.image_url && (
                    <img
                      src={resolveAssetUrl(baseUrl, postDraft.image_url)}
                      alt="Preview"
                      className="blog-media-thumb"
                    />
                  )}
                </label>
                <label className="form-field">
                  Video URL / MP4 / Subir Video
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={postDraft.video_url || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, video_url: e.target.value }))}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="video/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setPostDraft((p) => ({ ...p, video_url: url })),
                              'Video de escrito',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </label>
              </div>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Snippet de Código — Archivo y Lenguaje
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '6px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="worker.py"
                      value={postDraft.code_file || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, code_file: e.target.value }))}
                    />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="python"
                      value={postDraft.code_lang || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, code_lang: e.target.value }))}
                    />
                  </div>
                </label>
                <label className="form-field">
                  Enlace externo / Texto botón
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="https://..."
                      value={postDraft.link_url || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, link_url: e.target.value }))}
                    />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Ver Demo"
                      value={postDraft.link_label || ''}
                      onChange={(e) => setPostDraft((p) => ({ ...p, link_label: e.target.value }))}
                    />
                  </div>
                </label>
              </div>

              <label className="form-field">
                Bloque de código destacado (opcional)
                <textarea
                  className="form-input"
                  rows={4}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                  value={postDraft.code_snippet || ''}
                  onChange={(e) => setPostDraft((p) => ({ ...p, code_snippet: e.target.value }))}
                />
              </label>

              <div className="blog-checkbox-row">
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(postDraft.is_published)}
                    onChange={(e) =>
                      setPostDraft((p) => ({ ...p, is_published: e.target.checked }))
                    }
                  />
                  <span>Publicado públicamente</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(postDraft.is_featured_home)}
                    onChange={(e) =>
                      setPostDraft((p) => ({ ...p, is_featured_home: e.target.checked }))
                    }
                  />
                  <span>★ Destacar en Inicio (Home)</span>
                </label>
              </div>
            </form>
          </div>
        )}

        {tab === 'projects' && (
          <div className="blog-split-grid">
            <aside className="blog-list-col">
              <div className="blog-col-header">
                <span>// PROYECTOS ({projects.length})</span>
                <button type="button" className="btn btn-sm btn-primary" onClick={startNewProject}>
                  <IconPlus size={12} />
                  <span>Nuevo</span>
                </button>
              </div>
              <div className="blog-items-list">
                {projects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    className={`blog-list-item ${selectedProjectId === proj.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedProjectId(proj.id);
                      setProjectDraft(proj);
                    }}
                  >
                    <div className="blog-list-item-title">
                      {proj.is_flagship ? '★ ' : ''}
                      {proj.title}
                    </div>
                    <div className="blog-list-item-meta">
                      <span>{proj.tech_stack}</span>
                      <span>#{proj.display_order}</span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <form className="blog-form-col" onSubmit={saveProject}>
              <div className="blog-form-header">
                <h3>
                  {selectedProjectId === 'new'
                    ? '+ Crear nuevo Proyecto'
                    : `Editando Proyecto #${selectedProjectId}`}
                </h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {selectedProjectId !== 'new' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => void selectFeaturedProject(selectedProjectId)}
                        disabled={saving}
                      >
                        ★ Fijar como Flagship en Home
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => void removeProject()}
                        disabled={saving}
                      >
                        <IconTrash size={13} />
                        <span>Eliminar</span>
                      </button>
                    </>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? 'Guardando...' : 'Guardar Proyecto'}
                  </button>
                </div>
              </div>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Título *
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={projectDraft.title || ''}
                    onChange={(e) => setProjectDraft((p) => ({ ...p, title: e.target.value }))}
                  />
                </label>
                <label className="form-field">
                  Stack tecnológico *
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={projectDraft.tech_stack || ''}
                    onChange={(e) => setProjectDraft((p) => ({ ...p, tech_stack: e.target.value }))}
                  />
                </label>
              </div>

              <label className="form-field">
                Descripción *
                <textarea
                  className="form-input"
                  rows={4}
                  required
                  value={projectDraft.description || ''}
                  onChange={(e) => setProjectDraft((p) => ({ ...p, description: e.target.value }))}
                />
              </label>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Imagen del Proyecto (URL o Subir)
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={projectDraft.image_url || ''}
                      onChange={(e) => setProjectDraft((p) => ({ ...p, image_url: e.target.value }))}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setProjectDraft((p) => ({ ...p, image_url: url })),
                              'Imagen de proyecto',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  {projectDraft.image_url && (
                    <img
                      src={resolveAssetUrl(baseUrl, projectDraft.image_url)}
                      alt="Preview"
                      className="blog-media-thumb"
                    />
                  )}
                </label>
                <label className="form-field">
                  Video URL / MP4
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={projectDraft.video_url || ''}
                      onChange={(e) => setProjectDraft((p) => ({ ...p, video_url: e.target.value }))}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="video/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setProjectDraft((p) => ({ ...p, video_url: url })),
                              'Video de proyecto',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </label>
              </div>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  URL Repositorio / Código
                  <input
                    type="text"
                    className="form-input"
                    value={projectDraft.code_url || ''}
                    onChange={(e) => setProjectDraft((p) => ({ ...p, code_url: e.target.value }))}
                  />
                </label>
                <label className="form-field">
                  URL Demo en vivo
                  <input
                    type="text"
                    className="form-input"
                    value={projectDraft.demo_url || ''}
                    onChange={(e) => setProjectDraft((p) => ({ ...p, demo_url: e.target.value }))}
                  />
                </label>
                <label className="form-field">
                  URL Case Study
                  <input
                    type="text"
                    className="form-input"
                    value={projectDraft.case_study_url || ''}
                    onChange={(e) =>
                      setProjectDraft((p) => ({ ...p, case_study_url: e.target.value }))
                    }
                  />
                </label>
                <label className="form-field">
                  Orden / Flagship
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="number"
                      className="form-input"
                      style={{ width: '90px' }}
                      value={projectDraft.display_order ?? 1}
                      onChange={(e) =>
                        setProjectDraft((p) => ({ ...p, display_order: Number(e.target.value) }))
                      }
                    />
                    <label style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '12px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(projectDraft.is_flagship)}
                        onChange={(e) =>
                          setProjectDraft((p) => ({ ...p, is_flagship: e.target.checked }))
                        }
                      />
                      <span>★ Proyecto Flagship</span>
                    </label>
                  </div>
                </label>
              </div>
            </form>
          </div>
        )}

        {tab === 'lifestyle' && (
          <div className="blog-split-grid">
            <aside className="blog-list-col">
              <div className="blog-col-header">
                <span>// SECCIONES /USES ({lifestyleSections.length})</span>
                <button type="button" className="btn btn-sm btn-primary" onClick={startNewSection}>
                  <IconPlus size={12} />
                  <span>Nueva</span>
                </button>
              </div>
              <div className="blog-items-list">
                {lifestyleSections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    className={`blog-list-item ${selectedSectionId === sec.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSectionId(sec.id);
                      setSectionDraft(sec);
                      setItemModalSectionId(null);
                    }}
                  >
                    <div className="blog-list-item-title">
                      {sec.number_label} · {sec.title}
                    </div>
                    <div className="blog-list-item-meta">
                      <span>/{sec.slug}</span>
                      <span>{sec.items.length} items</span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <div className="blog-form-col">
              <form onSubmit={saveSection} className="blog-subcard">
                <div className="blog-form-header">
                  <h3>
                    {selectedSectionId === 'new'
                      ? '+ Nueva Sección Dinámica (/uses)'
                      : `Sección ${sectionDraft.number_label || ''} · ${sectionDraft.title || ''}`}
                  </h3>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {selectedSectionId !== 'new' && (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => void removeSection()}
                        disabled={saving}
                      >
                        <IconTrash size={13} />
                        <span>Eliminar Sección</span>
                      </button>
                    )}
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                      Guardar Sección
                    </button>
                  </div>
                </div>

                <div className="blog-form-grid-2">
                  <label className="form-field">
                    Título de la sección *
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={sectionDraft.title || ''}
                      onChange={(e) => setSectionDraft((s) => ({ ...s, title: e.target.value }))}
                    />
                  </label>
                  <label className="form-field">
                    Número / Etiqueta &amp; Color Acento
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="04"
                        value={sectionDraft.number_label || ''}
                        onChange={(e) =>
                          setSectionDraft((s) => ({ ...s, number_label: e.target.value }))
                        }
                      />
                      <input
                        type="color"
                        value={sectionDraft.accent_color || '#0038ff'}
                        onChange={(e) =>
                          setSectionDraft((s) => ({ ...s, accent_color: e.target.value }))
                        }
                      />
                    </div>
                  </label>
                </div>

                <label className="form-field">
                  Subtítulo / Descripción breve
                  <input
                    type="text"
                    className="form-input"
                    value={sectionDraft.subtitle || ''}
                    onChange={(e) => setSectionDraft((s) => ({ ...s, subtitle: e.target.value }))}
                  />
                </label>

                <div className="blog-form-grid-2">
                  <label className="form-field">
                    Imagen destacada de sección (URL o Subir)
                    <div className="blog-upload-row">
                      <input
                        type="text"
                        className="form-input"
                        value={sectionDraft.image_url || ''}
                        onChange={(e) =>
                          setSectionDraft((s) => ({ ...s, image_url: e.target.value }))
                        }
                      />
                      <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                        Subir
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              void handleUpload(
                                file,
                                (url) => setSectionDraft((s) => ({ ...s, image_url: url })),
                                'Imagen de sección',
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                  </label>
                  <label className="form-field">
                    Enlace de sección (URL / Texto)
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '6px' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="https://..."
                        value={sectionDraft.link_url || ''}
                        onChange={(e) =>
                          setSectionDraft((s) => ({ ...s, link_url: e.target.value }))
                        }
                      />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Abrir ↗"
                        value={sectionDraft.link_label || ''}
                        onChange={(e) =>
                          setSectionDraft((s) => ({ ...s, link_label: e.target.value }))
                        }
                      />
                    </div>
                  </label>
                </div>
              </form>

              {activeLifestyleSection && (
                <div className="blog-subcard">
                  <div className="blog-form-header">
                    <h4>
                      Elementos de "{activeLifestyleSection.title}" (
                      {activeLifestyleSection.items.length})
                    </h4>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => openNewItemForm(activeLifestyleSection.id)}
                    >
                      <IconPlus size={12} />
                      <span>Agregar Elemento</span>
                    </button>
                  </div>

                  {itemModalSectionId === activeLifestyleSection.id && (
                    <form onSubmit={saveItem} className="blog-inline-item-form">
                      <div className="blog-form-grid-2">
                        <label className="form-field">
                          Título *
                          <input
                            type="text"
                            className="form-input"
                            required
                            value={itemDraft.title || ''}
                            onChange={(e) =>
                              setItemDraft((d) => ({ ...d, title: e.target.value }))
                            }
                          />
                        </label>
                        <label className="form-field">
                          Subtítulo / Marca / Badge
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Subtítulo"
                              value={itemDraft.subtitle || ''}
                              onChange={(e) =>
                                setItemDraft((d) => ({ ...d, subtitle: e.target.value }))
                              }
                            />
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Badge extra"
                              value={itemDraft.extra_badge || ''}
                              onChange={(e) =>
                                setItemDraft((d) => ({ ...d, extra_badge: e.target.value }))
                              }
                            />
                          </div>
                        </label>
                      </div>
                      <label className="form-field">
                        Descripción
                        <textarea
                          className="form-input"
                          rows={2}
                          value={itemDraft.description || ''}
                          onChange={(e) =>
                            setItemDraft((d) => ({ ...d, description: e.target.value }))
                          }
                        />
                      </label>
                      <div className="blog-form-grid-2">
                        <label className="form-field">
                          Imagen (URL o Subir)
                          <div className="blog-upload-row">
                            <input
                              type="text"
                              className="form-input"
                              value={itemDraft.image_url || ''}
                              onChange={(e) =>
                                setItemDraft((d) => ({ ...d, image_url: e.target.value }))
                              }
                            />
                            <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                              Subir
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    void handleUpload(
                                      file,
                                      (url) => setItemDraft((d) => ({ ...d, image_url: url })),
                                      'Imagen de elemento',
                                    );
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </label>
                        <label className="form-field">
                          Enlace externo (URL / Texto)
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '6px' }}>
                            <input
                              type="text"
                              className="form-input"
                              value={itemDraft.link_url || ''}
                              onChange={(e) =>
                                setItemDraft((d) => ({ ...d, link_url: e.target.value }))
                              }
                            />
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Ver ↗"
                              value={itemDraft.link_label || ''}
                              onChange={(e) =>
                                setItemDraft((d) => ({ ...d, link_label: e.target.value }))
                              }
                            />
                          </div>
                        </label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setItemModalSectionId(null)}
                        >
                          Cancelar
                        </button>
                        <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                          {editingItemId ? 'Actualizar Elemento' : 'Crear Elemento'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="blog-subitems-grid">
                    {activeLifestyleSection.items.map((item) => (
                      <div key={item.id} className="blog-subitem-card">
                        {item.image_url && (
                          <img
                            src={resolveAssetUrl(baseUrl, item.image_url)}
                            alt={item.title}
                            className="blog-subitem-img"
                          />
                        )}
                        <div className="blog-subitem-body">
                          <strong>{item.title}</strong>
                          {item.subtitle && <span className="muted">{item.subtitle}</span>}
                          {item.extra_badge && (
                            <span className="blog-mini-badge">{item.extra_badge}</span>
                          )}
                          <p>{item.description}</p>
                        </div>
                        <div className="blog-subitem-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditItemForm(item)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-ghost"
                            onClick={() => void removeItem(item.id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                    {activeLifestyleSection.items.length === 0 && (
                      <div className="empty-state">
                        No hay elementos aún. Haz clic en "+ Agregar Elemento".
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'profile' && profile && (
          <div className="blog-profile-grid">
            <form className="blog-subcard" onSubmit={saveProfile}>
              <div className="blog-form-header">
                <h3>// PERFIL, HERO &amp; MULTIMEDIA DEL BLOG</h3>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  Guardar Perfil
                </button>
              </div>

              <label className="form-field">
                Titular / Headline *
                <input
                  type="text"
                  className="form-input"
                  value={profile.headline}
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                />
              </label>

              <label className="form-field">
                Biografía (Bio)
                <textarea
                  className="form-input"
                  rows={4}
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                />
              </label>

              <div className="blog-form-grid-2">
                <label className="form-field">
                  Texto de Estado (Status)
                  <input
                    type="text"
                    className="form-input"
                    value={profile.status_text}
                    onChange={(e) => setProfile({ ...profile, status_text: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  Avatar URL / Subir
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={profile.avatar_url}
                      onChange={(e) => setProfile({ ...profile, avatar_url: e.target.value })}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setProfile((p) => (p ? { ...p, avatar_url: url } : p)),
                              'Avatar',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </label>
                <label className="form-field">
                  Banner Imagen URL / Subir
                  <div className="blog-upload-row">
                    <input
                      type="text"
                      className="form-input"
                      value={profile.banner_url}
                      onChange={(e) => setProfile({ ...profile, banner_url: e.target.value })}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(
                              file,
                              (url) => setProfile((p) => (p ? { ...p, banner_url: url } : p)),
                              'Banner',
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </label>
                <label className="form-field">
                  GitHub URL
                  <input
                    type="text"
                    className="form-input"
                    value={profile.github_url}
                    onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  LinkedIn URL
                  <input
                    type="text"
                    className="form-input"
                    value={profile.linkedin_url}
                    onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  Twitter / X URL
                  <input
                    type="text"
                    className="form-input"
                    value={profile.twitter_url}
                    onChange={(e) => setProfile({ ...profile, twitter_url: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  Email (mailto:...)
                  <input
                    type="text"
                    className="form-input"
                    value={profile.email_url}
                    onChange={(e) => setProfile({ ...profile, email_url: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  Enlace personalizado (Texto + URL)
                  <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '6px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Etiqueta"
                      value={profile.custom_link_label}
                      onChange={(e) =>
                        setProfile({ ...profile, custom_link_label: e.target.value })
                      }
                    />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="https://..."
                      value={profile.custom_link_url}
                      onChange={(e) => setProfile({ ...profile, custom_link_url: e.target.value })}
                    />
                  </div>
                </label>
              </div>
            </form>

            <div className="blog-subcard">
              <h4>// ESCRITOS DESTACADOS EN INICIO (HOME)</h4>
              <p className="muted" style={{ fontSize: '12px', marginBottom: '10px' }}>
                Marca qué escritos aparecen directamente en la portada de {activeSite.domain}.
              </p>
              <div className="blog-checklist">
                {posts.map((post) => {
                  const checked = (profile.featured_post_ids || []).includes(post.id);
                  return (
                    <label key={post.id} className="blog-check-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => void toggleFeaturedPost(post.id)}
                      />
                      <span>
                        <strong>{post.title}</strong> ({post.category_label || post.category})
                      </span>
                    </label>
                  );
                })}
              </div>

              <h4 style={{ marginTop: '18px' }}>// PROYECTO FLAGSHIP EN INICIO</h4>
              <div className="blog-checklist" style={{ marginTop: '8px' }}>
                {projects.map((proj) => (
                  <label key={proj.id} className="blog-check-row">
                    <input
                      type="radio"
                      name="blog_flagship_project"
                      checked={profile.featured_project_id === proj.id || proj.is_flagship}
                      onChange={() => void selectFeaturedProject(proj.id)}
                    />
                    <span>
                      <strong>{proj.title}</strong> — {proj.tech_stack}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
        </div>

        <aside className="blog-preview-col">
          <div className="pane-banner preview-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="pane-badge live">
                <IconEye size={13} />
                Vista Previa Blog
              </span>
              <div className="segmented" style={{ transform: 'scale(0.9)', transformOrigin: 'left' }}>
                <button
                  type="button"
                  className={previewEngine === 'live' ? 'active' : ''}
                  onClick={() => setPreviewEngine('live')}
                >
                  En Vivo
                </button>
                <button
                  type="button"
                  className={previewEngine === 'iframe' ? 'active' : ''}
                  onClick={() => setPreviewEngine('iframe')}
                >
                  Web Real
                </button>
              </div>
              {previewEngine === 'iframe' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIframeRefreshKey((k) => k + 1)}
                >
                  <IconRefresh size={12} />
                  <span>Recargar</span>
                </button>
              )}
            </div>

            <div className="viewport-controls">
              <div className="vp-group">
                <span>Ancho:</span>
                <select
                  className="vp-select"
                  value={vpWidth}
                  onChange={(e) => {
                    const next = e.target.value;
                    setVpWidth(next);
                    setVpHeight(next === '390px' ? '844px' : next === '768px' ? '920px' : 'auto');
                  }}
                >
                  <option value="100%">Escritorio (100%)</option>
                  <option value="760px">Lectura (760px)</option>
                  <option value="768px">Tablet (768px)</option>
                  <option value="390px">Móvil (390px)</option>
                </select>
              </div>
            </div>
          </div>

          <BlogLivePreview
            baseUrl={baseUrl}
            activeTab={tab}
            profile={profile}
            postDraft={postDraft}
            posts={posts}
            projectDraft={projectDraft}
            projects={projects}
            sectionDraft={sectionDraft}
            activeSectionItems={activeLifestyleSection?.items || []}
            editingItemDraft={itemModalSectionId ? itemDraft : null}
            vpWidth={vpWidth}
            vpHeight={vpHeight}
            mode={previewEngine}
            iframeKey={iframeRefreshKey}
            iframeUrl={(() => {
              const rootUrl = sitesRegistryService.resolvePublicUrl(activeSite);
              const baseRoot = rootUrl.replace(/\/index\.html.*$/, '');
              if (tab === 'posts') {
                return postDraft.slug
                  ? `${baseRoot}/escritos/post.html?slug=${encodeURIComponent(postDraft.slug)}`
                  : `${baseRoot}/escritos/index.html`;
              }
              if (tab === 'projects') return `${baseRoot}/proyectos/index.html`;
              if (tab === 'lifestyle') return `${baseRoot}/estilo/index.html`;
              return rootUrl;
            })()}
          />
        </aside>
      </main>
    </>
  );
}
