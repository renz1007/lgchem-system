/* ==========================================================================
   LGChem After-Sales Portal — 2-Group / 4-Division Configuration
   Consolidated divisions:
     1. Help Desk & Inquiries
     2. Refilling, Repairs & Maintenance
     3. Installation & Training
     4. Warranties, Returns & Replacements
   Locked metadata contract (docs/technical/api-contract.md):
     customerName, orderRef, priority (Low|Medium|High|Urgent), slaDueDate, assignedTech
   ========================================================================== */

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Urgent'];

const FOLLOW_UP_FEEDBACK_OPTIONS = [
  'N/A',
  'Pending Follow-Up',
  'CSAT 5/5 — Very Satisfied',
  'CSAT 4/5 — Satisfied',
  'Needs Service Recovery',
  'Annual Refill Scheduled',
];

export const AFTER_SALES_CLOSED_STATUSES = new Set([
  'Resolved',
  'Completed',
  'Closed',
  'Replaced',
  'Refunded',
  'Approved',
  'Cancelled',
]);

const DIVISION_ALIAS_MAP = {
  'Help Desk & Inquiries': 'Help Desk & Inquiries',
  'Help Desk & Omnichannel Support': 'Help Desk & Inquiries',
  'Follow-Ups & Feedback': 'Help Desk & Inquiries',
  'Customer Help Desk': 'Help Desk & Inquiries',
  'Refilling, Repairs & Maintenance': 'Refilling, Repairs & Maintenance',
  'Repairs & Maintenance': 'Refilling, Repairs & Maintenance',
  'Installation & Training': 'Installation & Training',
  'Installation & Upgrades': 'Installation & Training',
  'Onboarding & Training': 'Installation & Training',
  'Warranties, Returns & Replacements': 'Warranties, Returns & Replacements',
  'Warranties & Replacements': 'Warranties, Returns & Replacements',
  'Returns & Exchanges': 'Warranties, Returns & Replacements',
};

export function normalizeAfterSalesDivision(division) {
  const clean = String(division || '').trim();
  if (!clean || clean === 'Loyalty & Rewards') return null;
  return DIVISION_ALIAS_MAP[clean] || 'Help Desk & Inquiries';
}

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function isTicketOverdue(rec) {
  if (AFTER_SALES_CLOSED_STATUSES.has(rec.status)) return false;
  const due = rec.metadata?.slaDueDate;
  if (!due) return false;
  const today = new Date().toISOString().slice(0, 10);
  return String(due) < today;
}

export function computeAfterSalesKpis(records, valueLabel = 'Service Value') {
  const total = records.length;
  const openCount = records.filter(
    (r) => !AFTER_SALES_CLOSED_STATUSES.has(r.status)
  ).length;
  const closedCount = total - openCount;
  const overdueCount = records.filter(isTicketOverdue).length;
  const resolutionRate = total > 0 ? Math.round((closedCount / total) * 100) : 0;
  const totalAmount = records.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return [
    {
      label: 'Open Tickets',
      value: String(openCount),
      tone: openCount > 0 ? 'warning' : 'success',
    },
    {
      label: 'SLA Overdue',
      value: String(overdueCount),
      tone: overdueCount > 0 ? 'danger' : 'success',
    },
    {
      label: 'Resolution Rate',
      value: `${resolutionRate}%`,
      tone:
        resolutionRate >= 75
          ? 'success'
          : resolutionRate >= 40
            ? 'info'
            : 'warning',
    },
    {
      label: valueLabel,
      value: formatPhp(totalAmount),
      tone: 'info',
    },
  ];
}

export function computeAfterSalesRowBadges(rec) {
  const badges = [];
  const priority = rec.metadata?.priority;
  if (priority) {
    const toneMap = {
      Urgent: 'danger',
      High: 'warning',
      Medium: 'info',
      Low: 'neutral',
    };
    badges.push({
      label: `Priority: ${priority}`,
      tone: toneMap[priority] || 'neutral',
    });
  }

  if (isTicketOverdue(rec)) {
    badges.push({ label: 'SLA Overdue', tone: 'danger' });
  } else if (
    !AFTER_SALES_CLOSED_STATUSES.has(rec.status) &&
    rec.metadata?.slaDueDate
  ) {
    badges.push({ label: 'SLA On Track', tone: 'success' });
  }

  const feedback = rec.metadata?.followUpFeedback;
  if (feedback && feedback !== 'N/A') {
    const tone = /5\/5|4\/5|scheduled/i.test(feedback)
      ? 'success'
      : /recovery/i.test(feedback)
        ? 'danger'
        : 'info';
    badges.push({ label: feedback, tone });
  }

  return badges;
}

const SHARED_EXTRA_FIELDS = [
  {
    key: 'customerName',
    label: 'Customer / Account',
    type: 'text',
    placeholder: 'e.g. Commercial Facility Client',
  },
  {
    key: 'orderRef',
    label: 'Order Ref #',
    type: 'text',
    placeholder: 'e.g. ORD-2026-1042',
  },
  {
    key: 'priority',
    label: 'Priority',
    type: 'select',
    options: PRIORITY_OPTIONS,
  },
  {
    key: 'slaDueDate',
    label: 'SLA Due Date',
    type: 'date',
  },
  {
    key: 'assignedTech',
    label: 'Assigned Technician / Rep',
    type: 'text',
    placeholder: 'e.g. After-Sales Tech Team A',
  },
];

