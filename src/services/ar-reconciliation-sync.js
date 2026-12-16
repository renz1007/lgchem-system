import {
  getDaysPastDue,
  getManilaToday,
} from '@/config/operational-accounting-config';
import {
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { STORAGE_KEYS } from '@/utils/storage-keys';

const SETTLED_AR_STATUSES = new Set(['Reconciled', 'Collected', 'Paid']);

function syncCustomerOrderPayment(
  arRecord,
  nextStatus,
  nextPaidAmount,
  voidReason,
  today
) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const arRef = String(arRecord.referenceNo || '').trim();
    const strippedOrderRef = arRef.replace(/^INV-/i, '').trim();
    const metaOrderRef = String(arRecord.metadata?.orderRef || '').trim();
    const sourceSalesRef = String(
      arRecord.metadata?.sourceSalesRef || ''
    ).trim();
    const sourceOrderId = String(
      arRecord.metadata?.sourceOrderId || ''
    ).trim();
    const total = Math.max(0, Number(arRecord.amount || 0));

    let matchedRef = null;
    const updated = parsed.map((order) => {
      if (!order || typeof order !== 'object') return order;
      const isMatch =
        (arRef && order.invoiceRef === arRef) ||
        (metaOrderRef && order.referenceNo === metaOrderRef) ||
        (strippedOrderRef &&
          strippedOrderRef !== arRef &&
          order.referenceNo === strippedOrderRef) ||
        (sourceSalesRef && order.referenceNo === sourceSalesRef) ||
        (sourceOrderId && order.id === sourceOrderId);

      if (!isMatch) return order;

      matchedRef = order.referenceNo || order.invoiceRef || order.id;

      if (nextStatus === 'Void') {
        return {
          ...order,
          paymentStatus: 'Void',
          paidAmount: 0,
          voidedAt: today,
          voidReason: voidReason || 'Voided in Accounting AR',
        };
      }

      if (SETTLED_AR_STATUSES.has(nextStatus)) {
        return {
          ...order,
          paymentStatus: 'Paid',
          paidAmount: total,
          reconciledAt: today,
        };
      }

      if (nextStatus === 'Partial Paid') {
        const clampedPaid = Math.min(total, Math.max(0, Number(nextPaidAmount || 0)));
        return {
          ...order,
          paymentStatus: 'Partial Paid',
          paidAmount: Number(clampedPaid.toFixed(2)),
        };
      }

      return {
        ...order,
        paymentStatus: 'Unpaid',
        paidAmount: 0,
      };
    });

    if (matchedRef) {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ORDERS,
        JSON.stringify(updated)
      );
    }

    return matchedRef;
  } catch {
    return null;
  }
}

