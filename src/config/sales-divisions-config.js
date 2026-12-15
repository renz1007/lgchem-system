function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export const SALES_STATUSES = [
  'Quoted',
  'Approved',
  'Declined',
];

export const SALES_STATUS_TONES = {
  Quoted: 'warning',
  Approved: 'success',
  Declined: 'danger',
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
  const activeDeals = records.filter((r) => r.status !== 'Declined');
  const approvedDeals = records.filter((r) => r.status === 'Approved');
  const declinedDeals = records.filter((r) => r.status === 'Declined');
  const closedCount = approvedDeals.length + declinedDeals.length;

  const pipelineValue = activeDeals.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const weightedForecast = activeDeals.reduce((sum, r) => {
    const prob = Math.min(100, Math.max(0, Number(r.metadata?.winProbability || 0)));
    const weight = r.status === 'Approved' ? 1 : prob / 100;
    return sum + Number(r.amount || 0) * weight;
  }, 0);
  const approvedValue = approvedDeals.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const avgDealSize = activeDeals.length > 0 ? pipelineValue / activeDeals.length : 0;
  const winRate = closedCount > 0 ? Math.round((approvedDeals.length / closedCount) * 100) : 0;

  return {
    totalCount: records.length,
    activeCount: activeDeals.length,
    approvedCount: approvedDeals.length,
    quotedCount: records.filter((r) => r.status === 'Quoted').length,
    declinedCount: declinedDeals.length,
    pipelineValue,
    weightedForecast,
    approvedValue,
    avgDealSize,
    winRate,
  };
}

function computeStandardPipelineKpis(records) {
  const s = summarizeDeals(records);
  return [
    { label: 'Pipeline Value', value: formatPhp(s.pipelineValue), tone: 'info' },
    { label: 'Weighted Forecast', value: formatPhp(s.weightedForecast), tone: 'warning' },
    { label: 'Approved Revenue', value: formatPhp(s.approvedValue), tone: 'success' },
  ];
}

