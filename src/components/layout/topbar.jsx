import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  clearCurrentUser,
  getCurrentUser,
  recordAuthEvent,
} from '@/utils/auth-session';

export function Topbar({
  portalName,
  profilePath,
  isSidebarExpanded,
  onToggleSidebar,
  isDark,
  onToggleTheme,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const displayName =
    currentUser?.name || currentUser?.username || 'Guest User';
  const displayRole = currentUser?.role || 'guest';

  useEffect(() => {
    function handleDocumentClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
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
              <small>{displayRole}</small>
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
