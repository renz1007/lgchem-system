/* ==========================================================================
   LG CHEM Management System — Portal Navigation Registry
   Single source of truth for workspace & division navigation across portals.
   ========================================================================== */

class PortalConfig {
    static PORTALS = {
        admin: {
            profilePath: 'pages/admin/profile.html',
            workspace: [
                { label: 'Homepage', icon: 'fa-solid fa-house', path: 'pages/admin/index.html' },
                { label: 'Attendance', icon: 'fa-solid fa-calendar-check', path: 'pages/admin/attendance.html' },
                { label: 'Create and Access Account', icon: 'fa-solid fa-user-shield', path: 'pages/admin/access-accounts.html' },
                { label: 'Documents', icon: 'fa-solid fa-folder', path: 'pages/admin/documents.html' },
                { label: 'ID Register', icon: 'fa-solid fa-id-card', path: 'pages/admin/id-register.html' },
                { label: 'Calendar', icon: 'fa-solid fa-calendar', path: 'pages/admin/calendar.html' },
                { label: 'History', icon: 'fa-solid fa-clock', path: 'pages/admin/login-history.html' },
                { label: 'Profile', icon: 'fa-solid fa-user', path: 'pages/admin/profile.html' }
            ],
            divisionLabel: null,
            divisions: []
        },

        accounting: {
            profilePath: 'pages/accounting/profile.html',
            workspace: [
                { label: 'Homepage', icon: 'fa-solid fa-house', path: 'pages/accounting/index.html' },
                { label: 'Attendance', icon: 'fa-solid fa-calendar-check', path: 'pages/accounting/attendance.html' },
                { label: 'Documents', icon: 'fa-solid fa-folder', path: 'pages/accounting/documents.html' },
                { label: 'Calendar', icon: 'fa-solid fa-calendar', path: 'pages/accounting/calendar.html' },
                { label: 'Profile', icon: 'fa-solid fa-user', path: 'pages/accounting/profile.html' }
            ],
            divisionLabel: 'Accounting Divisions',
            divisions: [
                {
                    title: 'Common Operational Divisions',
                    icon: 'fa-solid fa-building-columns',
                    items: [
                        { label: 'Accounts Receivable (AR)', path: 'pages/accounting/operational-divisions/accounts-receivable/index.html' },
                        { label: 'Financial Reporting & FP&A', path: 'pages/accounting/operational-divisions/financial-reporting/index.html' },
                        { label: 'General Ledger (GL)', path: 'pages/accounting/operational-divisions/general-ledger/index.html' },
                        { label: 'Payroll Accounting', path: 'pages/accounting/operational-divisions/payroll-accounting/index.html' },
                        { label: 'Accounts Payable (AP)', path: 'pages/accounting/operational-divisions/accounts-payable/index.html' }
                    ]
                },
                {
                    title: 'Specialized Accounting Functions',
                    icon: 'fa-solid fa-calculator',
                    items: [
                        { label: 'Cost Accounting', path: 'pages/accounting/specialized-functions/cost-accounting/index.html' },
                        { label: 'Financial Accounting', path: 'pages/accounting/specialized-functions/financial-accounting/index.html' },
                        { label: 'Internal Audit & Controls', path: 'pages/accounting/specialized-functions/internal-audit/index.html' },
                        { label: 'Managerial Accounting', path: 'pages/accounting/specialized-functions/managerial-accounting/index.html' },
                        { label: 'Tax Accounting', path: 'pages/accounting/specialized-functions/tax-accounting/index.html' }
                    ]
                }
            ]
        },

        sales: {
            profilePath: 'pages/sales/profile.html',
            workspace: [
                { label: 'Homepage', icon: 'fa-solid fa-house', path: 'pages/sales/index.html' },
                { label: 'Attendance', icon: 'fa-solid fa-calendar-check', path: 'pages/sales/attendance.html' },
                { label: 'Documents', icon: 'fa-solid fa-folder', path: 'pages/sales/documents.html' },
                { label: 'Calendar', icon: 'fa-solid fa-calendar', path: 'pages/sales/calendar.html' },
                { label: 'Profile', icon: 'fa-solid fa-user', path: 'pages/sales/profile.html' }
            ],
            divisionLabel: 'Sales Department',
            divisions: [
                {
                    title: 'Core Sub-Teams by Sales Stage',
                    icon: 'fa-solid fa-chart-line',
                    items: [
                        { label: 'Account Management & Customer Success', path: 'pages/sales/sales-stages/account-management/index.html' },
                        { label: 'Closing & Opportunity Management (Account Executives)', path: 'pages/sales/sales-stages/closing-opportunities/index.html' },
                        { label: 'Lead Generation & Prospecting (SDRs & BDRs)', path: 'pages/sales/sales-stages/lead-generation/index.html' }
                    ]
                },
                {
                    title: 'Support and Operations Teams',
                    icon: 'fa-solid fa-gears',
                    items: [
                        { label: 'Sales Enablement & Training', path: 'pages/sales/support-operations/sales-enablement/index.html' },
                        { label: 'Sales Engineering & Solutions Engineering', path: 'pages/sales/support-operations/sales-engineering/index.html' },
                        { label: 'Sales Operations (RevOps)', path: 'pages/sales/support-operations/sales-operations/index.html' }
                    ]
                },
                {
                    title: 'Teams by Channel or Market',
                    icon: 'fa-solid fa-network-wired',
                    items: [
                        { label: 'Channel & Partner Sales', path: 'pages/sales/channels-markets/channel-partner-sales/index.html' },
                        { label: 'Enterprise & Key Accounts', path: 'pages/sales/channels-markets/enterprise-key-accounts/index.html' },
                        { label: 'Inside Sales', path: 'pages/sales/channels-markets/inside-sales/index.html' },
                        { label: 'Outside & Field Sales', path: 'pages/sales/channels-markets/outside-field-sales/index.html' }
                    ]
                }
            ]
        },

        'after-sales': {
            profilePath: 'pages/after-sales/profile.html',
            workspace: [
                { label: 'Homepage', icon: 'fa-solid fa-house', path: 'pages/after-sales/index.html' },
                { label: 'Attendance', icon: 'fa-solid fa-calendar-check', path: 'pages/after-sales/attendance.html' },
                { label: 'Documents', icon: 'fa-solid fa-folder', path: 'pages/after-sales/documents.html' },
                { label: 'Calendar', icon: 'fa-solid fa-calendar', path: 'pages/after-sales/calendar.html' },
                { label: 'Profile', icon: 'fa-solid fa-user', path: 'pages/after-sales/profile.html' }
            ],
            divisionLabel: 'After-Sales Divisions',
            divisions: [
                {
                    title: 'Customer Assistance & Education',
                    icon: 'fa-solid fa-headset',
                    items: [
                        { label: 'Help Desk & Omnichannel Support', path: 'pages/after-sales/customer-assistance/help-desk/index.html' },
                        { label: 'Onboarding & Training', path: 'pages/after-sales/customer-assistance/onboarding-training/index.html' }
                    ]
                },
                {
                    title: 'Retention & Engagement',
                    icon: 'fa-solid fa-heart',
                    items: [
                        { label: 'Follow-Ups & Feedback', path: 'pages/after-sales/retention-engagement/follow-ups-feedback/index.html' },
                        { label: 'Loyalty & Rewards', path: 'pages/after-sales/retention-engagement/loyalty-rewards/index.html' }
                    ]
                },
                {
                    title: 'Returns & Exchanges',
                    icon: 'fa-solid fa-rotate-left',
                    items: [
                        { label: 'Returns & Exchanges', path: 'pages/after-sales/returns-exchanges/index.html' }
                    ]
                },
                {
                    title: 'Technical & Warranty Support',
                    icon: 'fa-solid fa-screwdriver-wrench',
                    items: [
                        { label: 'Installation & Upgrades', path: 'pages/after-sales/technical-warranty/installation-upgrades/index.html' },
                        { label: 'Repairs & Maintenance', path: 'pages/after-sales/technical-warranty/repairs-maintenance/index.html' },
                        { label: 'Warranties & Replacements', path: 'pages/after-sales/technical-warranty/warranties-replacements/index.html' }
                    ]
                }
            ]
        },

        'credit-collection': {
            profilePath: 'pages/credit-collection/profile.html',
            workspace: [
                { label: 'Homepage', icon: 'fa-solid fa-house', path: 'pages/credit-collection/index.html' },
                { label: 'Attendance', icon: 'fa-solid fa-calendar-check', path: 'pages/credit-collection/attendance.html' },
                { label: 'Documents', icon: 'fa-solid fa-folder', path: 'pages/credit-collection/documents.html' },
                { label: 'Calendar', icon: 'fa-solid fa-calendar', path: 'pages/credit-collection/calendar.html' },
                { label: 'Profile', icon: 'fa-solid fa-user', path: 'pages/credit-collection/profile.html' }
            ],
            divisionLabel: 'Credit & Collection Divisions',
            divisions: [
                {
                    title: 'Business Credit',
                    icon: 'fa-solid fa-credit-card',
                    items: [
                        { label: 'Installment & Term Credit', path: 'pages/credit-collection/business-credit/installment-term-credit/index.html' },
                        { label: 'Revolving & Open Credit', path: 'pages/credit-collection/business-credit/revolving-open-credit/index.html' },
                        { label: 'Secured vs. Unsecured Credit', path: 'pages/credit-collection/business-credit/secured-vs-unsecured-credit/index.html' },
                        { label: 'Short-, Intermediate-, and Long-Term Credit', path: 'pages/credit-collection/business-credit/term-duration-credit/index.html' },
                        { label: 'Trade & Commercial Credit', path: 'pages/credit-collection/business-credit/trade-commercial-credit/index.html' }
                    ]
                },
                {
                    title: 'Stages of Collections',
                    icon: 'fa-solid fa-file-invoice-dollar',
                    items: [
                        { label: 'Hard & Late-Stage Collections', path: 'pages/credit-collection/collection-stages/hard-late-stage/index.html' },
                        { label: 'Preventive & Pre-Due Follow-Up', path: 'pages/credit-collection/collection-stages/preventive-pre-due/index.html' },
                        { label: 'Soft & Early-Stage Collections', path: 'pages/credit-collection/collection-stages/soft-early-stage/index.html' },
                        { label: 'Third-Party & Agency & Legal Collections', path: 'pages/credit-collection/collection-stages/third-party-legal/index.html' }
                    ]
                }
            ]
        }
    };

    static get(portalKey) {
        return this.PORTALS[portalKey] || this.PORTALS.admin;
    }
}

window.PortalConfig = PortalConfig;
