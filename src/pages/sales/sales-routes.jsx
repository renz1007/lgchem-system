import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  ActivityHistoryView,
  AttendanceView,
  CalendarView,
  DocumentsView,
  ProfileView,
} from '@/pages/shared/lazy-portal-views';
import { PORTALS } from '@/config/portal-config';

const SalesDashboardPage = lazy(() =>
  import('@/pages/sales/sales-dashboard-page').then((m) => ({
    default: m.SalesDashboardPage,
  }))
);

const SalesDivisionPage = lazy(() =>
  import('@/pages/sales/sales-division-page').then((m) => ({
    default: m.SalesDivisionPage,
  }))
);

export function renderSalesRoutes() {
  const portal = PORTALS.sales;
  const prefix = `${portal.basePath}/`;

  return (
    <Route path={portal.basePath} element={<DashboardLayout portalKey="sales" />}>
      <Route index element={<SalesDashboardPage />} />
      <Route
        path="attendance"
        element={<AttendanceView department="Sales Department" />}
      />
      <Route
        path="documents"
        element={<DocumentsView portalName="Sales Department" />}
      />
      <Route
        path="calendar"
        element={<CalendarView portalName="Sales Department" />}
      />
      <Route
        path="activity-history"
        element={
          <ActivityHistoryView
            portalName="Sales Department"
            department="sales"
          />
        }
      />
      <Route path="profile" element={<ProfileView roleLabel="Sales Staff" />} />

      {portal.divisions.flatMap((group) => {
        const routes = [];
        if (group.path) {
          routes.push(
            <Route
              key={group.path}
              path={group.path.slice(prefix.length)}
              element={
                <SalesDivisionPage
                  divisionTitle="Quotations & Sales Orders"
                  viewMode="all"
                />
              }
            />
          );
        }
        group.items.forEach((item) => {
          routes.push(
            <Route
              key={item.path}
              path={item.path.slice(prefix.length)}
              element={
                <SalesDivisionPage
                  divisionTitle="Quotations & Sales Orders"
                  viewMode={
                    item.path.endsWith('/store-sales') ? 'store' : 'quotations'
                  }
                />
              }
            />
          );
        });
        return routes;
      })}

      {/* Legacy division routes resolve to the unified Quotations & Sales Orders view */}
      <Route
        path="sales-stages/*"
        element={<SalesDivisionPage divisionTitle="Quotations & Sales Orders" />}
      />
      <Route
        path="support-operations/*"
        element={<SalesDivisionPage divisionTitle="Quotations & Sales Orders" />}
      />
      <Route
        path="channels-markets/*"
        element={<SalesDivisionPage divisionTitle="Quotations & Sales Orders" />}
      />
    </Route>
  );
}
