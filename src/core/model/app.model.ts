export type AppModuleId = 'dashboard' | 'editor' | 'templates';

export type ThemeMode = 'light' | 'dark';

export type SiteDriver = 'landing' | 'blog';

export interface ManagedCmsSite {
  id: string;
  name: string;
  domain: string;
  publicUrl: string;
  apiBaseUrl: string;
  driver: SiteDriver;
  token: string;
  color: string;
  isBuiltin?: boolean;
}

export interface AddManagedSiteInput {
  name: string;
  domain: string;
  publicUrl: string;
  apiBaseUrl: string;
  driver: SiteDriver;
  token: string;
  color: string;
}

export interface ToastMessage {
  id: string;
  text: string;
}

export interface CoreAppState {
  activeModule: AppModuleId;
  theme: ThemeMode;
  toasts: ToastMessage[];
}

export interface CmsProyectoDetalle {
  titulo: string;
  descripcion: string;
}

export interface CmsProyecto {
  id: number;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  badge_estado: string;
  detalles_json: string;
  etiquetas: string;
  enlace_url: string;
  enlace_texto: string;
  orden: number;
  activo: boolean;
  imagen_url: string;
  video_url: string;
  demo_url: string;
  es_destacado: boolean;
}

export interface CmsArchivo {
  id: number;
  dominio: string;
  subtitulo: string;
  descripcion: string;
  orden: number;
  activo: boolean;
}

export interface CmsContacto {
  id: number;
  titulo: string;
  subtitulo: string;
  url: string;
  tipo: string;
  orden: number;
  activo: boolean;
}

export interface CmsPost {
  id: number;
  titulo: string;
  slug: string;
  contenido: string;
  img_portada: string;
  estado: 'BORRADOR' | 'PUBLICADO' | string;
  autor_id: string;
  fecha_act: string;
}

export interface CmsSeccion {
  id: number;
  clave_seccion: string;
  titulo: string;
  cuerpo_texto: string;
  cta_texto: string;
  orden: number;
  activo: boolean;
}

export interface CmsElementoSeccion {
  id: number;
  seccion_id: number;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  badge_extra: string;
  imagen_url: string;
  video_url: string;
  enlace_url: string;
  enlace_texto: string;
  orden: number;
  activo: boolean;
}

export interface CmsSeccionCustom {
  id: number;
  slug: string;
  numero_etiqueta: string;
  titulo: string;
  subtitulo: string;
  color_acento: string;
  imagen_url: string;
  video_url: string;
  enlace_url: string;
  enlace_texto: string;
  orden: number;
  activo: boolean;
  items: CmsElementoSeccion[];
}

export interface CmsOverviewStats {
  online: boolean;
  proyectosTotal: number;
  proyectosActivos: number;
  archivoTotal: number;
  archivoActivos: number;
  contactoTotal: number;
  contactoActivos: number;
  postsTotal: number;
  postsPublicados: number;
  seccionesTotal: number;
  seccionesCustomTotal: number;
}

// ── MODELOS DE BLOG CMS (BLOG.zip) ───────────────────────────────────────

export interface BlogProfile {
  id: number;
  headline: string;
  bio: string;
  status_text: string;
  avatar_url: string;
  banner_url: string;
  banner_video_url: string;
  github_url: string;
  linkedin_url: string;
  twitter_url: string;
  email_url: string;
  custom_link_url: string;
  custom_link_label: string;
  updated_at: string;
  featured_project_id: number | null;
  featured_post_ids: number[];
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  category_label: string;
  read_time: string;
  date_display: string;
  code_file: string;
  code_lang: string;
  code_snippet: string;
  is_published: boolean;
  is_featured_home: boolean;
  image_url: string;
  video_url: string;
  link_url: string;
  link_label: string;
  created_at: string;
  updated_at: string;
}

export interface BlogProject {
  id: number;
  title: string;
  slug: string;
  description: string;
  tech_stack: string;
  case_study_url: string;
  code_url: string;
  image_url: string;
  video_url: string;
  demo_url: string;
  extra_link_url: string;
  extra_link_label: string;
  is_flagship: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BlogLifestyleItem {
  id: number;
  section_id: number;
  title: string;
  subtitle: string;
  description: string;
  extra_badge: string;
  image_url: string;
  video_url: string;
  link_url: string;
  link_label: string;
  display_order: number;
}

export interface BlogLifestyleSection {
  id: number;
  slug: string;
  number_label: string;
  title: string;
  subtitle: string;
  accent_color: string;
  image_url: string;
  video_url: string;
  link_url: string;
  link_label: string;
  display_order: number;
  items: BlogLifestyleItem[];
}
