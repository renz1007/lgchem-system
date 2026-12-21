/* ==========================================================================
   LGChem Management System — Shared Browser Storage Contracts
   Preserves all legacy localStorage, sessionStorage, and IndexedDB keys
   so existing browser data stays compatible across the React migration.
   ========================================================================== */

export const STORAGE_KEYS = Object.freeze({
  // Theme (localStorage: 'true' | 'false')
  THEME: 'lgchem_theme',
  HOME_THEME: 'lgchem_home_theme',
  STORE_THEME: 'lgchem_store_theme',

  // Auth & Sessions (localStorage / sessionStorage)
  ACCOUNTS: 'lgchem_accounts',
  USER_ACCOUNTS: 'lgchem_user_accounts',
  CURRENT_USER: 'lgchem_current_user',
  ACTIVE_SESSION: 'lgchem_active_session',
  LOGIN_HISTORY: 'lgchem_login_logout_history',

  // Storefront (localStorage)
  CUSTOMER_ACCOUNTS: 'lgchem_customer_accounts_v1',
  CUSTOMER_SESSION: 'lgchem_customer_session_v1',
  STORE_CART: 'lgchem_store_cart_v1',
  STORE_WISHLIST: 'lgchem_store_wishlist_v1',
  CUSTOMER_ORDERS: 'lgchem_customer_orders_v1',

  // Operational Data (localStorage)
  ANNOUNCEMENTS: 'lgchem_company_announcements',
  ATTENDANCE_RECORDS: 'lgchem_attendance_records',
  CALENDAR_RECORDS: 'lgchem_calendar_records',
  ID_REGISTER: 'lgchem_id_register',
  ADMIN_PROFILE: 'lgchem_admin_profile',
  ADMIN_PRODUCTS: 'lgchem_admin_products',
  DEPARTMENT_RECORDS: 'lgchem_department_records_v1',
  ACTIVITY_LOGS: 'lgchem_activity_logs_v1',
});

export const INDEXED_DB = Object.freeze({
  DOCUMENTS_DB: 'LG_CHEM_DocumentManagement',
  DOCUMENTS_STORE: 'documents',
});
