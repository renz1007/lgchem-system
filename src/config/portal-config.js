/* ==========================================================================
   LGChem Management System — Portal Navigation Registry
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
        legacyFile: '_legacy-vanilla/pages/admin/index.html',
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/admin/attendance',
        legacyFile: '_legacy-vanilla/pages/admin/attendance.html',
      },
      {
        label: 'Create and Access Account',
        icon: 'fa-solid fa-user-shield',
        path: '/admin/access-accounts',
        legacyFile: '_legacy-vanilla/pages/admin/access-accounts.html',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/admin/documents',
        legacyFile: '_legacy-vanilla/pages/admin/documents.html',
      },
      {
        label: 'ID Register',
        icon: 'fa-solid fa-id-card',
        path: '/admin/id-register',
        legacyFile: '_legacy-vanilla/pages/admin/id-register.html',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/admin/calendar',
        legacyFile: '_legacy-vanilla/pages/admin/calendar.html',
      },
      {
        label: 'History',
        icon: 'fa-solid fa-clock',
        path: '/admin/login-history',
        legacyFile: '_legacy-vanilla/pages/admin/login-history.html',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/admin/profile',
        legacyFile: '_legacy-vanilla/pages/admin/profile.html',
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
        legacyFile: '_legacy-vanilla/pages/accounting/index.html',
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/accounting/attendance',
        legacyFile: '_legacy-vanilla/pages/accounting/attendance.html',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/accounting/documents',
        legacyFile: '_legacy-vanilla/pages/accounting/documents.html',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/accounting/calendar',
        legacyFile: '_legacy-vanilla/pages/accounting/calendar.html',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/accounting/profile',
        legacyFile: '_legacy-vanilla/pages/accounting/profile.html',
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
            legacyFile:
              '_legacy-vanilla/pages/accounting/operational-divisions/accounts-receivable/index.html',
          },
          {
            label: 'Financial Reporting & FP&A',
            path: '/accounting/operational-divisions/financial-reporting',
            legacyFile:
              '_legacy-vanilla/pages/accounting/operational-divisions/financial-reporting/index.html',
          },
          {
            label: 'General Ledger (GL)',
            path: '/accounting/operational-divisions/general-ledger',
            legacyFile:
              '_legacy-vanilla/pages/accounting/operational-divisions/general-ledger/index.html',
          },
          {
            label: 'Payroll Accounting',
            path: '/accounting/operational-divisions/payroll-accounting',
            legacyFile:
              '_legacy-vanilla/pages/accounting/operational-divisions/payroll-accounting/index.html',
          },
          {
            label: 'Accounts Payable (AP)',
            path: '/accounting/operational-divisions/accounts-payable',
            legacyFile:
              '_legacy-vanilla/pages/accounting/operational-divisions/accounts-payable/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/accounting/specialized-functions/cost-accounting/index.html',
          },
          {
            label: 'Financial Accounting',
            path: '/accounting/specialized-functions/financial-accounting',
            legacyFile:
              '_legacy-vanilla/pages/accounting/specialized-functions/financial-accounting/index.html',
          },
          {
            label: 'Internal Audit & Controls',
            path: '/accounting/specialized-functions/internal-audit',
            legacyFile:
              '_legacy-vanilla/pages/accounting/specialized-functions/internal-audit/index.html',
          },
          {
            label: 'Managerial Accounting',
            path: '/accounting/specialized-functions/managerial-accounting',
            legacyFile:
              '_legacy-vanilla/pages/accounting/specialized-functions/managerial-accounting/index.html',
          },
          {
            label: 'Tax Accounting',
            path: '/accounting/specialized-functions/tax-accounting',
            legacyFile:
              '_legacy-vanilla/pages/accounting/specialized-functions/tax-accounting/index.html',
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
        legacyFile: '_legacy-vanilla/pages/sales/index.html',
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/sales/attendance',
        legacyFile: '_legacy-vanilla/pages/sales/attendance.html',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/sales/documents',
        legacyFile: '_legacy-vanilla/pages/sales/documents.html',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/sales/calendar',
        legacyFile: '_legacy-vanilla/pages/sales/calendar.html',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/sales/profile',
        legacyFile: '_legacy-vanilla/pages/sales/profile.html',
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
            legacyFile:
              '_legacy-vanilla/pages/sales/sales-stages/account-management/index.html',
          },
          {
            label: 'Closing & Opportunity Management (Account Executives)',
            path: '/sales/sales-stages/closing-opportunities',
            legacyFile:
              '_legacy-vanilla/pages/sales/sales-stages/closing-opportunities/index.html',
          },
          {
            label: 'Lead Generation & Prospecting (SDRs & BDRs)',
            path: '/sales/sales-stages/lead-generation',
            legacyFile:
              '_legacy-vanilla/pages/sales/sales-stages/lead-generation/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/sales/support-operations/sales-enablement/index.html',
          },
          {
            label: 'Sales Engineering & Solutions Engineering',
            path: '/sales/support-operations/sales-engineering',
            legacyFile:
              '_legacy-vanilla/pages/sales/support-operations/sales-engineering/index.html',
          },
          {
            label: 'Sales Operations (RevOps)',
            path: '/sales/support-operations/sales-operations',
            legacyFile:
              '_legacy-vanilla/pages/sales/support-operations/sales-operations/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/sales/channels-markets/channel-partner-sales/index.html',
          },
          {
            label: 'Enterprise & Key Accounts',
            path: '/sales/channels-markets/enterprise-key-accounts',
            legacyFile:
              '_legacy-vanilla/pages/sales/channels-markets/enterprise-key-accounts/index.html',
          },
          {
            label: 'Inside Sales',
            path: '/sales/channels-markets/inside-sales',
            legacyFile:
              '_legacy-vanilla/pages/sales/channels-markets/inside-sales/index.html',
          },
          {
            label: 'Outside & Field Sales',
            path: '/sales/channels-markets/outside-field-sales',
            legacyFile:
              '_legacy-vanilla/pages/sales/channels-markets/outside-field-sales/index.html',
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
        legacyFile: '_legacy-vanilla/pages/after-sales/index.html',
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/after-sales/attendance',
        legacyFile: '_legacy-vanilla/pages/after-sales/attendance.html',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/after-sales/documents',
        legacyFile: '_legacy-vanilla/pages/after-sales/documents.html',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/after-sales/calendar',
        legacyFile: '_legacy-vanilla/pages/after-sales/calendar.html',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/after-sales/profile',
        legacyFile: '_legacy-vanilla/pages/after-sales/profile.html',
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
            legacyFile:
              '_legacy-vanilla/pages/after-sales/customer-assistance/help-desk/index.html',
          },
          {
            label: 'Onboarding & Training',
            path: '/after-sales/customer-assistance/onboarding-training',
            legacyFile:
              '_legacy-vanilla/pages/after-sales/customer-assistance/onboarding-training/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/after-sales/retention-engagement/follow-ups-feedback/index.html',
          },
          {
            label: 'Loyalty & Rewards',
            path: '/after-sales/retention-engagement/loyalty-rewards',
            legacyFile:
              '_legacy-vanilla/pages/after-sales/retention-engagement/loyalty-rewards/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/after-sales/returns-exchanges/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/after-sales/technical-warranty/installation-upgrades/index.html',
          },
          {
            label: 'Repairs & Maintenance',
            path: '/after-sales/technical-warranty/repairs-maintenance',
            legacyFile:
              '_legacy-vanilla/pages/after-sales/technical-warranty/repairs-maintenance/index.html',
          },
          {
            label: 'Warranties & Replacements',
            path: '/after-sales/technical-warranty/warranties-replacements',
            legacyFile:
              '_legacy-vanilla/pages/after-sales/technical-warranty/warranties-replacements/index.html',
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
        legacyFile: '_legacy-vanilla/pages/credit-collection/index.html',
      },
      {
        label: 'Attendance',
        icon: 'fa-solid fa-calendar-check',
        path: '/credit-collection/attendance',
        legacyFile: '_legacy-vanilla/pages/credit-collection/attendance.html',
      },
      {
        label: 'Documents',
        icon: 'fa-solid fa-folder',
        path: '/credit-collection/documents',
        legacyFile: '_legacy-vanilla/pages/credit-collection/documents.html',
      },
      {
        label: 'Calendar',
        icon: 'fa-solid fa-calendar',
        path: '/credit-collection/calendar',
        legacyFile: '_legacy-vanilla/pages/credit-collection/calendar.html',
      },
      {
        label: 'Profile',
        icon: 'fa-solid fa-user',
        path: '/credit-collection/profile',
        legacyFile: '_legacy-vanilla/pages/credit-collection/profile.html',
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
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/business-credit/installment-term-credit/index.html',
          },
          {
            label: 'Revolving & Open Credit',
            path: '/credit-collection/business-credit/revolving-open-credit',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/business-credit/revolving-open-credit/index.html',
          },
          {
            label: 'Secured vs. Unsecured Credit',
            path: '/credit-collection/business-credit/secured-vs-unsecured-credit',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/business-credit/secured-vs-unsecured-credit/index.html',
          },
          {
            label: 'Short-, Intermediate-, and Long-Term Credit',
            path: '/credit-collection/business-credit/term-duration-credit',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/business-credit/term-duration-credit/index.html',
          },
          {
            label: 'Trade & Commercial Credit',
            path: '/credit-collection/business-credit/trade-commercial-credit',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/business-credit/trade-commercial-credit/index.html',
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
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/collection-stages/hard-late-stage/index.html',
          },
          {
            label: 'Preventive & Pre-Due Follow-Up',
            path: '/credit-collection/collection-stages/preventive-pre-due',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/collection-stages/preventive-pre-due/index.html',
          },
          {
            label: 'Soft & Early-Stage Collections',
            path: '/credit-collection/collection-stages/soft-early-stage',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/collection-stages/soft-early-stage/index.html',
          },
          {
            label: 'Third-Party & Agency & Legal Collections',
            path: '/credit-collection/collection-stages/third-party-legal',
            legacyFile:
              '_legacy-vanilla/pages/credit-collection/collection-stages/third-party-legal/index.html',
          },
        ],
      },
    ],
  },
};

export function getPortalConfig(portalKey) {
  return PORTALS[portalKey] || PORTALS.admin;
}
