import { STORAGE_KEYS } from '@/utils/storage-keys';
import { recordActivityLog } from '@/services/activity-log-service';
import { apiRequest, isApiConfigured } from './api-client';

export const DEPARTMENT_SCHEMAS = Object.freeze({
  accounting: {
    label: 'Accounting & Sales Ledger',
    entityLabel: 'Ledger Entry',
    categories: [
      'Fire Extinguishers',
      'Fire Suppression',
      'CCTV & Alarms',
      'Safety & PPE',
      'Refilling & Services',
    ],
    statuses: ['Posted', 'Pending Review', 'Reconciled', 'Void'],
  },
  sales: {
    label: 'Sales Pipeline & Orders',
    entityLabel: 'Sales Record',
    categories: [
      'Quotation',
      'Purchase Order',
      'Corporate Account',
      'Government Bid',
      'Renewal',
    ],
    statuses: ['Lead', 'Quoted', 'Approved', 'Closed Won', 'Closed Lost'],
  },
  'after-sales': {
    label: 'After-Sales & Service Tickets',
    entityLabel: 'Service Ticket',
    categories: [
      'Refilling & Recharging',
      'Preventive Maintenance',
      'Warranty Claim',
      'Installation Support',
      'Inspection',
    ],
    statuses: ['Open', 'In Progress', 'Scheduled', 'Completed', 'Closed'],
  },
  'credit-collection': {
    label: 'Receivables & Collection Log',
    entityLabel: 'Collection Record',
    categories: [
      'Current (0-30 Days)',
      'Past Due (31-60 Days)',
      'Past Due (61-90 Days)',
      'Over 90 Days',
      'Settled',
    ],
    statuses: ['Pending', 'Follow-Up Sent', 'Partial Paid', 'Collected', 'Overdue'],
  },
});

const SEED_RECORDS = [
  {
    id: 'seed-acc-1',
    portalKey: 'accounting',
    division: 'Accounts Receivable (AR)',
    title: 'ABC Industrial Corp — Dry Chemical Batch',
    category: 'Fire Extinguishers',
    referenceNo: 'INV-2026-0101',
    amount: 148500,
    status: 'Posted',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: '25 units 10lbs ABC + brackets',
    createdAt: Date.now() - 86400000 * 1,
    updatedAt: Date.now() - 86400000 * 1,
  },
  {
    id: 'seed-acc-2',
    portalKey: 'accounting',
    division: 'Financial Reporting & FP&A',
    title: 'Metro Logistics — FM-200 Suppression',
    category: 'Fire Suppression',
    referenceNo: 'INV-2026-0102',
    amount: 325000,
    status: 'Reconciled',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: 'Server room clean agent package',
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'seed-acc-3',
    portalKey: 'accounting',
    division: 'General Ledger (GL)',
    title: 'Northport Warehouse — CCTV & FDAS',
    category: 'CCTV & Alarms',
    referenceNo: 'INV-2026-0103',
    amount: 184000,
    status: 'Posted',
    recordDate: new Date(Date.now() - 86400000 * 12).toISOString().slice(0, 10),
    notes: '16-channel NVR + smoke detectors',
    createdAt: Date.now() - 86400000 * 12,
    updatedAt: Date.now() - 86400000 * 12,
  },
  {
    id: 'seed-acc-4',
    portalKey: 'accounting',
    division: 'Accounts Receivable (AR)',
    title: 'Crescent Manufacturing — Quarterly Refill',
    category: 'Refilling & Services',
    referenceNo: 'INV-2026-0104',
    amount: 64500,
    status: 'Reconciled',
    recordDate: new Date(Date.now() - 86400000 * 45).toISOString().slice(0, 10),
    notes: 'Hydrostatic testing & recharge',
    createdAt: Date.now() - 86400000 * 45,
    updatedAt: Date.now() - 86400000 * 45,
  },
  {
    id: 'seed-acc-5',
    portalKey: 'accounting',
    division: 'Accounts Payable (AP)',
    title: 'Harbor Safety — PPE Bulk Order',
    category: 'Safety & PPE',
    referenceNo: 'INV-2026-0105',
    amount: 92000,
    status: 'Pending Review',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: 'Helmets, vests, and fire blankets',
    createdAt: Date.now() - 3600000 * 4,
    updatedAt: Date.now() - 3600000 * 4,
  },
  {
    id: 'seed-sales-1',
    portalKey: 'sales',
    division: 'Corporate Sales',
    title: 'Summit Tower — Annual Fire Safety Supply',
    category: 'Corporate Account',
    referenceNo: 'QUO-2026-041',
    amount: 215000,
    status: 'Quoted',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: 'Awaiting procurement sign-off',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'seed-after-1',
    portalKey: 'after-sales',
    division: 'Technical Support',
    title: 'Vanguard Mall — 40-Unit CO2 Recharge',
    category: 'Refilling & Recharging',
    referenceNo: 'SRV-2026-019',
    amount: 48000,
    status: 'In Progress',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: 'Scheduled pickup batch #2',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'seed-credit-1',
    portalKey: 'credit-collection',
    division: 'Receivables Monitoring',
    title: 'Eastside Builders — Balance Settlement',
    category: 'Past Due (31-60 Days)',
    referenceNo: 'AR-2026-088',
    amount: 112000,
    status: 'Follow-Up Sent',
    recordDate: new Date().toISOString().slice(0, 10),
    notes: 'SOA emailed to finance contact',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
];

function readLocalRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEPARTMENT_RECORDS);
    if (!raw) {
      localStorage.setItem(
        STORAGE_KEYS.DEPARTMENT_RECORDS,
        JSON.stringify(SEED_RECORDS)
      );
      return [...SEED_RECORDS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item === 'object')
      : [];
  } catch {
    return [...SEED_RECORDS];
  }
}

