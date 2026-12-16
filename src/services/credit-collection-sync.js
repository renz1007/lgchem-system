import {
  COLLECTION_STAGES_CONFIG,
  computeDaysPastDue,
  getAgingBucketFromDpd,
  normalizeCollectionPaymentPlan,
} from '@/config/credit-collection-config';
import {
  createDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';

const AR_SETTLED_STATUSES = new Set(['Reconciled', 'Collected', 'Paid']);

function normalizeRef(value) {
  return String(value || '').trim().toUpperCase();
}

function stripSyncPrefix(ref) {
  return normalizeRef(ref).replace(/^SYNC-AR-/, '');
}

function extractClientName(rec) {
  if (rec.metadata?.counterparty) return String(rec.metadata.counterparty).trim();
  if (rec.metadata?.clientName) return String(rec.metadata.clientName).trim();
  if (rec.metadata?.customerName) return String(rec.metadata.customerName).trim();
  const rawTitle = String(rec.title || '');
  const split = rawTitle.split(/\s+[—–-]\s+/);
  return split[0]?.trim() || rawTitle.trim() || 'AR Client';
}

function inferDueDate(rec) {
  if (rec.metadata?.dueDate) return rec.metadata.dueDate;
  if (rec.recordDate) return rec.recordDate;
  return new Date().toISOString().slice(0, 10);
}

function matchesArInvoice(creditRec, inv) {
  const baseRef = normalizeRef(inv.referenceNo || inv.id?.slice(-6));
  const syncRef = `SYNC-AR-${baseRef}`;
  const creditRef = normalizeRef(creditRec.referenceNo);
  const sourceArRef = normalizeRef(creditRec.metadata?.sourceArRef);
  const orderRef = normalizeRef(creditRec.metadata?.orderRef);
  const salesRef = normalizeRef(creditRec.metadata?.sourceSalesRef);
  const invSalesRef = normalizeRef(inv.metadata?.sourceSalesRef);
  const invOrderRef = normalizeRef(inv.metadata?.orderRef);

  if (creditRec.metadata?.sourceArId && creditRec.metadata.sourceArId === inv.id) {
    return true;
  }
  if (creditRef && (creditRef === syncRef || creditRef === baseRef)) {
    return true;
  }
  if (sourceArRef && sourceArRef === baseRef) {
    return true;
  }
  if (invSalesRef && salesRef && salesRef === invSalesRef) {
    return true;
  }
  if (invOrderRef && orderRef && orderRef === invOrderRef) {
    return true;
  }
  return false;
}

/**
 * Two-way AR -> Credit & Collection sync:
 * 1. Updates existing linked collection records when Accounting AR marks an invoice
 *    Void, Reconciled/Paid, or Partial Paid.
 * 2. Pulls open/overdue Accounting AR invoices for the active Collection Stage
 *    without duplicating SYNC-AR-* or INV-* entries.
 */
export async function syncOverdueArInvoices(
  divisionTitle,
  existingRecords = []
) {
  const stageConfig = COLLECTION_STAGES_CONFIG[divisionTitle];
  if (!stageConfig) {
    return {
      createdRecords: [],
      updatedRecords: [],
      tone: 'warning',
      message: 'Unknown collection stage.',
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const [allAccounting, allCredit] = await Promise.all([
    listDepartmentRecords('accounting'),
    listDepartmentRecords('credit-collection'),
  ]);

  const arInvoices = (Array.isArray(allAccounting) ? allAccounting : []).filter(
    (rec) => rec.division === 'Accounts Receivable (AR)'
  );

  if (arInvoices.length === 0) {
    return {
      createdRecords: [],
      updatedRecords: [],
      tone: 'info',
      message:
        'No Accounts Receivable (AR) invoices found in Accounting to sync.',
    };
  }

  const creditPool = Array.isArray(allCredit) && allCredit.length > 0
    ? allCredit
    : existingRecords;
  const updatedRecords = [];
  const createdRecords = [];

  for (const inv of arInvoices) {
    const gross = Math.max(0, Number(inv.amount || 0));
    const paid = Math.max(0, Number(inv.metadata?.paidAmount || 0));
    const balance = Number(Math.max(0, gross - paid).toFixed(2));
    const isArVoid = inv.status === 'Void';
    const isArSettled =
      !isArVoid && (AR_SETTLED_STATUSES.has(inv.status) || (gross > 0 && balance <= 0));

    const linkedCredit = creditPool.find((c) => matchesArInvoice(c, inv));

    // 1. Reconcile status & balance for already-linked Credit & Collection records
    if (linkedCredit) {
      let nextStatus = linkedCredit.status;
      let nextAmount = Number(linkedCredit.amount || 0);
      let syncTag = '';

      if (isArVoid && linkedCredit.status !== 'Void') {
        nextStatus = 'Void';
        syncTag = `[${today}] Synced Void from Accounting AR (${inv.referenceNo || inv.id})`;
      } else if (
        isArSettled &&
        linkedCredit.status !== 'Collected' &&
        linkedCredit.status !== 'Void'
      ) {
        nextStatus = 'Collected';
        nextAmount = 0;
        syncTag = `[${today}] Synced Settled from Accounting AR (${inv.referenceNo || inv.id})`;
      } else if (
        !isArVoid &&
        !isArSettled &&
        linkedCredit.status !== 'Void' &&
        linkedCredit.status !== 'Collected' &&
        paid > 0 &&
        Math.abs(nextAmount - balance) > 0.009
      ) {
        nextStatus = 'Partial Paid';
        nextAmount = balance;
        syncTag = `[${today}] Synced Partial Paid balance (${balance.toFixed(2)}) from Accounting AR`;
      }

      if (syncTag) {
        const existingNotes = String(linkedCredit.notes || '').trim();
        const nextNotes = existingNotes.includes(syncTag)
          ? existingNotes
          : existingNotes
            ? `${existingNotes} | ${syncTag}`
            : syncTag;

        const updated = await updateDepartmentRecord(
          'credit-collection',
          linkedCredit.id,
          {
            amount: nextAmount,
            status: nextStatus,
            notes: nextNotes,
            metadata: {
              ...(linkedCredit.metadata || {}),
              utilizedAmount: nextAmount,
              sourceArId: inv.id,
              sourceArRef: inv.referenceNo || linkedCredit.metadata?.sourceArRef || '',
              ...(isArVoid && !linkedCredit.metadata?.cancelledAt
                ? { cancelledAt: today }
                : {}),
            },
          }
        );

        if (updated && updated.division === divisionTitle) {
          updatedRecords.push(updated);
        }
      }
      continue;
    }

    // 2. Skip Void or already-settled invoices when creating new collection entries
    if (isArVoid || isArSettled || balance <= 0) continue;

    const dueDate = inferDueDate(inv);
    const dpd = computeDaysPastDue(dueDate) ?? 0;

    // Route each AR invoice to the stage whose DPD window matches
    const fitsStage = dpd >= stageConfig.minDpd && dpd <= stageConfig.maxDpd;
    if (!fitsStage) continue;

    const baseRef = normalizeRef(inv.referenceNo || inv.id.slice(-6));
    const syncRef = `SYNC-AR-${baseRef}`;
    const clientName = extractClientName(inv);
    const normalizedPlan = normalizeCollectionPaymentPlan(
      inv.metadata?.paymentTerms || inv.metadata?.creditTerm || '30 Days'
    );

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
        creditTerm: normalizedPlan,
        dueDate,
        lastFollowUp: today,
        sourceArId: inv.id,
        sourceArRef: inv.referenceNo || '',
        ...(inv.metadata?.sourceSalesRef
          ? { sourceSalesRef: inv.metadata.sourceSalesRef }
          : {}),
        ...(inv.metadata?.orderRef ? { orderRef: inv.metadata.orderRef } : {}),
      },
    });

    creditPool.push(created);
    createdRecords.push(created);
  }

  if (createdRecords.length === 0 && updatedRecords.length === 0) {
    return {
      createdRecords: [],
      updatedRecords: [],
      tone: 'info',
      message: `All eligible Accounting AR invoices for ${divisionTitle} are already synced (or fall into another aging stage).`,
    };
  }

  const parts = [];
  if (createdRecords.length > 0) {
    parts.push(
      `synced ${createdRecords.length} new invoice${createdRecords.length === 1 ? '' : 's'}`
    );
  }
  if (updatedRecords.length > 0) {
    parts.push(
      `updated ${updatedRecords.length} linked account${updatedRecords.length === 1 ? '' : 's'}`
    );
  }

  return {
    createdRecords,
    updatedRecords,
    tone: 'success',
    message: `Accounting AR sync: ${parts.join(' and ')}.`,
  };
}