async function syncCreditCollectionPayment(
  arRecord,
  nextStatus,
  nextPaidAmount,
  voidReason,
  today
) {
  try {
    const creditRecords = await listDepartmentRecords('credit-collection');
    if (!Array.isArray(creditRecords) || creditRecords.length === 0) {
      return null;
    }

    const arRef = String(arRecord.referenceNo || '').trim();
    const upperArRef = arRef.toUpperCase();
    const syncRef = upperArRef ? `SYNC-AR-${upperArRef}` : '';
    const metaOrderRef = String(arRecord.metadata?.orderRef || '').trim();
    const strippedOrderRef = arRef.replace(/^INV-/i, '').trim();
    const sourceSalesRef = String(
      arRecord.metadata?.sourceSalesRef || ''
    ).trim();

    const matched = creditRecords.filter((rec) => {
      const recRef = String(rec.referenceNo || '')
        .trim()
        .toUpperCase();
      return (
        (upperArRef && recRef === upperArRef) ||
        (syncRef && recRef === syncRef) ||
        (arRef && rec.metadata?.sourceArRef === arRef) ||
        (metaOrderRef && rec.metadata?.orderRef === metaOrderRef) ||
        (strippedOrderRef &&
          strippedOrderRef !== arRef &&
          rec.metadata?.orderRef === strippedOrderRef) ||
        (sourceSalesRef && rec.metadata?.sourceSalesRef === sourceSalesRef)
      );
    });

    if (matched.length === 0) return null;

    const total = Math.max(0, Number(arRecord.amount || 0));
    let lastSyncedRef = null;

    for (const entry of matched) {
      if (nextStatus === 'Void') {
        const existingNotes = String(entry.notes || '').trim();
        const reasonText = voidReason || 'Voided in Accounting AR';
        const voidNote = `AR invoice voided (${today}): ${reasonText}`;
        await updateDepartmentRecord('credit-collection', entry.id, {
          amount: 0,
          notes: existingNotes ? `${existingNotes} | ${voidNote}` : voidNote,
          metadata: {
            ...(entry.metadata || {}),
            utilizedAmount: 0,
            paidAmount: 0,
            voidedAt: today,
            voidReason: reasonText,
            lastFollowUp: today,
          },
        });
        lastSyncedRef = entry.referenceNo || entry.id;
        continue;
      }

      if (SETTLED_AR_STATUSES.has(nextStatus)) {
        await updateDepartmentRecord('credit-collection', entry.id, {
          amount: 0,
          status: 'Collected',
          metadata: {
            ...(entry.metadata || {}),
            utilizedAmount: 0,
            paidAmount: total,
            lastFollowUp: today,
          },
        });
        lastSyncedRef = entry.referenceNo || entry.id;
        continue;
      }

      if (nextStatus === 'Partial Paid') {
        const clampedPaid = Math.min(total, Math.max(0, Number(nextPaidAmount || 0)));
        const remaining = Number(Math.max(0, total - clampedPaid).toFixed(2));
        await updateDepartmentRecord('credit-collection', entry.id, {
          amount: remaining,
          status: 'Partial Paid',
          metadata: {
            ...(entry.metadata || {}),
            utilizedAmount: remaining,
            paidAmount: Number(clampedPaid.toFixed(2)),
            lastFollowUp: today,
          },
        });
        lastSyncedRef = entry.referenceNo || entry.id;
        continue;
      }

      const dueDate =
        entry.metadata?.dueDate || arRecord.metadata?.dueDate || today;
      const dpd = getDaysPastDue(dueDate, today);
      await updateDepartmentRecord('credit-collection', entry.id, {
        amount: total,
        status: dpd > 0 ? 'Overdue' : 'Pending',
        metadata: {
          ...(entry.metadata || {}),
          utilizedAmount: total,
          paidAmount: 0,
          lastFollowUp: today,
        },
      });
      lastSyncedRef = entry.referenceNo || entry.id;
    }

    return lastSyncedRef;
  } catch {
    return null;
  }
}

/**
 * Sync Accounting AR payment status changes back to Customer Portal (/customer)
 * and Credit & Collection, keeping Accounting AR as the single money owner.
 */
export async function syncArPaymentToPortals(
  arRecord,
  nextStatus,
  nextPaidAmount = 0,
  voidReason = ''
) {
  if (!arRecord) {
    return { customerOrderRef: null, creditRef: null };
  }

  const today = getManilaToday();
  const customerOrderRef = syncCustomerOrderPayment(
    arRecord,
    nextStatus,
    nextPaidAmount,
    voidReason,
    today
  );
  const creditRef = await syncCreditCollectionPayment(
    arRecord,
    nextStatus,
    nextPaidAmount,
    voidReason,
    today
  );

  return { customerOrderRef, creditRef };
}

export function formatArSyncNotice(baseMessage, syncResult) {
  const targets = [];
  if (syncResult?.customerOrderRef) {
    targets.push(`Customer Portal (${syncResult.customerOrderRef})`);
  }
  if (syncResult?.creditRef) {
    targets.push(`Credit & Collection (${syncResult.creditRef})`);
  }
  if (targets.length === 0) return baseMessage;
  return `${baseMessage} Synced to ${targets.join(' and ')}.`;
}
