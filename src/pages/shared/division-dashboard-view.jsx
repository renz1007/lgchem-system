import { Link } from 'react-router-dom';
import { DashboardView } from './dashboard-view';

export function DivisionDashboardView({
  portalName,
  portalBasePath,
  groupTitle,
  divisionTitle,
}) {
  return (
    <div>
      <div
        style={{
          maxWidth: 1500,
          margin: '0 auto 14px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 16px',
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 10,
          fontSize: 12,
        }}
      >
        <div>
          <strong style={{ color: 'var(--color-primary-dark)' }}>
            {portalName}
          </strong>{' '}
          <span style={{ color: 'var(--color-text-muted)' }}>
            / {groupTitle} / {divisionTitle}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link
            to={`${portalBasePath}/documents`}
            style={{ color: 'var(--color-primary)', fontWeight: 700, textDecoration: 'none' }}
          >
            <i className="fa-solid fa-folder" /> Documents
          </Link>
          <Link
            to={`${portalBasePath}/calendar`}
            style={{ color: 'var(--color-primary)', fontWeight: 700, textDecoration: 'none' }}
          >
            <i className="fa-solid fa-calendar" /> Calendar
          </Link>
          <Link
            to={`${portalBasePath}/attendance`}
            style={{ color: 'var(--color-primary)', fontWeight: 700, textDecoration: 'none' }}
          >
            <i className="fa-solid fa-calendar-check" /> Attendance
          </Link>
        </div>
      </div>

      <DashboardView
        portalSubtitle={`${divisionTitle} — ${groupTitle}`}
        canManageAnnouncements={false}
      />
    </div>
  );
}
