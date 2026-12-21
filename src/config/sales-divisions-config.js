function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export const SALES_STATUSES = [
  'Quoted',
  'Emailed',
  'Approved',
  'Cancelled',
];

export const SALES_STATUS_TONES = {
  Quoted: 'warning',
  Emailed: 'info',
  Approved: 'success',
  Cancelled: 'danger',
};

const DEAL_STAGES = [
  'Discovery',
  'Qualification',
  'Proposal / Quote',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
];

const CHANNELS = [
  'Direct / Enterprise',
  'Inside Sales',
  'Outside / Field',
  'Channel Partner',
  'Online Storefront',
  'Government Bid',
];

const DEFAULT_CATEGORIES = [
  'Quotation',
  'Purchase Order',
  'Corporate Account',
  'Government Bid',
  'Renewal',
];

function buildSalesExtraFields(defaultChannel, accountLabel = 'Account / Client Name') {
  return [
    {
      key: 'accountName',
      label: accountLabel,
      type: 'text',
      placeholder: 'e.g. Metro Logistics Corp.',
    },
    {
      key: 'dealStage',
      label: 'Deal Stage',
      type: 'select',
      options: DEAL_STAGES,
    },
    {
      key: 'expectedCloseDate',
      label: 'Expected Close Date',
      type: 'date',
      placeholder: '',
    },
    {
      key: 'winProbability',
      label: 'Win Probability (%)',
      type: 'number',
      placeholder: '50',
    },
    {
      key: 'channel',
      label: 'Sales Channel',
      type: 'select',
      options: [
        defaultChannel,
        ...CHANNELS.filter((c) => c !== defaultChannel),
      ],
    },
  ];
}

function summarizeDeals(records) {
  const cancelledDeals = records.filter((r) => r.status === 'Cancelled');
  const activeRecords = records.filter((r) => r.status !== 'Cancelled');
  const quotedDeals = activeRecords.filter((r) => r.status !== 'Approved');
  const approvedDeals = activeRecords.filter((r) => r.status === 'Approved');

  const quotedValue = quotedDeals.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const approvedValue = approvedDeals.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const pipelineValue = quotedValue + approvedValue;
  const avgDealSize = activeRecords.length > 0 ? pipelineValue / activeRecords.length : 0;
  const winRate =
    activeRecords.length > 0
      ? Math.round((approvedDeals.length / activeRecords.length) * 100)
      : 0;

  return {
    totalCount: records.length,
    activeCount: activeRecords.length,
    approvedCount: approvedDeals.length,
    quotedCount: quotedDeals.length,
    cancelledCount: cancelledDeals.length,
    quotedValue,
    pipelineValue,
    approvedValue,
    avgDealSize,
    winRate,
  };
}

function computeStandardPipelineKpis(records) {
  const s = summarizeDeals(records);
  return [
    { label: 'Approved Revenue', value: formatPhp(s.approvedValue), tone: 'success' },
    { label: 'Total Pipeline Value', value: formatPhp(s.pipelineValue), tone: 'info' },
  ];
}

function computeLeadGenKpis(records) {
  const s = summarizeDeals(records);
  return [
    { label: 'Approved Revenue', value: formatPhp(s.approvedValue), tone: 'success' },
    { label: 'Total Pipeline Value', value: formatPhp(s.pipelineValue), tone: 'info' },
  ];
}

function computeSupportOpsKpis(activeLabel, valueLabel, completedLabel) {
  return (records) => {
    const s = summarizeDeals(records);
    return [
      { label: activeLabel, value: String(s.activeCount), tone: 'info' },
      { label: valueLabel, value: formatPhp(s.pipelineValue), tone: 'warning' },
      { label: completedLabel, value: String(s.approvedCount), tone: 'success' },
    ];
  };
}

function computeRevOpsKpis(records) {
  const s = summarizeDeals(records);
  return [
    { label: 'Approved Revenue', value: formatPhp(s.approvedValue), tone: 'success' },
    { label: 'Total Pipeline Value', value: formatPhp(s.pipelineValue), tone: 'info' },
  ];
}

function computeChannelKpis(revenueLabel) {
  return (records) => {
    const s = summarizeDeals(records);
    return [
      { label: 'Active Deals', value: String(s.activeCount), tone: 'info' },
      { label: 'Average Deal Size', value: formatPhp(s.avgDealSize), tone: 'warning' },
      { label: revenueLabel, value: formatPhp(s.approvedValue), tone: 'success' },
    ];
  };
}

