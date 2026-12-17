import { STORAGE_KEYS } from '@/utils/storage-keys';
import { getCurrentUser } from '@/utils/auth-session';
import { apiRequest, isApiConfigured } from '@/services/api-client';

const MAX_LOCAL_LOGS = 500;

function normalizeDepartment(dept) {
  const raw = String(dept || '')
    .trim()
    .toLowerCase();
  if (raw === 'after-sales' || raw === 'aftersales') return 'after_sales';
  if (raw === 'credit-collection' || raw === 'credit & collection') return 'credit';
  return raw || 'admin';
}

function readLocalLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalLogs(logs) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.ACTIVITY_LOGS,
      JSON.stringify(logs.slice(0, MAX_LOCAL_LOGS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function resolveActor(actorName, actorRole) {
  if (actorName || actorRole) {
    return {
      actorName: actorName || 'System',
      actorRole: actorRole || 'system',
    };
  }
  const user = getCurrentUser();
  if (user) {
    return {
      actorName: user.name || user.username || 'Staff User',
      actorRole: user.role || 'staff',
    };
  }
  return { actorName: 'System', actorRole: 'system' };
}

/**
 * Append-only demo-mode activity logger.
 * When the Laravel REST API is active, server-side DB transactions write audit logs
 * automatically, so this helper becomes a no-op.
 */
export function recordActivityLog({
  department,
  entityType,
  entityRef,
  orderRef = null,
  action,
  summary,
  oldValue = null,
  newValue = null,
  actorName = null,
  actorRole = null,
}) {
  if (isApiConfigured()) return null;
  if (!entityRef || !summary) return null;

  const actor = resolveActor(actorName, actorRole);
  const entry = {
    id: `act-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    department: normalizeDepartment(department),
    entityType: String(entityType || 'record').toLowerCase(),
    entityRef: String(entityRef).trim(),
    orderRef: orderRef ? String(orderRef).trim() : null,
    action: String(action || 'UPDATED').toUpperCase(),
    summary: String(summary).trim(),
    oldValue: oldValue ?? null,
    newValue: newValue ?? null,
    actorName: actor.actorName,
    actorRole: actor.actorRole,
    createdAt: new Date().toISOString(),
  };

  const existing = readLocalLogs();
  writeLocalLogs([entry, ...existing]);
  return entry;
}

/**
 * Queries activity logs via GET /api/history (when API configured)
 * or from localStorage in demo mode.
 */
export async function listActivityLogs({
  department = null,
  entityRef = null,
  orderRef = null,
  refs = null,
  action = null,
} = {}) {
  if (isApiConfigured()) {
    const params = new URLSearchParams();
    if (department && department !== 'all') {
      params.set('department', normalizeDepartment(department));
    }
    if (entityRef) params.set('entity_ref', entityRef);
    if (orderRef) params.set('order_ref', orderRef);
    if (Array.isArray(refs) && refs.length > 0) {
      params.set('refs', refs.filter(Boolean).join(','));
    }
    if (action && action !== 'all') params.set('action', action);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/api/history${qs}`);
  }

  let logs = readLocalLogs();

  if (department && department !== 'all') {
    const targetDept = normalizeDepartment(department);
    logs = logs.filter((item) => normalizeDepartment(item.department) === targetDept);
  }

  if (Array.isArray(refs) && refs.length > 0) {
    const refSet = new Set(
      refs.filter(Boolean).map((r) => String(r).trim().toUpperCase())
    );
    logs = logs.filter((item) => {
      const eRef = String(item.entityRef || '').trim().toUpperCase();
      const oRef = String(item.orderRef || '').trim().toUpperCase();
      return refSet.has(eRef) || (oRef && refSet.has(oRef));
    });
  } else {
    if (entityRef) {
      const target = String(entityRef).trim().toUpperCase();
      logs = logs.filter(
        (item) =>
          String(item.entityRef || '').trim().toUpperCase() === target ||
          String(item.orderRef || '').trim().toUpperCase() === target
      );
    }
    if (orderRef) {
      const targetOrder = String(orderRef).trim().toUpperCase();
      logs = logs.filter(
        (item) =>
          String(item.orderRef || '').trim().toUpperCase() === targetOrder ||
          String(item.entityRef || '').trim().toUpperCase() === targetOrder
      );
    }
  }

  if (action && action !== 'all') {
    const targetAction = String(action).toUpperCase();
    logs = logs.filter(
      (item) => String(item.action || '').toUpperCase() === targetAction
    );
  }

  return logs.sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  );
}

export function exportActivityLogsCsv(logs = [], filePrefix = 'lgchem-activity-history') {
  const headers = [
    'Timestamp',
    'Department',
    'Action',
    'Entity Type',
    'Entity Ref',
    'Order Ref',
    'Summary',
    'Old Value',
    'New Value',
    'Actor',
    'Role',
  ];

  const escapeCsv = (val) => {
    const str =
      val === null || val === undefined
        ? ''
        : typeof val === 'object'
          ? JSON.stringify(val)
          : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = [
    headers.join(','),
    ...logs.map((log) =>
      [
        log.createdAt,
        log.department,
        log.action,
        log.entityType,
        log.entityRef,
        log.orderRef || '',
        log.summary,
        log.oldValue ?? '',
        log.newValue ?? '',
        log.actorName,
        log.actorRole,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
