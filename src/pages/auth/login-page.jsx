import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calculator,
  ClipboardCheck,
  CreditCard,
  FileText,
  Headset,
  Package,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  getCurrentUser,
  getDefaultDestination,
  normalizeRole,
  recordAuthEvent,
  setCurrentUser,
} from '@/utils/auth-session';
import '@/styles/pages/auth-login.css';

/*
  DEMO AUTHENTICATION ONLY.
  Accounts are stored in this browser using localStorage.
  Not secure for production — replace with server-side auth & password hashing.
*/
const DEMO_ACCOUNTS = {
  admin: {
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    destination: '/admin',
  },
  sales: {
    username: 'sales',
    password: 'sales123',
    role: 'sales',
    destination: '/sales',
  },
  accounting: {
    username: 'accounting',
    password: 'accounting123',
    role: 'accounting',
    destination: '/accounting',
  },
  customer: {
    username: 'customer',
    name: 'LGChem Demo Customer',
    email: 'customer@lgchem.com.ph',
    password: 'customer123',
    role: 'customer',
    destination: '/customer',
  },
  credit: {
    username: 'credit',
    password: 'credit123',
    role: 'credit',
    destination: '/credit-collection',
  },
  aftersales: {
    username: 'aftersales',
    password: 'aftersales123',
    role: 'aftersales',
    destination: '/after-sales',
  },
};

const STAFF_ROLES = new Set([
  'admin',
  'sales',
  'accounting',
  'aftersales',
  'credit',
]);

const STAFF_HIGHLIGHTS = [
  { Icon: Users, label: 'Admin & HR' },
  { Icon: Calculator, label: 'Accounting & AR' },
  { Icon: TrendingUp, label: 'Sales & Quotations' },
  { Icon: Headset, label: 'After-Sales & SLA' },
  { Icon: CreditCard, label: 'Credit & Collection' },
  { Icon: Building2, label: 'Operations Vault' },
];

const CUSTOMER_HIGHLIGHTS = [
  { Icon: Package, label: 'Order & Delivery Tracking' },
  { Icon: FileText, label: 'Official Sales Quotations' },
  { Icon: RefreshCw, label: 'Refilling & Recharging' },
  { Icon: ShieldCheck, label: 'Warranty & Service SLA' },
  { Icon: ClipboardCheck, label: 'Receipts & Statements' },
  { Icon: UserCheck, label: 'Account Self-Service' },
];

function getSavedAccounts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getStorefrontCustomerAccounts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getAdminManagedAccounts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.USER_ACCOUNTS);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

