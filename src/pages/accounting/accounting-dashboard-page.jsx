import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Plug } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { AccountingSalesSummary } from '@/components/departments/accounting-sales-summary';
import { PORTALS } from '@/config/portal-config';
import { listDepartmentRecords } from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/portal-overview.css';

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function AccountingDashboardPage() {
  const [records, setRecords] = useState([]);
  const portal = PORTALS.accounting;

  const loadRecords = useCallback(() => {
    listDepartmentRecords('accounting')
      .then((data) => {
        if (Array.isArray(data)) setRecords(data);
      })
      .catch(() => {
        setRecords([]);
      });
  }, []);

  useEffect(() => {
    loadRecords();

    function handleStorageSync(event) {
      if (!event.key || event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        loadRecords();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', loadRecords);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', loadRecords);
    };
  }, [loadRecords]);

  const metrics = useMemo(() => {
    const activeRecords = records.filter((r) => r.status !== 'Void');
    const arTotal = activeRecords
      .filter((r) => r.division === 'Accounts Receivable (AR)')
      .reduce((s, r) => s + Number(r.amount || 0), 0);
    const apTotal = activeRecords
      .filter((r) => r.division === 'Accounts Payable (AP)')
      .reduce((s, r) => s + Number(r.amount || 0), 0);
    const pendingCount = activeRecords.filter((r) =>
      String(r.status || '')
        .toLowerCase()
        .match(/pending|review|flagged|overdue|open/)
    ).length;

    const byDivision = new Map();
    activeRecords.forEach((r) => {
      const key = r.division || 'General';
      const cur = byDivision.get(key) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(r.amount || 0);
      byDivision.set(key, cur);
    });

    return {
      totalRecords: activeRecords.length,
      arTotal,
      apTotal,
      netPosition: arTotal - apTotal,
      pendingCount,
      byDivision,
    };
  }, [records]);

  return (
    <DashboardView
      portalSubtitle="Accounting Department — Executive Overview"
      canManageAnnouncements={false}
    >
      <div className="po-stack">
        <AccountingSalesSummary records={records} />

        <section className="po-card" aria-label="Accounting Divisions Overview">
          <div className="po-header">
            <h3>
              <Calculator size={18} aria-hidden="true" /> Accounting Divisions
              Roll-Up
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
            Consolidated view across all 5 Operational Divisions and 5
            Specialized Accounting Functions. Select any division to open its
            workspace.
          </p>

          <div className="po-kpi-grid">
            <div className="po-kpi-card" data-tone="info">
              <small>Accounts Receivable (AR)</small>
              <strong>{formatPhp(metrics.arTotal)}</strong>
            </div>
            <div className="po-kpi-card" data-tone="warning">
              <small>Accounts Payable (AP)</small>
              <strong>{formatPhp(metrics.apTotal)}</strong>
            </div>
            <div
              className="po-kpi-card"
              data-tone={metrics.netPosition >= 0 ? 'success' : 'danger'}
            >
              <small>Net AR vs. AP</small>
              <strong>{formatPhp(metrics.netPosition)}</strong>
            </div>
            <div
              className="po-kpi-card"
              data-tone={metrics.pendingCount > 0 ? 'warning' : 'success'}
            >
              <small>For Review / Flagged</small>
              <strong>{metrics.pendingCount}</strong>
              <span className="po-kpi-meta">
                of {metrics.totalRecords} active records
              </span>
            </div>
          </div>

          <div className="po-split-grid">
            {portal.divisions.map((group) => (
              <div key={group.title}>
                <h4 className="po-group-title">{group.title}</h4>
                <div className="po-division-list">
                  {group.items.map((item) => {
                    const stats = metrics.byDivision.get(item.label) || {
                      count: 0,
                      total: 0,
                    };
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className="po-division-link"
                      >
                        <div className="po-division-info">
                          <strong>{item.label}</strong>
                          <span>{stats.count} active record(s)</span>
                        </div>
                        <div className="po-division-right">
                          <span className="po-pill" data-tone="info">
                            {formatPhp(stats.total)}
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
