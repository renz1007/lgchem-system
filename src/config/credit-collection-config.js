/* ==========================================================================
   LGChem Management System — Credit & Collection Division Configuration
   Locked metadata JSON keys (docs/api-contract.md):
     clientName, creditLimit, utilizedAmount, creditTerm, dueDate, lastFollowUp
   ========================================================================== */

export function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function computeUtilizationPercent(creditLimit, utilizedAmount) {
  const limit = Number(creditLimit || 0);
  const utilized = Number(utilizedAmount || 0);
  if (limit <= 0) {
    return utilized > 0 ? 100.1 : 0;
  }
  return (utilized / limit) * 100;
}

/**
 * Utilization pill tone per US-2.5 acceptance criteria:
 *   > 100% -> danger (red)
 *   >  85% -> warning (amber)
 *   <= 85% -> success (green)
 */
export function getUtilizationTone(percent) {
  if (percent > 100) return 'danger';
  if (percent > 85) return 'warning';
  return 'success';
}

/**
 * Suggest a Risk Rating based on utilization % (US-2.5).
 *   > 100% -> Critical Risk
 *   >  85% -> High Risk
 *   >  60% -> Medium Risk
 *   <= 60% -> Low Risk
 */
export function getSuggestedRiskRating(creditLimit, utilizedAmount) {
  const pct = computeUtilizationPercent(creditLimit, utilizedAmount);
  if (pct > 100) return 'Critical Risk';
  if (pct > 85) return 'High Risk';
  if (pct > 60) return 'Medium Risk';
  return 'Low Risk';
}

export const INSTALLMENT_MAX_DAYS = 30;

export function isInstallmentTermDivision(divisionTitle) {
  return divisionTitle === 'Installment & Term Credit';
}

/**
 * Computes LGChem's strict 50/50 2-Gives installment split:
 *   Tranche 1: 50% Upon Order (Down Payment)
 *   Tranche 2: 50% After Delivery (Final Balance)
 */
export function computeTwoGivesSplit(totalAmount) {
  const total = Math.max(0, Number(totalAmount || 0));
  const uponOrder = Math.round((total / 2) * 100) / 100;
  const afterDelivery = Math.round((total - uponOrder) * 100) / 100;
  return { total, uponOrder, afterDelivery };
}

/**
 * Returns YYYY-MM-DD for startDate + maxDays (defaults to today + 30 days).
 */
export function getInstallmentMaxDueDate(
  startDateStr,
  maxDays = INSTALLMENT_MAX_DAYS
) {
  const base = startDateStr
    ? new Date(`${String(startDateStr).slice(0, 10)}T00:00:00`)
    : new Date();
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + maxDays);
    return fallback.toISOString().slice(0, 10);
  }
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() + maxDays);
  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Validates that dueDateStr is within maxDays (default 30) from startDateStr.
 */
