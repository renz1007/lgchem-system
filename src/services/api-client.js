import { getCurrentUser } from '@/utils/auth-session';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

/**
 * Returns true when a backend API base URL is configured via VITE_API_BASE_URL.
 */
export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

/**
 * Perform a JSON HTTP request against the configured backend API.
 * Automatically attaches session metadata headers when available.
 */
export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }

  const user = getCurrentUser();
  const headers = {
    'Content-Type': 'application/json',
    ...(user?.sessionId ? { 'X-Session-Id': user.sessionId } : {}),
    ...(options.headers || {}),
  };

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
