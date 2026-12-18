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

const AfterSalesDashboardPage = lazy(() =>
  import('@/pages/after-sales/after-sales-dashboard-page').then((m) => ({
    default: m.AfterSalesDashboardPage,
  }))
);

const AfterSalesDivisionPage = lazy(() =>
  import('@/pages/after-sales/after-sales-division-page').then((m) => ({
    default: m.AfterSalesDivisionPage,
  }))
);

export function renderAfterSalesRoutes() {
  const portal = PORTALS['after-sales'];
  const prefix = `${portal.basePath}/`;

  return (
    <Route
      path={portal.basePath}
      element={<DashboardLayout portalKey="after-sales" />}
    >
      <Route index element={<AfterSalesDashboardPage />} />
      <Route
        path="attendance"
        element={<AttendanceView department="After-Sales Department" />}
      />
      <Route
        path="documents"
        element={<DocumentsView portalName="After-Sales Department" />}
      />
      <Route
        path="calendar"
        element={<CalendarView portalName="After-Sales Department" />}
      />
      <Route
        path="activity-history"
        element={
          <ActivityHistoryView
            portalName="After-Sales Department"
            department="after_sales"
          />
        }
      />
      <Route
        path="profile"
        element={<ProfileView roleLabel="After-Sales Staff" />}
      />

      {portal.divisions.flatMap((group) =>
        group.items.map((item) => (
          <Route
            key={item.path}
            path={item.path.slice(prefix.length)}
            element={<AfterSalesDivisionPage divisionTitle={item.label} />}
          />
        ))
      )}

      {/* Legacy After-Sales sub-route redirects */}
      <Route
        path="customer-assistance/help-desk"
        element={<Navigate to="/after-sales/customer-support/help-desk" replace />}
      />
      <Route
        path="retention-engagement/follow-ups-feedback"
        element={<Navigate to="/after-sales/customer-support/help-desk" replace />}
      />
      <Route
        path="feedback"
        element={<Navigate to="/after-sales/customer-support/help-desk" replace />}
      />
      <Route
        path="technical-warranty/repairs-maintenance"
        element={
          <Navigate
            to="/after-sales/technical-service/refilling-repairs"
            replace
          />
        }
      />
      <Route
        path="technical-warranty/installation-upgrades"
        element={
          <Navigate
            to="/after-sales/technical-service/installation-training"
            replace
          />
        }
      />
      <Route
        path="customer-assistance/onboarding-training"
        element={
          <Navigate
            to="/after-sales/technical-service/installation-training"
            replace
          />
        }
      />
      <Route
        path="onboarding"
        element={
          <Navigate
            to="/after-sales/technical-service/installation-training"
            replace
          />
        }
      />
      <Route
        path="technical-warranty/warranties-replacements"
        element={
          <Navigate
            to="/after-sales/technical-service/warranties-returns"
            replace
          />
        }
      />
      <Route
        path="returns-exchanges"
        element={
          <Navigate
            to="/after-sales/technical-service/warranties-returns"
            replace
          />
        }
      />
      <Route
        path="returns"
        element={
          <Navigate
            to="/after-sales/technical-service/warranties-returns"
            replace
          />
        }
      />
      <Route
        path="retention-engagement/loyalty-rewards"
        element={<Navigate to="/after-sales" replace />}
      />
    </Route>
  );
}
