/* ==========================================================================
   LGChem Management System â€” Portal Navigation Registry
   Single source of truth for workspace & division SPA routes across portals.
   ========================================================================== */

export const PORTALS = {
  admin: {
    key: 'admin',
    name: 'Admin Portal',
    basePath: '/admin',
    profilePath: '/admin/profile',
    workspace: [
      {
        label: 'Homepage',
        icon: 'fa-solid fa-house',
        path: '/admin',
        end: true,
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/admin/attendance',
      },
      {
        label: 'Create and Access Account',
        icon: 'fa-solid fa-user-shield',
        path: '/admin/access-accounts',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/admin/documents',
      },
      {
        label: 'Products',
        icon: 'fa-solid fa-boxes-stacked',
        path: '/admin/products',
      },
      {
        label: 'ID Register',
        icon: 'fa-solid fa-id-card',
        path: '/admin/id-register',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/admin/calendar',
      },
      {
        label: 'History',
        icon: 'fa-solid fa-clock',
        path: '/admin/login-history',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/admin/profile',
      },
    ],
    divisionLabel: null,
    divisions: [],
  },

  accounting: {
    key: 'accounting',
    name: 'Accounting Portal',
    basePath: '/accounting',
    profilePath: '/accounting/profile',
    workspace: [
      {
        label: 'Homepage',
        icon: 'fa-solid fa-house',
        path: '/accounting',
        end: true,
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/accounting/attendance',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/accounting/documents',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/accounting/calendar',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/accounting/profile',
      },
    ],
    divisionLabel: 'Accounting Divisions',
    divisions: [
      {
        title: 'Common Operational Divisions',
        icon: 'fa-solid fa-building-columns',
        items: [
          {
            label: 'Accounts Receivable (AR)',
            path: '/accounting/operational-divisions/accounts-receivable',
          },
          {
            label: 'Financial Reporting & FP&A',
            path: '/accounting/operational-divisions/financial-reporting',
          },
          {
            label: 'General Ledger (GL)',
            path: '/accounting/operational-divisions/general-ledger',
          },
          {
            label: 'Payroll Accounting',
            path: '/accounting/operational-divisions/payroll-accounting',
          },
          {
            label: 'Accounts Payable (AP)',
            path: '/accounting/operational-divisions/accounts-payable',
          },
        ],
      },
      {
        title: 'Specialized Accounting Functions',
        icon: 'fa-solid fa-calculator',
        items: [
          {
            label: 'Cost Accounting',
            path: '/accounting/specialized-functions/cost-accounting',
          },
          {
            label: 'Financial Accounting',
            path: '/accounting/specialized-functions/financial-accounting',
          },
          {
            label: 'Internal Audit & Controls',
            path: '/accounting/specialized-functions/internal-audit',
          },
          {
            label: 'Managerial Accounting',
            path: '/accounting/specialized-functions/managerial-accounting',
          },
          {
            label: 'Tax Accounting',
            path: '/accounting/specialized-functions/tax-accounting',
          },
        ],
      },
    ],
  },

  sales: {
    key: 'sales',
    name: 'Sales Portal',
    basePath: '/sales',
    profilePath: '/sales/profile',
    workspace: [
      {
        label: 'Homepage',
        icon: 'fa-solid fa-house',
        path: '/sales',
        end: true,
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/sales/attendance',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/sales/documents',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/sales/calendar',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/sales/profile',
      },
    ],
    divisionLabel: 'Sales Department',
    divisions: [
      {
        title: 'Core Sub-Teams by Sales Stage',
        icon: 'fa-solid fa-chart-line',
        items: [
          {
            label: 'Account Management & Customer Success',
            path: '/sales/sales-stages/account-management',
          },
          {
            label: 'Closing & Opportunity Management (Account Executives)',
            path: '/sales/sales-stages/closing-opportunities',
          },
          {
            label: 'Lead Generation & Prospecting (SDRs & BDRs)',
            path: '/sales/sales-stages/lead-generation',
          },
        ],
      },
      {
        title: 'Support and Operations Teams',
        icon: 'fa-solid fa-gears',
        items: [
          {
            label: 'Sales Enablement & Training',
            path: '/sales/support-operations/sales-enablement',
          },
          {
            label: 'Sales Engineering & Solutions Engineering',
            path: '/sales/support-operations/sales-engineering',
          },
          {
            label: 'Sales Operations (RevOps)',
            path: '/sales/support-operations/sales-operations',
          },
        ],
      },
      {
        title: 'Teams by Channel or Market',
        icon: 'fa-solid fa-network-wired',
        items: [
          {
            label: 'Channel & Partner Sales',
            path: '/sales/channels-markets/channel-partner-sales',
          },
          {
            label: 'Enterprise & Key Accounts',
            path: '/sales/channels-markets/enterprise-key-accounts',
          },
          {
            label: 'Inside Sales',
            path: '/sales/channels-markets/inside-sales',
          },
          {
            label: 'Outside & Field Sales',
            path: '/sales/channels-markets/outside-field-sales',
          },
        ],
      },
    ],
  },

  'after-sales': {
    key: 'after-sales',
    name: 'After-Sales Portal',
    basePath: '/after-sales',
    profilePath: '/after-sales/profile',
    workspace: [
      {
        label: 'Homepage',
        icon: 'fa-solid fa-house',
        path: '/after-sales',
        end: true,
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/after-sales/attendance',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/after-sales/documents',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/after-sales/calendar',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/after-sales/profile',
      },
    ],
    divisionLabel: 'After-Sales Divisions',
    divisions: [
      {
        title: 'Customer Assistance & Education',
        icon: 'fa-solid fa-headset',
        items: [
          {
            label: 'Help Desk & Omnichannel Support',
            path: '/after-sales/customer-assistance/help-desk',
          },
          {
            label: 'Onboarding & Training',
            path: '/after-sales/customer-assistance/onboarding-training',
          },
        ],
      },
      {
        title: 'Retention & Engagement',
        icon: 'fa-solid fa-heart',
        items: [
          {
            label: 'Follow-Ups & Feedback',
            path: '/after-sales/retention-engagement/follow-ups-feedback',
          },
          {
            label: 'Loyalty & Rewards',
            path: '/after-sales/retention-engagement/loyalty-rewards',
          },
        ],
      },
      {
        title: 'Returns & Exchanges',
        icon: 'fa-solid fa-rotate-left',
        items: [
          {
            label: 'Returns & Exchanges',
            path: '/after-sales/returns-exchanges',
          },
        ],
      },
      {
        title: 'Technical & Warranty Support',
        icon: 'fa-solid fa-screwdriver-wrench',
        items: [
          {
            label: 'Installation & Upgrades',
            path: '/after-sales/technical-warranty/installation-upgrades',
          },
          {
            label: 'Repairs & Maintenance',
            path: '/after-sales/technical-warranty/repairs-maintenance',
          },
          {
            label: 'Warranties & Replacements',
            path: '/after-sales/technical-warranty/warranties-replacements',
          },
        ],
      },
    ],
  },

  'credit-collection': {
    key: 'credit-collection',
    name: 'Credit & Collection Portal',
    basePath: '/credit-collection',
    profilePath: '/credit-collection/profile',
    workspace: [
      {
        label: 'Homepage',
        icon: 'fa-solid fa-house',
        path: '/credit-collection',
        end: true,
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/credit-collection/attendance',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/credit-collection/documents',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/credit-collection/calendar',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/credit-collection/profile',
      },
    ],
    divisionLabel: 'Credit & Collection Divisions',
    divisions: [
      {
        title: 'Business Credit',
        icon: 'fa-solid fa-credit-card',
        items: [
          {
            label: 'Installment & Term Credit',
            path: '/credit-collection/business-credit/installment-term-credit',
          },
          {
            label: 'Revolving & Open Credit',
            path: '/credit-collection/business-credit/revolving-open-credit',
          },
          {
            label: 'Secured vs. Unsecured Credit',
            path: '/credit-collection/business-credit/secured-vs-unsecured-credit',
          },
          {
            label: 'Short-, Intermediate-, and Long-Term Credit',
            path: '/credit-collection/business-credit/term-duration-credit',
          },
          {
            label: 'Trade & Commercial Credit',
            path: '/credit-collection/business-credit/trade-commercial-credit',
          },
        ],
      },
      {
        title: 'Stages of Collections',
        icon: 'fa-solid fa-file-invoice-dollar',
        items: [
          {
            label: 'Hard & Late-Stage Collections',
            path: '/credit-collection/collection-stages/hard-late-stage',
          },
          {
            label: 'Preventive & Pre-Due Follow-Up',
            path: '/credit-collection/collection-stages/preventive-pre-due',
          },
          {
            label: 'Soft & Early-Stage Collections',
            path: '/credit-collection/collection-stages/soft-early-stage',
          },
          {
            label: 'Third-Party & Agency & Legal Collections',
            path: '/credit-collection/collection-stages/third-party-legal',
          },
        ],
      },
    ],
  },
};

export function getPortalConfig(portalKey) {
  return PORTALS[portalKey] || PORTALS.admin;
}
