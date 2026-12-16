/* ==========================================================================
   LGChem Fire Safety Storefront — Live Catalog Adapter
   Bridges Admin/API products (products-service.js) with the static
   STORE_PRODUCTS fallback so Sprint 3 API switchover is seamless while
   preserving existing cart and wishlist indices.
   ========================================================================== */

import { isApiConfigured } from '@/services/api-client';
import { getProductImageUrl, listProducts } from '@/services/products-service';
import { STORE_PRODUCTS } from './store-products';

export function formatStorePrice(value) {
  const num = Number(value || 0);
  const hasCents = Math.abs(num - Math.round(num)) > 0.001;
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function normalizeStoreCategory(rawCategory) {
  const clean = String(rawCategory || '').trim();
  if (!clean) return 'Extinguishers';
  if (/extinguisher/i.test(clean)) return 'Extinguishers';
  if (/suppression|sprinkler|hose|pump/i.test(clean)) return 'Suppression';
  if (/safety|ppe|helmet|glove|boot|harness|respirator|blanket|scba/i.test(clean)) {
    return 'Safety & PPE';
  }
  if (/service|refill|recharg|mainten/i.test(clean)) return 'Services';
  return clean;
}

export function normalizeAdminProductToStoreItem(product) {
  const stock = Math.max(0, Math.floor(Number(product.stock || 0)));
  const image =
    product.image ||
    (isApiConfigured() && product.id ? getProductImageUrl(product.id) : '');

  return {
    id: product.id,
    sku: product.sku || '',
    name: String(product.name || '').trim(),
    cat: normalizeStoreCategory(product.category),
    price: formatStorePrice(product.price),
    old: '',
    image,
    tag: stock > 0 && stock <= 5 ? 'LOW STOCK' : 'NEW',
    rating: '4.9',
    sold: stock > 0 ? `${stock} in stock` : 'Available',
    desc: String(product.description || '').trim(),
    stock,
    unit: product.unit || 'pc',
    source: 'catalog',
  };
}

export function mergeStoreCatalog(
  adminProducts = [],
  fallbackProducts = STORE_PRODUCTS
) {
  const activeAdmin = (Array.isArray(adminProducts) ? adminProducts : []).filter(
    (p) =>
      p &&
      typeof p === 'object' &&
      p.status !== 'inactive' &&
      String(p.name || '').trim() !== '' &&
      Number(p.price || 0) > 0
  );

  if (activeAdmin.length === 0) {
    return fallbackProducts;
  }

  const merged = fallbackProducts.map((item) => ({ ...item }));
  const indexByName = new Map(
    merged.map((item, idx) => [String(item.name || '').trim().toLowerCase(), idx])
  );

  for (const adminItem of activeAdmin) {
    const normalized = normalizeAdminProductToStoreItem(adminItem);
    const key = normalized.name.toLowerCase();
    const existingIdx = indexByName.get(key);

    if (existingIdx !== undefined) {
      const existing = merged[existingIdx];
      merged[existingIdx] = {
        ...existing,
        id: normalized.id,
        sku: normalized.sku || existing.sku,
        price: normalized.price,
        image: normalized.image || existing.image,
        desc: normalized.desc || existing.desc,
        stock: normalized.stock,
        unit: normalized.unit,
        source: 'catalog',
      };
    } else {
      indexByName.set(key, merged.length);
      merged.push(normalized);
    }
  }

  return merged;
}

export async function loadStoreCatalog() {
  try {
    const adminProducts = await listProducts();
    return mergeStoreCatalog(adminProducts, STORE_PRODUCTS);
  } catch {
    return STORE_PRODUCTS;
  }
}