/**
 * Credit & Collection -> Accounting AR write-back:
 * When a collector records a Partial Paid or Collected payment, writes back
 * `paidAmount` to the linked Accounting AR invoice and sets AR to `Partial Paid`
 * or `Pending Review` (preserving Accounting AR as source of truth for `Reconciled`).
 */
export async function syncCollectionPaymentToAccountingAr({
  collectionRecord,
  appliedPayment,
  remainingBalance,
  payDate,
  methodLabel = '',
}) {
  if (!collectionRecord || Number(appliedPayment || 0) <= 0) {
    return { synced: false, arRef: null };
  }

  try {
    const allAccounting = await listDepartmentRecords(
      'accounting',
      'Accounts Receivable (AR)'
    );
    const arList = (Array.isArray(allAccounting) ? allAccounting : []).filter(
      (rec) =>
        rec.division === 'Accounts Receivable (AR)' && rec.status !== 'Void'
    );

    const creditRefStripped = stripSyncPrefix(collectionRecord.referenceNo);
    const sourceArId = collectionRecord.metadata?.sourceArId || '';
    const sourceArRef = normalizeRef(collectionRecord.metadata?.sourceArRef);
    const sourceSalesRef = normalizeRef(collectionRecord.metadata?.sourceSalesRef);
    const orderRef = normalizeRef(collectionRecord.metadata?.orderRef);

    const targetAr = arList.find((inv) => {
      if (sourceArId && inv.id === sourceArId) return true;
      const invRef = normalizeRef(inv.referenceNo);
      if (sourceArRef && invRef === sourceArRef) return true;
      if (creditRefStripped && invRef === creditRefStripped) return true;
      if (
        sourceSalesRef &&
        normalizeRef(inv.metadata?.sourceSalesRef) === sourceSalesRef
      ) {
        return true;
      }
      if (orderRef && normalizeRef(inv.metadata?.orderRef) === orderRef) {
        return true;
      }
      return false;
    });

    if (!targetAr) {
      return { synced: false, arRef: null };
    }

    const gross = Math.max(0, Number(targetAr.amount || 0));
    const currentPaid = Math.max(0, Number(targetAr.metadata?.paidAmount || 0));
    const nextPaid = Number(
      Math.min(gross, currentPaid + Number(appliedPayment || 0)).toFixed(2)
    );
    const nextRemaining = Math.max(0, Number((gross - nextPaid).toFixed(2)));
    const isFullyPaid =
      nextRemaining <= 0 || Number(remainingBalance || 0) <= 0;

    // Respect Accounting AR as source of truth for 'Reconciled'
    const nextStatus = isFullyPaid
      ? targetAr.status === 'Reconciled'
        ? 'Reconciled'
        : 'Pending Review'
      : 'Partial Paid';

    const dateStamp = payDate || new Date().toISOString().slice(0, 10);
    const methodText = methodLabel ? ` via ${methodLabel}` : '';
    const noteEntry = `[${dateStamp}] Credit & Collection logged payment${methodText} (${Number(appliedPayment).toFixed(2)})`;
    const existingNotes = String(targetAr.notes || '').trim();
    const nextNotes = existingNotes
      ? `${existingNotes} | ${noteEntry}`
      : noteEntry;

    await updateDepartmentRecord('accounting', targetAr.id, {
      status: nextStatus,
      notes: nextNotes,
      metadata: {
        ...(targetAr.metadata || {}),
        paidAmount: nextPaid,
        ...(isFullyPaid ? { agingBucket: 'Current' } : {}),
      },
    });

    return { synced: true, arRef: targetAr.referenceNo || targetAr.id };
  } catch {
    return { synced: false, arRef: null };
  }
}
