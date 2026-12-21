import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  clearCurrentUser,
  getCurrentUser,
  INTERNAL_PORTAL_KEYS,
  normalizeRole,
  recordAuthEvent,
} from '@/utils/auth-session';
import { PORTALS } from '@/config/portal-config';

const PORTAL_SWITCHER_ICONS = Object.freeze({
  admin: 'fa-solid fa-user-shield',
  accounting: 'fa-solid fa-calculator',
  sales: 'fa-solid fa-file-invoice-dollar',
  'after-sales': 'fa-solid fa-screwdriver-wrench',
  'credit-collection': 'fa-solid fa-credit-card',
});

export function Topbar({
  portalName,
  profilePath,
  isSidebarExpanded,
  onToggleSidebar,
  isDark,
  onToggleTheme,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const profileRef = useRef(null);
  const switcherRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = getCurrentUser();
  const isAdmin = normalizeRole(currentUser?.role) === 'admin';
  const activePortalKey =
    INTERNAL_PORTAL_KEYS.find((key) => {
      const base = PORTALS[key]?.basePath;
      return (
        base &&
        (location.pathname === base ||
          location.pathname.startsWith(`${base}/`))
      );
    }) || 'admin';
  const activePortal = PORTALS[activePortalKey] || PORTALS.admin;
  const displayName =
    currentUser?.name || currentUser?.username || 'Guest User';
  const displayRole = currentUser?.role || 'guest';

  useEffect(() => {
    function handleDocumentClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(event.target)) {
        setIsSwitcherOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        setIsSwitcherOpen(false);
      }
    }

    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function handleLogout() {
    setIsProfileOpen(false);
    const currentUser = getCurrentUser();
    if (currentUser) {
      recordAuthEvent('LOGOUT', currentUser);
    }
    clearCurrentUser();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <button
        className="icon-btn"
        id="sidebarToggle"
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={isSidebarExpanded}
        aria-controls="sidebar"
        onClick={onToggleSidebar}
      >
        <i className="fa-solid fa-bars" />
      </button>

      <div className="brand">
        LGChem <span>Trading &amp; Manufacturing</span>
      </div>
      <div className="system-name">
        <span className="system-divider" aria-hidden="true" />
        <span>{portalName || 'Management System'}</span>
      </div>

      <div className="top-actions">
        {isAdmin && (
          <div className="portal-switcher-container" ref={switcherRef}>
            <button
              type="button"
              className="portal-switcher-btn"
              aria-label="Switch internal portal (Admin access)"
              aria-haspopup="menu"
              aria-expanded={isSwitcherOpen}
              onClick={(event) => {
                event.stopPropagation();
                setIsProfileOpen(false);
                setIsSwitcherOpen((prev) => !prev);
              }}
            >
              <i
                className="fa-solid fa-user-shield portal-switcher-icon"
                aria-hidden="true"
              />
              <span className="portal-switcher-admin-badge">ADMIN</span>
              <span className="portal-switcher-label">{activePortal.name}</span>
              <i
                className={`fa-solid fa-chevron-down portal-switcher-caret${isSwitcherOpen ? ' open' : ''}`}
                aria-hidden="true"
              />
            </button>

            {isSwitcherOpen && (
              <div
                className="portal-switcher-menu"
                role="menu"
                aria-label="Switch internal portal"
              >
                {(() => {
                  const renderPortalItem = (key) => {
                    const cfg = PORTALS[key];
                    if (!cfg) return null;
                    const isActive = key === activePortalKey;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        className={`portal-switcher-item${isActive ? ' active' : ''}`}
                        onClick={() => {
                          setIsSwitcherOpen(false);
                          if (cfg.basePath && cfg.basePath !== location.pathname) {
                            navigate(cfg.basePath);
                          }
                        }}
                      >
                        <i
                          className={`${PORTAL_SWITCHER_ICONS[key] || 'fa-solid fa-layer-group'} portal-switcher-item-icon`}
                          aria-hidden="true"
                        />
                        <span className="portal-switcher-item-name">
                          {cfg.name}
                        </span>
                        {isActive && (
                          <i
                            className="fa-solid fa-check portal-switcher-check"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  };

                  return (
                    <>
                      {renderPortalItem('admin')}
                      <div className="portal-switcher-divider" role="separator" />
                      <div className="portal-switcher-header">
                        DEPARTMENT PORTALS · ADMIN ACCESS
                      </div>
                      {INTERNAL_PORTAL_KEYS.filter((k) => k !== 'admin').map(
                        renderPortalItem
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        <button
          className="icon-btn"
          id="themeToggle"
          type="button"
          aria-label="Toggle dark mode"
          title={isDark ? 'Light mode' : 'Dark mode'}
          onClick={onToggleTheme}
        >
          <i className={isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon'} />
        </button>

        <div className="profile-container" ref={profileRef}>
          <button
            className="user-pill-btn"
            id="profileButton"
            type="button"
            aria-label="Profile"
            aria-expanded={isProfileOpen}
            aria-controls="profileDropdown"
            onClick={(event) => {
              event.stopPropagation();
              setIsProfileOpen((prev) => !prev);
            }}
          >
            <span className="user-pill-avatar">
              <i className="fa-solid fa-user" />
            </span>
            <span className="user-pill-meta">
              <strong>{displayName}</strong>
              <small className={isAdmin ? 'user-pill-role-admin' : ''}>
                {displayRole}
              </small>
            </span>
            <i className="fa-solid fa-chevron-down user-pill-caret" />
          </button>

          <div
            className={`profile-dropdown${isProfileOpen ? ' show' : ''}`}
            id="profileDropdown"
          >
            <div className="dropdown-user-header">
              <strong>{displayName}</strong>
              <small>
                @{currentUser?.username || 'guest'} · {displayRole}
              </small>
            </div>
            <Link
              to={profilePath}
              className="dropdown-item"
              onClick={() => setIsProfileOpen(false)}
            >
              <i className="fa-solid fa-user" /> Profile
            </Link>
            <button
              className="dropdown-item logout-btn"
              id="logoutButton"
              type="button"
              onClick={handleLogout}
            >
              <i className="fa-solid fa-right-from-bracket" /> Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
