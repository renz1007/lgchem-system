import { getCurrentUser } from '@/utils/auth-session';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

/**
 * Returns the configured backend API base URL (empty string in local demo mode).
 */
export function getApiBaseUrl() {
  return API_BASE_URL;
}

/**
 * Returns true when a backend API base URL is configured via VITE_API_BASE_URL.
 */
export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

function buildAuthHeaders(extraHeaders = {}, isFormData = false) {
  const user = getCurrentUser();
  return {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(user?.sessionId ? { 'X-Session-Id': user.sessionId } : {}),
    ...extraHeaders,
  };
}

/**
 * Perform a JSON or FormData HTTP request against the configured backend API.
 * Automatically attaches session metadata headers when available.
 */
export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }

  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = buildAuthHeaders(options.headers || {}, isFormData);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(message || `Request failed (${response.status})`);
  }

  if (response.status === 204) return null;
  return response.json();
}

/**
 * Fetch a binary Blob (e.g. document download, image stream) from the backend API.
 */
export async function apiBlobRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }

  const headers = buildAuthHeaders(options.headers || {}, true);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(message || `Download failed (${response.status})`);
  }

  return response.blob();
}