function computeLeadGenKpis(records) {
  const s = summarizeDeals(records);
  return [
    { label: 'Open Quotes', value: `${s.quotedCount} Quoted`, tone: 'info' },
    { label: 'Quoted Pipeline', value: formatPhp(s.pipelineValue), tone: 'warning' },
    { label: 'Approved Revenue', value: formatPhp(s.approvedValue), tone: 'success' },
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
    { label: 'Total Pipeline', value: formatPhp(s.pipelineValue), tone: 'info' },
    { label: 'Weighted Forecast', value: formatPhp(s.weightedForecast), tone: 'warning' },
    { label: 'Approval Rate', value: `${s.winRate}%`, tone: 'success' },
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

  'Account Management & Customer Success': createSalesDivisionConfig({
    slug: 'account-management',
    title: 'Account Management & Customer Success',
    subtitle: 'Existing client renewals, refilling contracts, and repeat upsells',
    entityLabel: 'Renewal / Upsell',
    titleLabel: 'Renewal / Upsell Title',
    titlePlaceholder: 'e.g. Annual Fire Extinguisher Refilling Contract',
    accountLabel: 'Existing Client Name',
    referencePrefix: 'AM',
    defaultChannel: 'Direct / Enterprise',
    categories: ['Renewal', 'Upsell / Add-On', 'Maintenance Contract', 'Corporate Account'],
    seedRecords: [
      {
        title: 'Annual Fire Extinguisher Refilling Contract',
        category: 'Renewal',
        referenceNo: 'AM-2026-001',
        amount: 245000,
        status: 'Approved',
        notes: 'Multi-site annual refilling & inspection renewal',
        metadata: {
          accountName: 'Northport Logistics Inc.',
          dealStage: 'Negotiation',
          expectedCloseDate: '2026-12-22',
          winProbability: 80,
          channel: 'Direct / Enterprise',
        },
      },
      {
        title: 'Safety & PPE Quarterly Replenishment',
        category: 'Upsell / Add-On',
        referenceNo: 'AM-2026-002',
        amount: 118000,
        status: 'Approved',
        notes: 'Helmets, fire blankets, and chemical gloves',
        metadata: {
          accountName: 'Pacific Cold Storage',
          dealStage: 'Closed Won',
          expectedCloseDate: '2026-12-05',
          winProbability: 100,
          channel: 'Direct / Enterprise',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'FM-200 Clean Agent Server Room Package',
        category: 'Quotation',
        referenceNo: 'AE-2026-101',
        amount: 480000,
        status: 'Quoted',
        notes: 'Technical proposal submitted; awaiting PO sign-off',
        metadata: {
          accountName: 'Alabang Data Systems',
          dealStage: 'Proposal / Quote',
          expectedCloseDate: '2026-12-28',
          winProbability: 50,
          channel: 'Direct / Enterprise',
        },
      },
      {
        title: 'Warehouse FDAS & Alarm System Rollout',
        category: 'Purchase Order',
        referenceNo: 'AE-2026-102',
        amount: 360000,
        status: 'Approved',
        notes: 'Final legal review completed',
        metadata: {
          accountName: 'Harbor Industrial Park',
          dealStage: 'Negotiation',
          expectedCloseDate: '2026-12-18',
          winProbability: 80,
          channel: 'Direct / Enterprise',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'New Manufacturing Plant Safety Audit Lead',
        category: 'Cold Outreach',
        referenceNo: 'SDR-2026-201',
        amount: 195000,
        status: 'Quoted',
        notes: 'Initial discovery call scheduled with plant manager',
        metadata: {
          accountName: 'Laguna ChemWorks Corp.',
          dealStage: 'Discovery',
          expectedCloseDate: '2027-01-15',
          winProbability: 25,
          channel: 'Inside Sales',
        },
      },
      {
        title: 'Commercial Tower Fire Hose Cabinet Inquiry',
        category: 'Inbound Inquiry',
        referenceNo: 'SDR-2026-202',
        amount: 142000,
        status: 'Quoted',
        notes: 'Qualified need; handed off to Account Executive for formal quote',
        metadata: {
          accountName: 'Makati Skyline Realty',
          dealStage: 'Qualification',
          expectedCloseDate: '2027-01-10',
          winProbability: 50,
          channel: 'Inside Sales',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'Fire Safety Demo Kit — Regional Training',
        category: 'Demo Kit',
        referenceNo: 'SE-2026-301',
        amount: 85000,
        status: 'Approved',
        notes: 'Demo cylinders & PPE training sets for Q1 sales cohort',
        metadata: {
          accountName: 'LGChem Regional Sales Team',
          dealStage: 'Proposal / Quote',
          expectedCloseDate: '2026-12-20',
          winProbability: 80,
          channel: 'Inside Sales',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'Custom Kitchen Hood Suppression Design',
        category: 'Custom Design',
        referenceNo: 'ENG-2026-401',
        amount: 275000,
        status: 'Quoted',
        notes: 'Site blueprint & nozzle layout approved by client engineer',
        metadata: {
          accountName: 'Metro Hospitality Group',
          dealStage: 'Proposal / Quote',
          expectedCloseDate: '2026-12-29',
          winProbability: 50,
          channel: 'Direct / Enterprise',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'Q4 Enterprise Pipeline Consolidation',
        category: 'Forecast Audit',
        referenceNo: 'REV-2026-501',
        amount: 520000,
        status: 'Approved',
        notes: 'Consolidated Q4 enterprise renewal forecast',
        metadata: {
          accountName: 'NCR & South Luzon Territories',
          dealStage: 'Negotiation',
          expectedCloseDate: '2026-12-30',
          winProbability: 80,
          channel: 'Direct / Enterprise',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'Visayas Authorized Reseller Bulk Stock',
        category: 'Distributor Bulk',
        referenceNo: 'CHN-2026-601',
        amount: 310000,
        status: 'Approved',
        notes: '50 units 10lbs ABC + 30 units CO2 extinguishers',
        metadata: {
          accountName: 'Cebu Fire & Safety Distributors',
          dealStage: 'Closed Won',
          expectedCloseDate: '2026-12-08',
          winProbability: 100,
          channel: 'Channel Partner',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'National Warehouse Fire Protection Bid',
        category: 'Government Bid',
        referenceNo: 'ENT-2026-701',
        amount: 890000,
        status: 'Quoted',
        notes: 'Public bidding documents & technical specs submitted',
        metadata: {
          accountName: 'Philippine Port Authority — South',
          dealStage: 'Negotiation',
          expectedCloseDate: '2027-01-20',
          winProbability: 50,
          channel: 'Government Bid',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'SME Office Extinguisher & Signage Bundle',
        category: 'Phone Quote',
        referenceNo: 'INS-2026-801',
        amount: 48500,
        status: 'Approved',
        notes: 'Closed via phone & email quote within 48 hours',
        metadata: {
          accountName: 'BGC Tech Solutions',
          dealStage: 'Closed Won',
          expectedCloseDate: '2026-12-07',
          winProbability: 100,
          channel: 'Inside Sales',
        },
      },
    ],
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
    seedRecords: [
      {
        title: 'Cavite Industrial Zone On-Site Safety Package',
        category: 'On-Site Visit',
        referenceNo: 'FLD-2026-901',
        amount: 215000,
        status: 'Approved',
        notes: 'On-site walkthrough completed; delivery scheduled',
        metadata: {
          accountName: 'Cavite Precision Manufacturing',
          dealStage: 'Negotiation',
          expectedCloseDate: '2026-12-21',
          winProbability: 80,
          channel: 'Outside / Field',
        },
      },
    ],
  }),
};
