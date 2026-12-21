/**
 * Resolves a public static asset path relative to Vite's configured BASE_URL
 * (`base: './'` for GitHub Pages subpath `/winx-sailor-moon-rpg/` and itch.io).
 * Safely falls back to `'./'` when running unit tests in Node.js (`tsx`).
 */
export function resolveAssetUrl(assetPath: string): string {
  const clean = assetPath.replace(/^\/+/, '');
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const rawBase = metaEnv?.BASE_URL ? metaEnv.BASE_URL : './';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}${clean}`;
}
