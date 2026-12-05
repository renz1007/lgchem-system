import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { AttendanceView } from '@/pages/shared/attendance-view';
import { DocumentsView } from '@/pages/shared/documents-view';
import { CalendarView } from '@/pages/shared/calendar-view';
import { ProfileView } from '@/pages/shared/profile-view';
import { AccessAccountsPage } from './access-accounts-page';
import { IdRegisterPage } from './id-register-page';
import { LoginHistoryPage } from './login-history-page';
import { PORTALS } from '@/config/portal-config';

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
