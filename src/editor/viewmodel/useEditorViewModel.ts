import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CmsArchivo,
  CmsContacto,
  CmsElementoSeccion,
  CmsPost,
  CmsProyecto,
  CmsProyectoDetalle,
  CmsSeccion,
  CmsSeccionCustom,
  ManagedCmsSite,
} from '@core/model/app.model';
import {
  cmsApiService,
  type LandingEndpointConfig,
  REST_BASE_URL,
  UnauthorizedCmsError,
} from '@core/service/cms-api.service';
import type {
  BlockType,
  CustomFontItem,
  EditorBlock,
  EditorTarget,
  EditorViewMode,
  ExportMode,
  FontTarget,
  ImageSlot,
  PostDocument,
  PostStatus,
  SidebarTab,
  TypographySettings,
} from '@editor/model/editor.model';
import {
  BUILTIN_CODE_FONTS,
  BUILTIN_PROSE_FONTS,
  createSamplePost,
  editorDocumentService,
} from '@editor/service/editor-document.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

function parseDetallesJson(raw: string): CmsProyectoDetalle[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function resolveMediaPreviewUrl(url: string, restBase = REST_BASE_URL): string {
  const clean = (url || '').trim();
  if (!clean) return '';
  if (/^(https?:|data:|blob:)/i.test(clean)) return clean;
  if (clean.startsWith('/')) return `${restBase.replace(/\/+$/, '')}${clean}`;
  return clean;
}

function proyectoToDoc(
  p: CmsProyecto,
  baseTypography: TypographySettings,
  restBase = REST_BASE_URL,
): PostDocument {
  const detalles = parseDetallesJson(p.detalles_json);
  const blocks: EditorBlock[] = [
    {
      id: `p_desc_${p.id}`,
      type: 'paragraph',
      text: p.descripcion || '',
    },
  ];
  detalles.forEach((d, idx) => {
    blocks.push({
      id: `p_det_h_${p.id}_${idx}`,
      type: 'h2',
      text: d.titulo || `[0${idx + 1}] DETALLE //`,
    });
    blocks.push({
      id: `p_det_p_${p.id}_${idx}`,
      type: 'paragraph',
      text: d.descripcion || '',
    });
  });

  return {
    title: p.titulo,
    excerpt: p.subtitulo,
    coverEnabled: true,
    coverImage: resolveMediaPreviewUrl(p.imagen_url || '', restBase),
    status: p.activo ? 'published' : 'draft',
    slug: p.enlace_url || '',
    category: p.badge_estado || 'ONLINE',
    tags: (p.etiquetas || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    author: 'Daniel Vázquez Díaz',
    date: new Date().toISOString().slice(0, 10),
    seoTitle: p.enlace_texto || 'VER CÓDIGO [↗]',
    seoDesc: p.descripcion || '',
    showToc: false,
    typography: baseTypography,
    blocks,
    videoUrl: p.video_url || '',
    demoUrl: p.demo_url || '',
    esDestacado: Boolean(p.es_destacado),
  };
}

function seccionCustomToDoc(
  sc: CmsSeccionCustom,
  baseTypography: TypographySettings,
  restBase = REST_BASE_URL,
): PostDocument {
  return {
    title: sc.titulo,
    excerpt: sc.subtitulo || '',
    coverEnabled: true,
    coverImage: resolveMediaPreviewUrl(sc.imagen_url || '', restBase),
    status: sc.activo ? 'published' : 'draft',
    slug: sc.enlace_url || sc.slug || '',
    category: sc.numero_etiqueta || '04',
    tags: ['SECCIÓN', sc.slug.toUpperCase()],
    author: 'Daniel Vázquez Díaz',
    date: new Date().toISOString().slice(0, 10),
    seoTitle: sc.enlace_texto || 'VER MÁS [↗]',
    seoDesc: sc.subtitulo || '',
    showToc: false,
    typography: baseTypography,
    blocks: [
      {
        id: `sc_desc_${sc.id}`,
        type: 'paragraph',
        text: sc.subtitulo || 'Descripción de sección personalizada...',
      },
    ],
    videoUrl: sc.video_url || '',
    accentColor: sc.color_acento || '#0038ff',
  };
}

function seccionToDoc(s: CmsSeccion, baseTypography: TypographySettings): PostDocument {
  return {
    title: s.titulo,
    excerpt: s.cta_texto || '',
    coverEnabled: false,
    coverImage: '',
    status: s.activo ? 'published' : 'draft',
    slug: s.clave_seccion,
    category: s.clave_seccion.toUpperCase(),
    tags: ['LANDING', s.clave_seccion.toUpperCase()],
    author: 'Daniel Vázquez Díaz',
    date: new Date().toISOString().slice(0, 10),
    seoTitle: s.cta_texto || '',
    seoDesc: s.cuerpo_texto || '',
    showToc: false,
    typography: baseTypography,
    blocks: [
      {
        id: `sec_body_${s.id}`,
        type: 'paragraph',
        text: s.cuerpo_texto || '',
      },
    ],
  };
}

function archivoToDoc(a: CmsArchivo, baseTypography: TypographySettings): PostDocument {
  return {
    title: a.dominio,
    excerpt: a.subtitulo || '',
    coverEnabled: false,
    coverImage: '',
    status: a.activo ? 'published' : 'draft',
    slug: sharedUtilsService.slugify(a.dominio),
    category: 'ARCHIVO DE INGENIERÍA',
    tags: ['INGENIERÍA', 'TIID'],
    author: 'Daniel Vázquez Díaz',
    date: new Date().toISOString().slice(0, 10),
    seoTitle: a.dominio,
    seoDesc: a.descripcion || '',
    showToc: false,
    typography: baseTypography,
    blocks: [
      {
        id: `arch_desc_${a.id}`,
        type: 'paragraph',
        text: a.descripcion || '',
      },
    ],
  };
}

function contactoToDoc(c: CmsContacto, baseTypography: TypographySettings): PostDocument {
  return {
    title: c.titulo,
    excerpt: c.subtitulo || '',
    coverEnabled: false,
    coverImage: '',
    status: c.activo ? 'published' : 'draft',
    slug: c.url,
    category: c.tipo || 'otro',
    tags: ['CONTACTO', (c.tipo || 'otro').toUpperCase()],
    author: 'Daniel Vázquez Díaz',
    date: new Date().toISOString().slice(0, 10),
    seoTitle: c.titulo,
    seoDesc: c.subtitulo || '',
    showToc: false,
    typography: baseTypography,
    blocks: [
      {
        id: `cont_url_${c.id}`,
        type: 'paragraph',
        text: c.url || '',
      },
    ],
  };
}

function parseMarkdownToBlocks(markdown: string): EditorBlock[] {
  const clean = markdown.replace(/^---[\s\S]*?---\s*/, '').trim();
  if (!clean) return [editorDocumentService.createBlock('paragraph')];

  const blocks: EditorBlock[] = [];
  const chunks = clean.split(/\n{2,}/);
  let idx = 0;

  for (const rawChunk of chunks) {
    const chunk = rawChunk.trim();
    if (!chunk) continue;
    idx += 1;
    const id = `db_b_${Date.now()}_${idx}`;

    if (chunk.startsWith('```')) {
      const lines = chunk.split('\n');
      const header = lines[0].replace(/^```/, '').trim();
      const lang = header.split(/\s+/)[0] || 'typescript';
      const code = lines.slice(1, lines[lines.length - 1] === '```' ? -1 : undefined).join('\n');
      blocks.push({ id, type: 'code', language: lang, showLineNumbers: true, code });
    } else if (chunk.startsWith('## ')) {
      blocks.push({ id, type: 'h2', text: chunk.slice(3).trim() });
    } else if (chunk.startsWith('### ')) {
      blocks.push({ id, type: 'h3', text: chunk.slice(4).trim() });
    } else if (chunk === '---') {
      blocks.push({ id, type: 'divider' });
    } else if (chunk.startsWith('> ')) {
      blocks.push({ id, type: 'quote', text: chunk.replace(/^>\s?/gm, '').trim() });
    } else {
      blocks.push({ id, type: 'paragraph', text: chunk });
    }
  }

  return blocks.length > 0 ? blocks : [editorDocumentService.createBlock('paragraph')];
}

export function targetToKey(target: EditorTarget): string {
  if (
    target.kind === 'new-post' ||
    target.kind === 'new-proyecto' ||
    target.kind === 'new-archivo' ||
    target.kind === 'new-contacto' ||
    target.kind === 'new-seccion-custom'
  ) {
    return target.kind;
  }
  return `${target.kind}:${target.id}`;
}

export function useEditorViewModel(
  onNotify: (text: string) => void,
  token: string,
  activeSite: ManagedCmsSite,
  onUnauthorized: (msg: string) => void,
) {
  const [doc, setDoc] = useState<PostDocument>(() => editorDocumentService.loadDocument());
  const [backendProyectos, setBackendProyectos] = useState<CmsProyecto[]>([]);
  const [backendArchivo, setBackendArchivo] = useState<CmsArchivo[]>([]);
  const [backendContacto, setBackendContacto] = useState<CmsContacto[]>([]);
  const [backendSecciones, setBackendSecciones] = useState<CmsSeccion[]>([]);
  const [backendSeccionesCustom, setBackendSeccionesCustom] = useState<CmsSeccionCustom[]>([]);
  const [backendPosts, setBackendPosts] = useState<CmsPost[]>([]);
  const [activeTarget, setActiveTarget] = useState<EditorTarget>({ kind: 'new-post' });
  const initialSyncedSiteRef = useRef<string>('');
  const endpointCfg: LandingEndpointConfig = useMemo(
    () => ({
      restBase: activeSite.apiBaseUrl,
    }),
    [activeSite.apiBaseUrl],
  );
  const [savingToBackend, setSavingToBackend] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('publish');
  const [saveLabel, setSaveLabel] = useState<string>('● Guardado localmente');

  const [vpPreset, setVpPreset] = useState<string>('760xauto');
  const [vpWidth, setVpWidth] = useState<string>('760px');
  const [vpHeight, setVpHeight] = useState<string>('auto');

  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportMode, setExportMode] = useState<ExportMode>('md');

  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{
    blockId: string;
    position: 'above' | 'below';
  } | null>(null);

  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [activePreviewEditKey, setActivePreviewEditKey] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const isFirstMount = useRef<boolean>(true);

  const persistNow = useCallback((nextDoc: PostDocument) => {
    const ok = editorDocumentService.saveDocument(nextDoc);
    if (ok) {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSaveLabel(`● Guardado ${now}`);
    } else {
      setSaveLabel('● Sin espacio local');
    }
  }, []);

  useEffect(() => {
    editorDocumentService.applyTypographyToDom(doc.typography);
  }, [doc.typography]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setSaveLabel('○ Guardando...');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      persistNow(doc);
    }, 280);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [doc, persistNow]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistNow(doc);
        onNotify('Borrador guardado');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, persistNow, onNotify]);

  const stats = useMemo(() => editorDocumentService.computeStats(doc), [doc]);

  const headings = useMemo(
    () => doc.blocks.filter((b) => (b.type === 'h2' || b.type === 'h3') && (b.text || '').trim()),
    [doc.blocks],
  );

  const allProseFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'prose')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', sans-serif` }));
    return [...BUILTIN_PROSE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const allCodeFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'code')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', monospace` }));
    return [...BUILTIN_CODE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const exportContent = useMemo(
    () =>
      exportMode === 'md'
        ? editorDocumentService.toMarkdown(doc)
        : JSON.stringify(doc, null, 2),
    [doc, exportMode],
  );

  const updateDoc = useCallback((updater: (prev: PostDocument) => PostDocument) => {
    setDoc(updater);
  }, []);

  const cycleStatus = useCallback(() => {
    const order: PostStatus[] = ['draft', 'review', 'published'];
    setDoc((prev) => {
      const next = order[(order.indexOf(prev.status) + 1) % order.length];
      return { ...prev, status: next };
    });
  }, []);

  const loadBackendPosts = useCallback(async () => {
    if (!token || activeSite.driver !== 'landing') return;
    try {
      const [proys, arch, cont, secs, secsCustom, posts] = await Promise.all([
        cmsApiService.listProyectos(token, endpointCfg),
        cmsApiService.listArchivo(token, endpointCfg),
        cmsApiService.listContacto(token, endpointCfg),
        cmsApiService.listSecciones(token, endpointCfg),
        cmsApiService.listSeccionesCustom(token, endpointCfg).catch(() => []),
        cmsApiService.listPosts(token, endpointCfg),
      ]);
      setBackendProyectos(proys);
      setBackendArchivo(arch);
      setBackendContacto(cont);
      setBackendSecciones(secs);
      setBackendSeccionesCustom(secsCustom);
      setBackendPosts(posts);

      if (initialSyncedSiteRef.current !== activeSite.id) {
        initialSyncedSiteRef.current = activeSite.id;
        if (proys.length > 0) {
          setActiveTarget({ kind: 'proyecto', id: proys[0].id });
          setDoc((prev) => proyectoToDoc(proys[0], prev.typography, activeSite.apiBaseUrl));
        } else if (secs.length > 0) {
          setActiveTarget({ kind: 'seccion', id: secs[0].id, clave: secs[0].clave_seccion });
          setDoc((prev) => seccionToDoc(secs[0], prev.typography));
        }
      }
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) {
        onUnauthorized(err.message);
      }
    }
  }, [token, activeSite.driver, activeSite.id, activeSite.apiBaseUrl, endpointCfg, onUnauthorized]);

  useEffect(() => {
    void loadBackendPosts();
  }, [loadBackendPosts]);

  const selectTargetByKey = useCallback(
    (key: string) => {
      if (key === 'new-proyecto') {
        setActiveTarget({ kind: 'new-proyecto' });
        setDoc((prev) => ({
          ...createSamplePost(),
          title: '',
          excerpt: 'SISTEMA / PLATAFORMA // UPCHIAPAS',
          coverEnabled: true,
          coverImage: '',
          status: 'published',
          slug: 'https://github.com/eduardovd2007-sys/',
          category: 'ONLINE',
          tags: ['WEBAPP', 'TIID'],
          author: 'Daniel Vázquez Díaz',
          seoTitle: 'VER CÓDIGO [↗]',
          videoUrl: '',
          demoUrl: '',
          esDestacado: false,
          typography: prev.typography,
          blocks: [
            { id: `np_d_${Date.now()}`, type: 'paragraph', text: 'Descripción general del proyecto...' },
            { id: `np_h1_${Date.now()}`, type: 'h2', text: '[01] ARQUITECTURA //' },
            { id: `np_p1_${Date.now()}`, type: 'paragraph', text: 'Detalle técnico del primer bloque...' },
            { id: `np_h2_${Date.now()}`, type: 'h2', text: '[02] PERSISTENCIA //' },
            { id: `np_p2_${Date.now()}`, type: 'paragraph', text: 'Detalle técnico del segundo bloque...' },
          ],
        }));
        onNotify('Listo para crear un nuevo Proyecto');
        return;
      }

      if (key === 'new-seccion-custom') {
        setActiveTarget({ kind: 'new-seccion-custom' });
        setDoc((prev) => ({
          ...createSamplePost(),
          title: '',
          excerpt: 'Subtítulo o descripción breve de la nueva sección...',
          coverEnabled: true,
          coverImage: '',
          status: 'published',
          slug: '',
          category: `0${backendSeccionesCustom.length + 4}`,
          tags: ['LANDING', 'CUSTOM'],
          author: 'Daniel Vázquez Díaz',
          seoTitle: 'VER MÁS [↗]',
          videoUrl: '',
          accentColor: '#0038ff',
          typography: prev.typography,
          blocks: [
            {
              id: `nsc_d_${Date.now()}`,
              type: 'paragraph',
              text: 'Descripción principal de esta nueva sección dinámica...',
            },
          ],
        }));
        onNotify('Listo para crear una nueva Sección Personalizada');
        return;
      }

      if (key === 'new-archivo') {
        setActiveTarget({ kind: 'new-archivo' });
        setDoc((prev) => ({
          ...createSamplePost(),
          title: '',
          excerpt: 'SUBDISCIPLINA · STACK OPERATIVO',
          status: 'published',
          slug: '',
          category: 'ARCHIVO DE INGENIERÍA',
          tags: ['INGENIERÍA', 'TIID'],
          author: 'Daniel Vázquez Díaz',
          seoTitle: '',
          typography: prev.typography,
          blocks: [
            {
              id: `na_d_${Date.now()}`,
              type: 'paragraph',
              text: 'Especificación técnica y operativa de este dominio de ingeniería...',
            },
          ],
        }));
        onNotify('Listo para agregar un nuevo dominio al Archivo');
        return;
      }

      if (key === 'new-contacto') {
        setActiveTarget({ kind: 'new-contacto' });
        setDoc((prev) => ({
          ...createSamplePost(),
          title: '',
          excerpt: '// CANAL DIRECTO',
          status: 'published',
          slug: 'https://',
          category: 'otro',
          tags: ['CONTACTO'],
          author: 'Daniel Vázquez Díaz',
          seoTitle: '',
          typography: prev.typography,
          blocks: [{ id: `nc_u_${Date.now()}`, type: 'paragraph', text: 'https://' }],
        }));
        onNotify('Listo para crear un nuevo enlace de Contacto');
        return;
      }

      if (!key || key === 'new-post') {
        setActiveTarget({ kind: 'new-post' });
        setDoc((prev) => ({
          ...createSamplePost(),
          title: '',
          excerpt: '',
          status: 'draft',
          slug: '',
          category: 'Ingeniería TIID',
          tags: [],
          author: 'Daniel Vázquez Díaz',
          typography: prev.typography,
          blocks: [editorDocumentService.createBlock('paragraph')],
        }));
        onNotify('Nuevo artículo en blanco listo');
        return;
      }

      const [kind, idStr] = key.split(':');
      const id = Number(idStr);

      if (kind === 'proyecto') {
        const p = backendProyectos.find((item) => item.id === id);
        if (!p) return;
        setActiveTarget({ kind: 'proyecto', id: p.id });
        setDoc((prev) => proyectoToDoc(p, prev.typography, activeSite.apiBaseUrl));
        onNotify(`Proyecto "${p.titulo}" cargado en Editor`);
      } else if (kind === 'seccion') {
        const s = backendSecciones.find((item) => item.id === id);
        if (!s) return;
        setActiveTarget({ kind: 'seccion', id: s.id, clave: s.clave_seccion });
        setDoc((prev) => seccionToDoc(s, prev.typography));
        onNotify(`Sección "${s.clave_seccion.toUpperCase()}" cargada en Editor`);
      } else if (kind === 'seccion-custom') {
        const sc = backendSeccionesCustom.find((item) => item.id === id);
        if (!sc) return;
        setActiveTarget({ kind: 'seccion-custom', id: sc.id });
        setDoc((prev) => seccionCustomToDoc(sc, prev.typography, activeSite.apiBaseUrl));
        onNotify(`Sección "${sc.titulo}" cargada en Editor`);
      } else if (kind === 'archivo') {
        const a = backendArchivo.find((item) => item.id === id);
        if (!a) return;
        setActiveTarget({ kind: 'archivo', id: a.id });
        setDoc((prev) => archivoToDoc(a, prev.typography));
        onNotify(`Dominio "${a.dominio}" cargado en Editor`);
      } else if (kind === 'contacto') {
        const c = backendContacto.find((item) => item.id === id);
        if (!c) return;
        setActiveTarget({ kind: 'contacto', id: c.id });
        setDoc((prev) => contactoToDoc(c, prev.typography));
        onNotify(`Contacto "${c.titulo}" cargado en Editor`);
      } else if (kind === 'post') {
        const post = backendPosts.find((p) => p.id === id);
        if (!post) return;
        setActiveTarget({ kind: 'post', id: post.id });
        setDoc((prev) => ({
          ...prev,
          title: post.titulo,
          slug: post.slug,
          excerpt: '',
          category: 'Blog TIID',
          author: post.autor_id || 'Daniel Vázquez Díaz',
          coverImage: post.img_portada || '',
          status: post.estado === 'PUBLICADO' ? 'published' : 'draft',
          blocks: parseMarkdownToBlocks(post.contenido),
        }));
        onNotify(`Artículo #${post.id} cargado desde SQLite`);
      }
    },
    [
      backendProyectos,
      backendSecciones,
      backendSeccionesCustom,
      backendArchivo,
      backendContacto,
      backendPosts,
      activeSite.apiBaseUrl,
      onNotify,
    ],
  );

  const saveToBackend = useCallback(
    async (publishImmediately = false) => {
      if (!doc.title.trim()) {
        onNotify('Agrega un título antes de guardar en SQLite');
        return;
      }
      setSavingToBackend(true);
      const isPublished = publishImmediately || doc.status === 'published';

      try {
        if (activeTarget.kind === 'proyecto' || activeTarget.kind === 'new-proyecto') {
          let descripcion = '';
          const detalles: CmsProyectoDetalle[] = [];
          let currentDetalle: CmsProyectoDetalle | null = null;

          doc.blocks.forEach((b) => {
            if (b.type === 'h2' || b.type === 'h3') {
              if (currentDetalle) detalles.push(currentDetalle);
              currentDetalle = { titulo: b.text || '', descripcion: '' };
            } else if (b.text || b.code) {
              const content = (b.text || b.code || '').trim();
              if (currentDetalle) {
                currentDetalle.descripcion = currentDetalle.descripcion
                  ? `${currentDetalle.descripcion}\n${content}`
                  : content;
              } else {
                descripcion = descripcion ? `${descripcion}\n${content}` : content;
              }
            }
          });
          if (currentDetalle) detalles.push(currentDetalle);

          const normalizeStoredMedia = (raw: string) => {
            const cleanBase = activeSite.apiBaseUrl.replace(/\/+$/, '');
            if (raw.startsWith(`${cleanBase}/uploads/`)) {
              return raw.slice(cleanBase.length);
            }
            return raw;
          };

          if (activeTarget.kind === 'new-proyecto') {
            const created = await cmsApiService.createProyecto(
              token,
              {
                titulo: doc.title.trim(),
                subtitulo: doc.excerpt.trim(),
                descripcion,
                badge_estado: doc.category.trim() || 'ONLINE',
                detalles_json: JSON.stringify(detalles),
                etiquetas: doc.tags.join(', '),
                enlace_url: doc.slug.trim(),
                enlace_texto: doc.seoTitle.trim() || 'VER CÓDIGO [↗]',
                orden: backendProyectos.length + 1,
                imagen_url: normalizeStoredMedia(doc.coverImage || ''),
                video_url: (doc.videoUrl || '').trim(),
                demo_url: (doc.demoUrl || '').trim(),
                es_destacado: Boolean(doc.esDestacado),
              },
              endpointCfg,
            );
            setActiveTarget({ kind: 'proyecto', id: created.id });
            await loadBackendPosts();
            onNotify(`Proyecto "${created.titulo}" creado en tu Landing (REST)`);
            return;
          }

          await cmsApiService.updateProyecto(
            token,
            activeTarget.id,
            {
              titulo: doc.title.trim(),
              subtitulo: doc.excerpt.trim(),
              descripcion,
              badge_estado: doc.category.trim() || 'ONLINE',
              detalles_json: JSON.stringify(detalles),
              etiquetas: doc.tags.join(', '),
              enlace_url: doc.slug.trim(),
              enlace_texto: doc.seoTitle.trim() || 'VER CÓDIGO [↗]',
              activo: isPublished,
              imagen_url: normalizeStoredMedia(doc.coverImage || ''),
              video_url: (doc.videoUrl || '').trim(),
              demo_url: (doc.demoUrl || '').trim(),
              es_destacado: Boolean(doc.esDestacado),
            },
            endpointCfg,
          );
          await loadBackendPosts();
          onNotify(`Proyecto "${doc.title}" guardado en tu Landing (REST)`);
          return;
        }

        if (activeTarget.kind === 'seccion-custom' || activeTarget.kind === 'new-seccion-custom') {
          const descText =
            doc.excerpt.trim() ||
            doc.blocks
              .map((b) => b.text || b.code || '')
              .filter(Boolean)
              .join(' ');
          const cleanBase = activeSite.apiBaseUrl.replace(/\/+$/, '');
          const cleanImg = (doc.coverImage || '').startsWith(`${cleanBase}/uploads/`)
            ? (doc.coverImage || '').slice(cleanBase.length)
            : doc.coverImage || '';

          if (activeTarget.kind === 'new-seccion-custom') {
            const created = await cmsApiService.createSeccionCustom(
              token,
              {
                titulo: doc.title.trim(),
                subtitulo: descText,
                numero_etiqueta: doc.category.trim() || `0${backendSeccionesCustom.length + 4}`,
                color_acento: doc.accentColor || '#0038ff',
                imagen_url: cleanImg,
                video_url: (doc.videoUrl || '').trim(),
                enlace_url: doc.slug.trim(),
                enlace_texto: doc.seoTitle.trim() || 'VER MÁS [↗]',
                orden: backendSeccionesCustom.length + 1,
                activo: isPublished,
              },
              endpointCfg,
            );
            setActiveTarget({ kind: 'seccion-custom', id: created.id });
            await loadBackendPosts();
            onNotify(`Sección personalizada "${created.titulo}" creada en la Landing`);
            return;
          }

          await cmsApiService.updateSeccionCustom(
            token,
            activeTarget.id,
            {
              titulo: doc.title.trim(),
              subtitulo: descText,
              numero_etiqueta: doc.category.trim() || '04',
              color_acento: doc.accentColor || '#0038ff',
              imagen_url: cleanImg,
              video_url: (doc.videoUrl || '').trim(),
              enlace_url: doc.slug.trim(),
              enlace_texto: doc.seoTitle.trim() || 'VER MÁS [↗]',
              activo: isPublished,
            },
            endpointCfg,
          );
          await loadBackendPosts();
          onNotify(`Sección "${doc.title}" actualizada en tu Landing`);
          return;
        }

        if (activeTarget.kind === 'seccion') {
          const cuerpo = doc.blocks
            .map((b) => b.text || b.code || '')
            .filter(Boolean)
            .join('\n\n');
          await cmsApiService.updateSeccion(
            token,
            activeTarget.clave,
            {
              titulo: doc.title.trim(),
              cuerpo_texto: cuerpo,
              cta_texto: doc.excerpt.trim(),
              activo: isPublished,
            },
            endpointCfg,
          );
          await loadBackendPosts();
          onNotify(`Sección "${activeTarget.clave.toUpperCase()}" actualizada en tu Landing`);
          return;
        }

        if (activeTarget.kind === 'archivo' || activeTarget.kind === 'new-archivo') {
          const descripcion = doc.blocks
            .map((b) => b.text || b.code || '')
            .filter(Boolean)
            .join('\n\n');
          if (activeTarget.kind === 'new-archivo') {
            const created = await cmsApiService.createArchivo(
              token,
              {
                dominio: doc.title.trim(),
                subtitulo: doc.excerpt.trim(),
                descripcion,
                orden: backendArchivo.length + 1,
              },
              endpointCfg,
            );
            setActiveTarget({ kind: 'archivo', id: created.id });
            await loadBackendPosts();
            onNotify(`Dominio "${created.dominio}" agregado al Archivo (REST)`);
            return;
          }

          await cmsApiService.updateArchivo(
            token,
            activeTarget.id,
            {
              dominio: doc.title.trim(),
              subtitulo: doc.excerpt.trim(),
              descripcion,
              activo: isPublished,
            },
            endpointCfg,
          );
          await loadBackendPosts();
          onNotify(`Dominio "${doc.title}" guardado en tu Landing`);
          return;
        }

        if (activeTarget.kind === 'contacto' || activeTarget.kind === 'new-contacto') {
          const urlFromBlock = (doc.blocks[0]?.text || '').trim();
          const finalUrl = doc.slug.trim() || urlFromBlock;
          if (activeTarget.kind === 'new-contacto') {
            const created = await cmsApiService.createContacto(
              token,
              {
                titulo: doc.title.trim(),
                subtitulo: doc.excerpt.trim(),
                url: finalUrl,
                tipo: doc.category.trim() || 'otro',
                orden: backendContacto.length + 1,
              },
              endpointCfg,
            );
            setActiveTarget({ kind: 'contacto', id: created.id });
            await loadBackendPosts();
            onNotify(`Enlace "${created.titulo}" agregado a Contacto (REST)`);
            return;
          }

          await cmsApiService.updateContacto(
            token,
            activeTarget.id,
            {
              titulo: doc.title.trim(),
              subtitulo: doc.excerpt.trim(),
              url: finalUrl,
              tipo: doc.category.trim() || 'otro',
              activo: isPublished,
            },
            endpointCfg,
          );
          await loadBackendPosts();
          onNotify(`Enlace "${doc.title}" guardado en tu Landing`);
          return;
        }

        const markdown = editorDocumentService.toMarkdown(doc);
        const targetEstado = isPublished ? 'PUBLICADO' : 'BORRADOR';

        let saved: CmsPost;
        if (activeTarget.kind === 'post') {
          saved = await cmsApiService.updatePost(
            token,
            activeTarget.id,
            {
              titulo: doc.title.trim(),
              contenido: markdown,
              img_portada: doc.coverImage || '',
              estado: targetEstado,
            },
            endpointCfg,
          );
        } else {
          const created = await cmsApiService.createPost(
            token,
            {
              titulo: doc.title.trim(),
              contenido: markdown,
              img_portada: doc.coverImage || '',
            },
            endpointCfg,
          );
          if (targetEstado === 'PUBLICADO') {
            saved = await cmsApiService.updatePost(
              token,
              created.id,
              { estado: 'PUBLICADO' },
              endpointCfg,
            );
          } else {
            saved = created;
          }
          setActiveTarget({ kind: 'post', id: saved.id });
        }

        setDoc((prev) => ({
          ...prev,
          slug: saved.slug || prev.slug,
          status: saved.estado === 'PUBLICADO' ? 'published' : 'draft',
        }));
        await loadBackendPosts();
        onNotify(
          saved.estado === 'PUBLICADO'
            ? `Artículo #${saved.id} publicado en SQLite (REST)`
            : `Borrador #${saved.id} guardado en SQLite (REST)`,
        );
      } catch (err) {
        if (err instanceof UnauthorizedCmsError) {
          onUnauthorized(err.message);
          return;
        }
        onNotify(
          `Error al guardar en backend: ${err instanceof Error ? err.message : 'Sin conexión'}`,
        );
      } finally {
        setSavingToBackend(false);
      }
    },
    [
      doc,
      activeTarget,
      backendProyectos.length,
      backendArchivo.length,
      backendContacto.length,
      backendSeccionesCustom.length,
      activeSite.apiBaseUrl,
      endpointCfg,
      token,
      loadBackendPosts,
      onNotify,
      onUnauthorized,
    ],
  );

  const deleteCurrentTarget = useCallback(async () => {
    if (
      activeTarget.kind === 'new-post' ||
      activeTarget.kind === 'new-proyecto' ||
      activeTarget.kind === 'new-archivo' ||
      activeTarget.kind === 'new-contacto' ||
      activeTarget.kind === 'new-seccion-custom' ||
      activeTarget.kind === 'seccion'
    ) {
      onNotify('Este elemento no se puede eliminar desde aquí');
      return;
    }

    setSavingToBackend(true);
    try {
      if (activeTarget.kind === 'proyecto') {
        await cmsApiService.deleteProyecto(token, activeTarget.id, endpointCfg);
        onNotify(`Proyecto "${doc.title}" desactivado / eliminado`);
      } else if (activeTarget.kind === 'seccion-custom') {
        await cmsApiService.deleteSeccionCustom(token, activeTarget.id, endpointCfg);
        onNotify(`Sección "${doc.title}" eliminada`);
      } else if (activeTarget.kind === 'archivo') {
        await cmsApiService.deleteArchivo(token, activeTarget.id, endpointCfg);
        onNotify(`Dominio "${doc.title}" desactivado / eliminado`);
      } else if (activeTarget.kind === 'contacto') {
        await cmsApiService.deleteContacto(token, activeTarget.id, endpointCfg);
        onNotify(`Enlace "${doc.title}" desactivado / eliminado`);
      } else if (activeTarget.kind === 'post') {
        await cmsApiService.deletePost(token, activeTarget.id, endpointCfg);
        onNotify(`Artículo "${doc.title}" movido a BORRADOR`);
      }
      initialSyncedSiteRef.current = '';
      await loadBackendPosts();
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) {
        onUnauthorized(err.message);
        return;
      }
      onNotify(
        `Error al eliminar: ${err instanceof Error ? err.message : 'Sin conexión'}`,
      );
    } finally {
      setSavingToBackend(false);
    }
  }, [
    activeTarget,
    doc.title,
    token,
    endpointCfg,
    loadBackendPosts,
    onNotify,
    onUnauthorized,
  ]);

  const publishPost = useCallback(() => {
    setDoc((prev) => ({
      ...prev,
      status: 'published',
      slug: prev.slug || sharedUtilsService.slugify(prev.title),
    }));
    void saveToBackend(true);
  }, [saveToBackend]);

  const createNewBlankPost = useCallback(() => {
    setActiveTarget({ kind: 'new-post' });
    setDoc((prev) => ({
      title: '',
      excerpt: '',
      coverEnabled: true,
      coverImage: '',
      status: 'draft',
      slug: '',
      category: 'Ingeniería TIID',
      tags: [],
      author: 'Daniel Vázquez Díaz',
      date: new Date().toISOString().slice(0, 10),
      seoTitle: '',
      seoDesc: '',
      showToc: true,
      typography: sharedUtilsService.clone(prev.typography),
      blocks: [
        editorDocumentService.createBlock('paragraph'),
        editorDocumentService.createBlock('code'),
      ],
    }));
    onNotify('Nuevo borrador creado');
  }, [onNotify]);

  const resetSamplePost = useCallback(() => {
    setDoc(createSamplePost());
    onNotify('Artículo de ejemplo restaurado');
  }, [onNotify]);

  // Cover actions
  const setCoverImageUrl = useCallback(
    (url: string, notifyMsg?: string) => {
      setDoc((prev) => ({ ...prev, coverImage: url }));
      if (notifyMsg) onNotify(notifyMsg);
    },
    [onNotify],
  );

  const uploadMediaAsset = useCallback(
    async (file: File): Promise<string> => {
      try {
        const uploadedPath = await cmsApiService.uploadMedia(token, file, endpointCfg);
        return resolveMediaPreviewUrl(uploadedPath, activeSite.apiBaseUrl);
      } catch {
        return sharedUtilsService.readFileAsDataUrl(file);
      }
    },
    [token, endpointCfg, activeSite.apiBaseUrl],
  );

  const uploadCoverFile = useCallback(
    async (file: File) => {
      const url = await uploadMediaAsset(file);
      setDoc((prev) => ({ ...prev, coverImage: url }));
      onNotify('Imagen de portada cargada en SQLite / Uploads');
    },
    [uploadMediaAsset, onNotify],
  );

  const saveCustomSectionItem = useCallback(
    async (
      seccionId: number,
      itemId: number | null,
      payload: Partial<CmsElementoSeccion> & { titulo: string },
    ) => {
      setSavingToBackend(true);
      try {
        if (itemId) {
          await cmsApiService.updateElementoSeccion(token, itemId, payload, endpointCfg);
          onNotify('Elemento de sección actualizado');
        } else {
          await cmsApiService.createElementoSeccion(token, seccionId, payload, endpointCfg);
          onNotify('Elemento agregado a la sección personalizada');
        }
        await loadBackendPosts();
      } catch (err) {
        if (err instanceof UnauthorizedCmsError) onUnauthorized(err.message);
        else onNotify(`Error al guardar item: ${err instanceof Error ? err.message : 'Error'}`);
      } finally {
        setSavingToBackend(false);
      }
    },
    [token, endpointCfg, loadBackendPosts, onNotify, onUnauthorized],
  );

  const deleteCustomSectionItem = useCallback(
    async (itemId: number) => {
      setSavingToBackend(true);
      try {
        await cmsApiService.deleteElementoSeccion(token, itemId, endpointCfg);
        await loadBackendPosts();
        onNotify('Elemento eliminado de la sección');
      } catch (err) {
        if (err instanceof UnauthorizedCmsError) onUnauthorized(err.message);
        else onNotify(`Error al eliminar item: ${err instanceof Error ? err.message : 'Error'}`);
      } finally {
        setSavingToBackend(false);
      }
    },
    [token, endpointCfg, loadBackendPosts, onNotify, onUnauthorized],
  );

  const clearCoverImage = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverImage: '' }));
    onNotify('Imagen de portada quitada');
  }, [onNotify]);

  const deleteCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: false, coverImage: '' }));
    onNotify('Sección de portada eliminada');
  }, [onNotify]);

  const restoreCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: true }));
  }, []);

  // Block actions
  const addBlock = useCallback((type: BlockType, index?: number) => {
    const nextBlock = editorDocumentService.createBlock(type);
    setDoc((prev) => {
      const blocks = [...prev.blocks];
      const targetIndex = typeof index === 'number' ? index : blocks.length;
      blocks.splice(targetIndex, 0, nextBlock);
      return { ...prev, blocks };
    });
    setFocusedBlockId(nextBlock.id);
    return nextBlock.id;
  }, []);

  const updateBlock = useCallback(
    (blockId: string, updater: (block: EditorBlock) => EditorBlock) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
      }));
    },
    [],
  );

  const moveBlock = useCallback((index: number, direction: -1 | 1) => {
    setDoc((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const blocks = [...prev.blocks];
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...prev, blocks };
    });
  }, []);

  const duplicateBlock = useCallback((index: number) => {
    setDoc((prev) => {
      const copy = sharedUtilsService.clone(prev.blocks[index]);
      copy.id = sharedUtilsService.uid('b');
      const blocks = [...prev.blocks];
      blocks.splice(index + 1, 0, copy);
      return { ...prev, blocks };
    });
  }, []);

  const deleteBlock = useCallback(
    (index: number) => {
      setDoc((prev) => {
        if (prev.blocks.length <= 1) {
          onNotify('El artículo debe tener al menos un bloque');
          return prev;
        }
        const blocks = prev.blocks.filter((_, idx) => idx !== index);
        return { ...prev, blocks };
      });
    },
    [onNotify],
  );

  const reorderBlockByDrop = useCallback(
    (sourceId: string, targetId: string, position: 'above' | 'below') => {
      if (!sourceId || sourceId === targetId) return;
      setDoc((prev) => {
        const blocks = [...prev.blocks];
        const fromIdx = blocks.findIndex((b) => b.id === sourceId);
        if (fromIdx === -1) return prev;
        const [moved] = blocks.splice(fromIdx, 1);
        let toIdx = blocks.findIndex((b) => b.id === targetId);
        if (toIdx === -1) return prev;
        if (position === 'below') toIdx += 1;
        blocks.splice(toIdx, 0, moved);
        return { ...prev, blocks };
      });
      onNotify('Sección reordenada');
    },
    [onNotify],
  );

  // Image slot actions inside image blocks
  const addImageSlot = useCallback((blockId: string) => {
    const slot = editorDocumentService.createImageSlot();
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, images: [...(b.images || []), slot] } : b,
      ),
    }));
  }, []);

  const updateImageSlot = useCallback(
    (blockId: string, imageId: string, updater: (slot: ImageSlot) => ImageSlot) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                images: (b.images || []).map((img) =>
                  img.id === imageId ? updater(img) : img,
                ),
              }
            : b,
        ),
      }));
    },
    [],
  );

  const removeImageSlot = useCallback((blockId: string, imageId: string) => {
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const remaining = (b.images || []).filter((img) => img.id !== imageId);
        return {
          ...b,
          images: remaining.length ? remaining : [editorDocumentService.createImageSlot()],
        };
      }),
    }));
  }, []);

  // Tags actions
  const addTag = useCallback((rawTag: string) => {
    const tag = rawTag.trim().toLowerCase().replace(/,/g, '');
    if (!tag) return;
    setDoc((prev) => {
      if (prev.tags.includes(tag)) return prev;
      return { ...prev, tags: [...prev.tags, tag] };
    });
  }, []);

  const removeTag = useCallback((tagIndex: number) => {
    setDoc((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== tagIndex),
    }));
  }, []);

  // Typography & Fonts
  const updateTypography = useCallback(
    (patch: Partial<TypographySettings>) => {
      setDoc((prev) => ({
        ...prev,
        typography: { ...prev.typography, ...patch },
      }));
    },
    [],
  );

  const importGoogleFont = useCallback(
    (rawInput: string, target: FontTarget) => {
      const raw = rawInput.trim();
      if (!raw) return;
      let url = raw;
      let name = raw;
      if (raw.startsWith('http')) {
        const match = raw.match(/family=([^:&]+)/);
        name = match ? decodeURIComponent(match[1]).replace(/\+/g, ' ') : 'CustomFont';
      } else {
        const encoded = encodeURIComponent(raw).replace(/%20/g, '+');
        url = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700&display=swap`;
      }

      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'google',
        value: url,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente "${name}" importada`);
    },
    [onNotify],
  );

  const importLocalFontFile = useCallback(
    async (file: File, customName: string, target: FontTarget) => {
      const name = (customName.trim() || file.name.replace(/\.[^.]+$/, '')).replace(/['"]/g, '');
      const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'file',
        value: dataUrl,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente local "${name}" instalada`);
    },
    [onNotify],
  );

  const removeCustomFont = useCallback(
    (fontId: string) => {
      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: prev.typography.customFonts.filter((f) => f.id !== fontId),
        },
      }));
      onNotify('Fuente eliminada');
    },
    [onNotify],
  );

  // Viewport controls
  const applyVpPreset = useCallback((preset: string) => {
    setVpPreset(preset);
    if (preset === 'custom') return;
    const [w, h] = preset.split('x');
    setVpWidth(w.includes('%') || w.includes('px') ? w : `${w}px`);
    setVpHeight(h === 'auto' ? 'auto' : `${h}px`);
  }, []);

  const resetVpPreset = useCallback(() => {
    setVpPreset('760xauto');
    setVpWidth('760px');
    setVpHeight('auto');
  }, []);

  // Export actions
  const copyExport = useCallback(async () => {
    const ok = await sharedUtilsService.copyText(exportContent);
    if (ok) onNotify('Contenido exportado copiado');
  }, [exportContent, onNotify]);

  const downloadExport = useCallback(() => {
    const ext = exportMode === 'md' ? 'md' : 'json';
    const slug = doc.slug || sharedUtilsService.slugify(doc.title);
    sharedUtilsService.downloadFile(exportContent, `${slug}.${ext}`);
  }, [doc.slug, doc.title, exportContent, exportMode]);

  return {
    doc,
    backendProyectos,
    backendArchivo,
    backendContacto,
    backendSecciones,
    backendSeccionesCustom,
    backendPosts,
    activeTarget,
    savingToBackend,
    loadBackendPosts,
    selectTargetByKey,
    saveToBackend,
    deleteCurrentTarget,
    saveCustomSectionItem,
    deleteCustomSectionItem,
    uploadMediaAsset,
    updateDoc,
    viewMode,
    setViewMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarTab,
    setSidebarTab,
    saveLabel,
    stats,
    headings,
    allProseFonts,
    allCodeFonts,
    vpPreset,
    vpWidth,
    vpHeight,
    setVpPreset,
    setVpWidth,
    setVpHeight,
    applyVpPreset,
    resetVpPreset,
    exportModalOpen,
    setExportModalOpen,
    exportMode,
    setExportMode,
    exportContent,
    copyExport,
    downloadExport,
    draggedBlockId,
    setDraggedBlockId,
    dropHint,
    setDropHint,
    focusedBlockId,
    setFocusedBlockId,
    activePreviewEditKey,
    setActivePreviewEditKey,
    cycleStatus,
    publishPost,
    createNewBlankPost,
    resetSamplePost,
    setCoverImageUrl,
    uploadCoverFile,
    clearCoverImage,
    deleteCoverSection,
    restoreCoverSection,
    addBlock,
    updateBlock,
    moveBlock,
    duplicateBlock,
    deleteBlock,
    reorderBlockByDrop,
    addImageSlot,
    updateImageSlot,
    removeImageSlot,
    addTag,
    removeTag,
    updateTypography,
    importGoogleFont,
    importLocalFontFile,
    removeCustomFont,
  };
}
