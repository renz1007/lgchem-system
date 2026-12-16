import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BellRing,
  Camera,
  Flame,
  FlameKindling,
  HardHat,
  RefreshCw,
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

const HIGHLIGHTS = [
  { Icon: Flame, label: 'Fire Extinguisher' },
  { Icon: FlameKindling, label: 'Fire Suppression' },
  { Icon: BellRing, label: 'Fire Alarm System' },
  { Icon: Camera, label: 'CCTV & Emergency System' },
  { Icon: RefreshCw, label: 'Refilling & Recharging' },
  { Icon: HardHat, label: 'Safety Equipment & PPE' },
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

export function LoginPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeMode, setActiveMode] = useState(
    mode === 'register' ? 'signup' : 'login'
  );
  const [notice, setNotice] = useState({ text: '', type: '' });

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Signup form state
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
    setActiveMode(mode === 'register' ? 'signup' : 'login');
    setNotice({ text: '', type: '' });

    if (mode !== 'register') {
      const isCustomerEntry = location.state?.portal === 'customer';
      const activeUser = getCurrentUser();
      let activeCustomer = null;
      try {
        activeCustomer = JSON.parse(
          localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
        );
      } catch {
        activeCustomer = null;
      }
      if (isCustomerEntry) {
        if (
          activeCustomer ||
          (activeUser?.role && normalizeRole(activeUser.role) === 'customer')
        ) {
          navigate('/customer', { replace: true });
        }
        return;
      }
      const existingRole =
        activeUser?.role || (activeCustomer ? 'customer' : null);
      const destination = existingRole
        ? getDefaultDestination(existingRole)
        : null;
      if (destination) {
        navigate(destination, { replace: true });
      }
    }
  }, [mode, navigate, location.state]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function switchMode(nextMode) {
    setActiveMode(nextMode);
    setNotice({ text: '', type: '' });
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    setNotice({ text: '', type: '' });

    const identity = loginUsername.trim().toLowerCase();
    if (!identity || !loginPassword) {
      setNotice({
        text: 'Please enter your username/email and password.',
        type: 'error',
      });
      return;
    }

    const staffAccount = Object.values(DEMO_ACCOUNTS).find(
      (account) =>
        account.username.toLowerCase() === identity &&
        account.password === loginPassword
    );

    if (staffAccount) {
      if (!startSession(staffAccount, rememberMe)) {
        setNotice({
          text: 'Login succeeded, but a browser session could not be created.',
          type: 'error',
        });
        return;
      }

      setNotice({
        text: `Login successful. Redirecting to the ${staffAccount.role} dashboard...`,
        type: 'success',
      });

      redirectTimerRef.current = window.setTimeout(() => {
        navigate(staffAccount.destination);
      }, 600);
      return;
    }

    const matchByIdentityAndPassword = (account) => {
      const usernameMatch =
        String(account.username || '').toLowerCase() === identity;
      const emailMatch = String(account.email || '').toLowerCase() === identity;
      return (usernameMatch || emailMatch) && account.password === loginPassword;
    };

    const registeredAccount =
      getAdminManagedAccounts().find(matchByIdentityAndPassword) ||
      getSavedAccounts().find(matchByIdentityAndPassword);

    if (!registeredAccount) {
      setNotice({
        text: 'Invalid username/email or password.',
        type: 'error',
      });
      return;
    }

    const accountStatus = String(registeredAccount.status || 'Active');
    if (accountStatus === 'Deactivated' || accountStatus === 'Pending') {
      setNotice({
        text: `Your account is currently ${accountStatus}. Please contact an administrator.`,
        type: 'error',
      });
      return;
    }

    if (!startSession(registeredAccount, rememberMe)) {
      setNotice({
        text: 'Login succeeded, but a browser session could not be created.',
        type: 'error',
      });
      return;
    }

    setLoginUsername('');
    setLoginPassword('');
    setShowLoginPass(false);

    const normalizedRole = normalizeRole(registeredAccount.role);
    const destination = getDefaultDestination(normalizedRole);

    if (destination) {
      setNotice({
        text: `Login successful. Redirecting to the ${normalizedRole} dashboard...`,
        type: 'success',
      });
      redirectTimerRef.current = window.setTimeout(() => {
        navigate(destination);
      }, 600);
      return;
    }

    setNotice({
      text: `Welcome, ${registeredAccount.fullName || registeredAccount.name || registeredAccount.username}! Your account is verified — please contact the administrator for dashboard access.`,
      type: 'success',
    });
  }

  function handleSignupSubmit(event) {
    event.preventDefault();
    setNotice({ text: '', type: '' });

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
      });
      return;
    }

    if (trimmedUser.length < 3) {
      setNotice({
        text: 'Username must contain at least 3 characters.',
        type: 'error',
      });
      return;
    }

    if (newPassword.length < 8) {
      setNotice({
        text: 'Password must contain at least 8 characters.',
        type: 'error',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setNotice({ text: 'The passwords do not match.', type: 'error' });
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
      });
      return;
    }

    accounts.push({
      name: trimmedName,
      username: trimmedUser,
      email: trimmedEmail,
      password: newPassword,
      role: 'user',
    });

    if (!saveAccounts(accounts)) {
      setNotice({
        text: 'Unable to save your account. Check your browser storage settings.',
        type: 'error',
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
      text: 'Account created! Redirecting to email verification...',
      type: 'success',
    });

    redirectTimerRef.current = window.setTimeout(() => {
      navigate('/verify');
    }, 600);
  }

  const isLogin = activeMode === 'login';

  return (
    <div className="auth-login-page">
      <main className="al-shell">
        <section className="al-visual" aria-label="LGChem company information">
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
              <p>FIRE SAFETY SOLUTIONS</p>
            </div>
          </div>

          <div className="al-hero-copy">
            <div className="al-eyebrow">
              Protection • Prevention • Preparedness
            </div>
            <h2>
              Your Partner in
              <br />
              Fire Safety Solutions.
            </h2>
            <p>
              Reliable fire protection products and services for safer
              workplaces, facilities, and communities.
            </p>
            <div className="al-services">
              {HIGHLIGHTS.map(({ Icon, label }) => (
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
            <span>LGCHEM TRADING &amp; MANUFACTURING</span>
            <Link to="/">← Back to Website</Link>
          </div>
        </section>

        <section className="al-panel">
          <div className="al-panel-head">
            <div className="al-tag">Secure account access</div>
            <h2 id="heading">
              {isLogin ? 'Welcome back' : 'Create your account'}
            </h2>
            <p id="subheading">
              {isLogin
                ? 'Sign in to continue to the LGChem Management System.'
                : 'Register an account to request access to the system.'}
            </p>
          </div>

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

          {notice.text && (
            <div
              id="message"
              className={`al-notice ${notice.type}`}
              role="status"
              aria-live="polite"
            >
              {notice.text}
            </div>
          )}

          {isLogin ? (
            <form id="loginForm" onSubmit={handleLoginSubmit}>
              <div className="al-field">
                <label htmlFor="loginUsername">Username or email</label>
                <input
                  id="loginUsername"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username or email"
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
                LOG IN
              </button>
            </form>
          ) : (
            <form id="signupForm" onSubmit={handleSignupSubmit}>
              <div className="al-field">
                <label htmlFor="fullName">Full name</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  placeholder="Enter your full name"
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
                CREATE ACCOUNT
              </button>
            </form>
          )}

          <div className="al-smallprint">
            <Link to="/">Homepage</Link> · <Link to="/store">Storefront</Link> ·{' '}
            <Link to="/verify">Verification</Link>
            <br />© <span>{year}</span> LGChem Trading &amp; Manufacturing
          </div>
        </section>
      </main>
    </div>
  );
}
