import { SPECIALIZED_ACCOUNTING_CONFIG } from '@/config/specialized-accounting-config';
import {
  createDepartmentRecord,
  listDepartmentRecords,
} from '@/services/department-records-service';
import { listProducts } from '@/services/products-service';

function getNextMonthTwentieth(monthPrefix) {
  const [yearStr, monthStr] = monthPrefix.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-20`;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18);
}

/**
 * Pulls live records from LGChem portal modules (Products, Operational Accounting,
 * and cross-division flags) and creates non-duplicate entries for the active
 * Specialized Accounting division.
 */
export async function syncSpecializedDivisionRecords(
  divisionTitle,
  existingRecords = []
) {
  const existingRefs = new Set(
    existingRecords.map((r) => String(r.referenceNo || '').trim().toUpperCase())
  );
  const today = new Date().toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);

  const allAccounting = await listDepartmentRecords('accounting');
  const operationalRecords = allAccounting.filter(
    (rec) => !SPECIALIZED_ACCOUNTING_CONFIG[rec.division]
  );

  const candidates = [];

  if (divisionTitle === 'Cost Accounting') {
    const products = await listProducts();
    products
      .filter((p) => p.status !== 'inactive' && Number(p.cost || 0) > 0)
      .slice(0, 8)
      .forEach((p) => {
        const units = Math.max(1, Number(p.stock || 1));
        const totalCost = Number((Number(p.cost) * units).toFixed(2));
        const ref = `SYNC-COST-${p.sku || slugify(p.name).toUpperCase()}`;
        candidates.push({
          title: `${p.name} (Inventory Valuation)`,
          category: 'Raw Materials',
          referenceNo: ref,
          amount: totalCost,
          status: 'Estimated',
          recordDate: today,
          notes: `Synced from Products catalog (${p.sku || 'No SKU'})`,
          metadata: {
            costCenter: p.category || 'Main Warehouse',
            standardCost: totalCost,
            unitsProduced: units,
          },
        });
      });

    operationalRecords
      .filter(
        (rec) =>
          rec.division === 'Accounts Payable (AP)' &&
          rec.status !== 'Void' &&
          Number(rec.amount || 0) > 0
      )
      .forEach((rec) => {
        const ref = `SYNC-COST-AP-${rec.referenceNo || rec.id.slice(-6)}`;
        candidates.push({
          title: `${rec.title} (AP Supply Cost)`,
          category: 'Raw Materials',
          referenceNo: ref,
          amount: Number(rec.amount || 0),
          status: 'Finalized',
          recordDate: rec.recordDate || today,
          notes: `Synced from Accounts Payable (${rec.referenceNo || rec.id})`,
          metadata: {
            costCenter: rec.category || 'Procurement',
            standardCost: Number(rec.amount || 0),
            unitsProduced: 1,
          },
        });
      });
  } else if (divisionTitle === 'Financial Accounting') {
    const monthlyPosted = operationalRecords.filter(
      (rec) =>
        rec.status !== 'Void' &&
        String(rec.recordDate || '').startsWith(monthPrefix)
    );
    const monthlyTotal = monthlyPosted.reduce(
      (sum, rec) => sum + Number(rec.amount || 0),
      0
    );

    if (monthlyTotal > 0) {
      candidates.push(
        {
          title: `Monthly Operational Sales Clearing — ${monthPrefix} (DR)`,
          category: 'Period-End Closing',
          referenceNo: `SYNC-FIN-DR-${monthPrefix}`,
          amount: Number(monthlyTotal.toFixed(2)),
          status: 'For Review',
          recordDate: today,
          notes: `Auto-aggregated from ${monthlyPosted.length} operational accounting record(s)`,
          metadata: {
            accountCode: '1120 — AR / Cash Clearing',
            entrySide: 'Debit',
            fiscalPeriod: monthPrefix,
          },
        },
        {
          title: `Monthly Operational Revenue Summary — ${monthPrefix} (CR)`,
          category: 'Period-End Closing',
          referenceNo: `SYNC-FIN-CR-${monthPrefix}`,
          amount: Number(monthlyTotal.toFixed(2)),
          status: 'For Review',
          recordDate: today,
          notes: `Offsetting revenue summary for ${monthPrefix} period close`,
          metadata: {
            accountCode: '4100 — Sales & Service Revenue',
            entrySide: 'Credit',
            fiscalPeriod: monthPrefix,
          },
        }
      );
    }
  } else if (divisionTitle === 'Internal Audit & Controls') {
    allAccounting.forEach((rec) => {
      if (rec.division === 'Internal Audit & Controls') return;
      const isVoid = rec.status === 'Void';
      const isFlagged =
        rec.status === 'Variance Flagged' || rec.status === 'Over Budget';
      if (!isVoid && !isFlagged) return;

      const ref = `SYNC-AUD-${rec.referenceNo || rec.id.slice(-6)}`;
      candidates.push({
        title: `Review ${rec.status}: ${rec.title}`,
        category:
          rec.division === 'Cost Accounting'
            ? 'Inventory Controls'
            : 'AR / AP Matching',
        referenceNo: ref,
        amount: Number(rec.amount || 0),
        status: 'Open',
        recordDate: today,
        notes: `Auto-flagged from ${rec.division || 'Accounting'} (${rec.referenceNo || rec.id})`,
        metadata: {
          auditArea: rec.division || 'Accounting Department',
          severity: isVoid ? 'High' : 'Medium',
          targetCloseDate: getNextMonthTwentieth(monthPrefix),
        },
      });
    });
  } else if (divisionTitle === 'Managerial Accounting') {
    const byCategory = new Map();
    operationalRecords
      .filter((rec) => rec.status !== 'Void' && Number(rec.amount || 0) > 0)
      .forEach((rec) => {
        const cat = rec.category || 'General Operations';
        byCategory.set(cat, (byCategory.get(cat) || 0) + Number(rec.amount || 0));
      });

    byCategory.forEach((actual, cat) => {
      const ref = `SYNC-MGT-${monthPrefix}-${slugify(cat).toUpperCase()}`;
      const baselineBudget = Math.round(actual * 1.1);
      candidates.push({
        title: `${cat} — Actuals vs. Budget (${monthPrefix})`,
        category: 'Product Line Margin',
        referenceNo: ref,
        amount: Number(actual.toFixed(2)),
        status: actual > baselineBudget ? 'Over Budget' : 'On Track',
        recordDate: today,
        notes: 'Actuals synced from Accounting records; edit Budgeted Amount as needed',
        metadata: {
          departmentLine: cat,
          budgetedAmount: baselineBudget,
          marginPercent: 25,
        },
      });
    });
  } else if (divisionTitle === 'Tax Accounting') {
    const monthlyTaxable = operationalRecords
      .filter(
        (rec) =>
          rec.status !== 'Void' &&
          String(rec.recordDate || '').startsWith(monthPrefix)
      )
      .reduce((sum, rec) => sum + Number(rec.amount || 0), 0);

    if (monthlyTaxable > 0) {
      const vatDue = Number((monthlyTaxable * 0.12).toFixed(2));
      candidates.push({
        title: `Auto-Computed Output VAT (12%) — ${monthPrefix}`,
        category: 'VAT (Output / Input)',
        referenceNo: `SYNC-TAX-VAT-${monthPrefix}`,
        amount: vatDue,
        status: 'For Filing',
        recordDate: today,
        notes: `Calculated at 12% VAT from ${monthPrefix} posted Accounting sales`,
        metadata: {
          birForm: 'BIR Form 2550M',
          taxableBase: Number(monthlyTaxable.toFixed(2)),
          filingDeadline: getNextMonthTwentieth(monthPrefix),
        },
      });
    }
  }

  const toCreate = candidates.filter(
    (item) => !existingRefs.has(String(item.referenceNo || '').toUpperCase())
  );

  const createdRecords = [];
  for (const item of toCreate) {
    const saved = await createDepartmentRecord('accounting', {
      ...item,
      division: divisionTitle,
    });
    createdRecords.push(saved);
  }

  if (createdRecords.length === 0) {
    return {
      createdRecords: [],
      tone: 'info',
      message:
        candidates.length === 0
          ? 'No new source records available in other portal modules to sync.'
          : 'Already up to date — all eligible portal records have been synced.',
    };
  }

  return {
    createdRecords,
    tone: 'success',
    message: `Synced ${createdRecords.length} record${createdRecords.length > 1 ? 's' : ''} from LGChem portal data.`,
  };
}
