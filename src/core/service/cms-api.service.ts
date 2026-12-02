import type {
  CmsArchivo,
  CmsContacto,
  CmsElementoSeccion,
  CmsOverviewStats,
  CmsPost,
  CmsProyecto,
  CmsSeccion,
  CmsSeccionCustom,
} from '@core/model/app.model';

function resolveLandingRestBase(): string {
  if (typeof window === 'undefined') return 'http://127.0.0.1:8000';
  const isLocal =
    window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
  return isLocal ? 'http://127.0.0.1:8000' : `${window.location.origin}/landing-api`;
}

export const REST_BASE_URL = resolveLandingRestBase();

export interface LandingEndpointConfig {
  restBase?: string;
}

export function getLandingUrl(): string {
  if (typeof window === 'undefined') return '../../landing/index.html';
  const isLocal =
    window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
  if (!isLocal) {
    return `${window.location.origin}/landing/index.html`;
  }
  const { pathname, port } = window.location;
  if (pathname.includes('/cms-site/dist') || pathname.includes('/cms-studio/dist')) {
    return '../../landing/index.html';
  }
  if (port === '5173' || port === '4173') {
    return 'http://127.0.0.1:3000/landing/index.html';
  }
  return '../landing/index.html';
}

export class UnauthorizedCmsError extends Error {
  constructor(message = 'Token inválido o sesión expirada.') {
    super(message);
    this.name = 'UnauthorizedCmsError';
  }
}

type RawRecord = Record<string, unknown>;

function normalizeProyecto(raw: RawRecord): CmsProyecto {
  return {
    id: Number(raw.id),
    titulo: String(raw.titulo ?? ''),
    subtitulo: String(raw.subtitulo ?? ''),
    descripcion: String(raw.descripcion ?? ''),
    badge_estado: String(raw.badge_estado ?? ''),
    detalles_json: String(raw.detalles_json ?? '[]'),
    etiquetas: String(raw.etiquetas ?? ''),
    enlace_url: String(raw.enlace_url ?? ''),
    enlace_texto: String(raw.enlace_texto ?? ''),
    orden: Number(raw.orden ?? 0),
    activo: Boolean(raw.activo ?? true),
    imagen_url: String(raw.imagen_url ?? ''),
    video_url: String(raw.video_url ?? ''),
    demo_url: String(raw.demo_url ?? ''),
    es_destacado: Boolean(raw.es_destacado ?? false),
  };
}

function normalizeArchivo(raw: RawRecord): CmsArchivo {
  return {
    id: Number(raw.id),
    dominio: String(raw.dominio ?? ''),
    subtitulo: String(raw.subtitulo ?? ''),
    descripcion: String(raw.descripcion ?? ''),
    orden: Number(raw.orden ?? 0),
    activo: Boolean(raw.activo ?? true),
  };
}

function normalizeContacto(raw: RawRecord): CmsContacto {
  return {
    id: Number(raw.id),
    titulo: String(raw.titulo ?? ''),
    subtitulo: String(raw.subtitulo ?? ''),
    url: String(raw.url ?? ''),
    tipo: String(raw.tipo ?? 'otro'),
    orden: Number(raw.orden ?? 0),
    activo: Boolean(raw.activo ?? true),
  };
}

function normalizePost(raw: RawRecord): CmsPost {
  return {
    id: Number(raw.id),
    titulo: String(raw.titulo ?? ''),
    slug: String(raw.slug ?? ''),
    contenido: String(raw.contenido ?? ''),
    img_portada: String(raw.img_portada ?? ''),
    estado: String(raw.estado ?? 'BORRADOR'),
    autor_id: String(raw.autor_id ?? '253462'),
    fecha_act: String(raw.fecha_act ?? ''),
  };
}

function normalizeSeccion(raw: RawRecord): CmsSeccion {
  return {
    id: Number(raw.id),
    clave_seccion: String(raw.clave_seccion ?? ''),
    titulo: String(raw.titulo ?? ''),
    cuerpo_texto: String(raw.cuerpo_texto ?? ''),
    cta_texto: String(raw.cta_texto ?? ''),
    orden: Number(raw.orden ?? 0),
    activo: Boolean(raw.activo ?? true),
  };
}

async function restFetch<T>(
  path: string,
  options: RequestInit & { token?: string; restBase?: string } = {},
): Promise<T> {
  const { token, restBase, headers, ...rest } = options;
  const base = (restBase || REST_BASE_URL).replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-admin-token': token } : {}),
      ...(headers || {}),
    },
  });

  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedCmsError('Acceso no autorizado. Verifica tu token.');
  }

  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(parsed?.detail || `Error HTTP ${res.status}`);
  }
  return parsed as T;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

