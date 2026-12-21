import { NavLink, useLocation } from 'react-router-dom';

export function Sidebar({
  portalConfig,
  isCollapsed,
  isMobileOpen,
  onNavigate,
  sidebarRef,
}) {
  const { pathname } = useLocation();

  const sidebarClassName = [
    'sidebar',
    isCollapsed ? 'collapsed' : '',
    isMobileOpen ? 'open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside className={sidebarClassName} id="sidebar" ref={sidebarRef}>
      <div className="school">
        <strong>LGChem</strong>
        <div className="system">Management System</div>
      </div>

      <nav aria-label="Main navigation">
        <div className="nav-label">Workspace</div>
        {portalConfig.workspace.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={Boolean(item.end)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
            onClick={onNavigate}
          >
            <span className="nav-icon">
              <i className={item.icon} />
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {portalConfig.divisions && portalConfig.divisions.length > 0 && (
        <nav aria-label={portalConfig.divisionLabel}>
          <div className="nav-label">{portalConfig.divisionLabel}</div>
          {portalConfig.divisions.map((group) => {
            const hasActiveChild =
              (group.path && pathname === group.path) ||
              group.items.some((item) => pathname === item.path);

            return (
              <details
                key={`${portalConfig.key}-${group.title}-${hasActiveChild ? 'open' : 'closed'}`}
                className="nav-dropdown"
                open={hasActiveChild || undefined}
              >
                <summary>
                  {group.path ? (
                    <NavLink
                      to={group.path}
                      className={({ isActive }) =>
                        `nav-dropdown-parent-link${isActive ? ' active' : ''}`
                      }
                      onClick={onNavigate}
                    >
                      <i className={group.icon} /> {group.title}
                    </NavLink>
                  ) : (
                    <>
                      <i className={group.icon} /> {group.title}
                    </>
                  )}
                </summary>
                <div className="nav-dropdown-items">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) => (isActive ? 'active' : undefined)}
                      onClick={onNavigate}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
      )}
    </aside>
  );
}
