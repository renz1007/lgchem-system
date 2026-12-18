import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  CalendarCheck,
  Clock,
  IdCard,
  LayoutDashboard,
  Plug,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { listProducts } from '@/services/products-service';
import { listAttendanceRecords } from '@/services/attendance-service';
import { listIdProfiles } from '@/services/id-register-service';
import { listDepartmentRecords } from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/portal-overview.css';

function readJsonArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AdminDashboardPage() {
  const [products, setProducts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [idProfiles, setIdProfiles] = useState([]);
  const [deptCounts, setDeptCounts] = useState({
    accounting: 0,
    sales: 0,
    'after-sales': 0,
    'credit-collection': 0,
  });

  const userAccounts = useMemo(
    () => readJsonArray(STORAGE_KEYS.USER_ACCOUNTS),
    []
  );
  const loginHistory = useMemo(
    () => readJsonArray(STORAGE_KEYS.LOGIN_HISTORY),
    []
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      listProducts().catch(() => []),
      listAttendanceRecords().catch(() => []),
      listIdProfiles().catch(() => []),
      listDepartmentRecords('accounting').catch(() => []),
      listDepartmentRecords('sales').catch(() => []),
      listDepartmentRecords('after-sales').catch(() => []),
      listDepartmentRecords('credit-collection').catch(() => []),
    ]).then(([prods, att, ids, acc, sal, after, cred]) => {
      if (!active) return;
      setProducts(Array.isArray(prods) ? prods : []);
      setAttendance(Array.isArray(att) ? att : []);
      setIdProfiles(Array.isArray(ids) ? ids : []);
      setDeptCounts({
        accounting: Array.isArray(acc) ? acc.length : 0,
        sales: Array.isArray(sal) ? sal.length : 0,
        'after-sales': Array.isArray(after) ? after.length : 0,
        'credit-collection': Array.isArray(cred) ? cred.length : 0,
      });
    });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const pendingAccounts = userAccounts.filter(
      (u) => String(u.status || '').toLowerCase() === 'pending'
    ).length;
    const lowStock = products.filter(
      (p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= 10
    ).length;
    const outOfStock = products.filter((p) => Number(p.stock || 0) === 0).length;
    const todayAttendance = attendance.filter((a) => a.date === today).length;

    return {
      totalAccounts: userAccounts.length,
      pendingAccounts,
      totalProducts: products.length,
      stockAlerts: lowStock + outOfStock,
      lowStock,
      outOfStock,
      totalIds: idProfiles.length,
      todayAttendance,
      recentAuthEvents: loginHistory.length,
    };
  }, [userAccounts, products, attendance, idProfiles, loginHistory]);

  return (
    <DashboardView
      portalSubtitle="Administration — Executive System Overview"
      canManageAnnouncements
    >
      <div className="po-stack">
        <section className="po-card" aria-label="Administration Executive Overview">
          <div className="po-header">
            <h3>
              <LayoutDashboard size={18} aria-hidden="true" /> System Overview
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
            Live snapshot of user governance, product inventory, employee IDs,
            attendance, and active operational portals.
          </p>

          <div className="po-kpi-grid">
            <div
              className="po-kpi-card"
              data-tone={stats.pendingAccounts > 0 ? 'warning' : 'info'}
            >
              <small>User Accounts</small>
              <strong>{stats.totalAccounts}</strong>
              <span className="po-kpi-meta">
                {stats.pendingAccounts} pending approval
              </span>
            </div>
            <div
              className="po-kpi-card"
              data-tone={stats.stockAlerts > 0 ? 'danger' : 'success'}
            >
              <small>Product Inventory</small>
              <strong>{stats.totalProducts} SKUs</strong>
              <span className="po-kpi-meta">
                {stats.lowStock} low · {stats.outOfStock} out of stock
              </span>
            </div>
            <div className="po-kpi-card" data-tone="info">
              <small>Employee IDs</small>
              <strong>{stats.totalIds}</strong>
              <span className="po-kpi-meta">Registered ID profiles</span>
            </div>
            <div className="po-kpi-card" data-tone="success">
              <small>Today&apos;s Attendance</small>
              <strong>{stats.todayAttendance}</strong>
              <span className="po-kpi-meta">
                {stats.recentAuthEvents} audit log entries
              </span>
            </div>
          </div>

          <div className="po-split-grid">
            <div>
              <h4 className="po-group-title">Admin Governance Tools</h4>
              <div className="po-quick-grid">
                <Link to="/admin/access-accounts" className="po-quick-card">
                  <span className="po-quick-left">
                    <ShieldCheck size={16} aria-hidden="true" /> Access Accounts
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/admin/products" className="po-quick-card">
                  <span className="po-quick-left">
                    <Boxes size={16} aria-hidden="true" /> Products Catalog
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/admin/id-register" className="po-quick-card">
                  <span className="po-quick-left">
                    <IdCard size={16} aria-hidden="true" /> ID Register
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/admin/attendance" className="po-quick-card">
                  <span className="po-quick-left">
                    <CalendarCheck size={16} aria-hidden="true" /> Attendance
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/admin/login-history" className="po-quick-card">
                  <span className="po-quick-left">
                    <Clock size={16} aria-hidden="true" /> Login History
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/admin/documents" className="po-quick-card">
                  <span className="po-quick-left">
                    <Users size={16} aria-hidden="true" /> Shared Documents
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div>
              <h4 className="po-group-title">Cross-Department Activity</h4>
              <div className="po-division-list">
                {[
                  {
                    label: 'Accounting Portal',
                    sub: '10 divisions (Operational & Specialized)',
                    count: deptCounts.accounting,
                    path: '/accounting',
                  },
                  {
                    label: 'Sales Portal',
                    sub: 'All Transactions (Quotations & Online Orders)',
                    count: deptCounts.sales,
                    path: '/sales',
                  },
                  {
                    label: 'After-Sales Portal',
                    sub: '4 divisions (Support, Refilling, Install & Warranty)',
                    count: deptCounts['after-sales'],
                    path: '/after-sales',
                  },
                  {
                    label: 'Credit & Collection Portal',
                    sub: '7 divisions (3 Business Credit & 4 Collection Stages)',
                    count: deptCounts['credit-collection'],
                    path: '/credit-collection',
                  },
                ].map((dept) => (
                  <Link
                    key={dept.path}
                    to={dept.path}
                    className="po-division-link"
                  >
                    <div className="po-division-info">
                      <strong>{dept.label}</strong>
                      <span>{dept.sub}</span>
                    </div>
                    <div className="po-division-right">
                      <span className="po-pill" data-tone="info">
                        {dept.count} {dept.count === 1 ? 'record' : 'records'}
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </DashboardView>
  );
}
