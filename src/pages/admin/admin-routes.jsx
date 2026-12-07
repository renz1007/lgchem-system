import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  AttendanceView,
  CalendarView,
  DashboardView,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';

const AccessAccountsPage = lazy(() =>
  import('./access-accounts-page').then((m) => ({
    default: m.AccessAccountsPage,
  }))
);
const ProductsPage = lazy(() =>
  import('./products-page').then((m) => ({ default: m.ProductsPage }))
);
const IdRegisterPage = lazy(() =>
  import('./id-register-page').then((m) => ({ default: m.IdRegisterPage }))
);
const LoginHistoryPage = lazy(() =>
  import('./login-history-page').then((m) => ({ default: m.LoginHistoryPage }))
);

export function renderAdminRoutes() {
  const portal = PORTALS.admin;

  return (
    <Route path={portal.basePath} element={<DashboardLayout portalKey="admin" />}>
      <Route
        index
        element={
          <DashboardView
            portalSubtitle="Administration — Management System Dashboard"
            canManageAnnouncements
          />
        }
      />
      <Route
        path="attendance"
        element={<AttendanceView department="Administration" />}
      />
      <Route path="access-accounts" element={<AccessAccountsPage />} />
      <Route
        path="documents"
        element={<DocumentsView portalName="Administration" />}
      />
      <Route path="products" element={<ProductsPage />} />
      <Route path="id-register" element={<IdRegisterPage />} />
      <Route
        path="calendar"
        element={<CalendarView portalName="Administration" />}
      />
      <Route path="login-history" element={<LoginHistoryPage />} />
      <Route path="profile" element={<ProfileView roleLabel="Administrator" />} />
    </Route>
  );
}
