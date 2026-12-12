/**
 * Resolves backend API endpoints cleanly for both full-stack hosting (same-origin `/api/...`)
 * and static GitHub Pages deployments connected to a remote Express server via `VITE_API_BASE_URL`.
 */
export function resolveApiUrl(
  path: string,
  configuredBase?: string,
): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const rawBase =
    configuredBase !== undefined
      ? configuredBase
      : typeof import.meta !== 'undefined' &&
          typeof import.meta.env?.VITE_API_BASE_URL === 'string'
        ? import.meta.env.VITE_API_BASE_URL
        : '';

  const trimmedBase = rawBase.trim().replace(/\/+$/, '');
  if (!trimmedBase) {
    return cleanPath;
  }
  return `${trimmedBase}${cleanPath}`;
}

/**
 * Resolves static assets inside `public/` relative to Vite's BASE_URL so media files
 * work both at root `/` and under a GitHub Pages repository subpath (`/<repo>/`).
 */
export function resolvePublicAssetUrl(
  relativePath: string,
  configuredBase?: string,
): string {
  const cleanPath = relativePath.replace(/^\/+/, '');
  const base =
    configuredBase !== undefined
      ? configuredBase
      : typeof import.meta !== 'undefined' &&
          typeof import.meta.env?.BASE_URL === 'string'
        ? import.meta.env.BASE_URL
        : './';

  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleanPath}`;
}
