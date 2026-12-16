import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CreditCard, Plug } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { PORTALS } from '@/config/portal-config';
import {
  BUSINESS_CREDIT_CONFIG,
  COLLECTION_STAGES_CONFIG,
  COLLECTION_STAGE_PATHS,
  computeAutoAgedState,
  computeDaysPastDue,
  computeUtilizationPercent,
  formatPhp,
  getUtilizationTone,
  isInactiveCollectionRecord,
} from '@/config/credit-collection-config';
import {
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/portal-overview.css';
import '@/styles/pages/credit-collection.css';

export function CreditDashboardPage() {
  const [records, setRecords] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const portal = PORTALS['credit-collection'];

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        setRefreshTick((tick) => tick + 1);
      }
    }
    function handleWindowFocus() {
      setRefreshTick((tick) => tick + 1);
    }
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    listDepartmentRecords('credit-collection')
      .then(async (data) => {
        if (!active || !Array.isArray(data)) return;
        const today = new Date().toISOString().slice(0, 10);
        const resolved = [];

        for (const rec of data) {
          if (!COLLECTION_STAGES_CONFIG[rec.division]) {
            resolved.push(rec);
            continue;
          }
          const aged = computeAutoAgedState(rec);
          if (!aged.needsUpdate) {
            resolved.push(rec);
            continue;
          }

          let nextNotes = rec.notes || '';
          if (aged.stageChanged) {
            const autoTag = `[${today}] Auto-aged to ${aged.nextDivision}`;
            if (!nextNotes.includes(autoTag)) {
              const detail = `${autoTag} (${aged.dpd > 0 ? `${aged.dpd}d past due` : 'pre-due'})`;
              nextNotes = nextNotes ? `${nextNotes} | ${detail}` : detail;
            }
          }

          const updated = await updateDepartmentRecord(
            'credit-collection',
            rec.id,
            {
              division: aged.nextDivision,
              category: aged.nextCategory,
              status: aged.nextStatus,
              notes: nextNotes,
            }
          );
          resolved.push(updated || rec);
        }

        if (active) setRecords(resolved);
      })
      .catch(() => {
        if (active) setRecords([]);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const metrics = useMemo(() => {
    const creditRecords = records.filter(
      (r) => Boolean(BUSINESS_CREDIT_CONFIG[r.division])
    );
    const collectionRecords = records.filter(
      (r) => Boolean(COLLECTION_STAGES_CONFIG[r.division])
    );

    const totalLimit = creditRecords.reduce(
      (sum, r) => sum + Number(r.metadata?.creditLimit || 0),
      0
    );
    const totalUtilized = creditRecords.reduce(
      (sum, r) => sum + Number(r.metadata?.utilizedAmount ?? r.amount ?? 0),
      0
    );
    const utilPct = computeUtilizationPercent(totalLimit, totalUtilized);

    const openReceivables = collectionRecords
      .filter((r) => !isInactiveCollectionRecord(r))
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const collectedTotal = collectionRecords
      .filter((r) => r.status === 'Collected')
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const overdueAccounts = collectionRecords
      .filter((r) => {
        if (isInactiveCollectionRecord(r)) return false;
        const dpd = computeDaysPastDue(r.metadata?.dueDate);
        return (dpd !== null && dpd > 0) || r.status === 'Overdue';
      })
      .map((r) => ({
        ...r,
        dpd: Math.max(0, computeDaysPastDue(r.metadata?.dueDate) ?? 0),
        clientName:
          r.metadata?.clientName || r.metadata?.customerName || r.title,
        stagePath:
          COLLECTION_STAGE_PATHS[r.division] ||
          '/credit-collection/collection-stages/soft-early-stage',
      }))
      .sort((a, b) => b.dpd - a.dpd || Number(b.amount || 0) - Number(a.amount || 0));

    const overdueCount = overdueAccounts.length;
    const overdueTotal = overdueAccounts.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );

    const byDivision = new Map();
    records.forEach((r) => {
      const key = r.division || 'General';
      const cur = byDivision.get(key) || { count: 0, total: 0, flagged: 0 };
      cur.count += 1;
      cur.total += Number(r.metadata?.utilizedAmount ?? r.amount ?? 0);
      if (BUSINESS_CREDIT_CONFIG[key]) {
        const pct = computeUtilizationPercent(
          r.metadata?.creditLimit,
          r.metadata?.utilizedAmount ?? r.amount
        );
        if (pct > 85) cur.flagged += 1;
      } else if (
        COLLECTION_STAGES_CONFIG[key] &&
        !isInactiveCollectionRecord(r)
      ) {
        const dpd = computeDaysPastDue(r.metadata?.dueDate);
        if ((dpd !== null && dpd > 0) || r.status === 'Overdue') {
          cur.flagged += 1;
        }
      }
      byDivision.set(key, cur);
    });

    return {
      totalLimit,
      totalUtilized,
      utilPct,
      utilTone: getUtilizationTone(utilPct),
      openReceivables,
      collectedTotal,
      overdueCount,
      overdueTotal,
      overdueAccounts,
      byDivision,
    };
  }, [records]);

  return (
    <DashboardView
      portalSubtitle="Credit & Collection — Portfolio & Recovery Overview"
      canManageAnnouncements={false}
    >
      <div className="po-stack">
        <section
          className="po-card"
          aria-label="Credit and Collection Portfolio Overview"
        >
          <div className="po-header">
            <h3>
              <CreditCard size={18} aria-hidden="true" /> Credit &amp;
              Collection Portfolio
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
            Combined credit exposure across all 5 Business Credit facilities and
            receivables recovery across all 4 Collection Stages.
          </p>

          {metrics.overdueCount > 0 && (
            <div
              className="cc-overdue-banner"
              role="alert"
              aria-live="polite"
            >
              <div className="cc-overdue-banner-main">
                <div className="cc-overdue-banner-icon" aria-hidden="true">
                  <AlertTriangle size={20} />
                </div>
                <div className="cc-overdue-banner-copy">
                  <div className="cc-overdue-banner-title">
                    <strong>
                      Overdue Payment Alert: {metrics.overdueCount}{' '}
                      {metrics.overdueCount === 1 ? 'Company' : 'Companies'} Late
                    </strong>
                    <span className="cc-overdue-banner-total cc-num">
                      {formatPhp(metrics.overdueTotal)} total overdue
                    </span>
                  </div>
                  <div className="cc-overdue-company-list">
                    {metrics.overdueAccounts.slice(0, 3).map((acc) => (
                      <Link
                        key={acc.id}
                        to={`${acc.stagePath}?filter=overdue`}
                        className="cc-overdue-company-chip"
                      >
                        <span className="cc-overdue-company-name">
                          {acc.clientName}
                        </span>
                        <span className="cc-overdue-company-meta cc-num">
                          {acc.dpd > 0 ? `${acc.dpd}d late` : 'Overdue'} ·{' '}
                          {formatPhp(acc.amount)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
              <div className="cc-overdue-banner-actions">
                <Link
                  to={`${metrics.overdueAccounts[0].stagePath}?filter=overdue`}
                  className="dept-btn dept-btn-danger cc-overdue-cta"
                >
                  View Overdue Only <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          <div className="po-kpi-grid">
            <div className="po-kpi-card" data-tone="info">
              <small>Total Credit Limit</small>
              <strong>{formatPhp(metrics.totalLimit)}</strong>
              <span className="po-kpi-meta">
                Utilized: {formatPhp(metrics.totalUtilized)}
              </span>
            </div>
            <div className="po-kpi-card" data-tone={metrics.utilTone}>
              <small>Portfolio Utilization</small>
              <strong>{metrics.utilPct.toFixed(1)}%</strong>
              <span className="po-kpi-meta">
                {metrics.utilPct > 100
                  ? 'Over ceiling'
                  : metrics.utilPct > 85
                    ? 'Near limit'
                    : 'Healthy exposure'}
              </span>
            </div>
            <div
              className="po-kpi-card"
              data-tone={metrics.overdueCount > 0 ? 'danger' : 'warning'}
            >
              <small>Open Collections</small>
              <strong>{formatPhp(metrics.openReceivables)}</strong>
              <span className="po-kpi-meta">
                {metrics.overdueCount} overdue account(s)
              </span>
            </div>
            <div className="po-kpi-card" data-tone="success">
              <small>Total Collected</small>
              <strong>{formatPhp(metrics.collectedTotal)}</strong>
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
                      flagged: 0,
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
                            {stats.count} account(s) · {formatPhp(stats.total)}
                          </span>
                        </div>
                        <div className="po-division-right">
                          <span
                            className="po-pill"
                            data-tone={
                              stats.flagged > 0
                                ? 'warning'
                                : stats.count > 0
                                  ? 'success'
                                  : 'info'
                            }
                          >
                            {stats.flagged > 0
                              ? `${stats.flagged} flagged`
                              : stats.count > 0
                                ? 'Healthy'
                                : 'Open'}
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
