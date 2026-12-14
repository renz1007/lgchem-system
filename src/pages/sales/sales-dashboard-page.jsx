import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plug, TrendingUp } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { PORTALS } from '@/config/portal-config';
import { listDepartmentRecords } from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/portal-overview.css';

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function SalesDashboardPage() {
  const [records, setRecords] = useState([]);
  const portal = PORTALS.sales;

  useEffect(() => {
    let active = true;
    listDepartmentRecords('sales')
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

  const metrics = useMemo(() => {
    const openDeals = records.filter(
      (r) => r.status !== 'Closed Won' && r.status !== 'Closed Lost'
    );
    const wonDeals = records.filter((r) => r.status === 'Closed Won');
    const lostDeals = records.filter((r) => r.status === 'Closed Lost');

    const pipelineValue = openDeals.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );
    const weightedForecast = openDeals.reduce((sum, r) => {
      const prob = Number(r.metadata?.winProbability ?? 50);
      return sum + (Number(r.amount || 0) * Math.min(100, Math.max(0, prob))) / 100;
    }, 0);
    const closedWonTotal = wonDeals.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );
    const closedCount = wonDeals.length + lostDeals.length;
    const winRate =
      closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;

    const byDivision = new Map();
    records.forEach((r) => {
      const key = r.division || 'General';
      const cur = byDivision.get(key) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(r.amount || 0);
      byDivision.set(key, cur);
    });

    return {
      pipelineValue,
      weightedForecast,
      closedWonTotal,
      openCount: openDeals.length,
      winRate,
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
            Consolidated pipeline value, weighted forecast, and deal activity
            across all 10 Sales sub-teams and channels.
          </p>

          <div className="po-kpi-grid">
            <div className="po-kpi-card" data-tone="info">
              <small>Active Pipeline</small>
              <strong>{formatPhp(metrics.pipelineValue)}</strong>
              <span className="po-kpi-meta">{metrics.openCount} open deals</span>
            </div>
            <div className="po-kpi-card" data-tone="warning">
              <small>Weighted Forecast</small>
              <strong>{formatPhp(metrics.weightedForecast)}</strong>
              <span className="po-kpi-meta">Adjusted by win probability</span>
            </div>
            <div className="po-kpi-card" data-tone="success">
              <small>Closed Won Revenue</small>
              <strong>{formatPhp(metrics.closedWonTotal)}</strong>
            </div>
            <div
              className="po-kpi-card"
              data-tone={metrics.winRate >= 50 ? 'success' : 'info'}
            >
              <small>Win Rate</small>
              <strong>{metrics.winRate}%</strong>
              <span className="po-kpi-meta">
                {records.length} total pipeline records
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