function startSession(account, rememberMe) {
  const sessionUser = setCurrentUser(account, rememberMe);
  if (!sessionUser) return null;
  if (normalizeRole(sessionUser.role) === 'customer') {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_SESSION,
        JSON.stringify({
          name: sessionUser.name || sessionUser.username,
          username: sessionUser.username,
          email: sessionUser.email || '',
          role: 'customer',
          signedInAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage errors
    }
  }
  recordAuthEvent('LOGIN', sessionUser);
  return sessionUser;
}

export function LoginPage({ mode = 'login', portal = 'staff' }) {
  const isCustomerPortal = portal === 'customer';
  const navigate = useNavigate();
  const [activeMode, setActiveMode] = useState(
    isCustomerPortal && mode === 'register' ? 'signup' : 'login'
  );
  const [notice, setNotice] = useState({
    text: '',
    type: '',
    ctaLabel: '',
    ctaTo: '',
  });

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Signup form state (customer portal only)
  const [fullName, setFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const confirmRef = useRef(null);
  const redirectTimerRef = useRef(null);
  const year = new Date().getFullYear();

  useEffect(() => {
    setActiveMode(isCustomerPortal && mode === 'register' ? 'signup' : 'login');
    setNotice({ text: '', type: '', ctaLabel: '', ctaTo: '' });

    if (mode === 'register') return;

    const activeUser = getCurrentUser();
    const activeRole = activeUser?.role ? normalizeRole(activeUser.role) : null;

    if (isCustomerPortal) {
      let activeCustomer = null;
      try {
        activeCustomer = JSON.parse(
          localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
        );
      } catch {
        activeCustomer = null;
      }
      if (activeCustomer || activeRole === 'customer') {
        navigate('/customer', { replace: true });
      }
      return;
    }

    if (activeRole && STAFF_ROLES.has(activeRole)) {
      const destination = getDefaultDestination(activeRole);
      if (destination) {
        navigate(destination, { replace: true });
      }
    }
  }, [mode, isCustomerPortal, navigate]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function switchMode(nextMode) {
    setActiveMode(nextMode);
    setNotice({ text: '', type: '', ctaLabel: '', ctaTo: '' });
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    setNotice({ text: '', type: '', ctaLabel: '', ctaTo: '' });

    const identity = loginUsername.trim().toLowerCase();
    if (!identity || !loginPassword) {
      setNotice({
        text: 'Please enter your username/email and password.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    const matchByIdentityAndPassword = (account) => {
      const usernameMatch =
        String(account.username || '').toLowerCase() === identity;
      const emailMatch = String(account.email || '').toLowerCase() === identity;
      return (usernameMatch || emailMatch) && account.password === loginPassword;
    };

    const demoMatch = Object.values(DEMO_ACCOUNTS).find(
      matchByIdentityAndPassword
    );
    const storefrontMatch = getStorefrontCustomerAccounts().find((acc) => {
      const emailMatch = String(acc.email || '').toLowerCase() === identity;
      return emailMatch && acc.password === loginPassword;
    });
    const matchedAccount =
      demoMatch ||
      getAdminManagedAccounts().find(matchByIdentityAndPassword) ||
      getSavedAccounts().find(matchByIdentityAndPassword) ||
      (storefrontMatch
        ? {
            ...storefrontMatch,
            username: storefrontMatch.email,
            role: 'customer',
          }
        : null);

    if (!matchedAccount) {
      setNotice({
        text: isCustomerPortal
          ? 'Invalid customer email/username or password.'
          : 'Invalid staff username/email or password.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    const accountStatus = String(matchedAccount.status || 'Active');
    if (accountStatus === 'Deactivated' || accountStatus === 'Pending') {
      setNotice({
        text: `Your account is currently ${accountStatus}. Please contact an administrator.`,
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    const normalizedRole = normalizeRole(matchedAccount.role);
    const isStaffRole = STAFF_ROLES.has(normalizedRole);
    const isCustomerRole = normalizedRole === 'customer';

    // Enforce portal-specific role boundaries with a clear redirect hint
    if (isCustomerPortal && isStaffRole) {
      setNotice({
        text: 'This account belongs to LGChem internal staff. Please sign in at the Internal Staff Portal.',
        type: 'error',
        ctaLabel: 'Go to Internal Staff Login',
        ctaTo: '/login',
      });
      return;
    }

    if (!isCustomerPortal && isCustomerRole) {
      setNotice({
        text: 'This login is for LGChem internal staff only. Customers should sign in at the Customer Portal.',
        type: 'error',
        ctaLabel: 'Go to Customer Portal Login',
        ctaTo: '/customer/login',
      });
      return;
    }

    if (!startSession(matchedAccount, rememberMe)) {
      setNotice({
        text: 'Login succeeded, but a browser session could not be created.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    setLoginUsername('');
    setLoginPassword('');
    setShowLoginPass(false);

    const destination =
      matchedAccount.destination || getDefaultDestination(normalizedRole);

    if (destination) {
      setNotice({
        text: isCustomerPortal
          ? 'Welcome back! Redirecting to your Customer Portal...'
          : `Login successful. Redirecting to the ${normalizedRole} portal...`,
        type: 'success',
        ctaLabel: '',
        ctaTo: '',
      });
      redirectTimerRef.current = window.setTimeout(() => {
        navigate(destination);
      }, 500);
      return;
    }

    setNotice({
      text: `Welcome, ${matchedAccount.fullName || matchedAccount.name || matchedAccount.username}! Your account is verified — please contact the administrator for dashboard access.`,
      type: 'success',
      ctaLabel: '',
      ctaTo: '',
    });
  }

  function handleSignupSubmit(event) {
    event.preventDefault();
    setNotice({ text: '', type: '', ctaLabel: '', ctaTo: '' });

    const trimmedName = fullName.trim();
    const trimmedUser = newUsername.trim();
    const trimmedEmail = newEmail.trim().toLowerCase();

    if (
      !trimmedName ||
      !trimmedUser ||
      !trimmedEmail ||
      !newPassword ||
      !confirmPassword
    ) {
      setNotice({
        text: 'Please complete all required fields.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    if (trimmedUser.length < 3) {
      setNotice({
        text: 'Username must contain at least 3 characters.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    if (newPassword.length < 8) {
      setNotice({
        text: 'Password must contain at least 8 characters.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setNotice({
        text: 'The passwords do not match.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      confirmRef.current?.focus();
      return;
    }

    const reservedUsername = Object.values(DEMO_ACCOUNTS).some(
      (account) => account.username.toLowerCase() === trimmedUser.toLowerCase()
    );

    const accounts = getSavedAccounts();
    const adminAccounts = getAdminManagedAccounts();
    const duplicate = [...accounts, ...adminAccounts].some(
      (account) =>
        String(account.username || '').toLowerCase() ===
          trimmedUser.toLowerCase() ||
        String(account.email || '').toLowerCase() === trimmedEmail
    );

    if (reservedUsername || duplicate) {
      setNotice({
        text: 'That username or email is already registered.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    accounts.push({
      name: trimmedName,
      username: trimmedUser,
      email: trimmedEmail,
      password: newPassword,
      role: 'customer',
    });

    if (!saveAccounts(accounts)) {
      setNotice({
        text: 'Unable to save your account. Check your browser storage settings.',
        type: 'error',
        ctaLabel: '',
        ctaTo: '',
      });
      return;
    }

    try {
      sessionStorage.setItem('signupFullName', trimmedName);
      sessionStorage.setItem('signupUsername', trimmedUser);
      sessionStorage.setItem('signupEmail', trimmedEmail);
      sessionStorage.setItem('verificationDestination', trimmedEmail);
    } catch {
      // Ignore storage access errors
    }

    setNotice({
      text: 'Customer account created! Redirecting to email verification...',
      type: 'success',
      ctaLabel: '',
      ctaTo: '',
    });

    redirectTimerRef.current = window.setTimeout(() => {
      navigate('/verify');
    }, 500);
  }

  const isLogin = !isCustomerPortal || activeMode === 'login';
  const highlights = isCustomerPortal ? CUSTOMER_HIGHLIGHTS : STAFF_HIGHLIGHTS;

  return (
    <div
      className={`auth-login-page ${
        isCustomerPortal
          ? 'auth-login-page--customer'
          : 'auth-login-page--staff'
      }`}
    >
      <main className="al-shell">
        <section className="al-visual" aria-label="LGChem portal information">
          <div className="al-brand">
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Trading & Manufacturing Logo"
            />
            <div>
              <h1>
                LGCHEM TRADING &amp;
                <br />
                MANUFACTURING
              </h1>
              <p>
                {isCustomerPortal
                  ? 'CUSTOMER SELF-SERVICE PORTAL'
                  : 'INTERNAL MANAGEMENT SYSTEM'}
              </p>
            </div>
          </div>

          <div className="al-hero-copy">
            <div className="al-eyebrow">
              {isCustomerPortal
                ? 'Orders • Quotations • After-Sales'
                : 'Authorized Personnel • Operations'}
            </div>
            <h2>
              {isCustomerPortal ? (
                <>
                  Track Orders &amp;
                  <br />
                  Fire Safety Services.
                </>
              ) : (
                <>
                  Operations &amp;
                  <br />
                  Department Portals.
                </>
              )}
            </h2>
            <p>
              {isCustomerPortal
                ? 'Monitor FirePro equipment orders, review official Sales quotations, verify warranty coverage, and schedule cylinder refilling.'
                : 'Centralized workspace for LGChem Admin, Accounting, Sales, After-Sales, and Credit & Collection teams.'}
            </p>
            <div className="al-services">
              {highlights.map(({ Icon, label }) => (
                <div className="al-service" key={label}>
                  <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <Icon size={15} aria-hidden="true" />
                  </span>{' '}
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="al-visual-foot">
            <span>
              {isCustomerPortal
                ? 'LGCHEM CUSTOMER PORTAL'
                : 'LGCHEM INTERNAL OPERATIONS'}
            </span>
            <Link to="/">← Back to Website</Link>
          </div>
        </section>

        <section className="al-panel">
          <div className="al-panel-head">
            <div className="al-tag">
              {isCustomerPortal ? 'Customer Portal' : 'Internal Staff Access'}
            </div>
            <h2 id="heading">
              {isCustomerPortal
                ? isLogin
                  ? 'Customer Sign In'
                  : 'Create customer account'
                : 'Staff & Admin Sign In'}
            </h2>
            <p id="subheading">
              {isCustomerPortal
                ? isLogin
                  ? 'Sign in to track your orders, view quotations, and manage refilling requests.'
                  : 'Register a customer account to order FirePro products and track services.'
                : 'Sign in with your LGChem employee credentials to access your department dashboard.'}
            </p>
          </div>

          {isCustomerPortal && (
            <div className="al-modebar" role="tablist" aria-label="Account access">
              <button
                type="button"
                id="loginTab"
                role="tab"
                aria-selected={isLogin}
                className={isLogin ? 'active' : undefined}
                onClick={() => switchMode('login')}
              >
                LOG IN
              </button>
              <button
                type="button"
                id="signupTab"
                role="tab"
                aria-selected={!isLogin}
                className={!isLogin ? 'active' : undefined}
                onClick={() => switchMode('signup')}
              >
                SIGN UP
              </button>
            </div>
          )}

          {notice.text && (
            <div
              id="message"
              className={`al-notice ${notice.type}`}
              role="status"
              aria-live="polite"
            >
              <div>{notice.text}</div>
              {notice.ctaTo && (
                <Link to={notice.ctaTo} className="al-notice-link">
                  {notice.ctaLabel} <ArrowRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {isLogin ? (
            <form id="loginForm" onSubmit={handleLoginSubmit}>
              <div className="al-field">
                <label htmlFor="loginUsername">
                  {isCustomerPortal
                    ? 'Email address or username'
                    : 'Employee username or email'}
                </label>
                <input
                  id="loginUsername"
                  type="text"
                  autoComplete="username"
                  placeholder={
                    isCustomerPortal
                      ? 'Enter your email or username'
                      : 'Enter your staff username or email'
                  }
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  required
                />
              </div>

              <div className="al-field">
                <label htmlFor="loginPassword">Password</label>
                <div className="al-password-wrap">
                  <input
                    id="loginPassword"
                    type={showLoginPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    className="al-showpass"
                    type="button"
                    aria-label={
                      showLoginPass ? 'Hide password' : 'Show password'
                    }
                    onClick={() => setShowLoginPass((prev) => !prev)}
                  >
                    {showLoginPass ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </div>

              <div className="al-form-row">
                <label className="al-remember">
                  <input
                    type="checkbox"
                    id="remember"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
              </div>

              <button className="al-primary" type="submit">
                {isCustomerPortal
                  ? 'SIGN IN TO CUSTOMER PORTAL'
                  : 'SIGN IN TO INTERNAL PORTAL'}
              </button>
            </form>
          ) : (
            <form id="signupForm" onSubmit={handleSignupSubmit}>
              <div className="al-field">
                <label htmlFor="fullName">Full name or company</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  placeholder="Enter your full name or company"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="al-field">
                <label htmlFor="newUsername">Username</label>
                <input
                  type="text"
                  id="newUsername"
                  name="username"
                  autoComplete="username"
                  minLength={3}
                  placeholder="Choose a username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  required
                />
              </div>

              <div className="al-field">
                <label htmlFor="newEmail">Email address</label>
                <input
                  type="email"
                  id="newEmail"
                  name="email"
                  autoComplete="email"
                  placeholder="name@gmail.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              </div>

              <div className="al-field">
                <label htmlFor="newPassword">Password</label>
                <div className="al-password-wrap">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    id="newPassword"
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    className="al-showpass"
                    type="button"
                    aria-label={showNewPass ? 'Hide password' : 'Show password'}
                    onClick={() => setShowNewPass((prev) => !prev)}
                  >
                    {showNewPass ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </div>

              <div className="al-field">
                <label htmlFor="confirmPassword">Confirm password</label>
                <input
                  ref={confirmRef}
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  minLength={8}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button className="al-primary" type="submit">
                CREATE CUSTOMER ACCOUNT
              </button>
            </form>
          )}

          <div className="al-portal-switch">
            {isCustomerPortal ? (
              <>
                <span>LGChem employee?</span>
                <Link to="/login">
                  Internal Staff Login <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <span>Looking for orders or refilling?</span>
                <Link to="/customer/login">
                  Customer Portal Login <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="al-smallprint">
            <Link to="/">Company Website</Link> ·{' '}
            <Link to="/store">Fire Safety Store</Link>
            <br />© <span>{year}</span> LGChem Trading &amp; Manufacturing
          </div>
        </section>
      </main>
    </div>
  );
}
