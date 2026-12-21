import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, getApiBaseUrl, isApiConfigured } from './api-client';

function readLocalProducts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_PRODUCTS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((p) => p && typeof p === 'object')
      : [];
  } catch {
    return [];
  }
}

function writeLocalProducts(products) {
  localStorage.setItem(STORAGE_KEYS.ADMIN_PRODUCTS, JSON.stringify(products));
}

function createProductId() {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `prod-${window.crypto.randomUUID()}`;
  }
  return `prod-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Compute selling price and profit per item from cost and margin percentage.
 */
export function computeProductPricing(costInput, marginInput) {
  const cost = Math.max(0, Number(costInput || 0));
  const margin = Math.max(0, Number(marginInput || 0));
  const profit = Number(((cost * margin) / 100).toFixed(2));
  const price = Number((cost + profit).toFixed(2));
  return { cost, margin, profit, price };
}

export async function listProducts() {
  if (isApiConfigured()) {
    return apiRequest('/api/products');
  }
  return readLocalProducts().sort(
    (a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0)
  );
}

export function getProductImageUrl(id) {
  return `${getApiBaseUrl()}/api/products/${encodeURIComponent(id)}/image`;
}

function buildProductFormData(payload) {
  const formData = new FormData();
  const fieldMap = {
    name: 'product_name',
    sku: 'sku',
    category: 'category',
    unit: 'unit',
    cost: 'cost_price',
    margin: 'profit_margin',
    price: 'selling_price',
    profit: 'profit_per_item',
    stock: 'stock_quantity',
    status: 'product_status',
    description: 'description',
  };

  Object.entries(fieldMap).forEach(([srcKey, apiKey]) => {
    if (payload[srcKey] !== undefined && payload[srcKey] !== null) {
      formData.append(apiKey, String(payload[srcKey]));
    }
  });

  if (payload.imageFile instanceof Blob) {
    formData.append(
      'product_image',
      payload.imageFile,
      payload.imageFile.name || 'product.png'
    );
  }
  return formData;
}

export async function createProduct(payload) {
  if (isApiConfigured()) {
    const body =
      payload?.imageFile instanceof Blob
        ? buildProductFormData(payload)
        : JSON.stringify(payload);
    return apiRequest('/api/products', {
      method: 'POST',
      body,
    });
  }

  const pricing = computeProductPricing(payload.cost, payload.margin);
  const now = Date.now();
  const entry = {
    id: createProductId(),
    name: String(payload.name || '').trim(),
    sku: String(payload.sku || '').trim().toUpperCase(),
    category: String(payload.category || '').trim(),
    unit: String(payload.unit || 'pc').trim(),
    cost: pricing.cost,
    margin: pricing.margin,
    price: pricing.price,
    profit: pricing.profit,
    stock: Math.max(0, Math.floor(Number(payload.stock || 0))),
    status: payload.status === 'inactive' ? 'inactive' : 'active',
    description: String(payload.description || '').trim(),
    image: payload.image || '',
    createdAt: now,
    updatedAt: now,
  };

  const all = readLocalProducts();
  writeLocalProducts([entry, ...all]);
  return entry;
}

export async function updateProduct(id, updates) {
  if (isApiConfigured()) {
    if (updates?.imageFile instanceof Blob) {
      const formData = buildProductFormData(updates);
      formData.append('_method', 'PATCH');
      return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
        method: 'POST',
        body: formData,
      });
    }
    return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  const all = readLocalProducts();
  let updated = null;
  const next = all.map((item) => {
    if (item.id !== id) return item;
    const cost = updates.cost !== undefined ? updates.cost : item.cost;
    const margin = updates.margin !== undefined ? updates.margin : item.margin;
    const pricing = computeProductPricing(cost, margin);
    updated = {
      ...item,
      ...updates,
      sku:
        updates.sku !== undefined
          ? String(updates.sku).trim().toUpperCase()
          : item.sku,
      cost: pricing.cost,
      margin: pricing.margin,
      price: pricing.price,
      profit: pricing.profit,
      stock:
        updates.stock !== undefined
          ? Math.max(0, Math.floor(Number(updates.stock || 0)))
          : item.stock,
      updatedAt: Date.now(),
    };
    return updated;
  });

  writeLocalProducts(next);
  return updated;
}

export async function deleteProduct(id) {
  if (isApiConfigured()) {
    return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }
  const all = readLocalProducts();
  writeLocalProducts(all.filter((item) => item.id !== id));
  return { deleted: true, id };
}

export function exportProductsCsv(products) {
  const headers = [
    'ID',
    'SKU',
    'Product Name',
    'Category',
    'Unit',
    'Cost Price',
    'Margin (%)',
    'Selling Price',
    'Profit/Item',
    'Stock',
    'Status',
    'Description',
  ];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = products.map((p) =>
    [
      p.id,
      p.sku,
      p.name,
      p.category,
      p.unit,
      Number(p.cost || 0).toFixed(2),
      Number(p.margin || 0).toFixed(2),
      Number(p.price || 0).toFixed(2),
      Number(p.profit || 0).toFixed(2),
      p.stock,
      p.status,
      p.description,
    ]
      .map(esc)
      .join(',')
  );
  const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lgchem-products-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
