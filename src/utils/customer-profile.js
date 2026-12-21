import { STORAGE_KEYS } from '@/utils/storage-keys';

export const FULFILLMENT_OPTIONS = Object.freeze([
  'Delivery',
  'Alabang Main Office Pickup',
  'Bacoor Plant Pickup',
]);

export const BASE_PAYMENT_METHODS = Object.freeze([
  'COD',
  'Bank Transfer',
  'GCash',
  'Check',
]);

export const CREDIT_PAYMENT_METHODS = Object.freeze([
  'Net 30',
  '50/50 2-Gives',
]);

export const PERCENT_PRESETS = Object.freeze([5, 10, 15, 20]);

export const AGREEMENT_REF_PRESETS = Object.freeze([
  'Boss Call',
  'Viber / Chat',
  'Loyal Rate',
  'Bulk Quote',
]);

/**
 * Determine whether a customer account is unlocked for credit-term checkout.
 */
export function isCustomerCreditApproved(customer) {
  if (!customer || typeof customer !== 'object') return false;
  if (customer.creditApproved === true || customer.credit_approved === true) {
    return true;
  }
  const accountType = String(customer.accountType || '').toLowerCase();
  return accountType.includes('corporate') || accountType.includes('b2b');
}

/**
 * Return payment methods permitted for the given customer account.
 */
export function getAvailablePaymentMethods(customer) {
  if (isCustomerCreditApproved(customer)) {
    return [...BASE_PAYMENT_METHODS, ...CREDIT_PAYMENT_METHODS];
  }
  return [...BASE_PAYMENT_METHODS];
}

/**
 * Save newly entered or updated checkout contact details back to the customer profile.
 */
export function saveCustomerContactDetails(customer, { name, phone, address }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanAddress = String(address || '').trim();
  if (!cleanPhone && !cleanAddress && !cleanName) return customer;

  try {
    const rawSession = localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed && typeof parsed === 'object') {
        const updatedSession = {
          ...parsed,
          ...(cleanName ? { name: cleanName } : {}),
          ...(cleanPhone ? { phone: cleanPhone } : {}),
          ...(cleanAddress ? { address: cleanAddress } : {}),
        };
        localStorage.setItem(
          STORAGE_KEYS.CUSTOMER_SESSION,
          JSON.stringify(updatedSession)
        );
      }
    }

    const matchKey = String(
      customer?.email || customer?.username || ''
    )
      .trim()
      .toLowerCase();

    if (matchKey) {
      const rawAccounts = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS);
      const parsedAccounts = rawAccounts ? JSON.parse(rawAccounts) : [];
      if (Array.isArray(parsedAccounts)) {
        const nextAccounts = parsedAccounts.map((acc) => {
          const accEmail = String(acc?.email || '').trim().toLowerCase();
          const accUser = String(acc?.username || '').trim().toLowerCase();
          if (accEmail !== matchKey && accUser !== matchKey) return acc;
          return {
            ...acc,
            ...(cleanName ? { name: cleanName } : {}),
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            ...(cleanAddress ? { address: cleanAddress } : {}),
          };
        });
        localStorage.setItem(
          STORAGE_KEYS.CUSTOMER_ACCOUNTS,
          JSON.stringify(nextAccounts)
        );
      }
    }
  } catch {
    // Ignore storage quota errors
  }

  return {
    ...(customer || {}),
    ...(cleanName ? { name: cleanName } : {}),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    ...(cleanAddress ? { address: cleanAddress } : {}),
  };
}
