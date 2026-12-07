import { Route, Routes } from 'react-router-dom';
import { useTheme } from '@/hooks/use-theme';
import { HomePage } from '@/pages/public/home-page';
import { StorePage } from '@/pages/store/store-page';
import { LoginPage } from '@/pages/auth/login-page';
import { VerificationPage } from '@/pages/auth/verification-page';
import { CustomerPage } from '@/pages/customer/customer-page';
import { RequireRole } from '@/components/auth/require-role';
import { renderAdminRoutes } from '@/pages/admin/admin-routes';
import { renderAccountingRoutes } from '@/pages/accounting/accounting-routes';
import { renderSalesRoutes } from '@/pages/sales/sales-routes';
import { renderAfterSalesRoutes } from '@/pages/after-sales/after-sales-routes';
import { renderCreditRoutes } from '@/pages/credit-collection/credit-routes';
import { NotFoundPage } from '@/pages/not-found-page';

export function App() {
  // Ensure saved lgchem_theme applies even on standalone routes
  useTheme();

  return (
    <Routes>
      {/* Public, Storefront, Auth & Customer */}
      <Route path="/" element={<HomePage />} />
      <Route path="/store" element={<StorePage />} />
      <Route path="/login" element={<LoginPage mode="login" />} />
      <Route path="/register" element={<LoginPage mode="register" />} />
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
        path="/customer/referrals"
        element={
          <RequireRole allowCustomerSession>
            <CustomerPage section="referrals" />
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
  );
}
