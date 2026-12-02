import type {
  BlogLifestyleItem,
  BlogLifestyleSection,
  BlogPost,
  BlogProfile,
  BlogProject,
} from '@core/model/app.model';
import { UnauthorizedCmsError } from '@core/service/cms-api.service';

async function blogFetch<T>(
  baseUrl: string,
  path: string,
  options: RequestInit & { adminKey?: string } = {},
): Promise<T> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const { adminKey, headers, ...rest } = options;
  const res = await fetch(`${cleanBase}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(adminKey ? { 'X-Admin-Key': adminKey } : {}),
      ...(headers || {}),
    },
  });

  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedCmsError('Clave de administración del Blog incorrecta.');
  }

  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(parsed?.detail || `HTTP ${res.status}`);
  }
  return parsed as T;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

export const blogApiService = {
  async checkHealth(baseUrl: string): Promise<boolean> {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/`);
      return res.ok;
    } catch {
      return false;
    }
  },

  async validateKey(
    baseUrl: string,
    key: string,
  ): Promise<{ ok: boolean; offlineFallback: boolean; message: string }> {
    try {
      await blogFetch(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ key: key.trim() }),
      });
      return { ok: true, offlineFallback: false, message: 'Conectado al Blog CMS.' };
    } catch (err) {
      if (err instanceof UnauthorizedCmsError) {
        return { ok: false, offlineFallback: false, message: err.message };
      }
      return {
        ok: false,
        offlineFallback: true,
        message: 'Servidor del Blog sin conexión.',
      };
    }
  },

  async uploadMedia(baseUrl: string, key: string, file: File): Promise<string> {
    const dataBase64 = await fileToDataUrl(file);
    const res = await blogFetch<{ url: string }>(baseUrl, '/api/upload', {
      method: 'POST',
      adminKey: key,
      body: JSON.stringify({ filename: file.name, data_base64: dataBase64 }),
    });
    return res.url;
  },

  // ── Perfil / Inicio ────────────────────────────────────────────────────

  getProfile(baseUrl: string): Promise<BlogProfile> {
    return blogFetch<BlogProfile>(baseUrl, '/api/profile');
  },

  updateProfile(
    baseUrl: string,
    key: string,
    payload: Partial<BlogProfile>,
  ): Promise<BlogProfile> {
    return blogFetch<BlogProfile>(baseUrl, '/api/profile', {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  updateFeaturedPosts(baseUrl: string, key: string, postIds: number[]): Promise<void> {
    return blogFetch(baseUrl, '/api/profile/featured-posts', {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify({ post_ids: postIds }),
    });
  },

  setFeaturedProject(baseUrl: string, key: string, projectId: number): Promise<void> {
    return blogFetch(baseUrl, `/api/profile/featured-project/${projectId}`, {
      method: 'PUT',
      adminKey: key,
    });
  },

  // ── Publicaciones ──────────────────────────────────────────────────────

  listPosts(baseUrl: string): Promise<BlogPost[]> {
    return blogFetch<BlogPost[]>(baseUrl, '/api/posts?published_only=false');
  },

  createPost(
    baseUrl: string,
    key: string,
    payload: Partial<BlogPost> & { title: string; content: string },
  ): Promise<BlogPost> {
    return blogFetch<BlogPost>(baseUrl, '/api/posts', {
      method: 'POST',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  updatePost(
    baseUrl: string,
    key: string,
    id: number,
    payload: Partial<BlogPost>,
  ): Promise<BlogPost> {
    return blogFetch<BlogPost>(baseUrl, `/api/posts/${id}`, {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  deletePost(baseUrl: string, key: string, id: number): Promise<void> {
    return blogFetch(baseUrl, `/api/posts/${id}`, {
      method: 'DELETE',
      adminKey: key,
    });
  },

  // ── Proyectos ──────────────────────────────────────────────────────────

  listProjects(baseUrl: string): Promise<BlogProject[]> {
    return blogFetch<BlogProject[]>(baseUrl, '/api/projects');
  },

  createProject(
    baseUrl: string,
    key: string,
    payload: Partial<BlogProject> & { title: string; description: string; tech_stack: string },
  ): Promise<BlogProject> {
    return blogFetch<BlogProject>(baseUrl, '/api/projects', {
      method: 'POST',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  updateProject(
    baseUrl: string,
    key: string,
    id: number,
    payload: Partial<BlogProject>,
  ): Promise<BlogProject> {
    return blogFetch<BlogProject>(baseUrl, `/api/projects/${id}`, {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  deleteProject(baseUrl: string, key: string, id: number): Promise<void> {
    return blogFetch(baseUrl, `/api/projects/${id}`, {
      method: 'DELETE',
      adminKey: key,
    });
  },

  // ── Secciones Dinámicas & Lifestyle (/uses) ────────────────────────────

  listLifestyleSections(baseUrl: string): Promise<BlogLifestyleSection[]> {
    return blogFetch<BlogLifestyleSection[]>(baseUrl, '/api/lifestyle/sections');
  },

  createLifestyleSection(
    baseUrl: string,
    key: string,
    payload: Partial<BlogLifestyleSection> & { title: string; number_label: string },
  ): Promise<BlogLifestyleSection> {
    return blogFetch<BlogLifestyleSection>(baseUrl, '/api/lifestyle/sections', {
      method: 'POST',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  updateLifestyleSection(
    baseUrl: string,
    key: string,
    sectionId: number,
    payload: Partial<BlogLifestyleSection>,
  ): Promise<BlogLifestyleSection> {
    return blogFetch<BlogLifestyleSection>(baseUrl, `/api/lifestyle/sections/${sectionId}`, {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  deleteLifestyleSection(baseUrl: string, key: string, sectionId: number): Promise<void> {
    return blogFetch(baseUrl, `/api/lifestyle/sections/${sectionId}`, {
      method: 'DELETE',
      adminKey: key,
    });
  },

  createLifestyleItem(
    baseUrl: string,
    key: string,
    sectionId: number,
    payload: Partial<BlogLifestyleItem> & { title: string },
  ): Promise<BlogLifestyleItem> {
    return blogFetch<BlogLifestyleItem>(baseUrl, `/api/lifestyle/sections/${sectionId}/items`, {
      method: 'POST',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  updateLifestyleItem(
    baseUrl: string,
    key: string,
    itemId: number,
    payload: Partial<BlogLifestyleItem>,
  ): Promise<BlogLifestyleItem> {
    return blogFetch<BlogLifestyleItem>(baseUrl, `/api/lifestyle/items/${itemId}`, {
      method: 'PUT',
      adminKey: key,
      body: JSON.stringify(payload),
    });
  },

  deleteLifestyleItem(baseUrl: string, key: string, itemId: number): Promise<void> {
    return blogFetch(baseUrl, `/api/lifestyle/items/${itemId}`, {
      method: 'DELETE',
      adminKey: key,
    });
  },
};
