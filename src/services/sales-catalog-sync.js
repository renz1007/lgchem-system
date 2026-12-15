import { SALES_DIVISIONS_CONFIG } from '@/config/sales-divisions-config';
import { createDepartmentRecord } from '@/services/department-records-service';
import { listProducts } from '@/services/products-service';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 16)
    .toUpperCase();
}

/**
 * Optional manual helper: pulls up to 6 active products from the Admin Products
 * catalog and creates non-duplicate sample placeholder quotes for demo/testing.
 * Note: Admin Products are already loaded directly in the Quotation line-item picker.
 */
export async function syncSalesProductsCatalog(
  divisionTitle,
  existingRecords = []
) {
  const config =
    SALES_DIVISIONS_CONFIG[divisionTitle] ||
    SALES_DIVISIONS_CONFIG['Account Management & Customer Success'];

  const existingRefs = new Set(
    existingRecords.map((r) => String(r.referenceNo || '').trim().toUpperCase())
  );

  const products = await listProducts();
  const activeProducts = products.filter(
    (p) => p && p.status !== 'inactive' && Number(p.price || 0) > 0
  );

  if (activeProducts.length === 0) {
    return {
      createdRecords: [],
      tone: 'warning',
      message:
        'No active priced products found in the Admin Products catalog yet.',
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const closeDate = new Date(Date.now() + 14 * 86400000)
    .toISOString()
    .slice(0, 10);

  const createdRecords = [];

  for (const product of activeProducts.slice(0, 6)) {
    const skuPart = product.sku || slugify(product.name);
    const referenceNo = `CAT-${config.referencePrefix}-${skuPart}`;
    if (existingRefs.has(referenceNo.toUpperCase())) continue;

    const qty = Math.max(1, Math.min(10, Number(product.stock || 5)));
    const dealAmount = Number((Number(product.price || 0) * qty).toFixed(2));

    const created = await createDepartmentRecord('sales', {
      division: divisionTitle,
      title: `${product.name} (${qty} ${product.unit || 'pc'} Quote)`,
      category: 'Quotation',
      referenceNo,
      amount: dealAmount,
      status: 'Quoted',
      recordDate: today,
      notes: `Sample Catalog Quote • SKU: ${product.sku || 'N/A'} • Unit Price: ₱${Number(product.price || 0).toLocaleString('en-PH')}`,
      metadata: {
        accountName: 'Catalog Prospect / Walk-In (Sample)',
        dealStage: 'Proposal / Quote',
        expectedCloseDate: closeDate,
        winProbability: 60,
        channel: config.defaultChannel,
        isSampleCatalogQuote: true,
      },
    });
    existingRefs.add(referenceNo.toUpperCase());
    createdRecords.push(created);
  }

  if (createdRecords.length === 0) {
    return {
      createdRecords: [],
      tone: 'info',
      message:
        'All sample catalog quotes are already imported into this division.',
    };
  }

  return {
    createdRecords,
    tone: 'success',
    message: `Imported ${createdRecords.length} sample catalog quote${createdRecords.length === 1 ? '' : 's'} from Admin Products.`,
  };
}
