import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Home,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Smartphone,
  User,
} from 'lucide-react';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="placeholder-shell">
      <section className="page-placeholder" aria-label="Page Not Found">
        <div className="page-placeholder__header">
          <div className="page-placeholder__brand">
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Logo"
              className="page-placeholder__logo"
            />
            <span className="page-placeholder__portal">
              LGCHEM TRADING &amp; MANUFACTURING
            </span>
          </div>
          <span className="page-placeholder__badge">
            <AlertCircle size={13} aria-hidden="true" /> 404 Not Found
          </span>
        </div>

        <h1 className="page-placeholder__title">Page Not Found</h1>
        <p className="page-placeholder__subtitle">
          The page <code>{pathname}</code> could not be found or is temporarily
          unavailable. If you have limited or no internet connection, you can
          reach our team directly by phone or SMS below.
        </p>

        <div
          className="page-placeholder__meta page-placeholder__meta--2col"
          aria-label="Direct LGChem Contact Information"
        >
          <div className="page-placeholder__meta-item">
            <span className="page-placeholder__meta-label">
              <Phone
                size={12}
                aria-hidden="true"
                style={{ verticalAlign: 'middle', marginRight: 5 }}
              />
              Sales &amp; Support Landline
            </span>
            <a
              href="tel:+63288094889"
              className="page-placeholder__meta-value"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              (02) 8809-4889
            </a>
          </div>
          <div className="page-placeholder__meta-item">
            <span className="page-placeholder__meta-label">
              <Smartphone
                size={12}
                aria-hidden="true"
                style={{ verticalAlign: 'middle', marginRight: 5 }}
              />
              Mobile / SMS / Viber
            </span>
            <a
              href="tel:+639171333207"
              className="page-placeholder__meta-value"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              0917 133 3207
            </a>
          </div>
          <div className="page-placeholder__meta-item">
            <span className="page-placeholder__meta-label">
              <Mail
                size={12}
                aria-hidden="true"
                style={{ verticalAlign: 'middle', marginRight: 5 }}
              />
              Email
            </span>
            <a
              href="mailto:sales@lgchem.com.ph"
              className="page-placeholder__meta-value"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              sales@lgchem.com.ph
            </a>
          </div>
          <div className="page-placeholder__meta-item">
            <span className="page-placeholder__meta-label">
              <MapPin
                size={12}
                aria-hidden="true"
                style={{ verticalAlign: 'middle', marginRight: 5 }}
              />
              Main Office
            </span>
            <span className="page-placeholder__meta-value">
              Alabang Corporate Center, West Service Rd., Muntinlupa City
            </span>
          </div>
        </div>

        <div className="page-placeholder__links">
          <Link
            to="/"
            className="page-placeholder__btn page-placeholder__btn--primary"
          >
            <Home size={14} aria-hidden="true" /> Return to Home
          </Link>
          <Link to="/store" className="page-placeholder__btn">
            <ShoppingBag size={14} aria-hidden="true" /> Fire Safety Store
          </Link>
          <Link to="/login" className="page-placeholder__btn">
            <User size={14} aria-hidden="true" /> My Portal
          </Link>
        </div>
      </section>
    </div>
  );
}