export function validateInstallmentMaxDays(
  startDateStr,
  dueDateStr,
  maxDays = INSTALLMENT_MAX_DAYS
) {
  if (!dueDateStr) return { valid: true, daysSpan: 0, maxDate: getInstallmentMaxDueDate(startDateStr, maxDays) };
  const start = startDateStr
    ? new Date(`${String(startDateStr).slice(0, 10)}T00:00:00`)
    : new Date();
  const due = new Date(`${String(dueDateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(due.getTime())) {
    return { valid: true, daysSpan: 0, maxDate: getInstallmentMaxDueDate(startDateStr, maxDays) };
  }
  start.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const daysSpan = Math.round((due.getTime() - start.getTime()) / 86400000);
  return {
    valid: daysSpan <= maxDays,
    daysSpan,
    maxDate: getInstallmentMaxDueDate(startDateStr, maxDays),
  };
}

export const RISK_RATINGS = Object.freeze([
  'Low Risk',
  'Medium Risk',
  'High Risk',
  'Critical Risk',
]);

export const RISK_TONES = Object.freeze({
  'Low Risk': 'success',
  'Medium Risk': 'info',
  'High Risk': 'warning',
  'Critical Risk': 'danger',
});

export const BUSINESS_CREDIT_STATUSES = Object.freeze([
  'Active',
  'Under Review',
  'Watchlist',
  'Over Limit',
  'Suspended',
]);

export const BUSINESS_CREDIT_STATUS_TONES = Object.freeze({
  Active: 'success',
  'Under Review': 'info',
  Watchlist: 'warning',
  'Over Limit': 'danger',
  Suspended: 'danger',
});

function computeBusinessCreditKpis(records) {
  const totalLimit = records.reduce(
    (sum, rec) => sum + Number(rec.metadata?.creditLimit || 0),
    0
  );
  const totalUtilized = records.reduce(
    (sum, rec) => sum + Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0),
    0
  );
  const avgUtilization = computeUtilizationPercent(totalLimit, totalUtilized);
  const availableCredit = totalLimit - totalUtilized;
  const flaggedCount = records.filter((rec) => {
    const util = computeUtilizationPercent(
      rec.metadata?.creditLimit,
      rec.metadata?.utilizedAmount ?? rec.amount
    );
    return (
      util > 85 ||
      rec.category === 'High Risk' ||
      rec.category === 'Critical Risk' ||
      rec.status === 'Over Limit' ||
      rec.status === 'Suspended'
    );
  }).length;

  return [
    {
      label: 'Total Credit Limit',
      value: formatPhp(totalLimit),
      tone: 'info',
    },
    {
      label: 'Total Utilized',
      value: formatPhp(totalUtilized),
      tone: getUtilizationTone(avgUtilization),
    },
    {
      label: 'Portfolio Utilization',
      value: `${avgUtilization.toFixed(1)}%`,
      tone: getUtilizationTone(avgUtilization),
    },
    {
      label: 'Available / Watchlist',
      value: `${formatPhp(availableCredit)} (${flaggedCount} flagged)`,
      tone: flaggedCount > 0 || availableCredit < 0 ? 'warning' : 'success',
    },
  ];
}

function computeBusinessCreditBadges(rec) {
  const limit = Number(rec.metadata?.creditLimit || 0);
  const utilized = Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0);
  const utilPct = computeUtilizationPercent(limit, utilized);
  const utilTone = getUtilizationTone(utilPct);
  const available = limit - utilized;

  const badges = [
    {
      label:
        utilPct > 100
          ? `Util: ${utilPct.toFixed(1)}% (Over Limit)`
          : `Util: ${utilPct.toFixed(1)}%`,
      tone: utilTone,
    },
    {
      label:
        available < 0
          ? `Excess: ${formatPhp(Math.abs(available))}`
          : `Avail: ${formatPhp(available)}`,
      tone: available < 0 ? 'danger' : 'info',
    },
  ];

  if (rec.category && RISK_TONES[rec.category]) {
    badges.push({
      label: rec.category,
      tone: RISK_TONES[rec.category],
    });
  }

  return badges;
}

export const BUSINESS_CREDIT_CONFIG = {
  'Installment & Term Credit': {
    slug: 'installment-term-credit',
    title: 'Installment & Term Credit',
    subtitle:
      'Fixed 50/50 2-Gives installment terms — 50% upon ordering and 50% upon/after delivery (1-month / 30-day maximum)',
    entityLabel: 'Credit Facility',
    titleLabel: 'Facility / Account Name',
    titlePlaceholder: 'e.g. Summit Industrial — FM-200 50/50 2-Gives Order',
    referencePrefix: 'CRD-INST',
    creditTermOptions: [
      '2-Gives 50/50 (50% Upon Order / 50% After Delivery — 15 Days)',
      '2-Gives 50/50 (50% Upon Order / 50% After Delivery — Max 30 Days)',
    ],
    statuses: BUSINESS_CREDIT_STATUSES,
    statusTones: BUSINESS_CREDIT_STATUS_TONES,
    computeKpis: computeBusinessCreditKpis,
    computeRowBadges: computeBusinessCreditBadges,
    seedRecords: [
      {
        title: 'Summit Industrial Park — FM-200 50/50 Installment',
        category: 'Low Risk',
        referenceNo: 'CRD-INST-2026-01',
        amount: 360000,
        status: 'Active',
        notes: '50% down payment received upon order; final 50% due upon delivery',
        metadata: {
          clientName: 'Summit Industrial Park Corp.',
          creditLimit: 600000,
          utilizedAmount: 360000,
          creditTerm:
            '2-Gives 50/50 (50% Upon Order / 50% After Delivery — Max 30 Days)',
          dueDate: '2026-12-28',
          lastFollowUp: '2026-12-01',
        },
      },
      {
        title: 'Pacific Cold Storage — Fire Pump 50/50 Term Order',
        category: 'High Risk',
        referenceNo: 'CRD-INST-2026-02',
        amount: 465000,
        status: 'Watchlist',
        notes: '50% upon order settled; final 50% delivery balance approaching 30-day cap',
        metadata: {
          clientName: 'Pacific Cold Storage Inc.',
          creditLimit: 500000,
          utilizedAmount: 465000,
          creditTerm:
            '2-Gives 50/50 (50% Upon Order / 50% After Delivery — 15 Days)',
          dueDate: '2026-12-22',
          lastFollowUp: '2026-12-07',
        },
      },
    ],
  },

  'Revolving & Open Credit': {
    slug: 'revolving-open-credit',
    title: 'Revolving & Open Credit',
    subtitle:
      'Ongoing open credit lines for repeat B2B fire-safety orders, refills, and replenishment drawdowns',
    entityLabel: 'Revolving Line',
    titleLabel: 'Credit Line Description',
    titlePlaceholder: 'e.g. Metro Logistics — Open Safety Replenishment Line',
    referencePrefix: 'CRD-REV',
    creditTermOptions: [
      'Revolving 30-Day',
      'Revolving 45-Day',
      'Revolving 60-Day',
      'Open Account — Monthly Billing',
    ],
    statuses: BUSINESS_CREDIT_STATUSES,
    statusTones: BUSINESS_CREDIT_STATUS_TONES,
    computeKpis: computeBusinessCreditKpis,
    computeRowBadges: computeBusinessCreditBadges,
    seedRecords: [
      {
        title: 'Metro Logistics — Open Extinguisher & PPE Line',
        category: 'Medium Risk',
        referenceNo: 'CRD-REV-2026-01',
        amount: 218000,
        status: 'Active',
        notes: 'Auto-replenishes upon monthly statement settlement',
        metadata: {
          clientName: 'Metro Logistics Holdings',
          creditLimit: 300000,
          utilizedAmount: 218000,
          creditTerm: 'Revolving 30-Day',
          dueDate: '2026-12-30',
          lastFollowUp: '2026-12-05',
        },
      },
      {
        title: 'Eastside Builders — Revolving Hardware & Safety Line',
        category: 'Critical Risk',
        referenceNo: 'CRD-REV-2026-02',
        amount: 265000,
        status: 'Over Limit',
        notes: 'Exceeded limit after rush CCTV + FDAS batch; hold new POs',
        metadata: {
          clientName: 'Eastside Builders & Dev Corp.',
          creditLimit: 250000,
          utilizedAmount: 265000,
          creditTerm: 'Revolving 45-Day',
          dueDate: '2026-12-12',
          lastFollowUp: '2026-12-08',
        },
      },
    ],
  },

  'Secured vs. Unsecured Credit': {
    slug: 'secured-vs-unsecured-credit',
    title: 'Secured vs. Unsecured Credit',
    subtitle:
      'Collateral-backed credit facilities versus clean corporate guarantees and credit-limit exposure',
    entityLabel: 'Credit Exposure',
    titleLabel: 'Facility / Collateral Title',
    titlePlaceholder: 'e.g. Vanguard Mall — PDC-Secured Credit Line',
    referencePrefix: 'CRD-SEC',
    creditTermOptions: [
      'Secured — Post-Dated Checks',
      'Secured — Bank Guarantee',
      'Secured — Equipment Lien',
      'Unsecured — Corporate Guarantee',
      'Unsecured — Clean Open Line',
    ],
    statuses: BUSINESS_CREDIT_STATUSES,
    statusTones: BUSINESS_CREDIT_STATUS_TONES,
    computeKpis: computeBusinessCreditKpis,
    computeRowBadges: computeBusinessCreditBadges,
    seedRecords: [
      {
        title: 'Vanguard Mall — Bank-Guaranteed Suppression Line',
        category: 'Low Risk',
        referenceNo: 'CRD-SEC-2026-01',
        amount: 420000,
        status: 'Active',
        notes: 'Backed by standby letter of credit valid through Q4 2027',
        metadata: {
          clientName: 'Vanguard Commercial Malls Inc.',
          creditLimit: 800000,
          utilizedAmount: 420000,
          creditTerm: 'Secured — Bank Guarantee',
          dueDate: '2027-01-15',
          lastFollowUp: '2026-12-03',
        },
      },
      {
        title: 'Apex Contractors — Unsecured Project Credit',
        category: 'High Risk',
        referenceNo: 'CRD-SEC-2026-02',
        amount: 178000,
        status: 'Watchlist',
        notes: 'Near limit; require 50% down payment or PDCs for next order',
        metadata: {
          clientName: 'Apex Industrial Contractors',
          creditLimit: 200000,
          utilizedAmount: 178000,
          creditTerm: 'Unsecured — Corporate Guarantee',
          dueDate: '2026-12-20',
          lastFollowUp: '2026-12-06',
        },
      },
    ],
  },

  'Short-, Intermediate-, and Long-Term Credit': {
    slug: 'term-duration-credit',
    title: 'Short-, Intermediate-, and Long-Term Credit',
    subtitle:
      'Maturity horizon tracking across short-term (<1 yr), intermediate (1–3 yrs), and long-term (3+ yrs) accounts',
    entityLabel: 'Term Account',
    titleLabel: 'Maturity / Credit Account',
    titlePlaceholder: 'e.g. Harbor Safety — Short-Term 90-Day Supply Credit',
    referencePrefix: 'CRD-TRM',
    creditTermOptions: [
      'Short-Term (30–90 Days)',
      'Short-Term (6 Months)',
      'Intermediate (1–2 Years)',
      'Intermediate (3 Years)',
      'Long-Term (3+ Years)',
    ],
    statuses: BUSINESS_CREDIT_STATUSES,
    statusTones: BUSINESS_CREDIT_STATUS_TONES,
    computeKpis: computeBusinessCreditKpis,
    computeRowBadges: computeBusinessCreditBadges,
    seedRecords: [
      {
        title: 'Harbor Safety — 90-Day Working Capital Supply Credit',
        category: 'Low Risk',
        referenceNo: 'CRD-TRM-2026-01',
        amount: 135000,
        status: 'Active',
        notes: 'Short-term PPE bulk supply credit; strong payment history',
        metadata: {
          clientName: 'Harbor Safety & Marine Supply',
          creditLimit: 250000,
          utilizedAmount: 135000,
          creditTerm: 'Short-Term (30–90 Days)',
          dueDate: '2027-01-10',
          lastFollowUp: '2026-12-04',
        },
      },
      {
        title: 'Northport Logistics — Multi-Year FDAS Upgrade Term',
        category: 'Medium Risk',
        referenceNo: 'CRD-TRM-2026-02',
        amount: 690000,
        status: 'Under Review',
        notes: 'Annual credit limit review scheduled before Phase 2 rollout',
        metadata: {
          clientName: 'Northport Warehouse & Logistics',
          creditLimit: 750000,
          utilizedAmount: 690000,
          creditTerm: 'Intermediate (1–2 Years)',
          dueDate: '2026-12-22',
          lastFollowUp: '2026-12-07',
        },
      },
    ],
  },

  'Trade & Commercial Credit': {
    slug: 'trade-commercial-credit',
    title: 'Trade & Commercial Credit',
    subtitle:
      'B2B net-term trade credit (Net 15/30/60) for distributors, commercial accounts, and corporate buyers',
    entityLabel: 'Trade Account',
    titleLabel: 'Commercial Trade Account',
    titlePlaceholder: 'e.g. ABC Industrial Corp — Net 30 Trade Account',
    referencePrefix: 'CRD-TRD',
    creditTermOptions: ['COD', 'Net 15', 'Net 30', 'Net 45', 'Net 60', '2/10 Net 30'],
    statuses: BUSINESS_CREDIT_STATUSES,
    statusTones: BUSINESS_CREDIT_STATUS_TONES,
    computeKpis: computeBusinessCreditKpis,
    computeRowBadges: computeBusinessCreditBadges,
    seedRecords: [
      {
        title: 'ABC Industrial Corp — Net 30 Fire Safety Trade Line',
        category: 'Low Risk',
        referenceNo: 'CRD-TRD-2026-01',
        amount: 245000,
        status: 'Active',
        notes: 'Consistent 2/10 Net 30 early-settlement corporate buyer',
        metadata: {
          clientName: 'ABC Industrial Corp.',
          creditLimit: 400000,
          utilizedAmount: 245000,
          creditTerm: 'Net 30',
          dueDate: '2026-12-29',
          lastFollowUp: '2026-12-02',
        },
      },
      {
        title: 'Crescent Manufacturing — Net 60 Distributor Credit',
        category: 'Critical Risk',
        referenceNo: 'CRD-TRD-2026-02',
        amount: 318000,
        status: 'Over Limit',
        notes: 'Over credit ceiling by PHP 18,000; escalated for credit hold',
        metadata: {
          clientName: 'Crescent Manufacturing Phils.',
          creditLimit: 300000,
          utilizedAmount: 318000,
          creditTerm: 'Net 60',
          dueDate: '2026-12-11',
          lastFollowUp: '2026-12-08',
        },
      },
    ],
  },
};

/* ==========================================================================
   US-2.6: Collection Stages & Aging Follow-Up Configuration
   ========================================================================== */

function offsetIsoDate(daysOffset) {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  return dt.toISOString().slice(0, 10);
}

export const COLLECTION_PAYMENT_PLANS = Object.freeze([
  'COD (Cash on Delivery)',
  'Bank Transfer',
  'GCash Transfer',
  '50% DP, 50% Upon Delivery',
  '15 Days',
  '30 Days',
  'Check Payment',
]);

export function isSplitPaymentPlan(creditTerm) {
  const val = String(creditTerm || '').toLowerCase();
  return val.includes('50% dp') || val.includes('50/50');
}

export function normalizeCollectionPaymentPlan(term) {
  const raw = String(term || '').trim();
  if (!raw) return COLLECTION_PAYMENT_PLANS[0];
  if (COLLECTION_PAYMENT_PLANS.includes(raw)) return raw;
  const lower = raw.toLowerCase();
  if (lower === 'cod' || lower.includes('cash on delivery')) {
    return 'COD (Cash on Delivery)';
  }
  if (lower.includes('gcash')) return 'GCash Transfer';
  if (lower.includes('bank')) return 'Bank Transfer';
  if (lower.includes('check') || lower.includes('cheque')) {
    return 'Check Payment';
  }
  if (lower.includes('50/50') || lower.includes('50%')) {
    return '50% DP, 50% Upon Delivery';
  }
  if (lower.includes('15')) return '15 Days';
  if (lower.includes('30')) return '30 Days';
  return COLLECTION_PAYMENT_PLANS[5];
}

export const COLLECTION_STATUSES = Object.freeze([
  'Pending',
  'Follow-Up Sent',
  'Partial Paid',
  'Collected',
  'Overdue',
  'Void',
]);

export const COLLECTION_STATUS_TONES = Object.freeze({
  Pending: 'info',
  'Follow-Up Sent': 'warning',
  'Partial Paid': 'info',
  Collected: 'success',
  Overdue: 'danger',
  Void: 'neutral',
});

/**
 * Returns true when a collection record is settled, voided, or cancelled
 * from an upstream Sales deal and should be excluded from open/overdue queues.
 */
export function isInactiveCollectionRecord(rec) {
  if (!rec) return true;
  return (
    rec.status === 'Collected' ||
    rec.status === 'Void' ||
    Boolean(rec.metadata?.cancelledAt)
  );
}

export const AGING_BUCKETS = Object.freeze([
  'Current (Pre-Due)',
  'Past Due (1–30 Days)',
  'Past Due (31–60 Days)',
  'Past Due (61–90 Days)',
  'Past Due (90+ Days)',
]);

export const COLLECTION_STAGE_ORDER = Object.freeze([
  'Preventive & Pre-Due Follow-Up',
  'Soft & Early-Stage Collections',
  'Hard & Late-Stage Collections',
  'Third-Party & Agency & Legal Collections',
]);

export const COLLECTION_STAGE_PATHS = Object.freeze({
  'Preventive & Pre-Due Follow-Up':
    '/credit-collection/collection-stages/preventive-pre-due',
  'Soft & Early-Stage Collections':
    '/credit-collection/collection-stages/soft-early-stage',
  'Hard & Late-Stage Collections':
    '/credit-collection/collection-stages/hard-late-stage',
  'Third-Party & Agency & Legal Collections':
    '/credit-collection/collection-stages/third-party-legal',
});

export function getNextCollectionStage(divisionTitle) {
  const idx = COLLECTION_STAGE_ORDER.indexOf(divisionTitle);
  if (idx < 0 || idx >= COLLECTION_STAGE_ORDER.length - 1) return null;
  return COLLECTION_STAGE_ORDER[idx + 1];
}

export function getTargetCollectionStageForDpd(dpd) {
  if (dpd === null || dpd <= 0) return COLLECTION_STAGE_ORDER[0];
  if (dpd <= 30) return COLLECTION_STAGE_ORDER[1];
  if (dpd <= 90) return COLLECTION_STAGE_ORDER[2];
  return COLLECTION_STAGE_ORDER[3];
}

/**
 * Compute integer Days Past Due from an ISO due date (YYYY-MM-DD).
 * Negative values mean days remaining until due; positive values mean overdue.
 */
export function computeDaysPastDue(dueDateStr) {
  if (!dueDateStr) return null;
  const parts = String(dueDateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const dueUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((todayUtc - dueUtc) / 86400000);
}

export function getAgingBucketFromDpd(dpd) {
  if (dpd === null || dpd <= 0) return 'Current (Pre-Due)';
  if (dpd <= 30) return 'Past Due (1–30 Days)';
  if (dpd <= 60) return 'Past Due (31–60 Days)';
  if (dpd <= 90) return 'Past Due (61–90 Days)';
  return 'Past Due (90+ Days)';
}

/**
 * Evaluates an unsettled collection record against today's date to determine
 * whether its stage, aging bucket, or status should auto-progress.
 * Respects `metadata.manualStageOverride === true` and skips `'Collected'`, `'Void'`, and cancelled records.
 */
export function computeAutoAgedState(rec) {
  const dpd = computeDaysPastDue(rec?.metadata?.dueDate);
  if (
    !rec ||
    isInactiveCollectionRecord(rec) ||
    dpd === null ||
    Boolean(rec.metadata?.manualStageOverride)
  ) {
    return {
      needsUpdate: false,
      stageChanged: false,
      dpd,
      nextDivision: rec?.division || COLLECTION_STAGE_ORDER[0],
      nextCategory: rec?.category || getAgingBucketFromDpd(dpd),
      nextStatus: rec?.status || 'Pending',
    };
  }

  const nextDivision = getTargetCollectionStageForDpd(dpd);
  const nextCategory = getAgingBucketFromDpd(dpd);
  const nextStatus =
    dpd > 0 && (rec.status === 'Pending' || rec.status === 'Follow-Up Sent')
      ? 'Overdue'
      : rec.status;

  const stageChanged = rec.division !== nextDivision;
  const needsUpdate =
    stageChanged ||
    rec.category !== nextCategory ||
    rec.status !== nextStatus;

  return {
    needsUpdate,
    stageChanged,
    dpd,
    nextDivision,
    nextCategory,
    nextStatus,
  };
}

export function getDpdBadge(dueDateStr, status, metadata = null) {
  if (status === 'Void' || Boolean(metadata?.cancelledAt)) {
    return { label: 'Void', tone: 'neutral' };
  }
  if (status === 'Collected') {
    return { label: 'Settled', tone: 'success' };
  }
  const dpd = computeDaysPastDue(dueDateStr);
  if (dpd === null) {
    return { label: 'No Due Date', tone: 'neutral' };
  }
  if (dpd < 0) {
    return { label: `Due in ${Math.abs(dpd)}d`, tone: 'info' };
  }
  if (dpd === 0) {
    return { label: 'Due Today', tone: 'warning' };
  }
  if (dpd <= 30) {
    return { label: `${dpd}d Past Due`, tone: 'warning' };
  }
  return { label: `${dpd}d Past Due`, tone: 'danger' };
}

function computeCollectionStageKpis(records) {
  const openRecords = records.filter((r) => !isInactiveCollectionRecord(r));
  const totalOpenAmount = openRecords.reduce(
    (sum, r) => sum + Number(r.amount || 0),
    0
  );
  const collectedAmount = records
    .filter((r) => r.status === 'Collected')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const overdueRecords = openRecords.filter((r) => {
    const dpd = computeDaysPastDue(r.metadata?.dueDate);
    return (dpd !== null && dpd > 0) || r.status === 'Overdue';
  });

  const dpdValues = overdueRecords
    .map((r) => computeDaysPastDue(r.metadata?.dueDate))
    .filter((d) => d !== null && d > 0);
  const avgDpd =
    dpdValues.length > 0
      ? Math.round(dpdValues.reduce((a, b) => a + b, 0) / dpdValues.length)
      : 0;

  return [
    {
      label: 'Open Receivables',
      value: formatPhp(totalOpenAmount),
      tone: totalOpenAmount > 0 ? 'warning' : 'success',
    },
    {
      label: 'Overdue Accounts',
      value: String(overdueRecords.length),
      tone: overdueRecords.length > 0 ? 'danger' : 'success',
    },
    {
      label: 'Avg. Days Past Due',
      value: `${avgDpd} days`,
      tone: avgDpd > 30 ? 'danger' : avgDpd > 0 ? 'warning' : 'info',
    },
    {
      label: 'Collected (Stage)',
      value: formatPhp(collectedAmount),
      tone: 'success',
    },
  ];
}

export const COLLECTION_STAGES_CONFIG = {
  'Preventive & Pre-Due Follow-Up': {
    slug: 'preventive-pre-due',
    title: 'Preventive & Pre-Due Follow-Up',
    subtitle:
      'Proactive SOA reminders, invoice confirmations, and upcoming due-date follow-ups before delinquency',
    entityLabel: 'Pre-Due Account',
    titleLabel: 'Invoice / Account Description',
    titlePlaceholder: 'e.g. Summit Tower — Pre-Due SOA Reminder',
    referencePrefix: 'COL-PRE',
    minDpd: -9999,
    maxDpd: 0,
    creditTermOptions: COLLECTION_PAYMENT_PLANS,
    statuses: COLLECTION_STATUSES,
    statusTones: COLLECTION_STATUS_TONES,
    computeKpis: computeCollectionStageKpis,
    seedRecords: [
      {
        title: 'Summit Tower — Annual Extinguisher Supply SOA',
        category: 'Current (Pre-Due)',
        referenceNo: 'COL-PRE-2026-01',
        amount: 145000,
        status: 'Follow-Up Sent',
        notes: 'Courtesy 7-day pre-due SOA emailed to AP department',
        metadata: {
          clientName: 'Summit Tower Property Mgmt',
          creditLimit: 300000,
          utilizedAmount: 145000,
          creditTerm: '30 Days',
          dueDate: offsetIsoDate(6),
          lastFollowUp: offsetIsoDate(-1),
        },
      },
      {
        title: 'Harbor Safety — PPE Replenishment Invoice',
        category: 'Current (Pre-Due)',
        referenceNo: 'COL-PRE-2026-02',
        amount: 78500,
        status: 'Pending',
        notes: 'Confirm receiving copy & scheduled check release date',
        metadata: {
          clientName: 'Harbor Safety & Marine Supply',
          creditLimit: 250000,
          utilizedAmount: 78500,
          creditTerm: '15 Days',
          dueDate: offsetIsoDate(3),
          lastFollowUp: offsetIsoDate(-2),
        },
      },
    ],
  },

  'Soft & Early-Stage Collections': {
    slug: 'soft-early-stage',
    title: 'Soft & Early-Stage Collections',
    subtitle:
      '1–30 days past due accounts managed through friendly payment reminders, phone calls, and reconciliation',
    entityLabel: 'Soft Collection Account',
    titleLabel: 'Overdue Invoice / Account',
    titlePlaceholder: 'e.g. Metro Logistics — 14d Past Due FDAS Invoice',
    referencePrefix: 'COL-SOFT',
    minDpd: 1,
    maxDpd: 30,
    creditTermOptions: COLLECTION_PAYMENT_PLANS,
    statuses: COLLECTION_STATUSES,
    statusTones: COLLECTION_STATUS_TONES,
    computeKpis: computeCollectionStageKpis,
    seedRecords: [
      {
        title: 'Metro Logistics — Fire Alarm Sensor Batch',
        category: 'Past Due (1–30 Days)',
        referenceNo: 'COL-SOFT-2026-01',
        amount: 96000,
        status: 'Follow-Up Sent',
        notes: 'First payment reminder sent; client promised check on Friday',
        metadata: {
          clientName: 'Metro Logistics Holdings',
          creditLimit: 300000,
          utilizedAmount: 96000,
          creditTerm: 'Check Payment',
          dueDate: offsetIsoDate(-12),
          lastFollowUp: offsetIsoDate(-2),
        },
      },
      {
        title: 'Vanguard Mall — Quarterly CO2 Refill Billing',
        category: 'Past Due (1–30 Days)',
        referenceNo: 'COL-SOFT-2026-02',
        amount: 54000,
        status: 'Partial Paid',
        notes: '50% settled via bank transfer; remaining balance tracked',
        metadata: {
          clientName: 'Vanguard Commercial Malls Inc.',
          creditLimit: 800000,
          utilizedAmount: 54000,
          creditTerm: '50% DP, 50% Upon Delivery',
          dueDate: offsetIsoDate(-21),
          lastFollowUp: offsetIsoDate(-1),
        },
      },
    ],
  },

  'Hard & Late-Stage Collections': {
    slug: 'hard-late-stage',
    title: 'Hard & Late-Stage Collections',
    subtitle:
      '31–90 days past due accounts requiring formal demand notices, credit holds, and restructuring plans',
    entityLabel: 'Late-Stage Account',
    titleLabel: 'Delinquent Invoice / Account',
    titlePlaceholder: 'e.g. Eastside Builders — 52d Past Due Balance',
    referencePrefix: 'COL-HARD',
    minDpd: 31,
    maxDpd: 90,
    creditTermOptions: COLLECTION_PAYMENT_PLANS,
    statuses: COLLECTION_STATUSES,
    statusTones: COLLECTION_STATUS_TONES,
    computeKpis: computeCollectionStageKpis,
    seedRecords: [
      {
        title: 'Eastside Builders — CCTV & Extinguisher Balance',
        category: 'Past Due (31–60 Days)',
        referenceNo: 'COL-HARD-2026-01',
        amount: 162000,
        status: 'Overdue',
        notes: 'Credit hold applied; formal demand letter #1 dispatched',
        metadata: {
          clientName: 'Eastside Builders & Dev Corp.',
          creditLimit: 250000,
          utilizedAmount: 162000,
          creditTerm: 'Bank Transfer',
          dueDate: offsetIsoDate(-48),
          lastFollowUp: offsetIsoDate(-3),
        },
      },
      {
        title: 'Apex Contractors — Suppression Valve Package',
        category: 'Past Due (61–90 Days)',
        referenceNo: 'COL-HARD-2026-02',
        amount: 118500,
        status: 'Follow-Up Sent',
        notes: 'Final notice prior to legal/agency endorsement',
        metadata: {
          clientName: 'Apex Industrial Contractors',
          creditLimit: 200000,
          utilizedAmount: 118500,
          creditTerm: '30 Days',
          dueDate: offsetIsoDate(-74),
          lastFollowUp: offsetIsoDate(-2),
        },
      },
    ],
  },

  'Third-Party & Agency & Legal Collections': {
    slug: 'third-party-legal',
    title: 'Third-Party & Agency & Legal Collections',
    subtitle:
      '90+ days delinquent accounts endorsed to external collection agencies or legal counsel for recovery',
    entityLabel: 'Escalated Case',
    titleLabel: 'Escalated Account / Case',
    titlePlaceholder: 'e.g. Legacy Corp — Legal Demand & Agency Referral',
    referencePrefix: 'COL-LEG',
    minDpd: 91,
    maxDpd: 99999,
    creditTermOptions: COLLECTION_PAYMENT_PLANS,
    statuses: COLLECTION_STATUSES,
    statusTones: COLLECTION_STATUS_TONES,
    computeKpis: computeCollectionStageKpis,
    seedRecords: [
      {
        title: 'Northern Fabrication — Defaulted Fire Pump Contract',
        category: 'Past Due (90+ Days)',
        referenceNo: 'COL-LEG-2026-01',
        amount: 285000,
        status: 'Overdue',
        notes: 'Endorsed to external counsel; final legal demand served',
        metadata: {
          clientName: 'Northern Fabrication Works',
          creditLimit: 300000,
          utilizedAmount: 285000,
          creditTerm: 'Bank Transfer',
          dueDate: offsetIsoDate(-112),
          lastFollowUp: offsetIsoDate(-5),
        },
      },
    ],
  },
};