export const cmsApiService = {
  async validateToken(
    token: string,
    cfg?: LandingEndpointConfig,
  ): Promise<{ ok: boolean; offlineFallback: boolean; message: string }> {
    const clean = token.trim();
    if (!clean) {
      return { ok: false, offlineFallback: false, message: 'Ingresa un token.' };
    }

    try {
      await restFetch('/api/auth/validar', {
        method: 'POST',
        token: clean,
        restBase: cfg?.restBase,
      });
      return {
        ok: true,
        offlineFallback: false,
        message: 'Credenciales validadas en API REST.',
      };
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) {
        return {
          ok: false,
          offlineFallback: false,
          message: 'Token incorrecto o no autorizado.',
        };
      }


      return {
        ok: false,
        offlineFallback: true,
        message: 'Backend no responde y el token no coincide con la clave maestra.',
      };
    }
  },

  async checkHealth(cfg?: LandingEndpointConfig): Promise<boolean> {
    try {
      const base = (cfg?.restBase || REST_BASE_URL).replace(/\/+$/, '');
      const res = await fetch(`${base}/api/public/contenido`);
      return res.ok;
    } catch {
      return false;
    }
  },

  async uploadMedia(token: string, file: File, cfg?: LandingEndpointConfig): Promise<string> {
    const dataBase64 = await fileToDataUrl(file);
    const res = await restFetch<{ url: string }>('/api/upload', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify({ filename: file.name, data_base64: dataBase64 }),
    });
    return res.url;
  },

  // ── PROYECTOS ──────────────────────────────────────────────────────────

  async listProyectos(token: string, cfg?: LandingEndpointConfig): Promise<CmsProyecto[]> {
    const rows = await restFetch<RawRecord[]>('/api/cms/proyectos', {
      token,
      restBase: cfg?.restBase,
    });
    return rows.map(normalizeProyecto);
  },

  async createProyecto(
    token: string,
    payload: Omit<CmsProyecto, 'id' | 'activo'>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsProyecto> {
    const res = await restFetch<{ proyecto: RawRecord }>('/api/cms/proyectos', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeProyecto(res.proyecto);
  },

  async updateProyecto(
    token: string,
    id: number,
    payload: Partial<Omit<CmsProyecto, 'id'>>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsProyecto> {
    const res = await restFetch<{ proyecto: RawRecord }>(`/api/cms/proyectos/${id}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeProyecto(res.proyecto);
  },

  async deleteProyecto(token: string, id: number, cfg?: LandingEndpointConfig): Promise<void> {
    await restFetch(`/api/cms/proyectos/${id}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  // ── ARCHIVO DE INGENIERÍA ──────────────────────────────────────────────

  async listArchivo(token: string, cfg?: LandingEndpointConfig): Promise<CmsArchivo[]> {
    const rows = await restFetch<RawRecord[]>('/api/cms/archivo', {
      token,
      restBase: cfg?.restBase,
    });
    return rows.map(normalizeArchivo);
  },

  async createArchivo(
    token: string,
    payload: Omit<CmsArchivo, 'id' | 'activo'>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsArchivo> {
    const res = await restFetch<{ archivo: RawRecord }>('/api/cms/archivo', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeArchivo(res.archivo);
  },

  async updateArchivo(
    token: string,
    id: number,
    payload: Partial<Omit<CmsArchivo, 'id'>>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsArchivo> {
    const res = await restFetch<{ archivo: RawRecord }>(`/api/cms/archivo/${id}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeArchivo(res.archivo);
  },

  async deleteArchivo(token: string, id: number, cfg?: LandingEndpointConfig): Promise<void> {
    await restFetch(`/api/cms/archivo/${id}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  // ── ENLACES DE CONTACTO ────────────────────────────────────────────────

  async listContacto(token: string, cfg?: LandingEndpointConfig): Promise<CmsContacto[]> {
    const rows = await restFetch<RawRecord[]>('/api/cms/contacto', {
      token,
      restBase: cfg?.restBase,
    });
    return rows.map(normalizeContacto);
  },

  async createContacto(
    token: string,
    payload: Omit<CmsContacto, 'id' | 'activo'>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsContacto> {
    const res = await restFetch<{ enlace: RawRecord }>('/api/cms/contacto', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeContacto(res.enlace);
  },

  async updateContacto(
    token: string,
    id: number,
    payload: Partial<Omit<CmsContacto, 'id'>>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsContacto> {
    const res = await restFetch<{ enlace: RawRecord }>(`/api/cms/contacto/${id}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizeContacto(res.enlace);
  },

  async deleteContacto(token: string, id: number, cfg?: LandingEndpointConfig): Promise<void> {
    await restFetch(`/api/cms/contacto/${id}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  // ── ARTÍCULOS DE BLOG ──────────────────────────────────────────────────

  async listPosts(token: string, cfg?: LandingEndpointConfig): Promise<CmsPost[]> {
    const rows = await restFetch<RawRecord[]>('/api/cms/posts', {
      token,
      restBase: cfg?.restBase,
    });
    return rows.map(normalizePost);
  },

  async createPost(
    token: string,
    payload: { titulo: string; contenido: string; img_portada?: string },
    cfg?: LandingEndpointConfig,
  ): Promise<CmsPost> {
    const res = await restFetch<{ post: RawRecord }>('/api/cms/posts', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizePost(res.post);
  },

  async updatePost(
    token: string,
    id: number,
    payload: { titulo?: string; contenido?: string; img_portada?: string; estado?: string },
    cfg?: LandingEndpointConfig,
  ): Promise<CmsPost> {
    const res = await restFetch<{ post: RawRecord }>(`/api/cms/posts/${id}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return normalizePost(res.post);
  },

  async deletePost(token: string, id: number, cfg?: LandingEndpointConfig): Promise<void> {
    await restFetch(`/api/cms/posts/${id}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  // ── SECCIONES LANDING ──────────────────────────────────────────────────

  async listSecciones(token: string, cfg?: LandingEndpointConfig): Promise<CmsSeccion[]> {
    const rows = await restFetch<RawRecord[]>('/api/cms/landing/secciones', {
      token,
      restBase: cfg?.restBase,
    });
    return rows.map(normalizeSeccion);
  },

  async updateSeccion(
    token: string,
    claveSeccion: string,
    payload: { titulo?: string; cuerpo_texto?: string; cta_texto?: string; activo?: boolean },
    cfg?: LandingEndpointConfig,
  ): Promise<CmsSeccion> {
    const res = await restFetch<{ seccion: RawRecord }>(
      `/api/cms/landing/seccion/${encodeURIComponent(claveSeccion)}`,
      {
        method: 'PUT',
        token,
        restBase: cfg?.restBase,
        body: JSON.stringify(payload),
      },
    );
    return normalizeSeccion(res.seccion);
  },

  // ── SECCIONES PERSONALIZADAS & ELEMENTOS ───────────────────────────────

  async listSeccionesCustom(
    token: string,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsSeccionCustom[]> {
    return restFetch<CmsSeccionCustom[]>('/api/cms/secciones-custom', {
      token,
      restBase: cfg?.restBase,
    });
  },

  async createSeccionCustom(
    token: string,
    payload: Partial<CmsSeccionCustom> & { titulo: string },
    cfg?: LandingEndpointConfig,
  ): Promise<CmsSeccionCustom> {
    const res = await restFetch<{ seccion: CmsSeccionCustom }>('/api/cms/secciones-custom', {
      method: 'POST',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return res.seccion;
  },

  async updateSeccionCustom(
    token: string,
    id: number,
    payload: Partial<CmsSeccionCustom>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsSeccionCustom> {
    const res = await restFetch<{ seccion: CmsSeccionCustom }>(`/api/cms/secciones-custom/${id}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return res.seccion;
  },

  async deleteSeccionCustom(
    token: string,
    id: number,
    cfg?: LandingEndpointConfig,
  ): Promise<void> {
    await restFetch(`/api/cms/secciones-custom/${id}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  async createElementoSeccion(
    token: string,
    seccionId: number,
    payload: Partial<CmsElementoSeccion> & { titulo: string },
    cfg?: LandingEndpointConfig,
  ): Promise<CmsElementoSeccion> {
    const res = await restFetch<{ item: CmsElementoSeccion }>(
      `/api/cms/secciones-custom/${seccionId}/items`,
      {
        method: 'POST',
        token,
        restBase: cfg?.restBase,
        body: JSON.stringify(payload),
      },
    );
    return res.item;
  },

  async updateElementoSeccion(
    token: string,
    itemId: number,
    payload: Partial<CmsElementoSeccion>,
    cfg?: LandingEndpointConfig,
  ): Promise<CmsElementoSeccion> {
    const res = await restFetch<{ item: CmsElementoSeccion }>(`/api/cms/elementos/${itemId}`, {
      method: 'PUT',
      token,
      restBase: cfg?.restBase,
      body: JSON.stringify(payload),
    });
    return res.item;
  },

  async deleteElementoSeccion(
    token: string,
    itemId: number,
    cfg?: LandingEndpointConfig,
  ): Promise<void> {
    await restFetch(`/api/cms/elementos/${itemId}`, {
      method: 'DELETE',
      token,
      restBase: cfg?.restBase,
    });
  },

  async getOverview(token: string, cfg?: LandingEndpointConfig): Promise<CmsOverviewStats> {
    try {
      const [proyectos, archivo, contacto, posts, secciones, seccionesCustom] = await Promise.all([
        this.listProyectos(token, cfg),
        this.listArchivo(token, cfg),
        this.listContacto(token, cfg),
        this.listPosts(token, cfg),
        this.listSecciones(token, cfg),
        this.listSeccionesCustom(token, cfg).catch(() => []),
      ]);

      return {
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
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) {
        throw err;
      }
      return {
        online: false,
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
      };
    }
  },
};
