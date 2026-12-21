import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, isApiConfigured } from '@/services/api-client';
import { recordActivityLog } from '@/services/activity-log-service';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';

export function computeWarrantyYears(itemName, condition = 'brand-new') {
  const name = String(itemName || '').toLowerCase();
  const isRefilled = condition === 'refilled';

  if (name.includes('hcfc')) {
    return isRefilled ? 2 : 5;
  }
  if (
    name.includes('hfc') ||
    name.includes('fm-200') ||
    name.includes('fm200') ||
    name.includes('clean agent')
  ) {
    return isRefilled ? 2 : 5;
  }
  if (name.includes('dry chem') || name.includes('abc')) {
    return isRefilled ? 1 : 2;
  }
  if (name.includes('afff') || name.includes('foam')) {
    return isRefilled ? 1 : 2;
  }
  return 1;
}

function addYearsIso(baseDate, years) {
  const d = new Date(baseDate.getTime());
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
}

export function computeOrderWarrantySummary(items = [], baseDate = new Date(), condition = 'brand-new') {
  const yearsList = (items || []).map((item) =>
    computeWarrantyYears(item.name, condition)
  );
  const maxYears = yearsList.length ? Math.max(...yearsList) : 1;
  const minYears = yearsList.length ? Math.min(...yearsList) : 1;
  const labelSuffix = condition === 'refilled' ? 'Refilled' : 'Brand New';
  const durationLabel =
    minYears === maxYears
      ? `${maxYears}y (${labelSuffix})`
      : `${minYears}–${maxYears}y (${labelSuffix})`;

  return {
    warrantyUntil: addYearsIso(baseDate, maxYears),
    warrantyLabel: durationLabel,
  };
}

const SEED_VERSION = 6;

const daysAgoIso = (days) =>
  new Date(Date.now() - 86400000 * days).toISOString().slice(0, 10);

const daysAgoWarrantyIso = (days, years) =>
  addYearsIso(new Date(Date.now() - 86400000 * days), years);

const SEED_ORDERS = [
  {
    id: 'ord-seed-1',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1042',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs Dry Chemical (Mono Ammonium Phosphate)',
        qty: 2,
        price: 2450,
      },
      {
        name: '10.0 lbs AFFF (Aqueous Film Forming Foam)',
        qty: 1,
        price: 2850,
      },
    ],
    total: 7750,
    status: 'Delivered',
    orderDate: new Date(Date.now() - 86400000 * 14).toISOString().slice(0, 10),
    warrantyUntil: addYearsIso(new Date(Date.now() - 86400000 * 14), 2),
    warrantyLabel: '2y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-2',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1089',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs HFC-236fa (Hexafluoropropane)',
        qty: 1,
        price: 5500,
      },
    ],
    total: 5500,
    status: 'Processing',
    orderDate: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
    warrantyUntil: addYearsIso(new Date(Date.now() - 86400000 * 2), 5),
    warrantyLabel: '5y (Brand New)',
    serviceRequest: {
      ticketId: 'WRN-202601',
      type: 'Warranty Claim',
      division: 'Warranties, Returns & Replacements',
      status: 'Verifying Coverage',
      requestedAt: daysAgoIso(1),
    },
  },
  {
    id: 'ord-seed-3',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1076',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs HCFC-123 Ceiling Mounted',
        qty: 2,
        price: 8800,
      },
    ],
    total: 17600,
    status: 'Delivered',
    orderDate: daysAgoIso(21),
    warrantyUntil: daysAgoWarrantyIso(21, 5),
    warrantyLabel: '5y (Brand New)',
    serviceRequest: {
      ticketId: 'INS-202631',
      type: 'Installation & Setup',
      division: 'Installation & Training',
      status: 'Open',
      requestedAt: daysAgoIso(19),
    },
  },
  {
    id: 'ord-seed-4',
    seedVersion: SEED_VERSION,
    referenceNo: 'RFL-2026-1064',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs Dry Chemical (Mono Ammonium Phosphate) (Refilling)',
        qty: 4,
        price: 550,
      },
    ],
    total: 2200,
    status: 'Processing',
    orderDate: daysAgoIso(1),
    warrantyUntil: daysAgoWarrantyIso(1, 1),
    warrantyLabel: '1y (Refilled)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-5',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1051',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '15.0 lbs CO₂ (Carbon Dioxide)',
        qty: 2,
        price: 4850,
      },
    ],
    total: 9700,
    status: 'Delivered',
    orderDate: daysAgoIso(45),
    warrantyUntil: daysAgoWarrantyIso(45, 1),
    warrantyLabel: '1y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-6',
    seedVersion: SEED_VERSION,
    referenceNo: 'RFL-2026-1038',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs HCFC-123 (Dichlorotrifluoroethane) (Refilling)',
        qty: 2,
        price: 5500,
      },
    ],
    total: 11000,
    status: 'Delivered',
    orderDate: daysAgoIso(58),
    warrantyUntil: daysAgoWarrantyIso(58, 2),
    warrantyLabel: '2y (Refilled)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-7',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1029',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '20.0 lbs HCFC-123 Therman Type',
        qty: 1,
        price: 16500,
      },
    ],
    total: 16500,
    status: 'Delivered',
    orderDate: daysAgoIso(74),
    warrantyUntil: daysAgoWarrantyIso(74, 5),
    warrantyLabel: '5y (Brand New)',
    serviceRequest: {
      ticketId: 'ONB-202618',
      type: 'Onboarding & Training',
      division: 'Installation & Training',
      status: 'Resolved',
      requestedAt: daysAgoIso(70),
    },
  },
  {
    id: 'ord-seed-8',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1017',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '20.0 lbs AFFF (Aqueous Film Forming Foam)',
        qty: 3,
        price: 4450,
      },
    ],
    total: 13350,
    status: 'Delivered',
    orderDate: daysAgoIso(92),
    warrantyUntil: daysAgoWarrantyIso(92, 2),
    warrantyLabel: '2y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-9',
    seedVersion: SEED_VERSION,
    referenceNo: 'RFL-2026-1009',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '10.0 lbs HFC-236fa (Hexafluoropropane) (Refilling)',
        qty: 2,
        price: 5500,
      },
    ],
    total: 11000,
    status: 'Delivered',
    orderDate: daysAgoIso(110),
    warrantyUntil: daysAgoWarrantyIso(110, 2),
    warrantyLabel: '2y (Refilled)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-10',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-0994',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      {
        name: '5.0 lbs Dry Chemical (Mono Ammonium Phosphate)',
        qty: 6,
        price: 1250,
      },
    ],
    total: 7500,
    status: 'Delivered',
    orderDate: daysAgoIso(135),
    warrantyUntil: daysAgoWarrantyIso(135, 2),
    warrantyLabel: '2y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-11',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1101',
    invoiceRef: 'INV-ORD-2026-1101',
    customerKey: 'northport',
    customerName: 'Northport Logistics Corp.',
    items: [
      {
        name: '10.0 lbs Dry Chemical (Mono Ammonium Phosphate)',
        qty: 10,
        price: 2450,
      },
    ],
    total: 24500,
    checkout: {
      fulfillment: 'Standard Delivery',
      deliveryAddress: 'Northport Pier 4, Tondo, Manila',
      contactPhone: '0917 555 0101',
      contactEmail: 'procurement@northport.ph',
      paymentMethod: '50/50 2-Gives',
      notes: '10-unit warehouse fire extinguisher rollout',
    },
    paymentStatus: 'Unpaid',
    status: 'Processing',
    orderDate: daysAgoIso(2),
    warrantyUntil: daysAgoWarrantyIso(2, 2),
    warrantyLabel: '2y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-12',
    seedVersion: SEED_VERSION,
    referenceNo: 'RFL-2026-1102',
    invoiceRef: 'INV-RFL-2026-1102',
    customerKey: 'pacific',
    customerName: 'Pacific Cold Storage Inc.',
    items: [
      {
        name: '10.0 lbs HCFC-123 (Dichlorotrifluoroethane) (Refilling)',
        qty: 6,
        price: 5500,
      },
    ],
    total: 33000,
    checkout: {
      fulfillment: 'Pickup & Delivery',
      deliveryAddress: 'Bicutan Cold Hub, Taguig City',
      contactPhone: '0917 555 0202',
      contactEmail: 'facilities@pacificcold.ph',
      paymentMethod: 'Net 30',
      notes: 'Annual clean-agent cylinder refilling',
    },
    paymentStatus: 'Unpaid',
    status: 'Service Requested',
    orderDate: daysAgoIso(3),
    warrantyUntil: daysAgoWarrantyIso(3, 2),
    warrantyLabel: '2y (Refilled)',
    serviceRequest: {
      ticketId: 'RPL-202611',
      type: 'Refilling & Recharging',
      division: 'Refilling, Repairs & Maintenance',
      status: 'In Refilling / Repair',
      requestedAt: daysAgoIso(3),
    },
  },
  {
    id: 'ord-seed-13',
    seedVersion: SEED_VERSION,
    referenceNo: 'ORD-2026-1103',
    invoiceRef: 'INV-ORD-2026-1103',
    customerKey: 'alabangdata',
    customerName: 'Alabang Data Systems',
    items: [
      {
        name: '10.0 lbs HFC-236fa (Hexafluoropropane)',
        qty: 4,
        price: 5500,
      },
    ],
    total: 22000,
    checkout: {
      fulfillment: 'Standard Delivery',
      deliveryAddress: 'Filinvest Corporate City, Alabang, Muntinlupa',
      contactPhone: '0917 555 0303',
      contactEmail: 'ops@alabangdata.ph',
      paymentMethod: 'Bank Transfer / GCash',
      notes: 'Server room clean-agent fire extinguishers + wall mounting',
    },
    paymentStatus: 'Paid',
    status: 'Delivered',
    orderDate: daysAgoIso(8),
    warrantyUntil: daysAgoWarrantyIso(8, 5),
    warrantyLabel: '5y (Brand New)',
    serviceRequest: {
      ticketId: 'INST-202613',
      type: 'Installation & Setup',
      division: 'Installation & Training',
      status: 'Completed',
      requestedAt: daysAgoIso(7),
    },
  },
];

