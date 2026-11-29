import { ROUTES } from '@/routes';

/**
 * Validates whether a candidate redirect destination is a safe, relative internal path.
 * Strictly rejects:
 * - External destinations (e.g., "https://evil.com", "http://evil.com")
 * - Protocol-relative URLs (e.g., "//evil.com")
 * - Windows/UNC backslash bypasses (e.g., "/\\evil.com", "/\evil.com")
 * - Unsafe URI schemes (e.g., "javascript:", "data:", "vbscript:")
 * - Re-directing back to auth pages ("/login", "/register")
 */
export function isSafeInternalRedirect(url: unknown): boolean {
  if (typeof url !== 'string') {
    return false;
  }

  const trimmed = url.trim();

  // Must begin with a single forward slash (relative to root)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return false;
  }

  // Reject backslashes which can be normalized to slashes by browsers
  if (trimmed.includes('\\')) {
    return false;
  }

  // Extract path portion prior to query parameters and hash
  const queryIndex = trimmed.indexOf('?');
  const hashIndex = trimmed.indexOf('#');
  let pathEnd = trimmed.length;
  if (queryIndex !== -1) pathEnd = Math.min(pathEnd, queryIndex);
  if (hashIndex !== -1) pathEnd = Math.min(pathEnd, hashIndex);
  const pathPart = trimmed.substring(0, pathEnd);

  // Path part must not contain a colon (prevents "/https://...", "/javascript:...", etc.)
  if (pathPart.includes(':')) {
    return false;
  }

  // Decode URI component to check for hidden/encoded scheme payloads
  try {
    const decoded = decodeURIComponent(trimmed).toLowerCase();
    if (
      decoded.startsWith('javascript:') ||
      decoded.startsWith('data:') ||
      decoded.startsWith('vbscript:') ||
      decoded.startsWith('//')
    ) {
      return false;
    }
  } catch {
    // Malformed URI encoding
    return false;
  }

  // Do not redirect back to authentication pages to prevent re-render loops
  if (pathPart === ROUTES.AUTH.LOGIN || pathPart === ROUTES.AUTH.REGISTER) {
    return false;
  }

  return true;
}

export interface LocationWithState {
  state?: unknown;
  search?: string;
}

/**
 * Resolves a safe internal navigation destination for post-login redirection.
 * Examines:
 *   1. location.state.from (from React Router AuthGuard)
 *   2. URL query parameters: ?redirect=, ?from=, or ?returnUrl=
 *   3. Fallback to default route (ROUTES.HOME = '/')
 */
export function getSafeRedirectDestination(
  location: LocationWithState,
  fallback: string = ROUTES.HOME
): string {
  let candidate: string | null = null;

  // 1. Inspect location.state.from
  const state = location.state as
    | { from?: { pathname?: string; search?: string; hash?: string } | string }
    | undefined;

  if (state?.from) {
    if (typeof state.from === 'object' && state.from.pathname) {
      candidate = `${state.from.pathname}${state.from.search || ''}${state.from.hash || ''}`;
    } else if (typeof state.from === 'string') {
      candidate = state.from;
    }
  }

  // 2. If no valid candidate in location.state, inspect query parameters
  if (!candidate && location.search) {
    try {
      const params = new URLSearchParams(location.search);
      const queryParam = params.get('redirect') || params.get('from') || params.get('returnUrl');
      if (queryParam) {
        candidate = queryParam;
      }
    } catch {
      // Ignore URL parsing errors
    }
  }

  // 3. Verify security of candidate
  if (candidate && isSafeInternalRedirect(candidate)) {
    return candidate;
  }

  return fallback;
}