function computeSalesRowBadges(rec) {
  const badges = [];
  const meta = rec.metadata || {};
  if (meta.channel === 'Online Storefront' || meta.orderId) {
    badges.push({ label: 'Online Storefront', tone: 'info' });
  }
  return badges;
}

function createSalesDivisionConfig({
  slug,
  title,
  subtitle,
  entityLabel = 'Sales Deal',
  titleLabel = 'Deal / Opportunity Title',
  titlePlaceholder = 'e.g. Plant Fire Suppression Upgrade',
  accountLabel = 'Client / Account Name',
  amountLabel = 'Deal Value (PHP)',
  referencePrefix,
  defaultChannel,
  categories = DEFAULT_CATEGORIES,
  computeKpis = computeStandardPipelineKpis,
  seedRecords = [],
}) {
  return {
    slug,
    title,
    subtitle,
    entityLabel,
    titleLabel,
    titlePlaceholder,
    accountLabel,
    amountLabel,
    referencePrefix,
    defaultChannel,
    categories,
    statuses: SALES_STATUSES,
    statusTones: SALES_STATUS_TONES,
    extraFields: buildSalesExtraFields(defaultChannel, accountLabel),
    computeKpis,
    computeRowBadges: computeSalesRowBadges,
    seedRecords,
  };
}

