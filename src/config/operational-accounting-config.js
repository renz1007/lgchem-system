const AGING_BUCKETS = ['Current', '30d', '60d', '90d+'];
const EXPENSE_CATEGORIES = new Set([
  'Operating Expense Forecast',
  'Capital Expenditure Plan',
]);

export function getManilaToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getManilaYear() {
  return getManilaToday().slice(0, 4);
}

export function getCurrentMonthPeriod() {
  return getManilaToday().slice(0, 7);
}

export function generateNextReferenceNo(
  prefix,
  records = [],
  year = getManilaYear()
) {
  const safePrefix = String(prefix || 'REF').trim().toUpperCase();
  const safeYear = String(year || getManilaYear()).trim();
  const pattern = new RegExp(`^${safePrefix}-${safeYear}-(\\d+)$`, 'i');

  let maxSeq = 0;
  records.forEach((rec) => {
    const match = String(rec?.referenceNo || '').trim().match(pattern);
    if (!match) return;
    const seq = Number.parseInt(match[1], 10);
    if (!Number.isNaN(seq) && seq > maxSeq) {
      maxSeq = seq;
    }
  });

  return `${safePrefix}-${safeYear}-${String(maxSeq + 1).padStart(4, '0')}`;
}

function getDefaultPayPeriod() {
  const today = getManilaToday();
  const day = Number(today.slice(8, 10));
  const cutoff = day <= 15 ? '1st Cutoff' : '2nd Cutoff';
  return `${today.slice(0, 7)} (${cutoff})`;
}

function getNet30DueDate() {
  return addDaysToIso(getManilaToday(), 30);
}

function addDaysToIso(isoDate, offsetDays) {
  const base = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + offsetDays);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function formatPdfPhp(value) {
  const formatted = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
  return `PHP ${formatted}`;
}

export function getDaysPastDue(dueDate, todayStr = getManilaToday()) {
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate))) return 0;
  const dueMs = new Date(`${dueDate}T00:00:00`).getTime();
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return 0;
  return Math.floor((todayMs - dueMs) / 86400000);
}

export function deriveAgingBucketFromDueDate(
  dueDate,
  todayStr = getManilaToday()
) {
  const daysPast = getDaysPastDue(dueDate, todayStr);
  if (daysPast <= 0) return 'Current';
  if (daysPast <= 30) return '30d';
  if (daysPast <= 60) return '60d';
  return '90d+';
}

export function computeLedgerSettlement(rec, settledStatuses = []) {
  const isVoid = rec.status === 'Void';
  const total = Math.max(0, Number(rec.amount || 0));
  const rawMetaPaid = rec.metadata?.paidAmount;
  const hasExplicitPaid =
    rawMetaPaid !== undefined && rawMetaPaid !== null && rawMetaPaid !== '';

  const effectivePaid = isVoid
    ? 0
    : settledStatuses.includes(rec.status)
      ? total
      : hasExplicitPaid
        ? Math.min(total, Math.max(0, Number(rawMetaPaid) || 0))
        : 0;

  const balanceDue = isVoid
    ? 0
    : Math.max(0, Number((total - effectivePaid).toFixed(2)));

  const todayStr = getManilaToday();
  const dueDate = rec.metadata?.dueDate || '';
  const hasValidDueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dueDate));
  const daysPastDue = getDaysPastDue(dueDate, todayStr);
  const agingBucket = isVoid || balanceDue <= 0
    ? 'Current'
    : hasValidDueDate
      ? deriveAgingBucketFromDueDate(dueDate, todayStr)
      : rec.metadata?.agingBucket || 'Current';

  const isOverdue =
    !isVoid &&
    balanceDue > 0 &&
    (daysPastDue > 0 ||
      rec.status === 'Overdue' ||
      ['30d', '60d', '90d+'].includes(agingBucket));

  const isDueToday =
    !isVoid &&
    !isOverdue &&
    balanceDue > 0 &&
    Boolean(dueDate) &&
    dueDate === todayStr;

  return {
    isVoid,
    total,
    paidAmount: Number(effectivePaid.toFixed(2)),
    balanceDue,
    dueDate,
    daysPastDue,
    agingBucket,
    isOverdue,
    isDueToday,
  };
}

export function computePayrollBreakdown(rec) {
  const isVoid = rec.status === 'Void';
  const hasGross =
    rec.metadata?.grossPay !== undefined &&
    rec.metadata?.grossPay !== null &&
    rec.metadata?.grossPay !== '';
  const grossPay = hasGross
    ? Math.max(0, Number(rec.metadata.grossPay) || 0)
    : Math.max(0, Number(rec.amount || 0));
  const deductions = Math.max(0, Number(rec.metadata?.deductions || 0));
  const netPay = isVoid
    ? 0
    : Math.max(0, Number((grossPay - deductions).toFixed(2)));
  return {
    isVoid,
    grossPay: Number(grossPay.toFixed(2)),
    deductions: Number(deductions.toFixed(2)),
    netPay,
  };
}

export function computeFpaVariance(rec) {
  const isVoid = rec.status === 'Void';
  const actual = Math.max(0, Number(rec.amount || 0));
  const forecast = Math.max(0, Number(rec.metadata?.forecastAmount || 0));
  const varianceAmount = Number((actual - forecast).toFixed(2));
  const variancePercent =
    forecast > 0
      ? Number((((actual - forecast) / forecast) * 100).toFixed(2))
      : 0;
  const isExpense = EXPENSE_CATEGORIES.has(rec.category);
  const isFavorable = isExpense ? varianceAmount <= 0 : varianceAmount >= 0;

  let tone = 'info';
  if (forecast > 0 && !isVoid) {
    if (isFavorable) {
      tone = 'success';
    } else if (Math.abs(variancePercent) >= 10) {
      tone = 'danger';
    } else {
      tone = 'warning';
    }
  }

  return {
    isVoid,
    actual,
    forecast,
    varianceAmount,
    variancePercent,
    isExpense,
    isFavorable,
    tone,
  };
}

