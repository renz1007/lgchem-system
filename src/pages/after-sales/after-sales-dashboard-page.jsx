import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Headset, Plug } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { PORTALS } from '@/config/portal-config';
import { computeAfterSalesKpis } from '@/config/after-sales-config';
import { listDepartmentRecords } from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/portal-overview.css';

const CLOSED_STATUSES = new Set([
  'Resolved',
  'Completed',
  'Closed',
  'Replaced',
  'Refunded',
  'Approved',
  'Cancelled',
]);

export function AfterSalesDashboardPage() {
  const [records, setRecords] = useState([]);
  const portal = PORTALS['after-sales'];

  const loadRecords = useCallback(() => {
    let active = true;
    listDepartmentRecords('after-sales')
      .then((data) => {
        if (active && Array.isArray(data)) setRecords(data);
      })
      .catch(() => {
        if (active) setRecords([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const cancel = loadRecords();

    function handleStorageSync(event) {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        loadRecords();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', loadRecords);
    return () => {
      cancel();
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', loadRecords);
    };
  }, [loadRecords]);

  const kpis = useMemo(
    () => computeAfterSalesKpis(records, 'Total Service Value'),
    [records]
  );

  const byDivision = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const map = new Map();
    records.forEach((rec) => {
      const key = rec.division || 'General';
      const cur = map.get(key) || { total: 0, open: 0, overdue: 0 };
      cur.total += 1;
      if (!CLOSED_STATUSES.has(rec.status)) {
        cur.open += 1;
        if (rec.metadata?.slaDueDate && String(rec.metadata.slaDueDate) < today) {
          cur.overdue += 1;
        }
      }
      map.set(key, cur);
    });
    return map;
  }, [records]);

  return (
    <DashboardView
      portalSubtitle="After-Sales Department — Service & SLA Overview"
      canManageAnnouncements={false}
    >
      <div className="po-stack">
        <section className="po-card" aria-label="After-Sales SLA Overview">
          <div className="po-header">
            <h3>
              <Headset size={18} aria-hidden="true" /> After-Sales &amp; SLA
              Overview
            </h3>
            <span
              className="dept-mode-badge"
              data-connected={isApiConfigured() ? 'true' : 'false'}
            >
              <Plug size={12} aria-hidden="true" />
              {isApiConfigured()
                ? 'REST API Connected'
                : 'Local Demo Store (API-Ready)'}
            </span>
          </div>
          <p className="po-subtitle">
            Live ticket counts, SLA compliance, and service operations across
            all 8 After-Sales divisions.
          </p>

          <div className="po-kpi-grid">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="po-kpi-card"
                data-tone={kpi.tone || undefined}
              >
                <small>{kpi.label}</small>
                <strong>{kpi.value}</strong>
              </div>
            ))}
          </div>

          <div className="po-split-grid">
            {portal.divisions.map((group) => (
              <div key={group.title}>
                <h4 className="po-group-title">{group.title}</h4>
                <div className="po-division-list">
                  {group.items.map((item) => {
                    const stats = byDivision.get(item.label) || {
                      total: 0,
                      open: 0,
                      overdue: 0,
                    };
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className="po-division-link"
                      >
                        <div className="po-division-info">
                          <strong>{item.label}</strong>
                          <span>
                            {stats.open} open · {stats.total} total ticket(s)
                          </span>
                        </div>
                        <div className="po-division-right">
                          <span
                            className="po-pill"
                            data-tone={
                              stats.overdue > 0
                                ? 'danger'
                                : stats.open > 0
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {stats.overdue > 0
                              ? `${stats.overdue} SLA overdue`
                              : stats.open > 0
                                ? `${stats.open} open`
                                : 'On Track'}
                          </span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardView>
  );
}
