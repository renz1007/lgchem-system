import { STORAGE_KEYS } from '@/utils/storage-keys';
import { createDepartmentRecord } from '@/services/department-records-service';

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

const SEED_ORDERS = [
  {
    id: 'ord-seed-1',
    referenceNo: 'ORD-2026-1042',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [
      { name: '10lbs ABC Dry Chemical Fire Extinguisher', qty: 2, price: 2450 },
      { name: 'Safety Helmet & Reflective Vest Set', qty: 4, price: 650 },
    ],
    total: 7500,
    status: 'Delivered',
    orderDate: new Date(Date.now() - 86400000 * 14).toISOString().slice(0, 10),
    warrantyUntil: addYearsIso(new Date(Date.now() - 86400000 * 14), 2),
    warrantyLabel: '2y (Brand New)',
    serviceRequest: null,
  },
  {
    id: 'ord-seed-2',
    referenceNo: 'ORD-2026-1089',
    customerKey: 'customer',
    customerName: 'LGChem Demo Customer',
    items: [{ name: '5lbs HFC-236fa Clean Agent Fire Extinguisher', qty: 1, price: 4800 }],
    total: 4800,
    status: 'Processing',
    orderDate: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
    warrantyUntil: addYearsIso(new Date(Date.now() - 86400000 * 2), 5),
    warrantyLabel: '5y (Brand New)',
    serviceRequest: null,
  },
];

function readOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    if (!raw) {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ORDERS,
        JSON.stringify(SEED_ORDERS)
      );
      return [...SEED_ORDERS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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

export function createCustomerOrder({ customer, items, total }) {
  const now = new Date();
  const orderDate = now.toISOString().slice(0, 10);
  const { warrantyUntil, warrantyLabel } = computeOrderWarrantySummary(
    items,
    now,
    'brand-new'
  );
  const refSuffix = String(Date.now()).slice(-6);

  const entry = {
    id: `ord-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    referenceNo: `ORD-${now.getFullYear()}-${refSuffix}`,
    customerKey: resolveCustomerKey(customer),
    customerName: customer?.name || customer?.username || 'Storefront Customer',
    items: items.map((item) => ({
      name: item.name,
      qty: Number(item.qty || 1),
      price: Number(item.price || 0),
    })),
    total: Number(total || 0),
    status: 'Order Placed',
    orderDate,
    warrantyUntil,
    warrantyLabel,
    serviceRequest: null,
  };

  const all = readOrders();
  writeOrders([entry, ...all]);
  return entry;
}

export async function requestOrderService({ order, serviceType, notes }) {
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
    'Installation & Setup': 'Installation & Upgrades',
    'Onboarding & Training': 'Onboarding & Training',
    'Refilling & Recharging': 'Repairs & Maintenance',
    'Warranty Claim': 'Warranties & Replacements',
    'Return / Exchange': 'Returns & Exchanges',
  };

  await createDepartmentRecord('after-sales', {
    division: divisionMap[serviceType] || 'Help Desk & Omnichannel Support',
    title: `${order.customerName} — ${serviceType} (${order.referenceNo})`,
    category: serviceType,
    referenceNo: `AS-${order.referenceNo}`,
    amount: Number(order.total || 0),
    status: 'Open',
    recordDate: today,
    notes:
      requestInfo.notes ||
      `Customer service request linked to storefront order ${order.referenceNo}`,
  });

  return next.find((item) => item.id === order.id) || null;
}