const SEED_RESET_KEY = 'lgchem_customer_orders_reset_v15';

async function syncSeedOrdersToDepartments(seedList) {
  if (isApiConfigured()) return;
  try {
    const validIds = new Set(seedList.map((o) => o.id));
    const [salesRecords, arRecords, afterSalesRecords, creditRecords] =
      await Promise.all([
        listDepartmentRecords('sales').catch(() => []),
        listDepartmentRecords('accounting', 'Accounts Receivable (AR)').catch(
          () => []
        ),
        listDepartmentRecords('after-sales').catch(() => []),
        listDepartmentRecords('credit-collection').catch(() => []),
      ]);

    const staleSales = (salesRecords || []).filter(
      (r) =>
        r.metadata?.channel === 'Online Storefront' &&
        r.metadata?.orderId &&
        !validIds.has(r.metadata.orderId)
    );
    if (staleSales.length > 0) {
      await Promise.all(
        staleSales.map((r) => deleteDepartmentRecord('sales', r.id))
      );
    }

    // Remove orphaned / legacy disconnected After-Sales seed tickets so After-Sales traces 1:1 to Customer/Sales
    const validTicketRefs = new Set(
      seedList.map((o) => o.serviceRequest?.ticketId).filter(Boolean)
    );
    const legacyOrphanAfterSalesRefs = new Set([
      'SRV-2026-019',
      'HD-202601',
      'HD-202602',
      'FUP-202601',
      'RPL-202601',
      'RPL-202602',
      'INST-202601',
      'INST-202602',
      'TRN-202601',
      'RMA-202601',
      'RMA-202602',
    ]);
    const orphanedAfterSales = (afterSalesRecords || []).filter(
      (r) =>
        r.id === 'seed-after-1' ||
        (legacyOrphanAfterSalesRefs.has(r.referenceNo) &&
          !validTicketRefs.has(r.referenceNo))
    );
    if (orphanedAfterSales.length > 0) {
      await Promise.all(
        orphanedAfterSales.map((r) => deleteDepartmentRecord('after-sales', r.id))
      );
    }
    const activeAfterSales = (afterSalesRecords || []).filter(
      (r) => !orphanedAfterSales.some((o) => o.id === r.id)
    );

    const activeSales = (salesRecords || []).filter(
      (r) => !staleSales.some((s) => s.id === r.id)
    );

    for (const order of seedList) {
      const itemsSummary = (order.items || [])
        .map((i) => `${i.qty}× ${i.name}`)
        .join(', ');
      const invRef = order.invoiceRef || `INV-${order.referenceNo}`;
      const isDelivered = order.status === 'Delivered';
      const paymentMethod = order.checkout?.paymentMethod || 'COD';
      const isTwoGives = /50\/50|2-gives|50% dp/i.test(paymentMethod);
      const isB2BTerms = /company terms|net 30/i.test(paymentMethod) || isTwoGives;
      const dueDate = isB2BTerms
        ? addDaysIso(new Date(order.orderDate), 30)
        : order.orderDate;

      const existsInSales = activeSales.some(
        (r) =>
          r.referenceNo === order.referenceNo ||
          r.metadata?.orderId === order.id
      );
      if (!existsInSales) {
        await createDepartmentRecord('sales', {
          division: 'Quotations & Sales Orders',
          title: `Online Order — ${itemsSummary.slice(0, 90) || order.referenceNo}`,
          category: 'Purchase Order',
          referenceNo: order.referenceNo,
          amount: Number(order.total || 0),
          status: 'Approved',
          recordDate: order.orderDate,
          notes: `Predefined Online Storefront order (${invRef}): ${itemsSummary}`,
          metadata: {
            accountName: order.customerName || 'LGChem Demo Customer',
            customerEmail: order.checkout?.contactEmail || '',
            customerKey: order.customerKey || 'customer',
            dealStage: 'Closed Won',
            expectedCloseDate: order.orderDate,
            winProbability: 100,
            channel: 'Online Storefront',
            orderId: order.id,
            invoiceRef: invRef,
            paymentMethod,
            paymentTerms: isTwoGives
              ? '50/50 2-Gives'
              : isB2BTerms
                ? 'Net 30'
                : paymentMethod,
          },
        });
      }

      const existsInAr = (arRecords || []).some(
        (r) =>
          r.referenceNo === invRef ||
          r.metadata?.orderRef === order.referenceNo
      );
      if (!existsInAr) {
        await createDepartmentRecord('accounting', {
          division: 'Accounts Receivable (AR)',
          title: `${order.customerName || 'LGChem Demo Customer'} — ${itemsSummary.slice(0, 80) || order.referenceNo}`,
          category: inferAccountingCategory(order.items || []),
          referenceNo: invRef,
          amount: Number(order.total || 0),
          status: isDelivered ? 'Reconciled' : 'Pending Review',
          recordDate: order.orderDate,
          notes: `Predefined Online Storefront order ${order.referenceNo} (${paymentMethod}).`,
          metadata: {
            counterpartyName: order.customerName || 'LGChem Demo Customer',
            dueDate,
            paidAmount: isDelivered ? Number(order.total || 0) : 0,
            orderRef: order.referenceNo,
            paymentMethod,
            customerKey: order.customerKey || 'customer',
          },
        });
      }

      if (order.serviceRequest?.ticketId) {
        const ticketRef = order.serviceRequest.ticketId;
        const existsInAfterSales = activeAfterSales.some(
          (r) =>
            r.referenceNo === ticketRef ||
            r.metadata?.orderRef === order.referenceNo
        );
        if (!existsInAfterSales) {
          await createDepartmentRecord('after-sales', {
            division:
              order.serviceRequest.division || 'Help Desk & Inquiries',
            title: `${order.customerName || 'LGChem Demo Customer'} — ${order.serviceRequest.type} (${order.referenceNo})`,
            category: order.serviceRequest.type || 'Refilling & Recharging',
            referenceNo: ticketRef,
            amount: Number(order.total || 0),
            status: order.serviceRequest.status || 'Open',
            recordDate: order.serviceRequest.requestedAt || order.orderDate,
            notes: `Predefined service ticket linked to ${order.referenceNo}.`,
            metadata: {
              customerName: order.customerName || 'LGChem Demo Customer',
              orderRef: order.referenceNo,
              priority: 'High',
              slaDueDate: addDaysIso(new Date(order.orderDate), 3),
              assignedTech: 'Service Dispatch',
            },
          });
        }
      }

      if (isB2BTerms) {
        const existsInCredit = (creditRecords || []).some(
          (r) =>
            r.referenceNo === invRef ||
            r.metadata?.orderRef === order.referenceNo
        );
        if (!existsInCredit) {
          const termsLabel = isTwoGives ? '50/50 2-Gives' : 'Net 30';
          const orderAmount = Number(order.total || 0);
          await createDepartmentRecord('credit-collection', {
            division: 'Preventive & Pre-Due Follow-Up',
            title: `${order.customerName || 'LGChem Demo Customer'} — ${order.referenceNo} (${termsLabel})`,
            category: 'Current (Pre-Due)',
            referenceNo: invRef,
            amount: orderAmount,
            status: 'Pending',
            recordDate: order.orderDate,
            notes: `${termsLabel} order ${order.referenceNo}. Due on ${dueDate}.`,
            metadata: {
              clientName: order.customerName || 'LGChem Demo Customer',
              creditLimit: orderAmount,
              utilizedAmount: orderAmount,
              creditTerm: isTwoGives
                ? '50% DP, 50% Upon Delivery'
                : '30 Days',
              dueDate,
              lastFollowUp: order.orderDate,
              sourceArRef: invRef,
              orderRef: order.referenceNo,
              customerKey: order.customerKey || 'customer',
            },
          });
        }
      }
    }

    // Seed a predefined Sales quotation linked to the demo customer so My Quotations is populated
    const seedQuoteRef = 'Q-2026-1001';
    const hasSeedQuote = activeSales.some(
      (r) => r.referenceNo === seedQuoteRef
    );
    if (!hasSeedQuote) {
      const quoteDate = daysAgoIso(3);
      await createDepartmentRecord('sales', {
        division: 'Quotations & Sales Orders',
        title: 'Warehouse Fire Extinguisher & Refilling Package',
        category: 'Quotation',
        referenceNo: seedQuoteRef,
        amount: 27700,
        status: 'Emailed',
        recordDate: quoteDate,
        notes: 'Formal quotation emailed to LGChem Demo Customer; awaiting PO.',
        metadata: {
          accountName: 'LGChem Demo Customer',
          customerKey: 'customer',
          customerEmail: 'customer@lgchem.com.ph',
          attnPerson: 'Procurement & Safety Officer',
          clientLocation: 'Alabang Corporate Center, Muntinlupa City',
          clientMobile: '0917 133 3207',
          dealStage: 'Proposal / Quote',
          expectedCloseDate: addDaysIso(new Date(), 14),
          winProbability: 75,
          channel: 'Direct / Enterprise',
          paymentTerms: '50/50 2-Gives',
          lineItems: [
            {
              description: '10.0 lbs Dry Chemical (Mono Ammonium Phosphate) — Brand New',
              qty: 6,
              unit: 'units',
              unitPrice: 2450,
              lineTotal: 14700,
            },
            {
              description: '10.0 lbs HFC-236fa (Hexafluoropropane) — Refilling & Recharging',
              qty: 2,
              unit: 'units',
              unitPrice: 5500,
              lineTotal: 11000,
            },
            {
              description: 'On-Site Wall Bracket Mounting & BFP Tagging',
              qty: 1,
              unit: 'lot',
              unitPrice: 2000,
              lineTotal: 2000,
            },
          ],
        },
      });
    }
  } catch {
    // Non-blocking seed sync
  }
}

