import {
  createDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { computeOrderWarrantySummary } from '@/services/customer-orders-service';
import { normalizeCollectionPaymentPlan } from '@/config/credit-collection-config';
import { STORAGE_KEYS } from '@/utils/storage-keys';

function getNet30Iso(baseDate = new Date()) {
  const due = new Date(baseDate.getTime());
  due.setDate(due.getDate() + 30);
  return due.toISOString().slice(0, 10);
}

function getSlaDueIso(days = 3) {
  const sla = new Date();
  sla.setDate(sla.getDate() + days);
  return sla.toISOString().slice(0, 10);
}

function inferArCategory(record) {
  const haystack = `${record?.title || ''} ${record?.category || ''} ${record?.notes || ''}`.toLowerCase();
  if (/refill|recharge|service|mainten|install/.test(haystack)) {
    return 'Refilling & Services';
  }
  if (/suppression|fdas|sprinkler|alarm|hose/.test(haystack)) {
    return 'Fire Suppression';
  }
  return 'Fire Extinguishers';
}

function detectAfterSalesRoute(record) {
  const haystack = `${record?.title || ''} ${record?.category || ''} ${record?.notes || ''}`.toLowerCase();
  if (/refill|recharge|mainten|repair/.test(haystack)) {
    return {
      division: 'Repairs & Maintenance',
      category: 'Refilling & Recharging',
      prefix: 'RPL',
      assignedTech: 'Unassigned (Refilling Queue)',
    };
  }
  if (/install|fdas|suppression|sprinkler|rollout/.test(haystack)) {
    return {
      division: 'Installation & Upgrades',
      category: 'Installation & Setup',
      prefix: 'INS',
      assignedTech: 'Unassigned (Installation Queue)',
    };
  }
  return null;
}

function syncApprovedDealToCustomerPortal(salesRecord, accountName) {
  // Never loop back Online Storefront orders that originated from /store or /customer
  if (
    salesRecord?.metadata?.channel === 'Online Storefront' ||
    salesRecord?.metadata?.orderId
  ) {
    return null;
  }

  const customerKey = String(
    salesRecord?.metadata?.customerKey ||
      salesRecord?.metadata?.customerEmail ||
      ''
  )
    .trim()
    .toLowerCase();

  if (!customerKey) return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    if (list.some((o) => o.referenceNo === salesRecord.referenceNo)) {
      return null;
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const lineItems = Array.isArray(salesRecord?.metadata?.lineItems)
      ? salesRecord.metadata.lineItems
      : [];
    const items =
      lineItems.length > 0
        ? lineItems.map((li) => ({
            name: li.description || li.name || salesRecord.title,
            qty: Number(li.qty || 1),
            price: Number(li.unitPrice || li.price || 0),
          }))
        : [
            {
              name: salesRecord.title || 'Approved Sales Order',
              qty: 1,
              price: Number(salesRecord.amount || 0),
            },
          ];

    const isRefill = /refill|recharge/i.test(
      `${salesRecord.title || ''} ${salesRecord.category || ''}`
    );
    const { warrantyUntil, warrantyLabel } = computeOrderWarrantySummary(
      items,
      now,
      isRefill ? 'refilled' : 'brand-new'
    );

    const entry = {
      id: `ord-sales-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      referenceNo: salesRecord.referenceNo,
      customerKey,
      customerName: accountName,
      items,
      total: Number(salesRecord.amount || 0),
      status: 'Processing',
      orderDate: today,
      warrantyUntil,
      warrantyLabel,
      serviceRequest: null,
      sourceSalesId: salesRecord.id,
    };

    localStorage.setItem(
      STORAGE_KEYS.CUSTOMER_ORDERS,
      JSON.stringify([entry, ...list])
    );
    return entry.referenceNo;
  } catch {
    return null;
  }
}

/**
 * Idempotently hand off an Approved Sales deal to:
 * 1. Accounting → Accounts Receivable (AR)
 * 2. After-Sales (if Refilling / Installation / Maintenance)
 * 3. Customer Portal (if linked to a customerKey / customerEmail and not already from Storefront)
 */
export async function handoffApprovedSalesDeal(salesRecord) {
  if (!salesRecord || salesRecord.status !== 'Approved') {
    return { arInvoiceRef: null, afterSalesTicketRef: null, customerOrderRef: null };
  }

  const today = new Date().toISOString().slice(0, 10);
  const accountName =
    String(salesRecord.metadata?.accountName || '').trim() ||
    salesRecord.title ||
    'LGChem Client';
  const refNo = salesRecord.referenceNo || `SAL-${String(Date.now()).slice(-6)}`;
  const invRef = `INV-${refNo}`;

  let arInvoiceRef = null;
  let afterSalesTicketRef = null;

  // 1. Accounting → Accounts Receivable (AR)
  try {
    const existingAr = await listDepartmentRecords(
      'accounting',
      'Accounts Receivable (AR)'
    );
    const alreadyInAr = (existingAr || []).some(
      (r) =>
        r.referenceNo === invRef ||
        r.metadata?.sourceSalesRef === refNo ||
        (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
    );

    if (!alreadyInAr) {
      await createDepartmentRecord('accounting', {
        division: 'Accounts Receivable (AR)',
        title: `${accountName} — ${salesRecord.title}`,
        category: inferArCategory(salesRecord),
        referenceNo: invRef,
        amount: Number(salesRecord.amount || 0),
        status: 'Pending Review',
        recordDate: today,
        notes: `Auto-generated from Approved Sales deal (${refNo} · ${salesRecord.division || 'Sales'}).`,
        metadata: {
          counterparty: accountName,
          paymentTerms: salesRecord?.metadata?.paymentTerms || '',
          dueDate: /net 30|50\/50/i.test(
            salesRecord?.metadata?.paymentTerms || ''
          )
            ? getNet30Iso()
            : today,
          paidAmount: 0,
          agingBucket: 'Current (0–30d)',
          sourceSalesId: salesRecord.id,
          sourceSalesRef: refNo,
          attnPerson: salesRecord?.metadata?.attnPerson || '',
          clientMobile: salesRecord?.metadata?.clientMobile || '',
          clientEmail: salesRecord?.metadata?.clientEmail || '',
          clientLocation: salesRecord?.metadata?.clientLocation || '',
          lineItems: Array.isArray(salesRecord?.metadata?.lineItems)
            ? salesRecord.metadata.lineItems
            : [],
        },
      });
      arInvoiceRef = invRef;
    }
  } catch {
    // Non-blocking handoff
  }

  // 2. After-Sales (if Refilling / Installation / Maintenance)
  const afterSalesRoute = detectAfterSalesRoute(salesRecord);
  if (afterSalesRoute) {
    try {
      const existingTickets = await listDepartmentRecords(
        'after-sales',
        afterSalesRoute.division
      );
      const alreadyInAfterSales = (existingTickets || []).some(
        (r) =>
          r.metadata?.orderRef === refNo ||
          (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
      );

      if (!alreadyInAfterSales) {
        const ticketRef = `${afterSalesRoute.prefix}-${String(Date.now()).slice(-6)}`;
        await createDepartmentRecord('after-sales', {
          division: afterSalesRoute.division,
          title: `${accountName} — ${salesRecord.title}`,
          category: afterSalesRoute.category,
          referenceNo: ticketRef,
          amount: Number(salesRecord.amount || 0),
          status: 'Open',
          recordDate: today,
          notes: `Scheduled from Approved Sales deal (${refNo}). ${salesRecord.notes || ''}`.trim(),
          metadata: {
            customerName: accountName,
            orderRef: refNo,
            priority: 'High',
            slaDueDate: getSlaDueIso(3),
            assignedTech: afterSalesRoute.assignedTech,
            sourceSalesId: salesRecord.id,
          },
        });
        afterSalesTicketRef = ticketRef;
      }
    } catch {
      // Non-blocking handoff
    }
  }

  // 3. Credit & Collection (when Net 30 or 50/50 2-Gives credit terms apply)
  let creditCollectionRef = null;
  const paymentTermsText = String(salesRecord?.metadata?.paymentTerms || '');
  if (/net 30|50\/50/i.test(paymentTermsText)) {
    try {
      const existingCredit = await listDepartmentRecords('credit-collection');
      const alreadyInCredit = (existingCredit || []).some(
        (r) =>
          r.referenceNo === invRef ||
          r.referenceNo === `SYNC-AR-${invRef}` ||
          r.metadata?.sourceArRef === invRef ||
          r.metadata?.sourceSalesRef === refNo ||
          (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
      );

      if (!alreadyInCredit) {
        const dueDate = getNet30Iso();
        const creditAmount = Number(salesRecord.amount || 0);
        await createDepartmentRecord('credit-collection', {
          division: 'Preventive & Pre-Due Follow-Up',
          title: `${accountName} — ${salesRecord.title}`,
          category: 'Current (Pre-Due)',
          referenceNo: invRef,
          amount: creditAmount,
          status: 'Pending',
          recordDate: today,
          notes: `Auto-logged from Approved Sales deal (${refNo} · ${paymentTermsText}). Due on ${dueDate}.`,
          metadata: {
            clientName: accountName,
            creditLimit: creditAmount,
            utilizedAmount: creditAmount,
            creditTerm: normalizeCollectionPaymentPlan(paymentTermsText),
            dueDate,
            lastFollowUp: today,
            sourceArRef: invRef,
            sourceSalesId: salesRecord.id,
            sourceSalesRef: refNo,
          },
        });
        creditCollectionRef = invRef;
      }
    } catch {
      // Non-blocking handoff
    }
  }

  // 4. Customer Portal (when linked to a customer account)
  const customerOrderRef = syncApprovedDealToCustomerPortal(
    salesRecord,
    accountName
  );

  return {
    arInvoiceRef,
    afterSalesTicketRef,
    creditCollectionRef,
    customerOrderRef,
  };
}

export function formatHandoffNotice(refNo, result) {
  const targets = [];
  if (result?.arInvoiceRef) {
    targets.push(`Accounting AR (${result.arInvoiceRef})`);
  }
  if (result?.afterSalesTicketRef) {
    targets.push(`After-Sales (${result.afterSalesTicketRef})`);
  }
  if (result?.creditCollectionRef) {
    targets.push(`Credit & Collection (${result.creditCollectionRef})`);
  }
  if (result?.customerOrderRef) {
    targets.push(`Customer Portal (${result.customerOrderRef})`);
  }
  if (targets.length === 0) return null;
  return `Approved ${refNo} — synced to ${targets.join(', ')}.`;
}

export async function cancelApprovedSalesDeal(salesRecord, reason = '') {
  if (!salesRecord) {
    return {
      voidedArRef: null,
      skippedPaidAr: false,
      cancelledTickets: [],
      voidedCreditRefs: [],
      cancelledCustomerOrderRef: null,
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const cleanReason =
    String(reason || '').trim() || 'Cancelled from Sales portal';
  const refNo = salesRecord.referenceNo || salesRecord.id;
  const invRef = `INV-${refNo}`;

  let voidedArRef = null;
  let skippedPaidAr = false;
  const cancelledTickets = [];
  const voidedCreditRefs = [];
  let cancelledCustomerOrderRef = null;

  // 1. Accounting AR -> Void unpaid/unreconciled linked invoice
  try {
    const existingAr = await listDepartmentRecords(
      'accounting',
      'Accounts Receivable (AR)'
    );
    const matchedAr = (existingAr || []).filter(
      (r) =>
        r.referenceNo === invRef ||
        r.metadata?.sourceSalesRef === refNo ||
        (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
    );
    for (const inv of matchedAr) {
      if (['Paid', 'Reconciled', 'Collected'].includes(inv.status)) {
        skippedPaidAr = true;
        continue;
      }
      if (inv.status === 'Void') continue;
      const existingNotes = String(inv.notes || '').trim();
      const cancelNote = `Voided via Sales cancellation (${today}): ${cleanReason}`;
      await updateDepartmentRecord('accounting', inv.id, {
        status: 'Void',
        notes: existingNotes ? `${existingNotes} | ${cancelNote}` : cancelNote,
        metadata: {
          ...(inv.metadata || {}),
          cancelledAt: today,
          cancelReason: cleanReason,
        },
      });
      voidedArRef = inv.referenceNo || invRef;
    }
  } catch {
    // Non-blocking cancellation sync
  }

  // 2. After-Sales -> Cancel / Close open linked tickets
  try {
    const existingTickets = await listDepartmentRecords('after-sales');
    const closedSet = new Set([
      'Resolved',
      'Completed',
      'Closed',
      'Replaced',
      'Refunded',
      'Cancelled',
    ]);
    const matchedTickets = (existingTickets || []).filter(
      (r) =>
        r.metadata?.orderRef === refNo ||
        (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
    );
    for (const ticket of matchedTickets) {
      if (closedSet.has(ticket.status)) continue;
      const nextTicketStatus =
        ticket.division === 'Repairs & Maintenance' ? 'Cancelled' : 'Closed';
      const existingNotes = String(ticket.notes || '').trim();
      const cancelNote = `Cancelled via Sales (${today}): ${cleanReason}`;
      await updateDepartmentRecord('after-sales', ticket.id, {
        status: nextTicketStatus,
        notes: existingNotes ? `${existingNotes} | ${cancelNote}` : cancelNote,
        metadata: {
          ...(ticket.metadata || {}),
          cancelledAt: today,
          cancelReason: cleanReason,
        },
      });
      cancelledTickets.push(ticket.referenceNo || ticket.id);
    }
  } catch {
    // Non-blocking cancellation sync
  }

  // 3. Credit & Collection -> Flag linked entry with cancellation metadata/notes
  try {
    const existingCredit = await listDepartmentRecords('credit-collection');
    const matchedCredit = (existingCredit || []).filter(
      (r) =>
        r.referenceNo === invRef ||
        r.referenceNo === `SYNC-AR-${invRef}` ||
        r.metadata?.sourceArRef === invRef ||
        r.metadata?.sourceSalesRef === refNo ||
        (salesRecord.id && r.metadata?.sourceSalesId === salesRecord.id)
    );
    for (const entry of matchedCredit) {
      if (
        entry.status === 'Collected' ||
        entry.status === 'Void' ||
        entry.metadata?.cancelledAt
      ) {
        continue;
      }
      const existingNotes = String(entry.notes || '').trim();
      const cancelNote = `Sales order cancelled (${today}): ${cleanReason}`;
      await updateDepartmentRecord('credit-collection', entry.id, {
        status: 'Void',
        notes: existingNotes ? `${existingNotes} | ${cancelNote}` : cancelNote,
        metadata: {
          ...(entry.metadata || {}),
          cancelledAt: today,
          cancelReason: cleanReason,
        },
      });
      voidedCreditRefs.push(entry.referenceNo || entry.id);
    }
  } catch {
    // Non-blocking cancellation sync
  }

  // 4. Customer Portal -> Mark linked order Cancelled (unless already delivered/cancelled)
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed) && parsed.length > 0) {
      let changed = false;
      const nextOrders = parsed.map((order) => {
        const matches =
          order.referenceNo === refNo ||
          (salesRecord.metadata?.orderId &&
            order.id === salesRecord.metadata.orderId);
        if (
          !matches ||
          ['Cancelled', 'Delivered', 'Completed'].includes(order.status)
        ) {
          return order;
        }
        changed = true;
        cancelledCustomerOrderRef = order.referenceNo || refNo;
        return {
          ...order,
          status: 'Cancelled',
          cancellation: {
            reason: cleanReason,
            cancelledAt: today,
          },
        };
      });
      if (changed) {
        localStorage.setItem(
          STORAGE_KEYS.CUSTOMER_ORDERS,
          JSON.stringify(nextOrders)
        );
      }
    }
  } catch {
    // Non-blocking cancellation sync
  }

  return {
    voidedArRef,
    skippedPaidAr,
    cancelledTickets,
    voidedCreditRefs,
    cancelledCustomerOrderRef,
  };
}

export function formatCancellationNotice(refNo, result) {
  const targets = [];
  if (result?.voidedArRef) {
    targets.push(`Accounting AR (${result.voidedArRef} Voided)`);
  }
  if (result?.cancelledTickets?.length > 0) {
    targets.push(`After-Sales (${result.cancelledTickets.join(', ')})`);
  }
  if (result?.voidedCreditRefs?.length > 0) {
    targets.push(`Credit & Collection (${result.voidedCreditRefs.join(', ')})`);
  }
  if (result?.cancelledCustomerOrderRef) {
    targets.push(`Customer Portal (${result.cancelledCustomerOrderRef})`);
  }

  const base =
    targets.length > 0
      ? `Cancelled ${refNo} — synced to ${targets.join(', ')}.`
      : `${refNo} was marked Cancelled and excluded from active pipeline/revenue totals.`;

  if (result?.skippedPaidAr) {
    return `${base} Note: Linked Accounting AR invoice is already Paid/Reconciled and requires manual credit memo handling.`;
  }
  return base;
}
