import { STORAGE_KEYS } from '@/utils/storage-keys';

export const PORTAL_ROLE_DESTINATIONS = Object.freeze({
  admin: '/admin',
  accounting: '/accounting',
  sales: '/sales',
  aftersales: '/after-sales',
  credit: '/credit-collection',
  customer: '/customer',
});

export const INTERNAL_PORTAL_KEYS = Object.freeze([
  'admin',
  'accounting',
  'sales',
  'after-sales',
  'credit-collection',
]);

const PORTAL_KEY_BY_ROLE = Object.freeze({
  admin: 'admin',
  accounting: 'accounting',
  sales: 'sales',
  aftersales: 'after-sales',
  credit: 'credit-collection',
});

const ROLE_ALIASES = Object.freeze({
  admin: 'admin',
  administrator: 'admin',
  accounting: 'accounting',
  sales: 'sales',
  aftersales: 'aftersales',
  'after-sales': 'aftersales',
  'after sales': 'aftersales',
  credit: 'credit',
  'credit-collection': 'credit',
  'credit & collection': 'credit',
  customer: 'customer',
  user: 'user',
});

/**
 * Normalize role strings (including legacy display labels) into canonical role keys.
 */
export function normalizeRole(role) {
  const raw = String(role || '')
    .trim()
    .toLowerCase();
  if (!raw) return 'user';
  return ROLE_ALIASES[raw] || raw;
}

/**
 * Return the default landing route for a role, or null if unassigned.
 */
export function getDefaultDestination(role) {
  const canonical = normalizeRole(role);
  return PORTAL_ROLE_DESTINATIONS[canonical] || null;
}

/**
 * Check whether a user role is permitted to access a given portal key.
 * Administrators can access all internal department portals.
 */
export function canAccessPortal(role, portalKey) {
  const canonical = normalizeRole(role);
  if (canonical === 'admin') {
    return INTERNAL_PORTAL_KEYS.includes(portalKey);
  }
  return PORTAL_KEY_BY_ROLE[canonical] === portalKey;
}

function safeParseJson(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function createId(prefix) {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Read the active user session from sessionStorage, falling back to a remembered
 * session in localStorage.
 */
export function getCurrentUser() {
  try {
    const sessionUser = safeParseJson(
      sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER)
    );
    if (sessionUser && typeof sessionUser === 'object') {
      return sessionUser;
    }

    const remembered = safeParseJson(
      localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)
    );
    if (remembered && typeof remembered === 'object') {
      sessionStorage.setItem(
        STORAGE_KEYS.CURRENT_USER,
        JSON.stringify(remembered)
      );
      return remembered;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

/**
 * Persist the active user session in sessionStorage and optionally localStorage.
 */
export function setCurrentUser(account, rememberMe = false) {
  if (!account || typeof account !== 'object') return null;

  const sessionUser = {
    sessionId: account.sessionId || createId('sess'),
    accountId: account.id || account.accountId || account.username || '',
    name: account.fullName || account.name || account.username || 'User',
    username: account.username || '',
    email: account.email || '',
    role: normalizeRole(account.role),
    loginAt: Date.now(),
  };

  try {
    sessionStorage.setItem(
      STORAGE_KEYS.CURRENT_USER,
      JSON.stringify(sessionUser)
    );
    if (rememberMe) {
      localStorage.setItem(
        STORAGE_KEYS.ACTIVE_SESSION,
        JSON.stringify(sessionUser)
      );
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    }
    return sessionUser;
  } catch {
    return null;
  }
}

/**
 * Clear the active user session from both sessionStorage and localStorage.
 */
export function clearCurrentUser() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
  } catch {
    // Ignore storage clear errors
  }
}

/**
 * Append a LOGIN or LOGOUT audit entry to STORAGE_KEYS.LOGIN_HISTORY.
 */
export function recordAuthEvent(action, account) {
  if (!account || typeof account !== 'object') return;
  const normalizedAction =
    String(action || '').toUpperCase() === 'LOGOUT' ? 'LOGOUT' : 'LOGIN';
  const now = Date.now();

  const entry = {
    id: createId('hist'),
    sessionId: account.sessionId || '',
    accountId: account.accountId || account.id || account.username || '',
    name: account.name || account.fullName || account.username || 'Unknown Account',
    username: account.username || '',
    email: account.email || '',
    role: normalizeRole(account.role),
    action: normalizedAction,
    timestamp: now,
    dateTime: new Date(now).toLocaleString('en-PH', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };

  try {
    const existing = safeParseJson(
      localStorage.getItem(STORAGE_KEYS.LOGIN_HISTORY),
      []
    );
    const list = Array.isArray(existing) ? existing : [];
    list.push(entry);
    localStorage.setItem(STORAGE_KEYS.LOGIN_HISTORY, JSON.stringify(list));
  } catch {
    // Ignore storage write errors
  }
}
