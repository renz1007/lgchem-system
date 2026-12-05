import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { AttendanceView } from '@/pages/shared/attendance-view';
import { DocumentsView } from '@/pages/shared/documents-view';
import { CalendarView } from '@/pages/shared/calendar-view';
import { ProfileView } from '@/pages/shared/profile-view';
import { DivisionDashboardView } from '@/pages/shared/division-dashboard-view';
import { PORTALS } from '@/config/portal-config';

export function renderAccountingRoutes() {
  const portal = PORTALS.accounting;
  const prefix = `${portal.basePath}/`;

  return (
    <Route
      path={portal.basePath}
      element={<DashboardLayout portalKey="accounting" />}
    >
      <Route
        index
        element={
          <DashboardView
            portalSubtitle="Accounting Department Dashboard"
            canManageAnnouncements={false}
          />
        }
      />
      <Route
        path="attendance"
        element={<AttendanceView department="Accounting Department" />}
      />
      <Route
        path="documents"
        element={<DocumentsView portalName="Accounting Department" />}
      />
      <Route
        path="calendar"
        element={<CalendarView portalName="Accounting Department" />}
      />
      <Route
        path="profile"
        element={<ProfileView roleLabel="Accounting Staff" />}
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
