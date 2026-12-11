import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  AttendanceView,
  CalendarView,
  DepartmentDashboardPage,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';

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
      <Route
        index
        element={
          <DepartmentDashboardPage
            portalKey="after-sales"
            portalSubtitle="After-Sales Department Dashboard"
          />
        }
      />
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
    </Route>
  );
}
