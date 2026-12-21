import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useTheme } from '@/hooks/use-theme';
import { RequireRole } from '@/components/auth/require-role';
import { LoadingScreen } from '@/components/common/loading-screen';
import { OfflineBanner } from '@/components/common/offline-banner';
import { renderAdminRoutes } from '@/pages/admin/admin-routes';
import { renderAccountingRoutes } from '@/pages/accounting/accounting-routes';
import { renderSalesRoutes } from '@/pages/sales/sales-routes';
import { renderAfterSalesRoutes } from '@/pages/after-sales/after-sales-routes';
import { renderCreditRoutes } from '@/pages/credit-collection/credit-routes';

const HomePage = lazy(() =>
  import('@/pages/public/home-page').then((m) => ({ default: m.HomePage }))
);
const StorePage = lazy(() =>
  import('@/pages/store/store-page').then((m) => ({ default: m.StorePage }))
);
const LoginPage = lazy(() =>
  import('@/pages/auth/login-page').then((m) => ({ default: m.LoginPage }))
);
const VerificationPage = lazy(() =>
  import('@/pages/auth/verification-page').then((m) => ({
    default: m.VerificationPage,
  }))
);
const CustomerPage = lazy(() =>
  import('@/pages/customer/customer-page').then((m) => ({
    default: m.CustomerPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/not-found-page').then((m) => ({ default: m.NotFoundPage }))
);

export function App() {
  // Ensure saved lgchem_theme applies even on standalone routes
  useTheme();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <>
      <OfflineBanner />
      <Suspense fallback={<LoadingScreen label="Loading LGChem..." />}>
      <Routes>
        {/* Public, Storefront, Auth & Customer */}
        <Route path="/" element={<HomePage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/login" element={<LoginPage mode="login" portal="staff" />} />
        <Route
          path="/customer/login"
          element={<LoginPage mode="login" portal="customer" />}
        />
        <Route
          path="/customer/register"
          element={<LoginPage mode="register" portal="customer" />}
        />
        <Route
          path="/register"
          element={<LoginPage mode="register" portal="customer" />}
        />
        <Route path="/verify" element={<VerificationPage />} />
        <Route
          path="/customer"
          element={
            <RequireRole allowCustomerSession>
              <CustomerPage section="home" />
            </RequireRole>
          }
        />
        <Route
          path="/customer/account"
          element={
            <RequireRole allowCustomerSession>
              <CustomerPage section="account" />
            </RequireRole>
          }
        />
        <Route
          path="/customer/referrals"
          element={
            <RequireRole allowCustomerSession>
              <CustomerPage section="account" />
            </RequireRole>
          }
        />

        {/* Internal Portals */}
        {renderAdminRoutes()}
        {renderAccountingRoutes()}
        {renderSalesRoutes()}
        {renderAfterSalesRoutes()}
        {renderCreditRoutes()}

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </>
  );
}
