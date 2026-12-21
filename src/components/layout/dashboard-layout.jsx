import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { getPortalConfig } from '@/config/portal-config';
import { useTheme } from '@/hooks/use-theme';
import { RequireRole } from '@/components/auth/require-role';
import { LoadingScreen } from '@/components/common/loading-screen';
import { Topbar } from './topbar';
import { Sidebar } from './sidebar';
import { Footer } from './footer';

const MOBILE_BREAKPOINT = 900;

export function DashboardLayout({ portalKey }) {
  const portalConfig = getPortalConfig(portalKey);
  const { isDark, toggleTheme } = useTheme();
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth <= MOBILE_BREAKPOINT
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const sidebarRef = useRef(null);

  useEffect(() => {
    function handleResize() {
      const mobile = window.innerWidth <= MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      if (!mobile) {
        setIsMobileOpen(false);
      }
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    function handleDocumentClick(event) {
      if (
        isMobile &&
        isMobileOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target) &&
        !event.target.closest('#sidebarToggle')
      ) {
        setIsMobileOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen(false);
      }
    }

    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobile, isMobileOpen]);

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  }, []);

  const handleNavigate = useCallback(() => {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      setIsMobileOpen(false);
    }
  }, []);

  const isSidebarExpanded = isMobile ? isMobileOpen : !isCollapsed;

  return (
    <RequireRole portalKey={portalKey}>
      <Topbar
        portalName={portalConfig.name}
        profilePath={portalConfig.profilePath}
        isSidebarExpanded={isSidebarExpanded}
        onToggleSidebar={handleToggleSidebar}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <Sidebar
        portalConfig={portalConfig}
        isCollapsed={!isMobile && isCollapsed}
        isMobileOpen={isMobile && isMobileOpen}
        onNavigate={handleNavigate}
        sidebarRef={sidebarRef}
      />

      <main className={`main${!isMobile && isCollapsed ? ' expanded' : ''}`}>
        <Suspense
          fallback={
            <LoadingScreen
              variant="inline"
              label={`Loading ${portalConfig.name}...`}
            />
          }
        >
          <Outlet />
        </Suspense>
        <Footer />
      </main>
    </RequireRole>
  );
}