function buildArApRowBadges(rec, settledStatuses) {
  const s = computeLedgerSettlement(rec, settledStatuses);
  if (s.isVoid) {
    return [{ label: 'Voided', tone: 'neutral' }];
  }

  const badges = [];
  if (s.balanceDue <= 0 && s.total > 0) {
    badges.push({ label: `Balance: ${formatPhp(0)} (Settled)`, tone: 'success' });
  } else {
    badges.push({
      label: `Balance Due: ${formatPhp(s.balanceDue)}`,
      tone: s.isOverdue ? 'danger' : 'warning',
    });
  }

  if (s.isOverdue) {
    const overdueSuffix =
      s.daysPastDue > 0 ? ` (${s.daysPastDue}d past due)` : '';
    badges.push({
      label: `Overdue${overdueSuffix}`,
      tone: 'danger',
    });
  } else if (s.isDueToday) {
    badges.push({ label: 'Due Today', tone: 'warning' });
  }

  if (s.balanceDue > 0) {
    const agingTone =
      s.agingBucket === '90d+' || s.agingBucket === '60d'
        ? 'danger'
        : s.agingBucket === '30d'
          ? 'warning'
          : 'info';
    badges.push({
      label: `Aging: ${s.agingBucket}`,
      tone: agingTone,
    });
  }

  return badges;
}

function validateArApSubmission({ amount, status, meta, settledStatuses = [], entity = 'record' }) {
  const total = Math.max(0, Number(amount || 0));
  if (total <= 0) {
    return `Please enter a ${entity} amount greater than 0.`;
  }
  if (!String(meta.counterparty || '').trim()) {
    return 'Please enter a customer or supplier name.';
  }
  const paid = Math.max(0, Number(meta.paidAmount || 0));
  if (status === 'Partial Paid') {
    if (paid <= 0) {
      return 'Partial Paid requires a Paid Amount greater than 0.';
    }
    if (paid >= total) {
      return 'Paid Amount equals the total; select a settled status instead of Partial Paid.';
    }
  }
  if (!settledStatuses.includes(status) && status !== 'Void' && paid >= total) {
    return `Paid Amount covers the full balance; please select ${settledStatuses[0] || 'a settled status'}.`;
  }
  return null;
}

function buildArApFormPreview({ amount, status, meta }, settledStatuses) {
  const draft = {
    amount: Number(amount || 0),
    status,
    metadata: meta,
  };
  const s = computeLedgerSettlement(draft, settledStatuses);
  const pills = [
    {
      label: `Balance Due: ${formatPhp(s.balanceDue)}`,
      tone:
        s.balanceDue <= 0 ? 'success' : s.isOverdue ? 'danger' : 'info',
    },
    {
      label: `Aging: ${s.agingBucket}`,
      tone:
        s.agingBucket === '90d+' || s.agingBucket === '60d'
          ? 'danger'
          : s.agingBucket === '30d'
            ? 'warning'
            : 'info',
    },
  ];
  if (s.isOverdue) {
    pills.push({
      label:
        s.daysPastDue > 0
          ? `Overdue (${s.daysPastDue}d)`
          : 'Overdue',
      tone: 'danger',
    });
  }
  return pills;
}

export function buildLegacySeedMetadata(todayStr = getManilaToday()) {
  const period = todayStr.slice(0, 7);
  return {
    'seed-acc-1': {
      counterparty: 'ABC Industrial Corp.',
      dueDate: addDaysToIso(todayStr, -14),
      paidAmount: 50000,
      agingBucket: '30d',
    },
    'seed-acc-2': {
      fiscalPeriod: period,
      forecastAmount: 300000,
      variancePercent: 8.33,
    },
    'seed-acc-3': {
      accountCode: '4110 — CCTV & FDAS Revenue',
      entrySide: 'Credit',
      fiscalPeriod: period,
    },
    'seed-acc-4': {
      counterparty: 'Crescent Manufacturing Inc.',
      dueDate: addDaysToIso(todayStr, -15),
      paidAmount: 64500,
      agingBucket: 'Current',
    },
    'seed-acc-5': {
      counterparty: 'Harbor Safety Supply Co.',
      dueDate: addDaysToIso(todayStr, -9),
      paidAmount: 32000,
      agingBucket: '30d',
    },
  };
}

export function formatArLineItemsSummary(meta = {}) {
  const items = Array.isArray(meta?.lineItems) ? meta.lineItems : [];
  if (items.length === 0) return '';
  const summary = items
    .map((li) => {
      const qty = Number(li?.qty || 1);
      const name = String(li?.description || li?.name || 'Item').trim();
      return `${qty}x ${name}`;
    })
    .join(', ');
  const discount = Math.max(0, Number(meta?.discount || 0));
  return discount > 0
    ? `${summary} (Discount: ${formatPdfPhp(discount)})`
    : summary;
}

export function getArBillingDetails(rec) {
  const meta = rec?.metadata || {};
  const email = String(meta.clientEmail || meta.customerEmail || '').trim();
  const location = String(meta.clientLocation || meta.deliveryAddress || '').trim();
  const paymentTerms = String(meta.paymentTerms || meta.paymentMethod || '').trim();
  const sourceRef = String(meta.orderRef || meta.sourceSalesRef || '').trim();
  const itemsSummary = formatArLineItemsSummary(meta);

  return [
    { key: 'attnPerson', group: 'contact', label: 'Attention', value: String(meta.attnPerson || '').trim() },
    { key: 'clientMobile', group: 'contact', label: 'Mobile', value: String(meta.clientMobile || '').trim() },
    { key: 'clientEmail', group: 'contact', label: 'Email', value: email, wide: true },
    { key: 'clientLocation', group: 'contact', label: 'Location', value: location, wide: true },
    { key: 'lineItems', group: 'contact', label: 'Items', value: itemsSummary, wide: true },
    { key: 'paymentTerms', group: 'payment', label: 'Terms', value: paymentTerms },
    { key: 'paymentReference', group: 'payment', label: 'Payment Ref', value: String(meta.paymentReference || '').trim() },
    { key: 'sourceRef', group: 'payment', label: 'Order / Quote Ref', value: sourceRef },
  ].filter((item) => Boolean(item.value));
}