export const AFTER_SALES_CONFIG = {
  'Help Desk & Inquiries': {
    slug: 'help-desk-inquiries',
    title: 'Help Desk & Inquiries',
    subtitle:
      'Handle customer inquiries, storefront follow-ups, BFP documentation requests, and optional post-resolution client feedback with SLA tracking.',
    entityLabel: 'Support Ticket',
    referencePrefix: 'HD',
    titleLabel: 'Ticket / Inquiry Subject',
    titlePlaceholder: 'e.g. Pressure gauge inspection inquiry for ABC Dry Chem',
    amountLabel: 'Service Fee (PHP)',
    valueKpiLabel: 'Billable Support',
    categories: [
      'Order Status Follow-Up',
      'General Inquiry',
      'Product Usage Support',
      'BFP Compliance Documentation',
      'Technical Escalation',
      'Post-Delivery Check-In',
      'CSAT Survey Follow-Up',
      'Annual Refill Reminder',
    ],
    statuses: [
      'Open',
      'In Progress',
      'Pending Customer',
      'Resolved',
      'Closed',
    ],
    statusTones: {
      Open: 'warning',
      'In Progress': 'info',
      'Pending Customer': 'neutral',
      Resolved: 'success',
      Closed: 'success',
    },
    extraFields: [
      ...SHARED_EXTRA_FIELDS,
      {
        key: 'followUpFeedback',
        label: 'Follow-Up / Client Feedback (Optional)',
        type: 'select',
        options: FOLLOW_UP_FEEDBACK_OPTIONS,
      },
    ],
    seedRecords: [],
  },

  'Refilling, Repairs & Maintenance': {
    slug: 'refilling-repairs',
    title: 'Refilling, Repairs & Maintenance',
    subtitle:
      'Manage cylinder refilling & recharging, hydrostatic testing, valve/hose repairs, and preventive maintenance (1y–2y refilled warranty).',
    entityLabel: 'Service Job',
    referencePrefix: 'RPL',
    titleLabel: 'Refilling / Maintenance Job',
    titlePlaceholder: 'e.g. Refill 10× 10lbs ABC Dry Chem + hydrostatic test',
    amountLabel: 'Service Amount (PHP)',
    valueKpiLabel: 'Refill & Repair Value',
    categories: [
      'Refilling & Recharging',
      'Hydrostatic Testing',
      'Valve / Gauge Replacement',
      'FDAS Preventive Maintenance',
      'Fire Pump Servicing',
    ],
    statuses: [
      'Open',
      'Picked Up',
      'In Refilling / Repair',
      'Ready for Delivery',
      'Completed',
    ],
    statusTones: {
      Open: 'warning',
      'Picked Up': 'info',
      'In Refilling / Repair': 'info',
      'Ready for Delivery': 'warning',
      Completed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [],
  },

  'Installation & Training': {
    slug: 'installation-training',
    title: 'Installation & Training',
    subtitle:
      'Schedule on-site installations, system upgrades, FDAS commissioning, fire extinguisher PASS demos, and workplace safety onboarding.',
    entityLabel: 'Field / Training Job',
    referencePrefix: 'INST',
    titleLabel: 'Installation, Upgrade, or Training Scope',
    titlePlaceholder:
      'e.g. Wall-mount 12 FirePro units & conduct staff PASS demo',
    amountLabel: 'Project / Training Fee (PHP)',
    valueKpiLabel: 'Installation & Training Value',
    categories: [
      'Installation',
      'Upgrade',
      'Onboarding & Training',
      'FDAS Commissioning',
      'Fire Extinguisher PASS Demo',
    ],
    statuses: ['Open', 'Site Survey', 'Scheduled', 'In Progress', 'Completed'],
    statusTones: {
      Open: 'warning',
      'Site Survey': 'info',
      Scheduled: 'info',
      'In Progress': 'warning',
      Completed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [],
  },

  'Warranties, Returns & Replacements': {
    slug: 'warranties-returns',
    title: 'Warranties, Returns & Replacements',
    subtitle:
      'Validate brand-new (2y–5y) and refilled (1y–2y) warranty claims, process returns (RMA), and authorize unit exchanges or replacements.',
    entityLabel: 'Claim / RMA Request',
    referencePrefix: 'WRN',
    titleLabel: 'Claim, Return, or Replacement Summary',
    titlePlaceholder:
      'e.g. Premature pressure loss under 5y HFC-236fa warranty',
    amountLabel: 'Claim / RMA Value (PHP)',
    valueKpiLabel: 'Warranty & RMA Value',
    categories: [
      'Warranty Claim',
      'Return',
      'Exchange / Replacement',
    ],
    requestTypeFilters: [
      { key: 'all', label: 'All Types' },
      { key: 'Warranty Claim', label: 'Warranty Claim' },
      { key: 'Return', label: 'Return' },
      { key: 'Exchange / Replacement', label: 'Exchange / Replacement' },
    ],
    statuses: [
      'Open',
      'Verifying Coverage',
      'Inspecting',
      'Approved',
      'Replaced',
      'Refunded',
      'Closed',
    ],
    statusTones: {
      Open: 'warning',
      'Verifying Coverage': 'info',
      Inspecting: 'info',
      Approved: 'info',
      Replaced: 'success',
      Refunded: 'success',
      Closed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [],
  },
};
