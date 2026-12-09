function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export const SPECIALIZED_ACCOUNTING_CONFIG = {
  'Cost Accounting': {
    slug: 'cost-accounting',
    title: 'Cost Accounting',
    subtitle: 'Product & batch unit costing, standard vs. actual variance',
    entityLabel: 'Cost Sheet',
    titleLabel: 'Product / Batch',
    titlePlaceholder: 'e.g. 10lbs ABC Dry Chemical Batch #14',
    amountLabel: 'Actual Cost (PHP)',
    referencePrefix: 'COST',
    categories: [
      'Raw Materials',
      'Direct Labor',
      'Manufacturing Overhead',
      'Freight & Logistics',
      'Packaging & Labeling',
    ],
    statuses: ['Estimated', 'In Production', 'Finalized', 'Variance Flagged'],
    statusTones: {
      Estimated: 'info',
      'In Production': 'warning',
      Finalized: 'success',
      'Variance Flagged': 'danger',
    },
    extraFields: [
      {
        key: 'costCenter',
        label: 'Cost Center',
        type: 'text',
        placeholder: 'e.g. Plant A — Filling Line',
      },
      {
        key: 'standardCost',
        label: 'Standard Cost (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
      {
        key: 'unitsProduced',
        label: 'Units / Qty',
        type: 'number',
        placeholder: '100',
      },
    ],
    computeKpis(records) {
      const totalActual = records.reduce((s, r) => s + Number(r.amount || 0), 0);
      const totalVariance = records.reduce((s, r) => {
        const std = Number(r.metadata?.standardCost || 0);
        return s + (std > 0 ? Number(r.amount || 0) - std : 0);
      }, 0);
      const flagged = records.filter((r) => r.status === 'Variance Flagged').length;
      return [
        { label: 'Total Production Cost', value: formatPhp(totalActual) },
        {
          label: 'Net Cost Variance',
          value: `${totalVariance > 0 ? '+' : ''}${formatPhp(totalVariance)}`,
          tone: totalVariance > 0 ? 'danger' : 'success',
        },
        {
          label: 'Variance Flagged',
          value: String(flagged),
          tone: flagged > 0 ? 'danger' : 'success',
        },
      ];
    },
    computeRowBadges(rec) {
      const badges = [];
      const actual = Number(rec.amount || 0);
      const units = Number(rec.metadata?.unitsProduced || 0);
      const std = Number(rec.metadata?.standardCost || 0);
      if (units > 0) {
        badges.push({
          label: `Unit: ${formatPhp(actual / units)}`,
          tone: 'info',
        });
      }
      if (std > 0) {
        const diff = actual - std;
        badges.push({
          label: `Var: ${diff > 0 ? '+' : ''}${formatPhp(diff)}`,
          tone: diff > 0 ? 'danger' : 'success',
        });
      }
      return badges;
    },
    seedRecords: [
      {
        title: '10lbs ABC Dry Chemical — Batch #2026-14',
        category: 'Raw Materials',
        referenceNo: 'COST-2026-014',
        amount: 148500,
        status: 'Finalized',
        notes: 'Cylinder shells, monoammonium phosphate & valves',
        metadata: {
          costCenter: 'Plant A — Filling Line',
          standardCost: 145000,
          unitsProduced: 250,
        },
      },
      {
        title: 'FM-200 Clean Agent — Import Freight Allocation',
        category: 'Freight & Logistics',
        referenceNo: 'COST-2026-015',
        amount: 62400,
        status: 'Variance Flagged',
        notes: 'Port demurrage surcharge increased landed cost',
        metadata: {
          costCenter: 'Warehouse — Suppression',
          standardCost: 54000,
          unitsProduced: 40,
        },
      },
    ],
  },

  'Financial Accounting': {
    slug: 'financial-accounting',
    title: 'Financial Accounting',
    subtitle: 'Period-end close, adjusting entries & statutory PFRS reporting',
    entityLabel: 'Adjusting Entry',
    titleLabel: 'Entry Description',
    titlePlaceholder: 'e.g. Monthly Depreciation — Warehouse Equipment',
    amountLabel: 'Amount (PHP)',
    referencePrefix: 'FIN',
    categories: [
      'Accrual Entry',
      'Depreciation & Amortization',
      'Prepaid Expense',
      'Reclassification',
      'Period-End Closing',
    ],
    statuses: ['Draft', 'For Review', 'Posted', 'Closed'],
    statusTones: {
      Draft: 'neutral',
      'For Review': 'warning',
      Posted: 'success',
      Closed: 'info',
    },
    extraFields: [
      {
        key: 'accountCode',
        label: 'Account Code',
        type: 'text',
        placeholder: 'e.g. 5210 — Depreciation',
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
        type: 'text',
        placeholder: 'e.g. 2026-12',
      },
    ],
    computeKpis(records) {
      let debits = 0;
      let credits = 0;
      records.forEach((r) => {
        const amt = Number(r.amount || 0);
        if (r.metadata?.entrySide === 'Credit') credits += amt;
        else debits += amt;
      });
      const diff = Math.abs(debits - credits);
      return [
        { label: 'Total Debits', value: formatPhp(debits) },
        { label: 'Total Credits', value: formatPhp(credits) },
        {
          label: diff === 0 ? 'Balanced Entry' : 'Out of Balance',
          value: diff === 0 ? `${formatPhp(0)} (Balanced)` : formatPhp(diff),
          tone: diff === 0 ? 'success' : 'danger',
        },
      ];
    },
    computeRowBadges(rec) {
      const side = rec.metadata?.entrySide;
      if (!side) return [];
      return [
        {
          label: side,
          tone: side === 'Debit' ? 'info' : 'neutral',
        },
      ];
    },
    seedRecords: [
      {
        title: 'December Warehouse Equipment Depreciation',
        category: 'Depreciation & Amortization',
        referenceNo: 'FIN-2026-081',
        amount: 42500,
        status: 'Posted',
        notes: 'Straight-line monthly allocation',
        metadata: {
          accountCode: '5210 — Depreciation Expense',
          entrySide: 'Debit',
          fiscalPeriod: '2026-12',
        },
      },
      {
        title: 'Accrued Utilities & Plant Power — December',
        category: 'Accrual Entry',
        referenceNo: 'FIN-2026-082',
        amount: 42500,
        status: 'For Review',
        notes: 'Offsetting accrual payable for month-end close',
        metadata: {
          accountCode: '2140 — Accrued Expenses',
          entrySide: 'Credit',
          fiscalPeriod: '2026-12',
        },
      },
    ],
  },

  'Internal Audit & Controls': {
    slug: 'internal-audit',
    title: 'Internal Audit & Controls',
    subtitle: 'Control testing, compliance findings & remediation tracking',
    entityLabel: 'Audit Finding',
    titleLabel: 'Control / Finding Title',
    titlePlaceholder: 'e.g. Dual sign-off check on inventory write-offs',
    amountLabel: 'Exposure / Impact (PHP)',
    referencePrefix: 'AUD',
    categories: [
      'Inventory Controls',
      'AR / AP Matching',
      'Payroll Verification',
      'Cash & Petty Cash',
      'IT & Access Controls',
    ],
    statuses: ['Open', 'Under Review', 'Remediation', 'Closed'],
    statusTones: {
      Open: 'danger',
      'Under Review': 'warning',
      Remediation: 'info',
      Closed: 'success',
    },
    extraFields: [
      {
        key: 'auditArea',
        label: 'Department Audited',
        type: 'text',
        placeholder: 'e.g. Warehouse / Logistics',
      },
      {
        key: 'severity',
        label: 'Risk Severity',
        type: 'select',
        options: ['Low', 'Medium', 'High', 'Critical'],
      },
      {
        key: 'targetCloseDate',
        label: 'Target Closure',
        type: 'date',
      },
    ],
    computeKpis(records) {
      const openCount = records.filter((r) => r.status !== 'Closed').length;
      const highRisk = records.filter((r) =>
        ['High', 'Critical'].includes(r.metadata?.severity)
      ).length;
      const closedCount = records.filter((r) => r.status === 'Closed').length;
      return [
        {
          label: 'Open Findings',
          value: String(openCount),
          tone: openCount > 0 ? 'warning' : 'success',
        },
        {
          label: 'High / Critical Risks',
          value: String(highRisk),
          tone: highRisk > 0 ? 'danger' : 'success',
        },
        { label: 'Closed Findings', value: String(closedCount), tone: 'success' },
      ];
    },
    computeRowBadges(rec) {
      const badges = [];
      const sev = rec.metadata?.severity;
      if (sev) {
        const sevTone =
          sev === 'Critical' || sev === 'High'
            ? 'danger'
            : sev === 'Medium'
              ? 'warning'
              : 'info';
        badges.push({ label: `${sev} Risk`, tone: sevTone });
      }
      const due = rec.metadata?.targetCloseDate;
      const today = new Date().toISOString().slice(0, 10);
      if (due && rec.status !== 'Closed' && due < today) {
        badges.push({ label: 'Overdue', tone: 'danger' });
      }
      return badges;
    },
    seedRecords: [
      {
        title: 'Hydrostatic Cylinder Serial Tag Reconciliation',
        category: 'Inventory Controls',
        referenceNo: 'AUD-2026-019',
        amount: 28000,
        status: 'Remediation',
        notes: '3 returned cylinders lacked updated inspection tags',
        metadata: {
          auditArea: 'After-Sales & Refilling',
          severity: 'Medium',
          targetCloseDate: '2026-12-20',
        },
      },
      {
        title: 'Quarterly Petty Cash Surprise Count',
        category: 'Cash & Petty Cash',
        referenceNo: 'AUD-2026-020',
        amount: 0,
        status: 'Closed',
        notes: 'All vouchers matched custodian balance',
        metadata: {
          auditArea: 'Accounting & Treasury',
          severity: 'Low',
          targetCloseDate: '2026-12-05',
        },
      },
    ],
  },

  'Managerial Accounting': {
    slug: 'managerial-accounting',
    title: 'Managerial Accounting',
    subtitle: 'Departmental budgets, spend variance & margin analysis',
    entityLabel: 'Budget Analysis',
    titleLabel: 'Program / Line Item',
    titlePlaceholder: 'e.g. Q4 Industrial Sales Field Operations',
    amountLabel: 'Actual Spend (PHP)',
    referencePrefix: 'MGT',
    categories: [
      'Department Budget',
      'Product Line Margin',
      'Branch Profitability',
      'Capital Expenditure',
      'Break-Even Review',
    ],
    statuses: ['On Track', 'Under Review', 'Over Budget', 'Approved'],
    statusTones: {
      'On Track': 'success',
      'Under Review': 'warning',
      'Over Budget': 'danger',
      Approved: 'info',
    },
    extraFields: [
      {
        key: 'departmentLine',
        label: 'Department / Line',
        type: 'text',
        placeholder: 'e.g. Fire Suppression Division',
      },
      {
        key: 'budgetedAmount',
        label: 'Budgeted (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
      {
        key: 'marginPercent',
        label: 'Target Margin (%)',
        type: 'number',
        placeholder: '28',
      },
    ],
    computeKpis(records) {
      const totalBudget = records.reduce(
        (s, r) => s + Number(r.metadata?.budgetedAmount || 0),
        0
      );
      const totalActual = records.reduce((s, r) => s + Number(r.amount || 0), 0);
      const utilNum = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;
      const utilTone =
        utilNum > 100 ? 'danger' : utilNum >= 90 ? 'warning' : 'success';
      return [
        { label: 'Total Budgeted', value: formatPhp(totalBudget) },
        { label: 'Actual Spend', value: formatPhp(totalActual) },
        {
          label: 'Budget Utilization',
          value: `${utilNum.toFixed(1)}%`,
          tone: utilTone,
        },
      ];
    },
    computeRowBadges(rec) {
      const budget = Number(rec.metadata?.budgetedAmount || 0);
      const actual = Number(rec.amount || 0);
      if (budget <= 0) return [];
      const pct = ((actual - budget) / budget) * 100;
      return [
        {
          label: `${pct > 0 ? '+' : ''}${pct.toFixed(1)}% vs Budget`,
          tone: pct > 0 ? 'danger' : 'success',
        },
      ];
    },
    seedRecords: [
      {
        title: 'Fire Suppression Division — Q4 Operating Budget',
        category: 'Department Budget',
        referenceNo: 'MGT-2026-031',
        amount: 218000,
        status: 'On Track',
        notes: 'Within 92% of quarterly allocation',
        metadata: {
          departmentLine: 'Fire Suppression',
          budgetedAmount: 240000,
          marginPercent: 31,
        },
      },
      {
        title: 'PPE & Safety Gear — Promotional Bundle Margin',
        category: 'Product Line Margin',
        referenceNo: 'MGT-2026-032',
        amount: 164000,
        status: 'Over Budget',
        notes: 'Packaging & rush delivery exceeded Q4 promo cap',
        metadata: {
          departmentLine: 'Safety & PPE',
          budgetedAmount: 150000,
          marginPercent: 24,
        },
      },
    ],
  },

  'Tax Accounting': {
    slug: 'tax-accounting',
    title: 'Tax Accounting',
    subtitle: 'BIR filings, VAT input/output, withholding taxes & deadlines',
    entityLabel: 'Tax Filing',
    titleLabel: 'Filing / Return Title',
    titlePlaceholder: 'e.g. Monthly Value-Added Tax Declaration (2550M)',
    amountLabel: 'Tax Due (PHP)',
    referencePrefix: 'TAX',
    categories: [
      'VAT (Output / Input)',
      'Expanded Withholding Tax',
      'Compensation Withholding',
      'Corporate Income Tax',
      'Documentary Stamp Tax',
    ],
    statuses: ['For Filing', 'Filed', 'Paid', 'Overdue'],
    statusTones: {
      'For Filing': 'warning',
      Filed: 'info',
      Paid: 'success',
      Overdue: 'danger',
    },
    extraFields: [
      {
        key: 'birForm',
        label: 'BIR Form',
        type: 'text',
        placeholder: 'e.g. 2550M / 1601-C / 1702Q',
      },
      {
        key: 'taxableBase',
        label: 'Taxable Base (PHP)',
        type: 'number',
        placeholder: '0.00',
      },
      {
        key: 'filingDeadline',
        label: 'Filing Deadline',
        type: 'date',
      },
    ],
    computeKpis(records) {
      const totalDue = records
        .filter((r) => r.status !== 'Paid')
        .reduce((s, r) => s + Number(r.amount || 0), 0);
      const pendingFilings = records.filter(
        (r) => r.status === 'For Filing' || r.status === 'Overdue'
      ).length;
      const paidYtd = records
        .filter((r) => r.status === 'Paid')
        .reduce((s, r) => s + Number(r.amount || 0), 0);
      return [
        {
          label: 'Outstanding Tax Due',
          value: formatPhp(totalDue),
          tone: totalDue > 0 ? 'warning' : 'success',
        },
        {
          label: 'Pending / Overdue Filings',
          value: String(pendingFilings),
          tone: pendingFilings > 0 ? 'danger' : 'success',
        },
        { label: 'Paid YTD', value: formatPhp(paidYtd), tone: 'success' },
      ];
    },
    computeRowBadges(rec) {
      const deadline = rec.metadata?.filingDeadline;
      if (!deadline || rec.status === 'Paid') return [];
      const today = new Date();
      const todayStr = today.toISOString().slice(0, 10);
      if (deadline < todayStr) {
        return [{ label: 'Past Deadline', tone: 'danger' }];
      }
      const diffDays = Math.ceil(
        (new Date(`${deadline}T00:00:00`) - new Date(`${todayStr}T00:00:00`)) /
          86400000
      );
      if (diffDays <= 7) {
        return [{ label: `Due in ${diffDays}d`, tone: 'warning' }];
      }
      return [];
    },
    seedRecords: [
      {
        title: 'Monthly Value-Added Tax Return — November 2026',
        category: 'VAT (Output / Input)',
        referenceNo: 'TAX-2026-112',
        amount: 84600,
        status: 'For Filing',
        notes: 'Net output VAT after supplier input tax credits',
        metadata: {
          birForm: 'BIR Form 2550M',
          taxableBase: 705000,
          filingDeadline: '2026-12-20',
        },
      },
      {
        title: 'Withholding Tax on Compensation — November 2026',
        category: 'Compensation Withholding',
        referenceNo: 'TAX-2026-110',
        amount: 36200,
        status: 'Paid',
        notes: 'eFPS payment confirmed',
        metadata: {
          birForm: 'BIR Form 1601-C',
          taxableBase: 410000,
          filingDeadline: '2026-12-10',
        },
      },
    ],
  },
};
