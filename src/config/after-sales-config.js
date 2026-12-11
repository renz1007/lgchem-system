/* ==========================================================================
   LGChem After-Sales Portal — 8-Division Configuration (US-2.3)
   Locked metadata contract (docs/api-contract.md):
     customerName, orderRef, priority (Low|Medium|High|Urgent), slaDueDate, assignedTech
   ========================================================================== */

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Urgent'];

const CLOSED_STATUSES = new Set([
  'Resolved',
  'Completed',
  'Closed',
  'Replaced',
  'Refunded',
  'Approved',
]);

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function isTicketOverdue(rec) {
  if (CLOSED_STATUSES.has(rec.status)) return false;
  const due = rec.metadata?.slaDueDate;
  if (!due) return false;
  const today = new Date().toISOString().slice(0, 10);
  return String(due) < today;
}

export function computeAfterSalesKpis(records, valueLabel = 'Service Value') {
  const total = records.length;
  const openCount = records.filter((r) => !CLOSED_STATUSES.has(r.status)).length;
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
  } else if (!CLOSED_STATUSES.has(rec.status) && rec.metadata?.slaDueDate) {
    badges.push({ label: 'SLA On Track', tone: 'success' });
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
  'Help Desk & Omnichannel Support': {
    slug: 'help-desk-support',
    title: 'Help Desk & Omnichannel Support',
    subtitle:
      'Log and resolve customer inquiries across phone, email, storefront chat, and portal tickets with SLA tracking.',
    entityLabel: 'Support Ticket',
    referencePrefix: 'HD',
    titleLabel: 'Ticket Subject',
    titlePlaceholder: 'e.g. Pressure gauge inspection inquiry for ABC Dry Chem',
    amountLabel: 'Service Fee (PHP)',
    valueKpiLabel: 'Billable Support',
    categories: [
      'General Inquiry',
      'Product Usage Support',
      'Order Status Follow-Up',
      'BFP Compliance Documentation',
      'Technical Escalation',
    ],
    statuses: ['Open', 'In Progress', 'Pending Customer', 'Resolved', 'Closed'],
    statusTones: {
      Open: 'warning',
      'In Progress': 'info',
      'Pending Customer': 'neutral',
      Resolved: 'success',
      Closed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'BFP FSIC Certificate & PS Mark Copy Request',
        category: 'BFP Compliance Documentation',
        referenceNo: 'HD-202601',
        amount: 0,
        status: 'Open',
        recordDate: daysFromToday(-2),
        notes: 'Client requested DTI/BPS PS certification copy for annual BFP renewal.',
        metadata: {
          customerName: 'Metro Logistics Warehouse',
          orderRef: 'ORD-2026-1042',
          priority: 'High',
          slaDueDate: daysFromToday(1),
          assignedTech: 'Support Desk — Team A',
        },
      },
      {
        title: 'Storefront Order Delivery Schedule Confirmation',
        category: 'Order Status Follow-Up',
        referenceNo: 'HD-202602',
        amount: 0,
        status: 'Resolved',
        recordDate: daysFromToday(-4),
        notes: 'Confirmed Alabang dispatch schedule and emailed waybill.',
        metadata: {
          customerName: 'Southview Commercial Suites',
          orderRef: 'ORD-2026-1089',
          priority: 'Medium',
          slaDueDate: daysFromToday(-1),
          assignedTech: 'Support Desk — Team B',
        },
      },
    ],
  },

  'Onboarding & Training': {
    slug: 'onboarding-training',
    title: 'Onboarding & Training',
    subtitle:
      'Coordinate fire extinguisher handling demos, FDAS control panel orientations, and workplace fire-safety briefings.',
    entityLabel: 'Training Session',
    referencePrefix: 'TRN',
    titleLabel: 'Training / Orientation Title',
    titlePlaceholder: 'e.g. On-site PASS Fire Extinguisher Drill & Demo',
    amountLabel: 'Training Fee (PHP)',
    valueKpiLabel: 'Training Value',
    categories: [
      'Onboarding & Training',
      'Fire Extinguisher PASS Demo',
      'FDAS Panel Orientation',
      'Kitchen Suppression Briefing',
      'Annual Safety Refresher',
    ],
    statuses: ['Scheduled', 'Open', 'In Progress', 'Completed', 'Cancelled'],
    statusTones: {
      Scheduled: 'info',
      Open: 'warning',
      'In Progress': 'info',
      Completed: 'success',
      Cancelled: 'danger',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'Fire Extinguisher PASS Demo & Safety Orientation (25 Staff)',
        category: 'Fire Extinguisher PASS Demo',
        referenceNo: 'TRN-202601',
        amount: 3500,
        status: 'Scheduled',
        recordDate: daysFromToday(-1),
        notes: 'Includes live demo of Dry Chemical and CO₂ units for building safety officers.',
        metadata: {
          customerName: 'Laguna Industrial Park Tenant',
          orderRef: 'ORD-2026-1042',
          priority: 'Medium',
          slaDueDate: daysFromToday(4),
          assignedTech: 'Safety Trainer — Ops Unit',
        },
      },
      {
        title: 'FDAS Control Panel Handover & Walkthrough',
        category: 'FDAS Panel Orientation',
        referenceNo: 'TRN-202602',
        amount: 0,
        status: 'Completed',
        recordDate: daysFromToday(-7),
        notes: 'Completed post-commissioning training for facility engineers.',
        metadata: {
          customerName: 'Cavite Cold Storage Facility',
          orderRef: 'ORD-2026-0991',
          priority: 'Low',
          slaDueDate: daysFromToday(-3),
          assignedTech: 'Engineering Training Lead',
        },
      },
    ],
  },

  'Follow-Ups & Feedback': {
    slug: 'follow-ups-feedback',
    title: 'Follow-Ups & Feedback',
    subtitle:
      'Track post-delivery check-ins, customer satisfaction (CSAT) surveys, and annual cylinder inspection reminders.',
    entityLabel: 'Follow-Up Log',
    referencePrefix: 'FUP',
    titleLabel: 'Follow-Up Summary',
    titlePlaceholder: 'e.g. 30-day post-installation check-in & CSAT call',
    amountLabel: 'Renewal Opportunity (PHP)',
    valueKpiLabel: 'Pipeline Value',
    categories: [
      'Post-Delivery Check-In',
      'CSAT Survey Follow-Up',
      'Annual Refill Reminder',
      'Preventive Maintenance Check',
      'Service Recovery Call',
    ],
    statuses: ['Open', 'Scheduled', 'Awaiting Reply', 'Completed', 'Closed'],
    statusTones: {
      Open: 'warning',
      Scheduled: 'info',
      'Awaiting Reply': 'neutral',
      Completed: 'success',
      Closed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'Annual Dry Chemical Refill & Pressure Check Reminder',
        category: 'Annual Refill Reminder',
        referenceNo: 'FUP-202601',
        amount: 14500,
        status: 'Open',
        recordDate: daysFromToday(-3),
        notes: '18 units due for annual inspection and recharge next month.',
        metadata: {
          customerName: 'Alabang Corporate Building Admin',
          orderRef: 'ORD-2025-0814',
          priority: 'High',
          slaDueDate: daysFromToday(-1),
          assignedTech: 'Retention Specialist A',
        },
      },
      {
        title: 'Post-Delivery Satisfaction Survey (5/5 CSAT)',
        category: 'CSAT Survey Follow-Up',
        referenceNo: 'FUP-202602',
        amount: 0,
        status: 'Completed',
        recordDate: daysFromToday(-5),
        notes: 'Client praised fast delivery and clean mounting hardware.',
        metadata: {
          customerName: 'BGC Retail Office',
          orderRef: 'ORD-2026-1042',
          priority: 'Low',
          slaDueDate: daysFromToday(-2),
          assignedTech: 'Retention Specialist B',
        },
      },
    ],
  },

  'Loyalty & Rewards': {
    slug: 'loyalty-rewards',
    title: 'Loyalty & Rewards',
    subtitle:
      'Manage corporate repeat-client discounts, referral rewards, and annual maintenance contract (AMC) loyalty perks.',
    entityLabel: 'Loyalty Entry',
    referencePrefix: 'LOY',
    titleLabel: 'Reward / Partner Program Entry',
    titlePlaceholder: 'e.g. Partner referral voucher redemption for bulk order',
    amountLabel: 'Reward / Credit Value (PHP)',
    valueKpiLabel: 'Total Rewards Value',
    categories: [
      'Referral Code Reward',
      'Corporate Volume Rebate',
      'AMC Renewal Perk',
      'Complimentary Inspection Voucher',
      'VIP Account Tier',
    ],
    statuses: ['Open', 'Under Review', 'Approved', 'Completed', 'Closed'],
    statusTones: {
      Open: 'warning',
      'Under Review': 'info',
      Approved: 'success',
      Completed: 'success',
      Closed: 'neutral',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'Partner Referral Credit — Bulk Extinguisher Order',
        category: 'Referral Code Reward',
        referenceNo: 'LOY-202601',
        amount: 1500,
        status: 'Approved',
        recordDate: daysFromToday(-3),
        notes: 'Verified referral code applied to 15-unit commercial order.',
        metadata: {
          customerName: 'LGChem Demo Customer',
          orderRef: 'ORD-2026-1042',
          priority: 'Low',
          slaDueDate: daysFromToday(2),
          assignedTech: 'Customer Engagement Lead',
        },
      },
      {
        title: 'Annual Maintenance Contract (AMC) Loyalty Inspection Perk',
        category: 'AMC Renewal Perk',
        referenceNo: 'LOY-202602',
        amount: 2500,
        status: 'Open',
        recordDate: daysFromToday(-1),
        notes: 'Complimentary quarterly pressure check for 3rd-year AMC account.',
        metadata: {
          customerName: 'Southern Manufacturing Plant',
          orderRef: 'ORD-2026-0912',
          priority: 'Medium',
          slaDueDate: daysFromToday(5),
          assignedTech: 'Customer Engagement Lead',
        },
      },
    ],
  },

  'Returns & Exchanges': {
    slug: 'returns-exchanges',
    title: 'Returns & Exchanges',
    subtitle:
      'Process return merchandise authorizations (RMA), damaged-in-transit swaps, and sizing or capacity exchanges.',
    entityLabel: 'RMA Request',
    referencePrefix: 'RMA',
    titleLabel: 'Return / Exchange Description',
    titlePlaceholder: 'e.g. Exchange 5lbs unit for 10lbs ABC Dry Chemical',
    amountLabel: 'Order / Refund Value (PHP)',
    valueKpiLabel: 'RMA Value',
    categories: [
      'Return / Exchange',
      'Wrong Capacity / Variant',
      'Transit Damage Replacement',
      'Defective Valve / Gauge',
      'Full Refund Request',
    ],
    statuses: ['Open', 'Inspecting', 'Approved', 'Replaced', 'Refunded'],
    statusTones: {
      Open: 'warning',
      Inspecting: 'info',
      Approved: 'info',
      Replaced: 'success',
      Refunded: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'PPE Boot Size Exchange (HARVIK Fireman Boots)',
        category: 'Wrong Capacity / Variant',
        referenceNo: 'RMA-202601',
        amount: 3200,
        status: 'Inspecting',
        recordDate: daysFromToday(-2),
        notes: 'Unworn pair returned at Alabang counter for size swap.',
        metadata: {
          customerName: 'Industrial Safety Contractor',
          orderRef: 'ORD-2026-1030',
          priority: 'Medium',
          slaDueDate: daysFromToday(2),
          assignedTech: 'Warehouse RMA Desk',
        },
      },
      {
        title: 'Emergency Light Housing Transit Damage Replacement',
        category: 'Transit Damage Replacement',
        referenceNo: 'RMA-202602',
        amount: 1450,
        status: 'Replaced',
        recordDate: daysFromToday(-6),
        notes: 'Dispatched replacement ORBIK C503 unit; damaged stock logged.',
        metadata: {
          customerName: 'Parañaque Office Complex',
          orderRef: 'ORD-2026-1008',
          priority: 'High',
          slaDueDate: daysFromToday(-3),
          assignedTech: 'Warehouse RMA Desk',
        },
      },
    ],
  },

  'Installation & Upgrades': {
    slug: 'installation-upgrades',
    title: 'Installation & Upgrades',
    subtitle:
      'Schedule on-site wall mounting, FDAS commissioning, suppression system installation, and legacy equipment upgrades.',
    entityLabel: 'Installation Job',
    referencePrefix: 'INST',
    titleLabel: 'Installation / Upgrade Scope',
    titlePlaceholder: 'e.g. Wall-mount 12 FirePro extinguishers & exit signs',
    amountLabel: 'Project Fee (PHP)',
    valueKpiLabel: 'Installation Value',
    categories: [
      'Installation & Setup',
      'Extinguisher Wall Mounting',
      'FDAS Commissioning',
      'Kitchen / Clean Agent Suppression',
      'Fire Hose Cabinet Upgrade',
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
    seedRecords: [
      {
        title: 'FDAS Smoke Detector & Horn Strobe Expansion (2nd Floor)',
        category: 'FDAS Commissioning',
        referenceNo: 'INST-202601',
        amount: 28000,
        status: 'Scheduled',
        recordDate: daysFromToday(-2),
        notes: 'Installing 14 photoelectric detectors and 2 manual pull stations.',
        metadata: {
          customerName: 'Makati Commercial Office',
          orderRef: 'ORD-2026-1075',
          priority: 'High',
          slaDueDate: daysFromToday(3),
          assignedTech: 'Field Engineering Crew 1',
        },
      },
      {
        title: 'Server Room Ceiling-Mounted HCFC Auto Unit Setup',
        category: 'Installation & Setup',
        referenceNo: 'INST-202602',
        amount: 6500,
        status: 'Completed',
        recordDate: daysFromToday(-5),
        notes: 'Mounted, pressure-verified, and signed off by IT facility admin.',
        metadata: {
          customerName: 'Muntinlupa Data Operations',
          orderRef: 'ORD-2026-1051',
          priority: 'Medium',
          slaDueDate: daysFromToday(-1),
          assignedTech: 'Field Engineering Crew 2',
        },
      },
    ],
  },

  'Repairs & Maintenance': {
    slug: 'repairs-maintenance',
    title: 'Repairs & Maintenance',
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
    seedRecords: [
      {
        title: 'Batch Refilling — 15× 10lbs ABC Dry Chemical Cylinders',
        category: 'Refilling & Recharging',
        referenceNo: 'RPL-202601',
        amount: 9750,
        status: 'In Refilling / Repair',
        recordDate: daysFromToday(-2),
        notes: 'Picked up for Bacoor plant recharge; includes 1-year refilled warranty tag.',
        metadata: {
          customerName: 'Cavite Distribution Hub',
          orderRef: 'ORD-2026-1042',
          priority: 'Urgent',
          slaDueDate: daysFromToday(1),
          assignedTech: 'Refilling Plant Team A',
        },
      },
      {
        title: 'HCFC-123 Clean Agent Recharge & Leak Test (4 Units)',
        category: 'Refilling & Recharging',
        referenceNo: 'RPL-202602',
        amount: 11200,
        status: 'Completed',
        recordDate: daysFromToday(-6),
        notes: 'Recharged and issued 2-year refilled warranty certificate.',
        metadata: {
          customerName: 'Alabang Medical Clinic',
          orderRef: 'ORD-2025-0740',
          priority: 'High',
          slaDueDate: daysFromToday(-2),
          assignedTech: 'Refilling Plant Team B',
        },
      },
    ],
  },

  'Warranties & Replacements': {
    slug: 'warranties-replacements',
    title: 'Warranties & Replacements',
    subtitle:
      'Validate brand-new (2y Dry Chem/AFFF, 5y HCFC/HFC) and refilled (1y–2y) warranty coverage and authorize unit replacements.',
    entityLabel: 'Warranty Claim',
    referencePrefix: 'WRN',
    titleLabel: 'Warranty Claim Summary',
    titlePlaceholder: 'e.g. Premature pressure loss under 5y HFC-236fa warranty',
    amountLabel: 'Claim Value (PHP)',
    valueKpiLabel: 'Warranty Coverage',
    categories: [
      'Warranty Claim',
      'Brand-New Unit Defect (2y–5y)',
      'Refilled Seal / Pressure Claim (1y–2y)',
      'Pressure Gauge Replacement',
      'Full Cylinder Replacement',
    ],
    statuses: ['Open', 'Verifying Coverage', 'Approved', 'Replaced', 'Closed'],
    statusTones: {
      Open: 'warning',
      'Verifying Coverage': 'info',
      Approved: 'info',
      Replaced: 'success',
      Closed: 'success',
    },
    extraFields: SHARED_EXTRA_FIELDS,
    seedRecords: [
      {
        title: 'HFC-236fa Clean Agent Pressure Drop Inspection (5y Brand-New)',
        category: 'Brand-New Unit Defect (2y–5y)',
        referenceNo: 'WRN-202601',
        amount: 4800,
        status: 'Verifying Coverage',
        recordDate: daysFromToday(-1),
        notes: 'Within 5-year brand-new warranty window; verifying intact tamper seal.',
        metadata: {
          customerName: 'LGChem Demo Customer',
          orderRef: 'ORD-2026-1089',
          priority: 'High',
          slaDueDate: daysFromToday(2),
          assignedTech: 'Warranty QA Inspector',
        },
      },
      {
        title: 'AFFF Foam Cylinder Gauge Replacement (2y Brand-New)',
        category: 'Pressure Gauge Replacement',
        referenceNo: 'WRN-202602',
        amount: 2850,
        status: 'Replaced',
        recordDate: daysFromToday(-8),
        notes: 'Approved under 2-year brand-new AFFF warranty; replaced at zero cost.',
        metadata: {
          customerName: 'Pasay Hospitality Group',
          orderRef: 'ORD-2025-1190',
          priority: 'Medium',
          slaDueDate: daysFromToday(-4),
          assignedTech: 'Warranty QA Inspector',
        },
      },
    ],
  },
};
