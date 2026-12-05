import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { STORAGE_KEYS } from '@/utils/storage-keys';

export function Topbar({
  profilePath,
  isSidebarExpanded,
  onToggleSidebar,
  isDark,
  onToggleTheme,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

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
    try {
      sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      sessionStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    } catch {
      // Ignore storage access errors
    }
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
      <div className="system-name">Management System</div>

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
            className="icon-btn"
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
            <i className="fa-solid fa-user" />
          </button>

          <div
            className={`profile-dropdown${isProfileOpen ? ' show' : ''}`}
            id="profileDropdown"
          >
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