export function resetCustomerOrdersToDefault() {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CUSTOMER_ORDERS,
      JSON.stringify(SEED_ORDERS)
    );
    localStorage.setItem(SEED_RESET_KEY, '1');
  } catch {
    // Ignore storage errors
  }

  syncSeedOrdersToDepartments(SEED_ORDERS);

  return [...SEED_ORDERS];
}

function readOrders() {
  try {
    if (!localStorage.getItem(SEED_RESET_KEY)) {
      return resetCustomerOrdersToDefault();
    }
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    if (!raw) {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ORDERS,
        JSON.stringify(SEED_ORDERS)
      );
      return [...SEED_ORDERS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    let migrated = false;
    const seedIds = new Set(SEED_ORDERS.map((s) => s.id));
    const filtered = parsed.filter((order) => {
      if (String(order?.id || '').startsWith('ord-seed-') && !seedIds.has(order.id)) {
        migrated = true;
        return false;
      }
      return true;
    });

    const updated = filtered.map((order) => {
      const freshSeed = SEED_ORDERS.find((s) => s.id === order.id);
      if (freshSeed && order.seedVersion !== SEED_VERSION) {
        migrated = true;
        return {
          ...freshSeed,
          status: order.serviceRequest ? order.status : freshSeed.status,
          serviceRequest: order.serviceRequest || null,
        };
      }
      return order;
    });

    const existingIds = new Set(updated.map((o) => o.id));
    for (const seed of SEED_ORDERS) {
      if (!existingIds.has(seed.id)) {
        updated.push(seed);
        migrated = true;
      }
    }

    if (migrated) {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_ORDERS, JSON.stringify(updated));
    }
    return updated;
  } catch {
    return [...SEED_ORDERS];
  }
}

