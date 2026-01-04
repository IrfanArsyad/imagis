// In development, Vite proxies /api to backend
// In production, frontend is served from backend, so no prefix needed
const API_BASE = import.meta.env.DEV ? '/api' : '';

interface ApiError {
  statusCode: number;
  message: string[];
}

// Get CSRF token from cookie
function getCsrfToken(): string | null {
  const match = document.cookie.match(/csrf-token=([^;]+)/);
  return match ? match[1] : null;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Add CSRF token for mutating requests
  const method = options.method?.toUpperCase() || 'GET';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include', // Send cookies with requests
  });

  if (!response.ok) {
    const error: ApiError = await response.json();
    throw new Error(error.message.join(', '));
  }

  return response.json();
}

export interface Folder {
  id: string;
  name: string;
  path: string;
  parentId: string | null;
  _count: { images: number; children: number };
  createdAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Image {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  isPublic: boolean;
  folderId: string | null;
  folder?: { id: string; name: string; path: string } | null;
  tags?: Tag[];
  url: string;
  createdAt: string;
}

export const api = {
  auth: {
    login: (data: { email: string; password: string }) =>
      request<{ user: { id: string; email: string; name: string | null }; accessToken: string }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify(data) }
      ),
    logout: () =>
      request<{ message: string }>('/auth/logout', { method: 'POST' }),
    forgotPassword: (email: string) =>
      request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    verifyResetToken: (token: string) =>
      request<{ valid: boolean }>(`/auth/verify-reset-token/${token}`),
    resetPassword: (token: string, password: string) =>
      request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      }),
  },
  users: {
    me: () =>
      request<{
        id: string;
        email: string;
        name: string | null;
        isAdmin: boolean;
        createdAt: string;
        _count: { images: number; apiKeys: number };
      }>('/users/me'),
    update: (data: { name?: string; password?: string }) =>
      request<{ id: string; email: string; name: string | null }>(
        '/users/me',
        { method: 'PATCH', body: JSON.stringify(data) }
      ),
    stats: () =>
      request<{ imageCount: number; totalSize: number; storageLimit: number }>('/users/me/stats'),
  },
  folders: {
    list: (parentId?: string) =>
      request<Folder[]>(`/folders${parentId ? `?parentId=${parentId}` : ''}`),
    tree: () => request<Folder[]>('/folders/tree'),
    get: (id: string) =>
      request<Folder & { children: Folder[]; images: Image[] }>(`/folders/${id}`),
    create: (name: string, parentId?: string) =>
      request<Folder>('/folders', {
        method: 'POST',
        body: JSON.stringify({ name, parentId }),
      }),
    rename: (id: string, name: string) =>
      request<Folder>(`/folders/${id}/rename`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/folders/${id}`, { method: 'DELETE' }),
  },
  images: {
    list: (
      page = 1,
      limit = 20,
      folderId?: string | null,
      sortBy?: string,
      sortOrder?: 'asc' | 'desc',
      search?: string,
      tagIds?: string[],
      cursor?: string,
    ) => {
      let url = `/images?page=${page}&limit=${limit}`;
      if (folderId !== undefined) {
        url += `&folderId=${folderId === null ? 'root' : folderId}`;
      }
      if (sortBy) {
        url += `&sortBy=${sortBy}`;
      }
      if (sortOrder) {
        url += `&sortOrder=${sortOrder}`;
      }
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }
      if (tagIds && tagIds.length > 0) {
        url += `&tagIds=${tagIds.join(',')}`;
      }
      if (cursor) {
        url += `&cursor=${cursor}`;
      }
      return request<{
        data: Image[];
        meta: { total: number; page: number; limit: number; totalPages: number; nextCursor: string | null };
      }>(url);
    },
    upload: (
      file: File,
      options?: { isPublic?: boolean; folderId?: string },
      onProgress?: (progress: number) => void,
    ): Promise<Image> => {
      return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('isPublic', String(options?.isPublic ?? true));
        if (options?.folderId) {
          formData.append('folderId', options.folderId);
        }

        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable && onProgress) {
            const progress = Math.round((e.loaded / e.total) * 100);
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            try {
              const error = JSON.parse(xhr.responseText);
              reject(new Error(error.message?.join(', ') || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        });

        xhr.addEventListener('error', () => reject(new Error('Upload failed')));
        xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

        xhr.open('POST', `${API_BASE}/images/upload`);
        xhr.withCredentials = true; // Send cookies with XHR
        // Add CSRF token header
        const csrfToken = getCsrfToken();
        if (csrfToken) {
          xhr.setRequestHeader('X-CSRF-Token', csrfToken);
        }
        xhr.send(formData);
      });
    },
    delete: (id: string) =>
      request<{ message: string }>(`/images/${id}`, { method: 'DELETE' }),
    updateVisibility: (id: string, isPublic: boolean) =>
      request<Image>(`/images/${id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublic }),
      }),
    move: (id: string, folderId: string | null) =>
      request<Image>(`/images/${id}/move`, {
        method: 'PATCH',
        body: JSON.stringify({ folderId }),
      }),
    bulkMove: (imageIds: string[], folderId: string | null) =>
      request<{ message: string }>('/images/bulk-move', {
        method: 'POST',
        body: JSON.stringify({ imageIds, folderId }),
      }),
    bulkDelete: (imageIds: string[]) =>
      request<{ message: string }>('/images/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ imageIds }),
      }),
  },
  apiKeys: {
    list: () =>
      request<
        Array<{
          id: string;
          name: string;
          key: string;
          lastUsed: string | null;
          createdAt: string;
        }>
      >('/api-keys'),
    create: (name: string) =>
      request<{ id: string; key: string; name: string; message: string }>(
        '/api-keys',
        { method: 'POST', body: JSON.stringify({ name }) }
      ),
    getFullKey: (id: string) =>
      request<{ key: string; name: string }>(`/api-keys/${id}/full`),
    delete: (id: string) =>
      request<{ message: string }>(`/api-keys/${id}`, { method: 'DELETE' }),
  },
  shares: {
    list: () =>
      request<
        Array<{
          id: string;
          token: string;
          url: string;
          hasPassword: boolean;
          expiresAt: string | null;
          views: number;
          image: { id: string; filename: string; originalName: string };
          createdAt: string;
        }>
      >('/shares'),
    create: (imageId: string, options?: { password?: string; expiresAt?: string }) =>
      request<{
        id: string;
        token: string;
        url: string;
        hasPassword: boolean;
        expiresAt: string | null;
        createdAt: string;
      }>('/shares', {
        method: 'POST',
        body: JSON.stringify({ imageId, ...options }),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/shares/${id}`, { method: 'DELETE' }),
  },
  tags: {
    list: () =>
      request<Array<Tag & { _count: { images: number } }>>('/tags'),
    create: (name: string, color?: string) =>
      request<Tag>('/tags', {
        method: 'POST',
        body: JSON.stringify({ name, color }),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/tags/${id}`, { method: 'DELETE' }),
    addToImage: (tagId: string, imageId: string) =>
      request<{ tag: Tag }>(`/tags/${tagId}/images/${imageId}`, { method: 'POST' }),
    removeFromImage: (tagId: string, imageId: string) =>
      request<{ message: string }>(`/tags/${tagId}/images/${imageId}`, { method: 'DELETE' }),
  },
  admin: {
    getStats: () =>
      request<{ userCount: number; imageCount: number; totalStorage: number }>('/admin/stats'),
    getDiskStats: () =>
      request<{ total: number; free: number; available: number; used: number; usedPercent: number }>('/admin/disk'),
    createUser: (data: {
      email: string;
      password: string;
      name?: string;
      isAdmin?: boolean;
      storageLimit?: number;
    }) =>
      request<{
        id: string;
        email: string;
        name: string | null;
        isAdmin: boolean;
        storageLimit: number;
        createdAt: string;
      }>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getUsers: () =>
      request<Array<{
        id: string;
        email: string;
        name: string | null;
        isAdmin: boolean;
        storageLimit: number;
        storageUsed: number;
        createdAt: string;
        _count: { images: number; folders: number };
      }>>('/admin/users'),
    updateStorageLimit: (id: string, storageLimit: number) =>
      request<{ id: string; email: string; storageLimit: number }>(`/admin/users/${id}/storage`, {
        method: 'PATCH',
        body: JSON.stringify({ storageLimit }),
      }),
    setAdminStatus: (id: string, isAdmin: boolean) =>
      request<{ id: string; email: string; isAdmin: boolean }>(`/admin/users/${id}/admin`, {
        method: 'PATCH',
        body: JSON.stringify({ isAdmin }),
      }),
    deleteUser: (id: string) =>
      request<{ message: string }>(`/admin/users/${id}`, { method: 'DELETE' }),
  },
};
