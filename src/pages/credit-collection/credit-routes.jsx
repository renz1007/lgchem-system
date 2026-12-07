import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  AttendanceView,
  CalendarView,
  DepartmentDashboardPage,
  DivisionDashboardView,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';

export function renderCreditRoutes() {
  const portal = PORTALS['credit-collection'];
  const prefix = `${portal.basePath}/`;

  return (
    <Route
      path={portal.basePath}
      element={<DashboardLayout portalKey="credit-collection" />}
    >
      <Route
        index
        element={
          <DepartmentDashboardPage
            portalKey="credit-collection"
            portalSubtitle="Credit & Collection Department Dashboard"
          />
        }
      />
      <Route
        path="attendance"
        element={<AttendanceView department="Credit & Collection Department" />}
      />
      <Route
        path="documents"
        element={<DocumentsView portalName="Credit & Collection Department" />}
      />
      <Route
        path="calendar"
        element={<CalendarView portalName="Credit & Collection Department" />}
      />
      <Route
        path="profile"
        element={<ProfileView roleLabel="Credit & Collection Staff" />}
      />

      {portal.divisions.flatMap((group) =>
        group.items.map((item) => (
          <Route
            key={item.path}
            path={item.path.slice(prefix.length)}
            element={
              <DivisionDashboardView
                portalName={portal.name}
                portalBasePath={portal.basePath}
                groupTitle={group.title}
                divisionTitle={item.label}
              />
            }
          />
        ))
      )}
    </Route>
  );
}
