import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  ActivityHistoryView,
  AttendanceView,
  CalendarView,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';

const AdminDashboardPage = lazy(() =>
  import('./admin-dashboard-page').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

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
      <Route index element={<AdminDashboardPage />} />
      <Route
        path="attendance"
        element={<AttendanceView department="Administration" />}
      />
      <Route path="user-accounts" element={<AccessAccountsPage />} />
      <Route
        path="access-accounts"
        element={<Navigate to="/admin/user-accounts" replace />}
      />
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
      <Route
        path="activity-history"
        element={
          <ActivityHistoryView
            portalName="Administration"
            department="all"
            allowDepartmentFilter
          />
        }
      />
      <Route path="profile" element={<ProfileView roleLabel="Administrator" />} />
    </Route>
  );
}