export function buildRecordDetailRows(divisionTitle, rec) {
  const config =
    OPERATIONAL_ACCOUNTING_CONFIG[divisionTitle] ||
    OPERATIONAL_ACCOUNTING_CONFIG['Accounts Receivable (AR)'];

  if (
    divisionTitle === 'Accounts Receivable (AR)' ||
    divisionTitle === 'Accounts Payable (AP)'
  ) {
    const isAr = divisionTitle === 'Accounts Receivable (AR)';
    const s = computeLedgerSettlement(rec, config.settledStatuses || []);
    const standing = s.isVoid
      ? 'VOIDED'
      : s.isOverdue
        ? s.daysPastDue > 0
          ? `OVERDUE (${s.daysPastDue} days past due)`
          : 'OVERDUE'
        : s.isDueToday
          ? 'DUE TODAY'
          : s.balanceDue <= 0
            ? 'SETTLED (PAID IN FULL)'
            : 'OPEN / CURRENT';

    let dueTiming = 'Not specified';
    if (s.dueDate) {
      if (s.daysPastDue > 0) {
        dueTiming = `${s.daysPastDue} day(s) past due`;
      } else if (s.daysPastDue === 0) {
        dueTiming = 'Due today';
      } else {
        dueTiming = `${Math.abs(s.daysPastDue)} day(s) remaining`;
      }
    }

    const extraArRows = [];
    if (isAr) {
      const meta = rec.metadata || {};
      const email = String(meta.clientEmail || meta.customerEmail || '').trim();
      const location = String(meta.clientLocation || meta.deliveryAddress || '').trim();
      const paymentTerms = String(meta.paymentTerms || meta.paymentMethod || '').trim();
      const paymentRef = String(meta.paymentReference || '').trim();
      const sourceRef = String(meta.orderRef || meta.sourceSalesRef || '').trim();
      const itemsSummary = formatArLineItemsSummary(meta);

      if (meta.attnPerson) extraArRows.push(['Attention (Contact Person)', String(meta.attnPerson).trim()]);
      if (meta.clientMobile) extraArRows.push(['Mobile No.', String(meta.clientMobile).trim()]);
      if (email) extraArRows.push(['Email Address', email]);
      if (location) extraArRows.push(['Location / Address', location]);
      if (paymentTerms) extraArRows.push(['Payment Terms', paymentTerms]);
      if (paymentRef) extraArRows.push(['Payment Reference', paymentRef]);
      if (sourceRef) extraArRows.push(['Source Order / Quote', sourceRef]);
      if (itemsSummary) extraArRows.push(['Billed Line Items', itemsSummary]);
    }

    return {
      voucherHeading: isAr
        ? 'CUSTOMER INVOICE & RECEIVABLE STATEMENT'
        : 'ACCOUNTS PAYABLE & DISBURSEMENT VOUCHER',
      rows: [
        [
          isAr ? 'Customer / Counterparty' : 'Vendor / Supplier',
          rec.metadata?.counterparty || 'Not specified',
        ],
        ...extraArRows,
        ['Due Date', s.dueDate || 'Not specified'],
        ['Due Schedule Check', dueTiming],
        ['Aging Bucket', s.agingBucket],
        [
          isAr ? 'Gross Invoice Amount' : 'Gross Bill Amount',
          formatPdfPhp(s.total),
        ],
        [
          isAr ? 'Less: Collected / Paid Amount' : 'Less: Disbursed / Paid Amount',
          formatPdfPhp(s.paidAmount),
        ],
        ['Remaining Balance Due', formatPdfPhp(s.balanceDue)],
        ['Account Standing', standing],
      ],
    };
  }

  if (divisionTitle === 'General Ledger (GL)') {
    const isVoid = rec.status === 'Void';
    const side = rec.metadata?.entrySide === 'Credit' ? 'Credit' : 'Debit';
    const amt = isVoid ? 0 : Math.max(0, Number(rec.amount || 0));
    return {
      voucherHeading: 'GENERAL LEDGER JOURNAL ENTRY VOUCHER',
      rows: [
        ['Account Code & Title', rec.metadata?.accountCode || 'Not specified'],
        ['Fiscal Period', rec.metadata?.fiscalPeriod || 'Not specified'],
        ['Entry Side', side === 'Credit' ? 'Credit (CR)' : 'Debit (DR)'],
        ['Debit Posting (DR)', formatPdfPhp(side === 'Debit' ? amt : 0)],
        ['Credit Posting (CR)', formatPdfPhp(side === 'Credit' ? amt : 0)],
        ['Posting Status', isVoid ? 'VOIDED' : rec.status || 'Posted'],
      ],
    };
  }

  if (divisionTitle === 'Payroll Accounting') {
    const p = computePayrollBreakdown(rec);
    const dedRate =
      p.grossPay > 0 ? ((p.deductions / p.grossPay) * 100).toFixed(2) : '0.00';
    return {
      voucherHeading: 'EMPLOYEE PAYROLL & DISBURSEMENT SLIP',
      rows: [
        ['Employee Name', rec.metadata?.employeeName || 'Not specified'],
        ['Pay Period / Cutoff', rec.metadata?.payPeriod || 'Not specified'],
        ['Gross Pay Earnings', formatPdfPhp(p.grossPay)],
        ['Less: Statutory & Other Deductions', formatPdfPhp(p.deductions)],
        ['Effective Deduction Rate', `${dedRate}%`],
        ['Net Take-Home Pay', formatPdfPhp(p.netPay)],
        [
          'Payout Standing',
          p.isVoid
            ? 'VOIDED'
            : rec.status === 'Disbursed' || rec.status === 'Reconciled'
              ? 'DISBURSED / RELEASED'
              : `PENDING (${rec.status || 'Draft'})`,
        ],
      ],
    };
  }

  const v = computeFpaVariance(rec);
  const sign = v.varianceAmount > 0 ? '+' : '';
  const pctSign = v.variancePercent > 0 ? '+' : '';
  let assessment = 'No forecast baseline set';
  if (v.isVoid) {
    assessment = 'VOIDED';
  } else if (v.forecast > 0) {
    if (v.isFavorable) {
      assessment = 'FAVORABLE (Meets or beats plan)';
    } else if (Math.abs(v.variancePercent) >= 10) {
      assessment = 'UNFAVORABLE — FLAGGED (>= 10% deviation)';
    } else {
      assessment = 'UNFAVORABLE — Minor deviation (< 10%)';
    }
  }

  return {
    voucherHeading: 'FP&A FINANCIAL VARIANCE & FORECAST STATEMENT',
    rows: [
      ['Fiscal Period', rec.metadata?.fiscalPeriod || 'Not specified'],
      [
        'Line Classification',
        v.isExpense ? 'Expense / Capital Plan' : 'Revenue / Operational Target',
      ],
      ['Forecast / Target Amount', formatPdfPhp(v.forecast)],
      ['Actual Recorded Amount', formatPdfPhp(v.actual)],
      ['Variance Amount (Actual - Forecast)', `${sign}${formatPdfPhp(v.varianceAmount)}`],
      ['Variance Percentage', `${pctSign}${v.variancePercent.toFixed(2)}%`],
      ['Variance Assessment', assessment],
    ],
  };
}