function writeLocalRecords(records) {
  localStorage.setItem(STORAGE_KEYS.DEPARTMENT_RECORDS, JSON.stringify(records));
}

function createRecordId(portalKey) {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `${portalKey}-${window.crypto.randomUUID()}`;
  }
  return `${portalKey}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * List CRUD records for a department portal (and optional division filter).
 */
export async function listDepartmentRecords(portalKey, division = null) {
  if (isApiConfigured()) {
    const query = division
      ? `?division=${encodeURIComponent(division)}`
      : '';
    return apiRequest(`/api/departments/${encodeURIComponent(portalKey)}/records${query}`);
  }

  return readLocalRecords()
    .filter(
      (r) =>
        r.portalKey === portalKey &&
        (!division || !r.division || r.division === division)
    )
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
}

/**
 * Create a new department record.
 */
export async function createDepartmentRecord(portalKey, payload) {
  if (isApiConfigured()) {
    return apiRequest(
      `/api/departments/${encodeURIComponent(portalKey)}/records`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  const now = Date.now();
  const entry = {
    id: createRecordId(portalKey),
    portalKey,
    division: payload.division || '',
    title: String(payload.title || '').trim(),
    category: payload.category || '',
    referenceNo: String(payload.referenceNo || '').trim(),
    amount: Number(payload.amount || 0),
    status: payload.status || 'Pending',
    recordDate: payload.recordDate || new Date().toISOString().slice(0, 10),
    notes: String(payload.notes || '').trim(),
    ...(payload.metadata ? { metadata: payload.metadata } : {}),
    createdAt: now,
    updatedAt: now,
  };

  const all = readLocalRecords();
  writeLocalRecords([entry, ...all]);

  const entityTypeMap = {
    sales: 'quotation',
    accounting: 'invoice',
    'after-sales': 'ticket',
    'credit-collection': 'collection',
  };
  recordActivityLog({
    department: portalKey,
    entityType: entityTypeMap[portalKey] || 'record',
    entityRef: entry.referenceNo || entry.id,
    orderRef: entry.metadata?.orderRef || entry.metadata?.sourceRef || null,
    action: 'CREATED',
    summary: `Created ${entry.title || entry.referenceNo} (${entry.status})`,
    newValue: entry.status,
  });

  return entry;
}

/**
 * Update an existing department record by ID.
 */
export async function updateDepartmentRecord(portalKey, id, updates) {
  if (isApiConfigured()) {
    return apiRequest(
      `/api/departments/${encodeURIComponent(portalKey)}/records/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  }

  const all = readLocalRecords();
  let previousRecord = null;
  let updatedRecord = null;
  const next = all.map((item) => {
    if (item.id !== id) return item;
    previousRecord = item;
    updatedRecord = {
      ...item,
      ...updates,
      amount:
        updates.amount !== undefined ? Number(updates.amount) : item.amount,
      updatedAt: Date.now(),
    };
    return updatedRecord;
  });

  writeLocalRecords(next);

  if (updatedRecord && previousRecord) {
    const statusChanged =
      updates.status !== undefined && updates.status !== previousRecord.status;
    const nextStatus = String(updatedRecord.status || '');
    const action = !statusChanged
      ? 'UPDATED'
      : nextStatus === 'Cancelled'
        ? 'CANCELLED'
        : nextStatus === 'Void'
          ? 'VOIDED'
          : nextStatus === 'Approved'
            ? 'APPROVED'
            : nextStatus === 'Emailed'
              ? 'EMAILED'
              : nextStatus === 'Reconciled' || nextStatus === 'Paid'
                ? 'RECONCILED'
                : 'STATUS_CHANGED';

    const entityTypeMap = {
      sales: 'quotation',
      accounting: 'invoice',
      'after-sales': 'ticket',
      'credit-collection': 'collection',
    };
    recordActivityLog({
      department: portalKey,
      entityType: entityTypeMap[portalKey] || 'record',
      entityRef: updatedRecord.referenceNo || updatedRecord.id,
      orderRef:
        updatedRecord.metadata?.orderRef ||
        updatedRecord.metadata?.sourceRef ||
        null,
      action,
      summary: statusChanged
        ? `Marked ${updatedRecord.referenceNo || updatedRecord.title} as ${nextStatus}`
        : `Updated ${updatedRecord.referenceNo || updatedRecord.title}`,
      oldValue: statusChanged ? previousRecord.status : null,
      newValue: statusChanged ? nextStatus : null,
    });
  }

  return updatedRecord;
}

