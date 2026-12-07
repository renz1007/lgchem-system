import { useEffect, useState } from 'react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { AccountingSalesSummary } from '@/components/departments/accounting-sales-summary';
import { DepartmentCrudPanel } from '@/components/departments/department-crud-panel';
import { listDepartmentRecords } from '@/services/department-records-service';
import '@/styles/pages/department-modules.css';

export function DepartmentDashboardPage({
  portalKey,
  portalSubtitle,
  divisionTitle = null,
}) {
  const [records, setRecords] = useState([]);

  useEffect(() => {
    let active = true;
    listDepartmentRecords(portalKey, divisionTitle)
      .then((data) => {
        if (active && Array.isArray(data)) {
          setRecords(data);
        }
      })
      .catch(() => {
        if (active) setRecords([]);
      });
    return () => {
      active = false;
    };
  }, [portalKey, divisionTitle]);

  return (
    <div>
      <DashboardView
        portalSubtitle={portalSubtitle}
        canManageAnnouncements={false}
      />

      <div className="dept-module">
        {portalKey === 'accounting' && (
          <AccountingSalesSummary records={records} />
        )}

        <DepartmentCrudPanel
          portalKey={portalKey}
          divisionTitle={divisionTitle}
          records={records}
          onRecordsChange={setRecords}
        />
      </div>
    </div>
  );
}
