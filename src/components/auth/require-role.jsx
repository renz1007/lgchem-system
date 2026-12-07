import { Navigate, useLocation } from 'react-router-dom';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  canAccessPortal,
  getCurrentUser,
  getDefaultDestination,
  normalizeRole,
} from '@/utils/auth-session';

function hasStorefrontCustomerSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

/**
 * Route guard enforcing authentication and role-based portal access.
 */
export function RequireRole({
  portalKey = null,
  allowCustomerSession = false,
  children,
}) {
  const location = useLocation();
  const currentUser = getCurrentUser();

  if (allowCustomerSession) {
    const role = currentUser ? normalizeRole(currentUser.role) : null;
    if (hasStorefrontCustomerSession() || role === 'customer') {
      return children;
    }
    if (currentUser) {
      const fallback = getDefaultDestination(currentUser.role) || '/login';
      return <Navigate to={fallback} replace />;
    }
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  if (!currentUser) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  if (portalKey && !canAccessPortal(currentUser.role, portalKey)) {
    const fallback = getDefaultDestination(currentUser.role) || '/login';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
