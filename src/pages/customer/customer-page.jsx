import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun } from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { useTheme } from '@/hooks/use-theme';
import {
  clearCurrentUser,
  getCurrentUser,
  recordAuthEvent,
} from '@/utils/auth-session';

function readCustomer() {
  try {
    return (
      JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null') ||
      JSON.parse(sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null')
    );
  } catch {
    return null;
  }
}

function readCartCount() {
  try {
    const items = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.STORE_CART) || '[]'
    );
    return Array.isArray(items)
      ? items.reduce((sum, item) => sum + Number(item.qty || 0), 0)
      : 0;
  } catch {
    return 0;
  }
}

export function CustomerPage({ section = 'home' }) {
  const isReferrals = section === 'referrals';
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [customer] = useState(readCustomer);
  const [cartCount] = useState(readCartCount);
  const [copied, setCopied] = useState(false);

  function handleLogout() {
    const currentUser = getCurrentUser();
    if (currentUser) {
      recordAuthEvent('LOGOUT', currentUser);
    }
    clearCurrentUser();
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
    } catch {
      // Ignore storage errors
    }
    navigate('/login', { replace: true });
  }

  const referralCode = customer?.username
    ? `LGCHEM-${customer.username.toUpperCase().slice(0, 8)}`
    : 'LGCHEM-PARTNER2026';

  function handleCopyCode() {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg-page)', padding: '32px 20px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            padding: '16px 22px',
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 14,
            marginBottom: 22,
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Logo"
              style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'contain' }}
            />
            <div>
              <strong style={{ color: 'var(--color-primary-dark)', display: 'block' }}>
                LGChem Customer Portal
              </strong>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                {customer ? `Signed in as ${customer.name || customer.username}` : 'Guest Preview'}
              </span>
            </div>
          </div>

          <nav style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/customer" className="page-placeholder__btn">
              <i className="fa-solid fa-house" /> Overview
            </Link>
            <Link to="/customer/referrals" className="page-placeholder__btn">
              <i className="fa-solid fa-share-nodes" /> Referrals
            </Link>
            <Link to="/store" className="page-placeholder__btn page-placeholder__btn--primary">
              <i className="fa-solid fa-store" /> Store ({cartCount})
            </Link>
            <Link to="/" className="page-placeholder__btn">
              Company Site
            </Link>
            <button
              type="button"
              className="page-placeholder__btn"
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {isDark ? (
                <Sun size={15} aria-hidden="true" />
              ) : (
                <Moon size={15} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="page-placeholder__btn"
              onClick={handleLogout}
            >
              <LogOut size={15} aria-hidden="true" /> Logout
            </button>
          </nav>
        </header>

        {!isReferrals ? (
          <section className="page-placeholder" style={{ maxWidth: '100%' }}>
            <div className="page-placeholder__header">
              <span className="page-placeholder__badge">
                <i className="fa-solid fa-shield-halved" /> Customer Self-Service
              </span>
              <span className="page-placeholder__portal">LGChem Trading &amp; Manufacturing</span>
            </div>
            <h1 className="page-placeholder__title">
              Welcome{customer ? `, ${customer.name || customer.username}` : ''}
            </h1>
            <p className="page-placeholder__subtitle">
              Browse certified fire protection equipment, manage your shopping cart, or share your referral code with partners.
            </p>
            <div className="page-placeholder__meta">
              <div className="page-placeholder__meta-item">
                <span className="page-placeholder__meta-label">Items in Store Cart</span>
                <span className="page-placeholder__meta-value">{cartCount} item(s)</span>
              </div>
              <div className="page-placeholder__meta-item">
                <span className="page-placeholder__meta-label">Support Hotline</span>
                <span className="page-placeholder__meta-value">0917 133 3207 · lgchemt@gmail.com</span>
              </div>
            </div>
          </section>
        ) : (
          <section className="page-placeholder" style={{ maxWidth: '100%' }}>
            <div className="page-placeholder__header">
              <span className="page-placeholder__badge">
                <i className="fa-solid fa-gift" /> Referral Program
              </span>
              <span className="page-placeholder__portal">Customer Rewards</span>
            </div>
            <h1 className="page-placeholder__title">Refer a Partner or Business</h1>
            <p className="page-placeholder__subtitle">
              Share your unique LGChem referral code with businesses looking for fire extinguishers, suppression systems, or PPE.
            </p>
            <div className="page-placeholder__meta">
              <div className="page-placeholder__meta-item">
                <span className="page-placeholder__meta-label">Your Referral Code</span>
                <span className="page-placeholder__meta-value" style={{ fontSize: 18, fontWeight: 800 }}>
                  {referralCode}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="page-placeholder__btn page-placeholder__btn--primary"
              onClick={handleCopyCode}
            >
              <i className="fa-solid fa-copy" /> {copied ? 'Copied!' : 'Copy Referral Code'}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
