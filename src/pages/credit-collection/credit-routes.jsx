import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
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
import {
  BUSINESS_CREDIT_CONFIG,
  COLLECTION_STAGES_CONFIG,
} from '@/config/credit-collection-config';

const CreditDashboardPage = lazy(() =>
  import('@/pages/credit-collection/credit-dashboard-page').then((m) => ({
    default: m.CreditDashboardPage,
  }))
);

const BusinessCreditPage = lazy(() =>
  import('@/pages/credit-collection/business-credit-page').then((m) => ({
    default: m.BusinessCreditPage,
  }))
);

const CollectionStagesPage = lazy(() =>
  import('@/pages/credit-collection/collection-stages-page').then((m) => ({
    default: m.CollectionStagesPage,
  }))
);

export function renderCreditRoutes() {
  const portal = PORTALS['credit-collection'];
  const prefix = `${portal.basePath}/`;

  return (
    <Route
      path={portal.basePath}
      element={<DashboardLayout portalKey="credit-collection" />}
    >
      <Route index element={<CreditDashboardPage />} />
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
        path="activity-history"
        element={
          <ActivityHistoryView
            portalName="Credit & Collection Department"
            department="credit"
          />
        }
      />
      <Route
        path="profile"
        element={<ProfileView roleLabel="Credit & Collection Staff" />}
      />

      {portal.divisions.flatMap((group) =>
        group.items.map((item) => {
          const isBusinessCredit = Boolean(BUSINESS_CREDIT_CONFIG[item.label]);
          const isCollectionStage = Boolean(
            COLLECTION_STAGES_CONFIG[item.label]
          );
          return (
            <Route
              key={item.path}
              path={item.path.slice(prefix.length)}
              element={
                isBusinessCredit ? (
                  <BusinessCreditPage divisionTitle={item.label} />
                ) : isCollectionStage ? (
                  <CollectionStagesPage divisionTitle={item.label} />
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
      <Route
        path="business-credit/secured-vs-unsecured-credit"
        element={
          <Navigate
            to="/credit-collection/business-credit/installment-term-credit"
            replace
          />
        }
      />
      <Route
        path="business-credit/term-duration-credit"
        element={
          <Navigate
            to="/credit-collection/business-credit/installment-term-credit"
            replace
          />
        }
      />
    </Route>
  );
}
