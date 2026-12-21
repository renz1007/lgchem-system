import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  ActivityHistoryView,
  AttendanceView,
  CalendarView,
  DivisionDashboardView,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';
import { OPERATIONAL_ACCOUNTING_CONFIG } from '@/config/operational-accounting-config';
import { SPECIALIZED_ACCOUNTING_CONFIG } from '@/config/specialized-accounting-config';

const AccountingDashboardPage = lazy(() =>
  import('@/pages/accounting/accounting-dashboard-page').then((m) => ({
    default: m.AccountingDashboardPage,
  }))
);

const OperationalAccountingPage = lazy(() =>
  import('@/pages/accounting/operational-accounting-page').then((m) => ({
    default: m.OperationalAccountingPage,
  }))
);

const SpecializedAccountingPage = lazy(() =>
  import('@/pages/accounting/specialized-accounting-page').then((m) => ({
    default: m.SpecializedAccountingPage,
  }))
);

export function renderAccountingRoutes() {
  const portal = PORTALS.accounting;
  const prefix = `${portal.basePath}/`;

  return (
    <Route
      path={portal.basePath}
      element={<DashboardLayout portalKey="accounting" />}
    >
      <Route index element={<AccountingDashboardPage />} />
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
        path="activity-history"
        element={
          <ActivityHistoryView
            portalName="Accounting Department"
            department="accounting"
          />
        }
      />
      <Route
        path="profile"
        element={<ProfileView roleLabel="Accounting Staff" />}
      />

      {portal.divisions.flatMap((group) =>
        group.items.map((item) => {
          const isSpecialized = Boolean(
            SPECIALIZED_ACCOUNTING_CONFIG[item.label]
          );
          const isOperational = Boolean(
            OPERATIONAL_ACCOUNTING_CONFIG[item.label]
          );
          return (
            <Route
              key={item.path}
              path={item.path.slice(prefix.length)}
              element={
                isSpecialized ? (
                  <SpecializedAccountingPage divisionTitle={item.label} />
                ) : isOperational ? (
                  <OperationalAccountingPage divisionTitle={item.label} />
                ) : (
                  <DivisionDashboardView
                    portalName={portal.name}
                    portalBasePath={portal.basePath}
                    groupTitle={group.title}
                    divisionTitle={item.label}
                  />
                )
              }
            />
          );
        })
      )}
    </Route>
  );
}
