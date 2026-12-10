import {
  COLLECTION_STAGES_CONFIG,
  computeDaysPastDue,
  getAgingBucketFromDpd,
} from '@/config/credit-collection-config';
import {
  createDepartmentRecord,
  listDepartmentRecords,
} from '@/services/department-records-service';

function extractClientName(rec) {
  if (rec.metadata?.counterparty) return String(rec.metadata.counterparty).trim();
  if (rec.metadata?.clientName) return String(rec.metadata.clientName).trim();
  const rawTitle = String(rec.title || '');
  const split = rawTitle.split(/\s+[—–-]\s+/);
  return split[0]?.trim() || rawTitle.trim() || 'AR Client';
}

function inferDueDate(rec) {
  if (rec.metadata?.dueDate) return rec.metadata.dueDate;
  if (rec.recordDate) return rec.recordDate;
  return new Date().toISOString().slice(0, 10);
}

/**
 * Pulls open/overdue Accounts Receivable (AR) invoices from the Accounting portal
 * and creates non-duplicate collection records for the active Collection Stage.
 */
export async function syncOverdueArInvoices(
  divisionTitle,
  existingRecords = []
) {
  const stageConfig = COLLECTION_STAGES_CONFIG[divisionTitle];
  if (!stageConfig) {
    return {
      createdRecords: [],
      tone: 'warning',
      message: 'Unknown collection stage.',
    };
  }

  const existingRefs = new Set(
    existingRecords.map((r) => String(r.referenceNo || '').trim().toUpperCase())
  );
  const today = new Date().toISOString().slice(0, 10);

  const allAccounting = await listDepartmentRecords('accounting');
  const arInvoices = allAccounting.filter((rec) => {
    if (rec.division !== 'Accounts Receivable (AR)') return false;
    if (rec.status === 'Void') return false;
    const gross = Number(rec.amount || 0);
    const paid = Number(rec.metadata?.paidAmount || 0);
    return gross - paid > 0;
  });

  if (arInvoices.length === 0) {
    return {
      createdRecords: [],
      tone: 'info',
      message:
        'No open Accounts Receivable (AR) invoices found in Accounting to sync.',
    };
  }

  const matched = [];
  for (const inv of arInvoices) {
    const dueDate = inferDueDate(inv);
    const dpd = computeDaysPastDue(dueDate) ?? 0;

    // Route each AR invoice to the stage whose DPD window matches
    const fitsStage = dpd >= stageConfig.minDpd && dpd <= stageConfig.maxDpd;
    if (!fitsStage) continue;

    const baseRef = String(inv.referenceNo || inv.id.slice(-6))
      .trim()
      .toUpperCase();
    const syncRef = `SYNC-AR-${baseRef}`;
    if (existingRefs.has(syncRef)) continue;

    const gross = Number(inv.amount || 0);
    const paid = Number(inv.metadata?.paidAmount || 0);
    const balance = Number(Math.max(0, gross - paid).toFixed(2));
    const clientName = extractClientName(inv);

    const status =
      paid > 0
        ? 'Partial Paid'
        : dpd > 0
          ? 'Overdue'
          : 'Pending';

    const created = await createDepartmentRecord('credit-collection', {
      division: divisionTitle,
      title: `${inv.title} (AR Sync)`,
      category: getAgingBucketFromDpd(dpd),
      referenceNo: syncRef,
      amount: balance,
      status,
      recordDate: today,
      notes: `Auto-synced from Accounting AR (${inv.referenceNo || inv.id})${inv.notes ? ` — ${inv.notes}` : ''}`,
      metadata: {
        clientName,
        creditLimit: Number(inv.metadata?.creditLimit || gross),
        utilizedAmount: balance,
        creditTerm: inv.metadata?.creditTerm || 'Net 30',
        dueDate,
        lastFollowUp: today,
      },
    });

    existingRefs.add(syncRef);
    matched.push(created);
  }

  if (matched.length === 0) {
    return {
      createdRecords: [],
      tone: 'info',
      message: `All eligible Accounting AR invoices for ${divisionTitle} are already synced (or fall into another aging stage).`,
    };
  }

  return {
    createdRecords: matched,
    tone: 'success',
    message: `Synced ${matched.length} invoice${matched.length === 1 ? '' : 's'} from Accounting Accounts Receivable (AR).`,
  };
}