/**
 * Delete a department record by ID.
 */
export async function deleteDepartmentRecord(portalKey, id) {
  if (isApiConfigured()) {
    return apiRequest(
      `/api/departments/${encodeURIComponent(portalKey)}/records/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  }

  const all = readLocalRecords();
  writeLocalRecords(all.filter((item) => item.id !== id));
  return { deleted: true, id };
}

/**
 * Summarize accounting records by category for a daily, monthly, or yearly window.
 */
export function summarizeAccountingSales(records, period = 'monthly') {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);
  const yearPrefix = todayStr.slice(0, 4);

  const filtered = records.filter((rec) => {
    if (rec.status === 'Void') return false;
    const dateStr = String(rec.recordDate || '');
    if (period === 'daily') return dateStr === todayStr;
    if (period === 'monthly') return dateStr.startsWith(monthPrefix);
    if (period === 'yearly') return dateStr.startsWith(yearPrefix);
    return true;
  });

  const totalsByCategory = new Map();
  let grandTotal = 0;

  filtered.forEach((rec) => {
    const amount = Number(rec.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const cat = rec.category || 'Uncategorized';
    totalsByCategory.set(cat, (totalsByCategory.get(cat) || 0) + amount);
    grandTotal += amount;
  });

  const breakdown = [...totalsByCategory.entries()]
    .map(([category, total]) => ({
      category,
      total,
      percentage: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    period,
    count: filtered.length,
    grandTotal,
    breakdown,
  };
}

/**
 * Export department records to a CSV file downloaded to the user's device.
 */
export function exportDepartmentRecordsCsv(portalKey, records) {
  const headers = [
    'ID',
    'Reference No',
    'Title',
    'Category',
    'Division',
    'Amount',
    'Status',
    'Date',
    'Notes',
  ];

  const escapeCell = (val) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((r) =>
    [
      r.id,
      r.referenceNo,
      r.title,
      r.category,
      r.division,
      Number(r.amount || 0).toFixed(2),
      r.status,
      r.recordDate,
      r.notes,
    ]
      .map(escapeCell)
      .join(',')
  );

  const csv = [headers.map(escapeCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${portalKey}-records-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