export const SALES_DIVISIONS_CONFIG = {
  'Quotations & Sales Orders': createSalesDivisionConfig({
    slug: 'quotations',
    title: 'Quotations & Sales Orders',
    subtitle: 'Unified client quotations, online storefront orders, and renewals',
    entityLabel: 'Quotation',
    titleLabel: 'Quotation / Order Title',
    titlePlaceholder: 'e.g. 10lbs Dry Chemical Fire Extinguisher Refilling',
    accountLabel: 'Client / Company (TO:)',
    amountLabel: 'Total Amount (PHP)',
    referencePrefix: 'Q',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Quotation', 'Purchase Order', 'Online Order', 'Renewal', 'Government Bid'],
    seedRecords: [],
  }),

  'Closing & Opportunity Management (Account Executives)': createSalesDivisionConfig({
    slug: 'closing-opportunities',
    title: 'Closing & Opportunity Management (Account Executives)',
    subtitle: 'Active deal negotiation, formal quotations, and closing Purchase Orders',
    entityLabel: 'Opportunity',
    titleLabel: 'Opportunity / Quote Title',
    titlePlaceholder: 'e.g. FM-200 Clean Agent Server Room Package',
    accountLabel: 'Buyer / Company Name',
    referencePrefix: 'AE',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Quotation', 'Purchase Order', 'Contract Negotiation', 'Corporate Account'],
    seedRecords: [],
  }),

  'Lead Generation & Prospecting (SDRs & BDRs)': createSalesDivisionConfig({
    slug: 'lead-generation',
    title: 'Lead Generation & Prospecting (SDRs & BDRs)',
    subtitle: 'First-contact inquiries, outbound prospecting, and discovery qualification',
    entityLabel: 'Lead',
    titleLabel: 'Prospect / Inquiry Title',
    titlePlaceholder: 'e.g. New Manufacturing Plant Safety Audit Lead',
    accountLabel: 'Prospect Company',
    amountLabel: 'Estimated Deal Value (PHP)',
    referencePrefix: 'SDR',
    defaultChannel: 'Inside Sales',
    categories: ['Cold Outreach', 'Inbound Inquiry', 'Site Discovery', 'Referral Lead'],
    computeKpis: computeLeadGenKpis,
    seedRecords: [],
  }),

  'Sales Enablement & Training': createSalesDivisionConfig({
    slug: 'sales-enablement',
    title: 'Sales Enablement & Training',
    subtitle: 'Sales rep onboarding, product demo kits, and pricing playbooks',
    entityLabel: 'Enablement Item',
    titleLabel: 'Training / Enablement Program',
    titlePlaceholder: 'e.g. Q1 Fire Safety Demo Kit & Playbook',
    accountLabel: 'Target Team / Cohort',
    amountLabel: 'Program / Kit Budget (PHP)',
    referencePrefix: 'SE',
    defaultChannel: 'Inside Sales',
    categories: ['Product Training', 'Demo Kit', 'Sales Playbook', 'Onboarding Cohort'],
    computeKpis: computeSupportOpsKpis(
      'Active Programs',
      'Total Kit / Training Budget',
      'Approved / Completed'
    ),
    seedRecords: [],
  }),

  'Sales Engineering & Solutions Engineering': createSalesDivisionConfig({
    slug: 'sales-engineering',
    title: 'Sales Engineering & Solutions Engineering',
    subtitle: 'Technical site assessments, custom suppression specs, and Bills of Materials',
    entityLabel: 'Technical Spec',
    titleLabel: 'Technical Assessment / BOM Title',
    titlePlaceholder: 'e.g. Custom Kitchen Hood Suppression Design',
    accountLabel: 'Client / Project Site',
    amountLabel: 'Estimated Solution Cost (PHP)',
    referencePrefix: 'ENG',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Site Assessment', 'BOM / Technical Spec', 'Custom Design', 'Pre-Sales Demo'],
    computeKpis: computeSupportOpsKpis(
      'Open Assessments',
      'Quoted Solution Value',
      'Approved Designs'
    ),
    seedRecords: [],
  }),

  'Sales Operations (RevOps)': createSalesDivisionConfig({
    slug: 'sales-operations',
    title: 'Sales Operations (RevOps)',
    subtitle: 'Quota tracking, pipeline forecasting, and cross-team revenue analytics',
    entityLabel: 'RevOps Review',
    titleLabel: 'Forecast / Quota Item',
    titlePlaceholder: 'e.g. Q4 Enterprise Pipeline Consolidation',
    accountLabel: 'Department / Territory',
    amountLabel: 'Target / Forecast Value (PHP)',
    referencePrefix: 'REV',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Quota Review', 'Forecast Audit', 'Territory Plan', 'Pipeline Cleanup'],
    computeKpis: computeRevOpsKpis,
    seedRecords: [],
  }),

  'Channel & Partner Sales': createSalesDivisionConfig({
    slug: 'channel-partner-sales',
    title: 'Channel & Partner Sales',
    subtitle: 'Authorized resellers, hardware distributors, and bulk contractor orders',
    entityLabel: 'Partner Deal',
    titleLabel: 'Partner / Reseller Order',
    titlePlaceholder: 'e.g. Visayas Authorized Reseller Bulk Stock',
    accountLabel: 'Partner / Distributor Name',
    referencePrefix: 'CHN',
    defaultChannel: 'Channel Partner',
    categories: ['Distributor Bulk', 'Reseller Tier', 'Contractor Supply', 'Partner Renewal'],
    computeKpis: computeChannelKpis('Partner Won Revenue'),
    seedRecords: [],
  }),

  'Enterprise & Key Accounts': createSalesDivisionConfig({
    slug: 'enterprise-key-accounts',
    title: 'Enterprise & Key Accounts',
    subtitle: 'Major corporate contracts, national chains, and government biddings',
    entityLabel: 'Enterprise Deal',
    titleLabel: 'Enterprise / Bid Title',
    titlePlaceholder: 'e.g. National Warehouse Fire Protection Bid',
    accountLabel: 'Enterprise / Agency Name',
    referencePrefix: 'ENT',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Government Bid', 'National Framework', 'Multi-Site Contract', 'Corporate Account'],
    computeKpis: computeChannelKpis('Enterprise Won Revenue'),
    seedRecords: [],
  }),

  'Inside Sales': createSalesDivisionConfig({
    slug: 'inside-sales',
    title: 'Inside Sales',
    subtitle: 'Office-based phone/email closing, fast quotes, and SME orders',
    entityLabel: 'Inside Order',
    titleLabel: 'Phone / Email Quote Title',
    titlePlaceholder: 'e.g. SME Office Extinguisher & Signage Bundle',
    accountLabel: 'SME / Customer Name',
    referencePrefix: 'INS',
    defaultChannel: 'Inside Sales',
    categories: ['Phone Quote', 'Email Inquiry', 'Storefront Follow-Up', 'Fast Reorder'],
    computeKpis: computeChannelKpis('Inside Sales Revenue'),
    seedRecords: [],
  }),

  'Outside & Field Sales': createSalesDivisionConfig({
    slug: 'outside-field-sales',
    title: 'Outside & Field Sales',
    subtitle: 'In-person client visits, factory walkthroughs, and on-site field deals',
    entityLabel: 'Field Deal',
    titleLabel: 'Field Visit / Deal Title',
    titlePlaceholder: 'e.g. Cavite Industrial Zone On-Site Safety Package',
    accountLabel: 'Site / Factory Name',
    referencePrefix: 'FLD',
    defaultChannel: 'Outside / Field',
    categories: ['On-Site Visit', 'Plant Walkthrough', 'Field Demo', 'Purchase Order'],
    computeKpis: computeChannelKpis('Field Sales Revenue'),
    seedRecords: [],
  }),
};