export const OPERATIONAL_ACCOUNTING_CONFIG = {
  'Accounts Receivable (AR)': {
    slug: 'accounts-receivable',
    title: 'Accounts Receivable (AR)',
    subtitle:
      'Customer billing, incoming collections, balance due & aging follow-up',
    entityLabel: 'Customer Invoice',
    titleLabel: 'Invoice / Project Title',
    titlePlaceholder: 'e.g. Metro Tower — 30 Units ABC Extinguisher Supply',
    amountLabel: 'Invoice Amount (PHP)',
    referencePrefix: 'INV',
    settledStatuses: ['Reconciled', 'Collected'],
    supportsAgingFilter: true,
    autoAgingFromDueDate: true,
    categories: [
      'Fire Extinguishers',
      'Fire Suppression',
      'CCTV & Alarms',
      'Safety & PPE',
      'Refilling & Services',
    ],
    statuses: [
      'Posted',
      'Partial Paid',
      'Reconciled',
      'Overdue',
      'Pending Review',
      'Void',
    ],
    statusTones: {
      Posted: 'info',
      'Partial Paid': 'warning',
      Reconciled: 'success',
      Collected: 'success',
      Overdue: 'danger',
      'Pending Review': 'warning',
      Void: 'neutral',
    },
    extraFields: [
      {
        key: 'counterparty',
        label: 'Customer / Counterparty',
        type: 'text',
        placeholder: 'e.g. ABC Industrial Corp.',
      },
      {
        key: 'dueDate',
        label: 'Due Date',
        type: 'date',
        defaultValue: getNet30DueDate,
        hint: 'Used to auto-calculate Aging Bucket & overdue status.',
      },
      {
        key: 'paidAmount',
        label: 'Paid Amount (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
      {
        key: 'agingBucket',
        label: 'Aging Bucket (Auto)',
        type: 'text',
        readOnly: true,
        defaultValue: 'Current',
        hint: 'Auto-calculated from Due Date.',
      },
    ],
    validateSubmission({ amount, status, meta }) {
      return validateArApSubmission({
        amount,
        status,
        meta,
        settledStatuses: ['Paid', 'Reconciled'],
        entity: 'bill',
      });
    },
    computeKpis(records) {
      let totalBilled = 0;
      let totalCollected = 0;
      let totalOutstanding = 0;
      let overdueCount = 0;
      let overdueAmount = 0;

      records.forEach((rec) => {
        const s = computeLedgerSettlement(rec, ['Reconciled', 'Collected']);
        if (s.isVoid) return;
        totalBilled += s.total;
        totalCollected += s.paidAmount;
        totalOutstanding += s.balanceDue;
        if (s.isOverdue) {
          overdueCount += 1;
          overdueAmount += s.balanceDue;
        }
      });

      return [
        { label: 'Total Billed (AR)', value: formatPhp(totalBilled) },
        {
          label: 'Total Collected',
          value: formatPhp(totalCollected),
          tone: 'success',
        },
        {
          label: 'Outstanding Balance',
          value: formatPhp(totalOutstanding),
          tone: totalOutstanding > 0 ? 'warning' : 'success',
        },
        {
          label: 'Overdue Receivables',
          value: `${overdueCount} (${formatPhp(overdueAmount)})`,
          tone: overdueCount > 0 ? 'danger' : 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      return buildArApRowBadges(rec, ['Reconciled', 'Collected']);
    },
    validateSubmission({ amount, status, meta }) {
      return validateArApSubmission({
        amount,
        status,
        meta,
        settledStatuses: ['Reconciled', 'Collected'],
        entity: 'invoice',
      });
    },
    computeFormPreview(draft) {
      return buildArApFormPreview(draft, ['Reconciled', 'Collected']);
    },
    computeExportSummary(rec) {
      const s = computeLedgerSettlement(rec, ['Reconciled', 'Collected']);
      return {
        balanceDue: s.balanceDue,
        overdueLabel: s.isOverdue
          ? s.daysPastDue > 0
            ? `OVERDUE (${s.daysPastDue}d)`
            : 'OVERDUE'
          : s.balanceDue <= 0 && !s.isVoid
            ? 'SETTLED'
            : 'CURRENT',
      };
    },
    seedRecords: [
      {
        title: 'ABC Industrial Corp — Dry Chemical Batch',
        category: 'Fire Extinguishers',
        referenceNo: 'INV-2026-0101',
        amount: 148500,
        status: 'Partial Paid',
        notes: '25 units 10lbs ABC + wall brackets',
        metadata: {
          counterparty: 'ABC Industrial Corp.',
          dueDate: addDaysToIso(getManilaToday(), -14),
          paidAmount: 50000,
          agingBucket: '30d',
        },
      },
      {
        title: 'Southgate Logistics — FDAS & Smoke Detectors',
        category: 'CCTV & Alarms',
        referenceNo: 'INV-2026-0118',
        amount: 215000,
        status: 'Posted',
        notes: 'Net 30 corporate billing terms',
        metadata: {
          counterparty: 'Southgate Logistics Phils.',
          dueDate: addDaysToIso(getManilaToday(), 16),
          paidAmount: 0,
          agingBucket: 'Current',
        },
      },
    ],
  },

  'Financial Reporting & FP&A': {
    slug: 'financial-reporting',
    title: 'Financial Reporting & FP&A',
    subtitle:
      'Financial planning, cash-flow forecasting, budget targets & actual variance',
    entityLabel: 'FP&A Report Line',
    titleLabel: 'Report / Forecast Line',
    titlePlaceholder: 'e.g. Q4 Fire Suppression Revenue Target',
    amountLabel: 'Actual Amount (PHP)',
    referencePrefix: 'FPA',
    supportsPeriodFilter: true,
    defaultCurrentMonth: true,
    categories: [
      'Fire Suppression',
      'Fire Extinguishers',
      'CCTV & Alarms',
      'Safety & PPE',
      'Refilling & Services',
      'Operating Expense Forecast',
      'Capital Expenditure Plan',
    ],
    statuses: [
      'On Track',
      'Under Review',
      'Variance Flagged',
      'Reconciled',
      'Approved',
      'Void',
    ],
    statusTones: {
      'On Track': 'success',
      'Under Review': 'warning',
      'Variance Flagged': 'danger',
      Reconciled: 'success',
      Approved: 'info',
      Posted: 'info',
      Void: 'neutral',
    },
    extraFields: [
      {
        key: 'fiscalPeriod',
        label: 'Fiscal Period',
        type: 'month',
        defaultValue: getCurrentMonthPeriod,
        hint: 'Accounting month this entry belongs to.',
      },
      {
        key: 'forecastAmount',
        label: 'Forecast Amount (PHP)',
        type: 'number',
        placeholder: '0.00',
        hint: 'Target budget or expected revenue for the period.',
      },
    ],
    validateSubmission({ meta }) {
      if (!String(meta.fiscalPeriod || '').trim()) {
        return 'Please enter a Fiscal Period (e.g. YYYY-MM).';
      }
      const forecast = Math.max(0, Number(meta.forecastAmount || 0));
      if (forecast <= 0) {
        return 'Please enter a Forecast Amount greater than 0.';
      }
      return null;
    },
    exportFields: [
      {
        key: 'fiscalPeriod',
        label: 'Fiscal Period',
        type: 'text',
      },
      {
        key: 'forecastAmount',
        label: 'Forecast Amount (PHP)',
        type: 'number',
      },
      {
        key: 'variancePercent',
        label: 'Variance (%)',
        type: 'percent',
      },
    ],
    finalizePayload({ amount, category, status, meta }) {
      const actual = Math.max(0, Number(amount || 0));
      const forecast = Math.max(0, Number(meta.forecastAmount || 0));
      const variancePercent =
        forecast > 0
          ? Number((((actual - forecast) / forecast) * 100).toFixed(2))
          : 0;
      return {
        amount: actual,
        status,
        category,
        metadata: {
          fiscalPeriod: String(meta.fiscalPeriod || '').trim(),
          forecastAmount: forecast,
          variancePercent,
        },
      };
    },
    computeKpis(records) {
      let totalForecast = 0;
      let totalActual = 0;
      let flaggedCount = 0;

      records.forEach((rec) => {
        const v = computeFpaVariance(rec);
        if (v.isVoid) return;
        totalForecast += v.forecast;
        totalActual += v.actual;
        if (rec.status === 'Variance Flagged' || (!v.isFavorable && Math.abs(v.variancePercent) >= 10)) {
          flaggedCount += 1;
        }
      });

      const netDiff = Number((totalActual - totalForecast).toFixed(2));
      const netPct =
        totalForecast > 0
          ? Number(((netDiff / totalForecast) * 100).toFixed(1))
          : 0;

      return [
        { label: 'Total Forecast', value: formatPhp(totalForecast) },
        {
          label: 'Total Actual',
          value: formatPhp(totalActual),
          tone: 'info',
        },
        {
          label: 'Forecast vs. Actual',
          value: `${netDiff > 0 ? '+' : ''}${formatPhp(netDiff)} (${netPct > 0 ? '+' : ''}${netPct}%)`,
          tone: netDiff >= 0 ? 'success' : 'warning',
        },
        {
          label: 'Flagged Variances',
          value: String(flaggedCount),
          tone: flaggedCount > 0 ? 'danger' : 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      const v = computeFpaVariance(rec);
      if (v.isVoid) return [{ label: 'Voided', tone: 'neutral' }];
      if (v.forecast <= 0) return [];
      const sign = v.varianceAmount > 0 ? '+' : '';
      const pctSign = v.variancePercent > 0 ? '+' : '';
      return [
        {
          label: `Var: ${sign}${formatPhp(v.varianceAmount)} (${pctSign}${v.variancePercent.toFixed(1)}%)`,
          tone: v.tone,
        },
      ];
    },
    computeFormPreview({ amount, category, status, meta }) {
      const draft = {
        amount: Number(amount || 0),
        category,
        status,
        metadata: meta,
      };
      const v = computeFpaVariance(draft);
      if (v.forecast <= 0) return [];
      const sign = v.varianceAmount > 0 ? '+' : '';
      const pctSign = v.variancePercent > 0 ? '+' : '';
      return [
        {
          label: `Variance: ${sign}${formatPhp(v.varianceAmount)} (${pctSign}${v.variancePercent.toFixed(2)}%)`,
          tone: v.tone,
        },
      ];
    },
    seedRecords: [
      {
        title: 'Metro Logistics — FM-200 Suppression Revenue Target',
        category: 'Fire Suppression',
        referenceNo: 'FPA-2026-0102',
        amount: 325000,
        status: 'On Track',
        notes: 'Exceeded monthly clean-agent package forecast',
        metadata: {
          fiscalPeriod: getCurrentMonthPeriod(),
          forecastAmount: 300000,
          variancePercent: 8.33,
        },
      },
      {
        title: 'Q4 Field Delivery & Logistics Expense Plan',
        category: 'Operating Expense Forecast',
        referenceNo: 'FPA-2026-0115',
        amount: 98400,
        status: 'Variance Flagged',
        notes: 'Fuel & rush courier surcharges exceeded target',
        metadata: {
          fiscalPeriod: getCurrentMonthPeriod(),
          forecastAmount: 85000,
          variancePercent: 15.76,
        },
      },
    ],
  },

  'General Ledger (GL)': {
    slug: 'general-ledger',
    title: 'General Ledger (GL)',
    subtitle:
      'Chart of accounts postings, account reconciliations & trial balance check',
    entityLabel: 'Journal Entry',
    titleLabel: 'Journal Entry Description',
    titlePlaceholder: 'e.g. Cash Receipt — Commercial Fire Alarm Installation',
    amountLabel: 'Entry Amount (PHP)',
    referencePrefix: 'GL',
    supportsEntrySideFilter: true,
    supportsPeriodFilter: true,
    categories: [
      'CCTV & Alarms',
      'Fire Extinguishers',
      'Fire Suppression',
      'Safety & PPE',
      'Refilling & Services',
      'Account Reconciliation',
      'Month-End Closing',
    ],
    statuses: ['Posted', 'Pending Review', 'Reconciled', 'Void'],
    statusTones: {
      Posted: 'info',
      'Pending Review': 'warning',
      Reconciled: 'success',
      Void: 'neutral',
    },
    extraFields: [
      {
        key: 'accountCode',
        label: 'Account Code',
        type: 'text',
        placeholder: 'e.g. 1010 — Cash in Bank',
        hint: 'Chart of accounts code (DR/CR must balance).',
      },
      {
        key: 'entrySide',
        label: 'Entry Side',
        type: 'select',
        options: ['Debit', 'Credit'],
      },
      {
        key: 'fiscalPeriod',
        label: 'Fiscal Period',
        type: 'month',
        defaultValue: getCurrentMonthPeriod,
        hint: 'Accounting month this entry belongs to.',
      },
    ],
    validateSubmission({ amount, meta }) {
      if (Math.max(0, Number(amount || 0)) <= 0) {
        return 'Please enter a Journal Entry amount greater than 0.';
      }
      if (!String(meta.accountCode || '').trim()) {
        return 'Please enter an Account Code for this journal entry.';
      }
      return null;
    },
    computeKpis(records) {
      let totalDebits = 0;
      let totalCredits = 0;
      let activeEntries = 0;

      records.forEach((rec) => {
        if (rec.status === 'Void') return;
        activeEntries += 1;
        const amt = Math.max(0, Number(rec.amount || 0));
        if (rec.metadata?.entrySide === 'Credit') {
          totalCredits += amt;
        } else {
          totalDebits += amt;
        }
      });

      const diff = Number(Math.abs(totalDebits - totalCredits).toFixed(2));

      return [
        {
          label: 'Total Debits (DR)',
          value: formatPhp(totalDebits),
          tone: 'info',
        },
        {
          label: 'Total Credits (CR)',
          value: formatPhp(totalCredits),
        },
        {
          label: diff === 0 ? 'Trial Balance Check' : 'Out of Balance',
          value: diff === 0 ? `${formatPhp(0)} (Balanced)` : formatPhp(diff),
          tone: diff === 0 ? 'success' : 'danger',
        },
        {
          label: 'Active GL Postings',
          value: String(activeEntries),
          tone: 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      if (rec.status === 'Void') {
        return [{ label: 'Voided', tone: 'neutral' }];
      }
      const side = rec.metadata?.entrySide || 'Debit';
      const badges = [
        {
          label: side === 'Credit' ? 'Credit (CR)' : 'Debit (DR)',
          tone: side === 'Credit' ? 'success' : 'info',
        },
      ];
      if (rec.metadata?.fiscalPeriod) {
        badges.push({
          label: `Period: ${rec.metadata.fiscalPeriod}`,
          tone: 'neutral',
        });
      }
      return badges;
    },
    computeFormPreview({ amount, meta }) {
      const amt = Math.max(0, Number(amount || 0));
      if (amt <= 0) return [];
      const side = meta.entrySide || 'Debit';
      return [
        {
          label: `${side}: ${formatPhp(amt)}`,
          tone: side === 'Credit' ? 'success' : 'info',
        },
      ];
    },
    seedRecords: [
      {
        title: 'Northport Warehouse — AR Control Posting (DR)',
        category: 'CCTV & Alarms',
        referenceNo: 'GL-2026-0103D',
        amount: 184000,
        status: 'Posted',
        notes: 'Debit to Trade Accounts Receivable',
        metadata: {
          accountCode: '1120 — Accounts Receivable',
          entrySide: 'Debit',
          fiscalPeriod: getCurrentMonthPeriod(),
        },
      },
      {
        title: 'Northport Warehouse — CCTV & FDAS Revenue (CR)',
        category: 'CCTV & Alarms',
        referenceNo: 'GL-2026-0103C',
        amount: 184000,
        status: 'Posted',
        notes: 'Offsetting credit to CCTV & FDAS Sales Revenue',
        metadata: {
          accountCode: '4110 — CCTV & FDAS Revenue',
          entrySide: 'Credit',
          fiscalPeriod: getCurrentMonthPeriod(),
        },
      },
    ],
  },

  'Payroll Accounting': {
    slug: 'payroll-accounting',
    title: 'Payroll Accounting',
    subtitle:
      'Employee wages, statutory deductions (SSS, PhilHealth, Pag-IBIG, WHT) & net pay disbursements',
    entityLabel: 'Payroll Record',
    titleLabel: 'Payroll Batch / Position',
    titlePlaceholder: 'e.g. Semi-Monthly Payroll — Technical & Refilling Team',
    amountLabel: 'Net Pay (PHP)',
    referencePrefix: 'PAY',
    computedAmountFromMeta(meta) {
      const gross = Math.max(0, Number(meta.grossPay || 0));
      const ded = Math.max(0, Number(meta.deductions || 0));
      return Math.max(0, Number((gross - ded).toFixed(2)));
    },
    categories: [
      'Regular Salaries & Wages',
      'Overtime & Field Hazard Pay',
      'Statutory Remittances',
      '13th Month & Benefits',
      'Commission & Incentives',
    ],
    statuses: ['Draft', 'For Approval', 'Approved', 'Disbursed', 'Void'],
    statusTones: {
      Draft: 'neutral',
      'For Approval': 'warning',
      Approved: 'info',
      Disbursed: 'success',
      Reconciled: 'success',
      Void: 'neutral',
    },
    extraFields: [
      {
        key: 'employeeName',
        label: 'Employee Name',
        type: 'text',
        placeholder: 'e.g. Marco Villanueva',
      },
      {
        key: 'payPeriod',
        label: 'Pay Period',
        type: 'text',
        placeholder: `e.g. ${getDefaultPayPeriod()}`,
        defaultValue: getDefaultPayPeriod,
      },
      {
        key: 'grossPay',
        label: 'Gross Pay (PHP)',
        type: 'number',
        placeholder: '0.00',
        hint: 'Net Pay auto-calculates as Gross Pay minus Deductions.',
      },
      {
        key: 'deductions',
        label: 'Deductions (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
    ],
    exportFields: [
      {
        key: 'employeeName',
        label: 'Employee Name',
        type: 'text',
      },
      {
        key: 'payPeriod',
        label: 'Pay Period',
        type: 'text',
      },
      {
        key: 'grossPay',
        label: 'Gross Pay (PHP)',
        type: 'number',
      },
      {
        key: 'deductions',
        label: 'Deductions (PHP)',
        type: 'number',
      },
      {
        key: 'netPay',
        label: 'Net Pay (PHP)',
        type: 'number',
      },
    ],
    validateSubmission({ meta }) {
      if (!String(meta.employeeName || '').trim()) {
        return 'Please enter the Employee Name.';
      }
      const gross = Math.max(0, Number(meta.grossPay || 0));
      const ded = Math.max(0, Number(meta.deductions || 0));
      if (gross <= 0) {
        return 'Please enter a Gross Pay amount greater than 0.';
      }
      if (ded > gross) {
        return 'Total deductions cannot exceed Gross Pay.';
      }
      return null;
    },
    finalizePayload({ category, status, meta }) {
      const grossPay = Math.max(0, Number(meta.grossPay || 0));
      const deductions = Math.max(0, Number(meta.deductions || 0));
      const netPay = Math.max(0, Number((grossPay - deductions).toFixed(2)));
      return {
        amount: netPay,
        category,
        status,
        metadata: {
          employeeName: String(meta.employeeName || '').trim(),
          payPeriod: String(meta.payPeriod || '').trim(),
          grossPay: Number(grossPay.toFixed(2)),
          deductions: Number(deductions.toFixed(2)),
          netPay,
        },
      };
    },
    computeKpis(records) {
      let totalGross = 0;
      let totalDeductions = 0;
      let totalNet = 0;
      let pendingPayouts = 0;

      records.forEach((rec) => {
        const p = computePayrollBreakdown(rec);
        if (p.isVoid) return;
        totalGross += p.grossPay;
        totalDeductions += p.deductions;
        totalNet += p.netPay;
        if (rec.status !== 'Disbursed' && rec.status !== 'Reconciled') {
          pendingPayouts += 1;
        }
      });

      return [
        { label: 'Total Gross Payroll', value: formatPhp(totalGross) },
        {
          label: 'Total Deductions',
          value: formatPhp(totalDeductions),
          tone: 'warning',
        },
        {
          label: 'Total Net Pay',
          value: formatPhp(totalNet),
          tone: 'success',
        },
        {
          label: 'Pending Payouts',
          value: String(pendingPayouts),
          tone: pendingPayouts > 0 ? 'info' : 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      const p = computePayrollBreakdown(rec);
      if (p.isVoid) return [{ label: 'Voided', tone: 'neutral' }];
      const dedPct =
        p.grossPay > 0 ? ((p.deductions / p.grossPay) * 100).toFixed(1) : '0.0';
      return [
        {
          label: `Net Pay: ${formatPhp(p.netPay)}`,
          tone: 'success',
        },
        {
          label: `Deductions: ${dedPct}%`,
          tone: Number(dedPct) > 35 ? 'warning' : 'info',
        },
      ];
    },
    computeFormPreview({ meta }) {
      const gross = Math.max(0, Number(meta.grossPay || 0));
      const ded = Math.max(0, Number(meta.deductions || 0));
      if (gross <= 0 && ded <= 0) return [];
      const net = Math.max(0, Number((gross - ded).toFixed(2)));
      return [
        {
          label: `Net Pay: ${formatPhp(net)}`,
          tone: ded > gross ? 'danger' : 'success',
        },
      ];
    },
    seedRecords: [
      {
        title: 'Lead Fire Suppression Technician — Semi-Monthly Pay',
        category: 'Regular Salaries & Wages',
        referenceNo: 'PAY-2026-1201',
        amount: 33450,
        status: 'Disbursed',
        notes: 'Includes SSS, PhilHealth, Pag-IBIG & WHT deductions',
        metadata: {
          employeeName: 'Marco Villanueva',
          payPeriod: `${getCurrentMonthPeriod()} (1st Cutoff)`,
          grossPay: 38500,
          deductions: 5050,
          netPay: 33450,
        },
      },
      {
        title: 'Accounting & Billing Specialist — Semi-Monthly Pay',
        category: 'Regular Salaries & Wages',
        referenceNo: 'PAY-2026-1202',
        amount: 27900,
        status: 'Approved',
        notes: 'Ready for BDO payroll batch release',
        metadata: {
          employeeName: 'Clarisse Mendoza',
          payPeriod: `${getCurrentMonthPeriod()} (1st Cutoff)`,
          grossPay: 32000,
          deductions: 4100,
          netPay: 27900,
        },
      },
    ],
  },

  'Accounts Payable (AP)': {
    slug: 'accounts-payable',
    title: 'Accounts Payable (AP)',
    subtitle:
      'Supplier bills, disbursement scheduling, balance payable & aging control',
    entityLabel: 'Vendor Bill',
    titleLabel: 'Bill / Procurement Title',
    titlePlaceholder: 'e.g. Cylinder Shells & Monoammonium Phosphate Restock',
    amountLabel: 'Bill Amount (PHP)',
    referencePrefix: 'APV',
    settledStatuses: ['Paid', 'Reconciled'],
    supportsAgingFilter: true,
    autoAgingFromDueDate: true,
    categories: [
      'Safety & PPE',
      'Fire Extinguishers',
      'Fire Suppression',
      'CCTV & Alarms',
      'Refilling & Services',
    ],
    statuses: [
      'Pending Review',
      'Approved',
      'Partial Paid',
      'Paid',
      'Overdue',
      'Void',
    ],
    statusTones: {
      'Pending Review': 'warning',
      Approved: 'info',
      Posted: 'info',
      'Partial Paid': 'warning',
      Paid: 'success',
      Reconciled: 'success',
      Overdue: 'danger',
      Void: 'neutral',
    },
    extraFields: [
      {
        key: 'counterparty',
        label: 'Vendor / Supplier',
        type: 'text',
        placeholder: 'e.g. Harbor Safety Supply Co.',
      },
      {
        key: 'dueDate',
        label: 'Due Date',
        type: 'date',
        defaultValue: getNet30DueDate,
        hint: 'Used to auto-calculate Aging Bucket & overdue status.',
      },
      {
        key: 'paidAmount',
        label: 'Paid Amount (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
      {
        key: 'agingBucket',
        label: 'Aging Bucket (Auto)',
        type: 'text',
        readOnly: true,
        defaultValue: 'Current',
        hint: 'Auto-calculated from Due Date.',
      },
    ],
    validateSubmission({ amount, status, meta }) {
      return validateArApSubmission({
        amount,
        status,
        meta,
        settledStatuses: ['Paid', 'Reconciled'],
        entity: 'bill',
      });
    },
    computeKpis(records) {
      let totalPayables = 0;
      let totalDisbursed = 0;
      let totalBalanceDue = 0;
      let overdueCount = 0;
      let overdueAmount = 0;

      records.forEach((rec) => {
        const s = computeLedgerSettlement(rec, ['Paid', 'Reconciled']);
        if (s.isVoid) return;
        totalPayables += s.total;
        totalDisbursed += s.paidAmount;
        totalBalanceDue += s.balanceDue;
        if (s.isOverdue) {
          overdueCount += 1;
          overdueAmount += s.balanceDue;
        }
      });

      return [
        { label: 'Total Payables (AP)', value: formatPhp(totalPayables) },
        {
          label: 'Total Disbursed',
          value: formatPhp(totalDisbursed),
          tone: 'info',
        },
        {
          label: 'Balance Payable',
          value: formatPhp(totalBalanceDue),
          tone: totalBalanceDue > 0 ? 'warning' : 'success',
        },
        {
          label: 'Overdue Vendor Bills',
          value: `${overdueCount} (${formatPhp(overdueAmount)})`,
          tone: overdueCount > 0 ? 'danger' : 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      return buildArApRowBadges(rec, ['Paid', 'Reconciled']);
    },
    computeFormPreview(draft) {
      return buildArApFormPreview(draft, ['Paid', 'Reconciled']);
    },
    computeExportSummary(rec) {
      const s = computeLedgerSettlement(rec, ['Paid', 'Reconciled']);
      return {
        balanceDue: s.balanceDue,
        overdueLabel: s.isOverdue
          ? s.daysPastDue > 0
            ? `OVERDUE (${s.daysPastDue}d)`
            : 'OVERDUE'
          : s.balanceDue <= 0 && !s.isVoid
            ? 'SETTLED'
            : 'CURRENT',
      };
    },
    seedRecords: [
      {
        title: 'Harbor Safety — PPE Bulk Order',
        category: 'Safety & PPE',
        referenceNo: 'APV-2026-0105',
        amount: 92000,
        status: 'Partial Paid',
        notes: 'Helmets, reflective vests, and fire blankets',
        metadata: {
          counterparty: 'Harbor Safety Supply Co.',
          dueDate: addDaysToIso(getManilaToday(), -9),
          paidAmount: 32000,
          agingBucket: '30d',
        },
      },
      {
        title: 'Pacific Cylinder Works — Seamless CO2 Tanks',
        category: 'Fire Suppression',
        referenceNo: 'APV-2026-0112',
        amount: 164000,
        status: 'Approved',
        notes: 'Scheduled check voucher disbursement',
        metadata: {
          counterparty: 'Pacific Cylinder Works Inc.',
          dueDate: addDaysToIso(getManilaToday(), 12),
          paidAmount: 0,
          agingBucket: 'Current',
        },
      },
    ],
  },
};
