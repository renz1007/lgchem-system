import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plug, TrendingUp } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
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

function normalizeSalesStatus(rawStatus, metadata) {
  if (
    rawStatus === 'Cancelled' ||
    rawStatus === 'Declined' ||
    rawStatus === 'Closed Lost' ||
    metadata?.cancelledAt
  ) {
    return 'Cancelled';
  }
  if (rawStatus === 'Closed Won' || rawStatus === 'Approved') return 'Approved';
  if (rawStatus === 'Emailed' || rawStatus === 'Served') return 'Emailed';
  return 'Quoted';
}

export function SalesDashboardPage() {
  const [records, setRecords] = useState([]);
  const portal = PORTALS.sales;

  useEffect(() => {
    let active = true;

    const loadRecords = () => {
      listDepartmentRecords('sales')
        .then((data) => {
          if (active && Array.isArray(data)) setRecords(data);
        })
        .catch(() => {
          if (active) setRecords([]);
        });
    };

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        loadRecords();
      }
    };

    loadRecords();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', loadRecords);

    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', loadRecords);
    };
  }, []);

  const metrics = useMemo(() => {
    const normalized = records.map((r) => ({
      ...r,
      normalizedStatus: normalizeSalesStatus(r.status, r.metadata),
    }));
    const activeDeals = normalized.filter(
      (r) => r.normalizedStatus !== 'Cancelled'
    );
    const approvedDeals = activeDeals.filter(
      (r) => r.normalizedStatus === 'Approved'
    );

    const pipelineValue = activeDeals.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );
    const approvedRevenue = approvedDeals.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );

    const byDivision = new Map();
    activeDeals.forEach((r) => {
      const isStore =
        r?.metadata?.channel === 'Online Storefront' ||
        Boolean(r?.metadata?.orderId);
      const amt = Number(r.amount || 0);

      const allStats = byDivision.get('All Transactions') || {
        count: 0,
        total: 0,
      };
      allStats.count += 1;
      allStats.total += amt;
      byDivision.set('All Transactions', allStats);

      const bucketKey = isStore
        ? 'Online & Portal Orders'
        : 'Quotations & Direct Sales';
      const cur = byDivision.get(bucketKey) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += amt;
      byDivision.set(bucketKey, cur);
    });

    return {
      pipelineValue,
      approvedRevenue,
      activeCount: activeDeals.length,
      approvedCount: approvedDeals.length,
      byDivision,
    };
  }, [records]);

  return (
    <DashboardView
      portalSubtitle="Sales Department — Pipeline & Channel Overview"
      canManageAnnouncements={false}
    >
      <div className="po-stack">
        <section className="po-card" aria-label="Sales Pipeline Overview">
          <div className="po-header">
            <h3>
              <TrendingUp size={18} aria-hidden="true" /> Sales Pipeline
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
            Consolidated quotation and sales order activity across online and
            offline channels.
          </p>

          <div className="po-kpi-grid">
            <div className="po-kpi-card" data-tone="success">
              <small>Approved Revenue</small>
              <strong>{formatPhp(metrics.approvedRevenue)}</strong>
              <span className="po-kpi-meta">
                {metrics.approvedCount} approved quotations
              </span>
            </div>
            <div className="po-kpi-card" data-tone="info">
              <small>Total Pipeline Value</small>
              <strong>{formatPhp(metrics.pipelineValue)}</strong>
              <span className="po-kpi-meta">
                {metrics.activeCount} active records (excludes cancelled)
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
                          <span>
                            {stats.count}{' '}
                            {stats.count === 1 ? 'deal' : 'deals'} tracked
                          </span>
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