function writeOrders(orders) {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_ORDERS, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

function resolveCustomerKey(customer) {
  return String(
    customer?.username || customer?.email || 'guest'
  ).toLowerCase();
}

export function listCustomerOrders(customer) {
  const key = resolveCustomerKey(customer);
  const all = readOrders();
  if (!customer || key === 'customer') {
    return all;
  }
  return all.filter(
    (order) => !order.customerKey || order.customerKey === key
  );
}

/**
 * Async API-aware order listing (falls back to localStorage in demo mode).
 */
export async function fetchCustomerOrders(customer) {
  if (isApiConfigured()) {
    const key = resolveCustomerKey(customer);
    const query =
      customer && key !== 'customer'
        ? `?customer_key=${encodeURIComponent(key)}`
        : '';
    return apiRequest(`/api/customer-orders${query}`);
  }
  return listCustomerOrders(customer);
}

function addDaysIso(baseDate, days) {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function inferAccountingCategory(items = []) {
  const joined = items.map((i) => String(i.name || '').toLowerCase()).join(' ');
  if (joined.includes('suppression') || joined.includes('fm-200') || joined.includes('fm200')) {
    return 'Fire Suppression';
  }
  if (
    joined.includes('refill') ||
    joined.includes('recharg') ||
    joined.includes('hydrostatic') ||
    joined.includes('service') ||
    joined.includes('install')
  ) {
    return 'Refilling & Services';
  }
  return 'Fire Extinguishers';
}

function hasServiceItem(items = []) {
  return items.some((i) => {
    const name = String(i.name || '').toLowerCase();
    return (
      name.includes('refill') ||
      name.includes('recharg') ||
      name.includes('hydrostatic') ||
      name.includes('service') ||
      name.includes('install')
    );
  });
}

export function createCustomerOrder({
  customer,
  items,
  total,
  agreedPrice = null,
  checkoutDetails = null,
}) {
  const now = new Date();
  const orderDate = now.toISOString().slice(0, 10);
  const { warrantyUntil, warrantyLabel } = computeOrderWarrantySummary(
    items,
    now,
    'brand-new'
  );
  const refSuffix = String(Date.now()).slice(-6);
  const invoiceRef = `INV-${now.getFullYear()}-${refSuffix}`;
  const fulfillment = checkoutDetails?.fulfillment || 'Delivery';
  const paymentMethod = checkoutDetails?.paymentMethod || 'COD';
  const isTwoGives = /50\/50|2-gives|50% dp/i.test(paymentMethod);
  const isB2BTerms = /company terms|net 30/i.test(paymentMethod) || isTwoGives;
  const dueDate = isB2BTerms ? addDaysIso(now, 30) : orderDate;
  const needsPriceApproval = Boolean(agreedPrice);

  const entry = {
    id: `ord-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    referenceNo: `ORD-${now.getFullYear()}-${refSuffix}`,
    invoiceRef,
    customerKey: resolveCustomerKey(customer),
    customerName:
      checkoutDetails?.contactName?.trim() ||
      customer?.name ||
      customer?.username ||
      'Storefront Customer',
    items: items.map((item) => ({
      name: item.name,
      qty: Number(item.qty || 1),
      price: Number(item.price || 0),
    })),
    total: Number(total || 0),
    agreedPrice: agreedPrice || null,
    checkout: checkoutDetails
      ? {
          fulfillment,
          deliveryAddress: checkoutDetails.deliveryAddress || '',
          contactPhone: checkoutDetails.contactPhone || '',
          contactEmail: checkoutDetails.contactEmail || customer?.email || '',
          paymentMethod,
          notes: checkoutDetails.notes || '',
        }
      : {
          fulfillment,
          deliveryAddress: '',
          contactPhone: '',
          contactEmail: customer?.email || '',
          paymentMethod,
          notes: '',
        },
    paymentStatus: 'Unpaid',
    paymentSubmission: null,
    status: needsPriceApproval ? 'Pending Price Approval' : 'Order Placed',
    orderDate,
    warrantyUntil,
    warrantyLabel,
    serviceRequest: null,
  };

  const all = readOrders();
  writeOrders([entry, ...all]);

  recordActivityLog({
    department: 'customer',
    entityType: 'order',
    entityRef: entry.referenceNo,
    orderRef: entry.referenceNo,
    action: 'CREATED',
    summary: `Placed order ${entry.referenceNo} (₱${Number(entry.total || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}, ${paymentMethod})`,
    newValue: entry.status,
    actorName: entry.customerName,
    actorRole: 'customer',
  });

  const itemsSummary = entry.items
    .map((i) => `${i.qty}× ${i.name}`)
    .join(', ');
  const agreedSummary = entry.agreedPrice
    ? ` | Special Pricing (${entry.agreedPrice.mode || 'agreed-unit'}): Official ₱${Number(entry.agreedPrice.officialTotal || entry.agreedPrice.officialUnitPrice || 0).toFixed(2)} → ₱${Number(entry.total).toFixed(2)}${entry.agreedPrice.note ? ` (${entry.agreedPrice.note})` : ''}`
    : '';
  const checkoutSummary = checkoutDetails
    ? ` | ${fulfillment} • ${paymentMethod}${checkoutDetails.deliveryAddress ? ` • ${checkoutDetails.deliveryAddress}` : ''}${checkoutDetails.notes ? ` • Note: ${checkoutDetails.notes}` : ''}`
    : '';

  // 1. Sales (Quotations & Sales Orders)
  createDepartmentRecord('sales', {
    division: 'Quotations & Sales Orders',
    title: `Online Order — ${itemsSummary.slice(0, 90) || entry.referenceNo}`,
    category: 'Purchase Order',
    referenceNo: entry.referenceNo,
    amount: entry.total,
    status: needsPriceApproval ? 'Pending Price Approval' : 'Approved',
    recordDate: orderDate,
    notes: `Auto-logged from Online Storefront / Customer Portal (${invoiceRef}): ${itemsSummary}${agreedSummary}${checkoutSummary}`,
    metadata: {
      accountName: entry.customerName,
      customerEmail: entry.checkout?.contactEmail || customer?.email || '',
      customerPhone: entry.checkout?.contactPhone || '',
      customerKey: entry.customerKey,
      dealStage: needsPriceApproval ? 'Price Approval' : 'Closed Won',
      expectedCloseDate: orderDate,
      winProbability: needsPriceApproval ? 80 : 100,
      channel: 'Online Storefront',
      orderId: entry.id,
      invoiceRef,
      fulfillment,
      paymentMethod,
      paymentTerms: isTwoGives
        ? '50/50 2-Gives'
        : isB2BTerms
          ? 'Net 30'
          : paymentMethod,
      agreedPrice: entry.agreedPrice || null,
      isRefill: false,
      lineItems: entry.items.map((i) => ({
        name: i.name,
        description: i.name,
        qty: i.qty,
        unitPrice: i.price,
      })),
    },
  }).catch(() => {
    // Non-blocking sync to Sales
  });

  if (!needsPriceApproval) {
    // 2. Accounting AR (Accounts Receivable)
    createDepartmentRecord('accounting', {
      division: 'Accounts Receivable (AR)',
      title: `${entry.customerName} — ${itemsSummary.slice(0, 80) || entry.referenceNo}`,
      category: inferAccountingCategory(entry.items),
      referenceNo: invoiceRef,
      amount: entry.total,
      status: 'Pending Review',
      recordDate: orderDate,
      notes: `Auto-generated from ${entry.referenceNo} (${paymentMethod}, ${fulfillment}).`,
      metadata: {
        counterpartyName: entry.customerName,
        dueDate,
        paidAmount: 0,
        orderRef: entry.referenceNo,
        paymentMethod,
        fulfillment,
        customerKey: entry.customerKey,
      },
    }).catch(() => {
      // Non-blocking sync to Accounting AR
    });

    // 3. After-Sales (if order includes refilling/service/installation)
    if (hasServiceItem(entry.items)) {
      const slaDue = addDaysIso(now, 3);
      createDepartmentRecord('after-sales', {
        division: 'Refilling, Repairs & Maintenance',
        title: `${entry.customerName} — ${itemsSummary.slice(0, 80) || entry.referenceNo}`,
        category: 'Refilling & Recharging',
        referenceNo: `SRV-${now.getFullYear()}-${refSuffix}`,
        amount: entry.total,
        status: 'Open',
        recordDate: orderDate,
        notes: `Auto-created from Storefront order ${entry.referenceNo} (${fulfillment}).`,
        metadata: {
          customerName: entry.customerName,
          orderRef: entry.referenceNo,
          priority: 'Medium',
          slaDueDate: slaDue,
          assignedTech: 'Service Dispatch',
        },
      }).catch(() => {
        // Non-blocking sync to After-Sales
      });
    }

    // 4. Credit & Collection (if B2B Terms or 50/50 2-Gives selected)
    if (isB2BTerms) {
      const termsLabel = isTwoGives ? '50/50 2-Gives' : 'Net 30';
      createDepartmentRecord('credit-collection', {
        division: 'Preventive & Pre-Due Follow-Up',
        title: `${entry.customerName} — ${entry.referenceNo} (${termsLabel})`,
        category: 'Current (Pre-Due)',
        referenceNo: invoiceRef,
        amount: entry.total,
        status: 'Pending',
        recordDate: orderDate,
        notes: isTwoGives
          ? `50/50 2-Gives checkout from ${entry.referenceNo} (50% upon order, 50% upon delivery). Due on ${dueDate}.`
          : `B2B Company Terms checkout from ${entry.referenceNo}. Due on ${dueDate}.`,
        metadata: {
          clientName: entry.customerName,
          creditLimit: entry.total,
          utilizedAmount: entry.total,
          creditTerm: isTwoGives ? '50% DP, 50% Upon Delivery' : '30 Days',
          dueDate,
          lastFollowUp: orderDate,
          sourceArRef: invoiceRef,
          orderRef: entry.referenceNo,
          customerKey: entry.customerKey,
        },
      }).catch(() => {
        // Non-blocking sync to Credit & Collection
      });
    }
  }

  return entry;
}

/**
 * Async API-aware order creation (falls back to localStorage in demo mode).
 */
export async function submitCustomerOrder(payload) {
  const entry = createCustomerOrder(payload);
  if (isApiConfigured()) {
    return apiRequest('/api/customer-orders', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }
  return entry;
}

export async function updateCustomerOrder(id, updates) {
  if (isApiConfigured()) {
    return apiRequest(`/api/customer-orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }
  const all = readOrders();
  let updated = null;
  const next = all.map((item) => {
    if (item.id !== id) return item;
    updated = { ...item, ...updates };
    return updated;
  });
  writeOrders(next);
  return updated;
}

export async function requestOrderService({
  order,
  serviceType,
  notes,
  estimatedAmount,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const requestInfo = {
    type: serviceType,
    notes: String(notes || '').trim(),
    requestedAt: today,
  };

  const refilledSummary =
    serviceType === 'Refilling & Recharging'
      ? computeOrderWarrantySummary(order.items, new Date(), 'refilled')
      : null;

  const all = readOrders();
  const next = all.map((item) =>
    item.id === order.id
      ? {
          ...item,
          status: 'Service Requested',
          ...(refilledSummary || {}),
          serviceRequest: requestInfo,
        }
      : item
  );
  writeOrders(next);

  const divisionMap = {
    'Installation & Setup': 'Installation & Training',
    'Onboarding & Training': 'Installation & Training',
    'Refilling & Recharging': 'Refilling, Repairs & Maintenance',
    'Warranty Claim': 'Warranties, Returns & Replacements',
    'Return / Exchange': 'Warranties, Returns & Replacements',
  };

  const slaDate = new Date();
  slaDate.setDate(slaDate.getDate() + 3);
  const slaDueDate = slaDate.toISOString().slice(0, 10);

  const priorityMap = {
    'Warranty Claim': 'High',
    'Refilling & Recharging': 'High',
    'Return / Exchange': 'Medium',
    'Installation & Setup': 'Medium',
    'Onboarding & Training': 'Low',
  };

  await createDepartmentRecord('after-sales', {
    division: divisionMap[serviceType] || 'Help Desk & Inquiries',
    title: `${order.customerName} — ${serviceType} (${order.referenceNo})`,
    category: serviceType,
    referenceNo: `AS-${order.referenceNo}`,
    amount:
      estimatedAmount !== undefined && estimatedAmount !== null
        ? Number(estimatedAmount)
        : Number(order.total || 0),
    status: 'Open',
    recordDate: today,
    notes:
      requestInfo.notes ||
      `Customer service request linked to storefront order ${order.referenceNo}`,
    metadata: {
      customerName: order.customerName || 'Storefront Customer',
      orderRef: order.referenceNo,
      priority: priorityMap[serviceType] || 'Medium',
      slaDueDate,
      assignedTech: 'Unassigned (Customer Queue)',
    },
  });

  return next.find((item) => item.id === order.id) || null;
}

export async function requestOrderFollowUp({
  order,
  inquiryType,
  contactMethod,
  notes,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const slaDate = new Date();
  slaDate.setDate(slaDate.getDate() + 1);
  const slaDueDate = slaDate.toISOString().slice(0, 10);

  const followUpInfo = {
    type: inquiryType,
    contactMethod,
    notes: String(notes || '').trim(),
    requestedAt: today,
  };

  const all = readOrders();
  const next = all.map((item) =>
    item.id === order.id
      ? {
          ...item,
          followUpRequest: followUpInfo,
        }
      : item
  );
  writeOrders(next);

  await createDepartmentRecord('after-sales', {
    division: 'Help Desk & Inquiries',
    title: `${order.customerName} — ${inquiryType} (${order.referenceNo})`,
    category: 'Order Status Follow-Up',
    referenceNo: `HD-${order.referenceNo}`,
    amount: 0,
    status: 'Open',
    recordDate: today,
    notes:
      followUpInfo.notes ||
      `Pre-delivery inquiry (${inquiryType}) via ${contactMethod} for order ${order.referenceNo}`,
    metadata: {
      customerName: order.customerName || 'Storefront Customer',
      orderRef: order.referenceNo,
      priority: inquiryType === 'Cancel / Modify Order' ? 'High' : 'Medium',
      slaDueDate,
      assignedTech: 'Support Desk (Pre-Delivery Queue)',
    },
  });

  return next.find((item) => item.id === order.id) || null;
}

export async function createStandaloneRefillTicket({
  customer,
  itemName,
  qty,
  total,
  notes,
  agreedPrice = null,
  paymentMethod = 'COD',
  fulfillment = 'Pickup & Delivery',
}) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const refSuffix = String(Date.now()).slice(-6);
  const referenceNo = `RFL-${now.getFullYear()}-${refSuffix}`;
  const invoiceRef = `INV-${now.getFullYear()}-${refSuffix}`;
  const isTwoGives = /50\/50|2-gives|50% dp/i.test(paymentMethod);
  const isB2BTerms = /company terms|net 30/i.test(paymentMethod) || isTwoGives;
  const dueDate = isB2BTerms ? addDaysIso(now, 30) : today;
  const customerName =
    customer?.name || customer?.username || 'LGChem Customer';

  const { warrantyUntil, warrantyLabel } = computeOrderWarrantySummary(
    [{ name: itemName, qty }],
    now,
    'refilled'
  );

  const needsPriceApproval = Boolean(agreedPrice);

  const entry = {
    id: `rfl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    referenceNo,
    invoiceRef,
    customerKey: resolveCustomerKey(customer),
    customerName,
    items: [
      {
        name: itemName,
        qty: Number(qty || 1),
        price: Number(qty || 1) > 0 ? Number(total || 0) / Number(qty || 1) : 0,
      },
    ],
    total: Number(total || 0),
    agreedPrice: agreedPrice || null,
    checkout: {
      fulfillment,
      deliveryAddress: '',
      contactPhone: customer?.phone || '',
      contactEmail: customer?.email || '',
      paymentMethod,
      notes: '',
    },
    paymentStatus: 'Unpaid',
    paymentSubmission: null,
    status: needsPriceApproval ? 'Pending Price Approval' : 'Service Requested',
    orderDate: today,
    warrantyUntil,
    warrantyLabel,
    serviceRequest: {
      type: 'Refilling & Recharging',
      notes: String(notes || '').trim(),
      requestedAt: today,
    },
  };

  const all = readOrders();
  writeOrders([entry, ...all]);

  recordActivityLog({
    department: 'customer',
    entityType: 'order',
    entityRef: entry.referenceNo,
    orderRef: entry.referenceNo,
    action: 'CREATED',
    summary: `Placed order ${entry.referenceNo} (₱${Number(entry.total || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}, ${paymentMethod})`,
    newValue: entry.status,
    actorName: entry.customerName,
    actorRole: 'customer',
  });

  await createDepartmentRecord('sales', {
    division: 'Quotations & Sales Orders',
    title: `Refilling Order — ${qty}× ${itemName}`,
    category: 'Purchase Order',
    referenceNo,
    amount: Number(total || 0),
    status: needsPriceApproval ? 'Pending Price Approval' : 'Approved',
    recordDate: today,
    notes: `Auto-logged from Customer Portal Quick Refill (${invoiceRef} • ${paymentMethod}): ${String(notes || '').trim()}`,
    metadata: {
      accountName: customerName,
      customerEmail: customer?.email || '',
      customerKey: entry.customerKey,
      dealStage: needsPriceApproval ? 'Price Approval' : 'Closed Won',
      expectedCloseDate: today,
      winProbability: needsPriceApproval ? 80 : 100,
      channel: 'Online Storefront',
      orderId: entry.id,
      invoiceRef,
      paymentMethod,
      paymentTerms: isTwoGives
        ? '50/50 2-Gives'
        : isB2BTerms
          ? 'Net 30'
          : paymentMethod,
      fulfillment,
      agreedPrice: entry.agreedPrice || null,
      isRefill: true,
      refillNotes: String(notes || '').trim(),
    },
  }).catch(() => {
    // Non-blocking sync to Sales
  });

  if (!needsPriceApproval) {
    const slaDate = new Date();
    slaDate.setDate(slaDate.getDate() + 3);
    const slaDueDate = slaDate.toISOString().slice(0, 10);

    await createDepartmentRecord('after-sales', {
      division: 'Refilling, Repairs & Maintenance',
      title: `${customerName} — Refilling & Recharging (${referenceNo})`,
      category: 'Refilling & Recharging',
      referenceNo: `RPL-${refSuffix}`,
      amount: Number(total || 0),
      status: 'Open',
      recordDate: today,
      notes:
        String(notes || '').trim() ||
        `Direct refilling request for ${qty}× ${itemName}`,
      metadata: {
        customerName,
        orderRef: referenceNo,
        invoiceRef,
        paymentMethod,
        priority: 'High',
        slaDueDate,
        assignedTech: 'Unassigned (Refilling Queue)',
      },
    });

    await createDepartmentRecord('accounting', {
      division: 'Accounts Receivable (AR)',
      title: `${customerName} — Refilling (${qty}× ${itemName})`,
      category: 'Refilling & Services',
      referenceNo: invoiceRef,
      amount: Number(total || 0),
      status: 'Pending Review',
      recordDate: today,
      notes: `Auto-generated from Quick Refill ${referenceNo} (${paymentMethod}, ${fulfillment}).`,
      metadata: {
        counterpartyName: customerName,
        dueDate,
        paidAmount: 0,
        orderRef: referenceNo,
        paymentMethod,
        fulfillment,
        customerKey: entry.customerKey,
      },
    }).catch(() => {
      // Non-blocking sync to Accounting AR
    });

    if (isB2BTerms) {
      const refillAmount = Number(total || 0);
      const termsLabel = isTwoGives ? '50/50 2-Gives' : 'Net 30';
      await createDepartmentRecord('credit-collection', {
        division: 'Preventive & Pre-Due Follow-Up',
        title: `${customerName} — ${referenceNo} (${termsLabel})`,
        category: 'Current (Pre-Due)',
        referenceNo: invoiceRef,
        amount: refillAmount,
        status: 'Pending',
        recordDate: today,
        notes: isTwoGives
          ? `50/50 2-Gives refill order ${referenceNo} (50% upon order, 50% upon delivery). Due on ${dueDate}.`
          : `B2B Company Terms refill order ${referenceNo}. Due on ${dueDate}.`,
        metadata: {
          clientName: customerName,
          creditLimit: refillAmount,
          utilizedAmount: refillAmount,
          creditTerm: isTwoGives ? '50% DP, 50% Upon Delivery' : '30 Days',
          dueDate,
          lastFollowUp: today,
          sourceArRef: invoiceRef,
          orderRef: referenceNo,
          customerKey: entry.customerKey,
        },
      }).catch(() => {
        // Non-blocking sync to Credit & Collection
      });
    }
  }

  return entry;
}

export async function submitOrderPaymentReference({
  order,
  paymentRef,
  amountPaid,
  paymentDate,
  note = '',
}) {
  const today = new Date().toISOString().slice(0, 10);
  const cleanRef = String(paymentRef || '').trim();
  const numericAmount = Number(amountPaid || order.total || 0);
  const cleanDate = paymentDate || today;
  const cleanNote = String(note || '').trim();
  const paymentMethod = order.checkout?.paymentMethod || 'Bank Transfer';
  const invoiceRef =
    order.invoiceRef || `INV-${String(order.referenceNo || '').replace(/^[A-Z]+-/, '')}`;

  const submission = {
    referenceNo: cleanRef,
    amountPaid: numericAmount,
    paymentDate: cleanDate,
    note: cleanNote,
    paymentMethod,
    submittedAt: today,
  };

  const all = readOrders();
  const next = all.map((item) =>
    item.id === order.id
      ? {
          ...item,
          invoiceRef,
          paymentStatus: 'Pending Verification',
          paymentSubmission: submission,
        }
      : item
  );
  writeOrders(next);

  recordActivityLog({
    department: 'customer',
    entityType: 'payment',
    entityRef: invoiceRef,
    orderRef: order.referenceNo,
    action: 'PAYMENT_SUBMITTED',
    summary: `Submitted payment ref ${cleanRef} (${paymentMethod}, ₱${numericAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })})`,
    oldValue: order.paymentStatus || 'Unpaid',
    newValue: 'Pending Verification',
    actorName: order.customerName || 'LGChem Customer',
    actorRole: 'customer',
  });

  const noteLine = `Customer submitted payment ref ${cleanRef} (${paymentMethod}, ₱${numericAmount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} on ${cleanDate})${cleanNote ? ` — ${cleanNote}` : ''}.`;

  try {
    const arRecords = await listDepartmentRecords(
      'accounting',
      'Accounts Receivable (AR)'
    );
    const matched = (arRecords || []).find(
      (rec) =>
        (invoiceRef && rec.referenceNo === invoiceRef) ||
        rec.metadata?.orderRef === order.referenceNo
    );

    if (matched) {
      await updateDepartmentRecord('accounting', matched.id, {
        status: 'Pending Review',
        notes: `${matched.notes || ''} | ${noteLine}`.trim(),
        metadata: {
          ...(matched.metadata || {}),
          paymentMethod,
          paymentRef: cleanRef,
          submittedAmount: numericAmount,
          paymentDate: cleanDate,
          paymentNote: cleanNote,
          paymentVerificationStatus: 'Pending Verification',
        },
      });
    } else {
      await createDepartmentRecord('accounting', {
        division: 'Accounts Receivable (AR)',
        title: `${order.customerName || 'LGChem Customer'} — ${order.referenceNo}`,
        category: inferAccountingCategory(order.items || []),
        referenceNo: invoiceRef,
        amount: Number(order.total || numericAmount),
        status: 'Pending Review',
        recordDate: cleanDate,
        notes: noteLine,
        metadata: {
          counterpartyName: order.customerName || 'LGChem Customer',
          dueDate: cleanDate,
          paidAmount: 0,
          orderRef: order.referenceNo,
          paymentMethod,
          paymentRef: cleanRef,
          submittedAmount: numericAmount,
          paymentDate: cleanDate,
          paymentNote: cleanNote,
          paymentVerificationStatus: 'Pending Verification',
          customerKey: order.customerKey || 'customer',
        },
      });
    }
  } catch {
    // Non-blocking sync to Accounting AR
  }

  return next.find((item) => item.id === order.id) || null;
}

export async function cancelCustomerOrder({ order, reason }) {
  const today = new Date().toISOString().slice(0, 10);
  const cleanReason = String(reason || '').trim() || 'Cancelled by customer';
  const isRefill = String(order?.referenceNo || '').startsWith('RFL-');

  const all = readOrders();
  const next = all.map((item) =>
    item.id === order.id
      ? {
          ...item,
          status: 'Cancelled',
          cancellation: {
            reason: cleanReason,
            cancelledAt: today,
          },
        }
      : item
  );
  writeOrders(next);

  const slaDate = new Date();
  slaDate.setDate(slaDate.getDate() + 1);
  const slaDueDate = slaDate.toISOString().slice(0, 10);

  await createDepartmentRecord('after-sales', {
    division: isRefill
      ? 'Refilling, Repairs & Maintenance'
      : 'Help Desk & Inquiries',
    title: `${order.customerName || 'Storefront Customer'} — Cancelled ${isRefill ? 'Refill' : 'Order'} (${order.referenceNo})`,
    category: isRefill ? 'Refill Cancellation' : 'Order Cancellation',
    referenceNo: `CXL-${order.referenceNo}`,
    amount: Number(order.total || 0),
    status: 'Resolved',
    recordDate: today,
    notes: `Customer cancelled ${order.referenceNo}. Reason: ${cleanReason}`,
    metadata: {
      customerName: order.customerName || 'Storefront Customer',
      orderRef: order.referenceNo,
      priority: 'Medium',
      slaDueDate,
      assignedTech: isRefill
        ? 'Refilling Queue (Cancelled)'
        : 'Support Desk (Cancelled)',
    },
  }).catch(() => {
    // Non-blocking cancellation log
  });

  // Reflect cancellation in linked Sales record (Cancelled / Closed Lost)
  try {
    const salesRecords = await listDepartmentRecords('sales');
    const matchedSales = (salesRecords || []).filter(
      (r) =>
        r.referenceNo === order.referenceNo ||
        (order.id && r.metadata?.orderId === order.id)
    );
    await Promise.all(
      matchedSales.map((record) =>
        updateDepartmentRecord('sales', record.id, {
          status: 'Cancelled',
          notes: `${record.notes || ''} | Cancelled by customer (${today}): ${cleanReason}`.trim(),
          metadata: {
            ...(record.metadata || {}),
            dealStage: 'Closed Lost',
            winProbability: 0,
            cancelledAt: today,
            cancelReason: cleanReason,
          },
        })
      )
    );
  } catch {
    // Non-blocking Sales sync
  }

  return next.find((item) => item.id === order.id) || null;
}

/**
 * Enrich customer orders with live return-sync state from:
 * 1. Accounting AR (`Paid` / `Reconciled` -> billing pill shows `Paid`)
 * 2. Sales (`Cancelled` -> reflects `Cancelled` cleanly on linked orders)
 * 3. After-Sales (surfaces live ticket progress on linked orders/refills)
 */
export async function hydrateCustomerOrdersSync(orders = []) {
  if (!Array.isArray(orders) || orders.length === 0) return [];

  const [arRecords, salesRecords, afterSalesRecords] = await Promise.all([
    listDepartmentRecords('accounting', 'Accounts Receivable (AR)').catch(
      () => []
    ),
    listDepartmentRecords('sales').catch(() => []),
    listDepartmentRecords('after-sales').catch(() => []),
  ]);

  const arList = Array.isArray(arRecords) ? arRecords : [];
  const salesList = Array.isArray(salesRecords) ? salesRecords : [];
  const ticketList = Array.isArray(afterSalesRecords) ? afterSalesRecords : [];

  return orders.map((order) => {
    if (!order) return order;
    const refNo = String(order.referenceNo || '').trim();
    const expectedInvRef =
      order.invoiceRef || (refNo ? `INV-${refNo}` : '');

    // 1. Accounting AR return-sync (Paid / Reconciled)
    const matchedAr = arList.find(
      (r) =>
        (expectedInvRef && r.referenceNo === expectedInvRef) ||
        (order.invoiceRef && r.referenceNo === order.invoiceRef) ||
        (refNo &&
          (r.metadata?.orderRef === refNo ||
            r.metadata?.sourceSalesRef === refNo)) ||
        (order.sourceSalesId &&
          r.metadata?.sourceSalesId === order.sourceSalesId)
    );

    let nextPaymentStatus = order.paymentStatus;
    let nextInvoiceRef = order.invoiceRef;
    if (matchedAr) {
      if (!nextInvoiceRef && matchedAr.referenceNo) {
        nextInvoiceRef = matchedAr.referenceNo;
      }
      if (['Paid', 'Reconciled'].includes(matchedAr.status)) {
        nextPaymentStatus = 'Paid';
      }
    }

    // 2. Sales cancellation return-sync
    const matchedSales = salesList.find(
      (r) =>
        (refNo && r.referenceNo === refNo) ||
        (order.id && r.metadata?.orderId === order.id) ||
        (order.sourceSalesId && r.id === order.sourceSalesId)
    );

    let nextStatus = order.status;
    let nextCancellation = order.cancellation;
    if (
      matchedSales &&
      matchedSales.status === 'Cancelled' &&
      !['Cancelled', 'Delivered', 'Completed'].includes(order.status)
    ) {
      nextStatus = 'Cancelled';
      nextCancellation = order.cancellation || {
        reason:
          matchedSales.metadata?.cancelReason || 'Cancelled from Sales portal',
        cancelledAt: matchedSales.metadata?.cancelledAt || '',
      };
    }

    // 3. After-Sales live ticket progress return-sync
    const matchedTickets = ticketList.filter((t) => {
      const tRef = String(t.referenceNo || '').trim();
      if (refNo && t.metadata?.orderRef === refNo) return true;
      if (refNo && (tRef === `AS-${refNo}` || tRef === `HD-${refNo}`)) {
        return true;
      }
      if (
        order.serviceRequest?.ticketId &&
        tRef === order.serviceRequest.ticketId
      ) {
        return true;
      }
      if (
        order.sourceSalesId &&
        t.metadata?.sourceSalesId === order.sourceSalesId
      ) {
        return true;
      }
      return false;
    });

    const primaryTicket =
      matchedTickets.find(
        (t) => !String(t.referenceNo || '').startsWith('CXL-')
      ) || null;

    const liveTicket = primaryTicket
      ? {
          id: primaryTicket.id,
          referenceNo: primaryTicket.referenceNo || `AS-${refNo}`,
          division: primaryTicket.division || '',
          category: primaryTicket.category || '',
          status: primaryTicket.status || 'Open',
          assignedTech:
            primaryTicket.metadata?.assignedTech ||
            primaryTicket.metadata?.assignedTo ||
            '',
          slaDueDate: primaryTicket.metadata?.slaDueDate || '',
          updatedAt: primaryTicket.updatedAt || null,
        }
      : null;

    return {
      ...order,
      ...(nextInvoiceRef ? { invoiceRef: nextInvoiceRef } : {}),
      ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
      status: nextStatus,
      ...(nextCancellation ? { cancellation: nextCancellation } : {}),
      ...(liveTicket ? { liveTicket } : {}),
    };
  });
}

/**
 * Approve a customer order held in `Pending Price Approval` from Sales.
 * Unlocks the order in Customer Portal and fires the standard AR / After-Sales / Credit fan-out.
 */
export async function approvePendingPriceOrder(salesRecord) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const meta = salesRecord?.metadata || {};
  const refNo = salesRecord?.referenceNo || '';
  const isRefill = Boolean(meta.isRefill) || refNo.startsWith('RFL-');
  const nextOrderStatus = isRefill ? 'Service Requested' : 'Order Placed';

  const allOrders = readOrders();
  let matchedOrder = null;
  const nextOrders = allOrders.map((order) => {
    const matches =
      (meta.orderId && order.id === meta.orderId) ||
      (refNo && order.referenceNo === refNo);
    if (!matches) return order;
    matchedOrder = { ...order, status: nextOrderStatus };
    return matchedOrder;
  });
  if (matchedOrder) {
    writeOrders(nextOrders);
  }

  const customerName =
    matchedOrder?.customerName || meta.accountName || 'Storefront Customer';
  const invoiceRef =
    matchedOrder?.invoiceRef ||
    meta.invoiceRef ||
    `INV-${now.getFullYear()}-${String(Date.now()).slice(-6)}`;
  const paymentMethod =
    matchedOrder?.checkout?.paymentMethod ||
    meta.paymentMethod ||
    meta.paymentTerms ||
    'COD';
  const fulfillment =
    matchedOrder?.checkout?.fulfillment || meta.fulfillment || 'Delivery';
  const isTwoGives = /50\/50|2-gives|50% dp/i.test(paymentMethod);
  const isB2BTerms = /company terms|net 30/i.test(paymentMethod) || isTwoGives;
  const dueDate = isB2BTerms ? addDaysIso(now, 30) : today;
  const amount = Number(salesRecord?.amount ?? matchedOrder?.total ?? 0);
  const items = matchedOrder?.items || [];
  const itemsSummary =
    items.map((i) => `${i.qty}× ${i.name}`).join(', ') || salesRecord?.title || refNo;

  await createDepartmentRecord('accounting', {
    division: 'Accounts Receivable (AR)',
    title: `${customerName} — ${itemsSummary.slice(0, 80) || refNo}`,
    category: isRefill
      ? 'Refilling & Services'
      : inferAccountingCategory(items),
    referenceNo: invoiceRef,
    amount,
    status: 'Pending Review',
    recordDate: today,
    notes: `Auto-generated after Sales price approval for ${refNo} (${paymentMethod}, ${fulfillment}).`,
    metadata: {
      counterpartyName: customerName,
      dueDate,
      paidAmount: 0,
      orderRef: refNo,
      paymentMethod,
      fulfillment,
      customerKey: matchedOrder?.customerKey || meta.customerKey || '',
    },
  }).catch(() => {});

  if (isRefill || hasServiceItem(items)) {
    const slaDue = addDaysIso(now, 3);
    const suffix = refNo.split('-').pop() || String(Date.now()).slice(-6);
    await createDepartmentRecord('after-sales', {
      division: 'Refilling, Repairs & Maintenance',
      title: `${customerName} — ${isRefill ? `Refilling & Recharging (${refNo})` : itemsSummary.slice(0, 80) || refNo}`,
      category: 'Refilling & Recharging',
      referenceNo: isRefill ? `RPL-${suffix}` : `SRV-${now.getFullYear()}-${suffix}`,
      amount,
      status: 'Open',
      recordDate: today,
      notes:
        meta.refillNotes ||
        `Auto-created after Sales price approval for ${refNo} (${fulfillment}).`,
      metadata: {
        customerName,
        orderRef: refNo,
        invoiceRef,
        paymentMethod,
        priority: isRefill ? 'High' : 'Medium',
        slaDueDate: slaDue,
        assignedTech: isRefill
          ? 'Unassigned (Refilling Queue)'
          : 'Service Dispatch',
      },
    }).catch(() => {});
  }

  if (isB2BTerms) {
    const termsLabel = isTwoGives ? '50/50 2-Gives' : 'Net 30';
    await createDepartmentRecord('credit-collection', {
      division: 'Preventive & Pre-Due Follow-Up',
      title: `${customerName} — ${refNo} (${termsLabel})`,
      category: 'Current (Pre-Due)',
      referenceNo: invoiceRef,
      amount,
      status: 'Pending',
      recordDate: today,
      notes: `Price-approved ${termsLabel} order ${refNo}. Due on ${dueDate}.`,
      metadata: {
        clientName: customerName,
        creditLimit: amount,
        utilizedAmount: amount,
        creditTerm: isTwoGives ? '50% DP, 50% Upon Delivery' : '30 Days',
        dueDate,
        lastFollowUp: today,
        sourceArRef: invoiceRef,
        orderRef: refNo,
        customerKey: matchedOrder?.customerKey || meta.customerKey || '',
      },
    }).catch(() => {});
  }

  recordActivityLog({
    department: 'sales',
    entityType: 'order',
    entityRef: refNo,
    orderRef: refNo,
    action: 'PRICE_APPROVED',
    summary: `Sales approved requested price for ${refNo} (₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}) and released to AR / fulfillment`,
    oldValue: 'Pending Price Approval',
    newValue: 'Approved',
  });

  return { invoiceRef, nextOrderStatus };
}

/**
 * Reject a customer order held in `Pending Price Approval` from Sales.
 */
export function rejectPendingPriceOrder(salesRecord, reason) {
  const today = new Date().toISOString().slice(0, 10);
  const meta = salesRecord?.metadata || {};
  const refNo = salesRecord?.referenceNo || '';
  const cleanReason =
    String(reason || '').trim() || 'Requested price override rejected by Sales';

  const allOrders = readOrders();
  let changed = false;
  const nextOrders = allOrders.map((order) => {
    const matches =
      (meta.orderId && order.id === meta.orderId) ||
      (refNo && order.referenceNo === refNo);
    if (!matches) return order;
    changed = true;
    return {
      ...order,
      status: 'Cancelled',
      paymentStatus: 'Void',
      cancellation: {
        reason: cleanReason,
        cancelledAt: today,
      },
    };
  });
  if (changed) {
    writeOrders(nextOrders);
  }

  recordActivityLog({
    department: 'sales',
    entityType: 'order',
    entityRef: refNo,
    orderRef: refNo,
    action: 'PRICE_REJECTED',
    summary: `Sales rejected requested price for ${refNo}: ${cleanReason}`,
    oldValue: 'Pending Price Approval',
    newValue: 'Cancelled',
  });
}
