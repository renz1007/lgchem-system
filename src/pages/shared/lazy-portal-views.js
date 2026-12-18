import { lazy } from 'react';

export const DashboardView = lazy(() =>
  import('@/pages/shared/dashboard-view').then((m) => ({
    default: m.DashboardView,
  }))
);

export const AttendanceView = lazy(() =>
  import('@/pages/shared/attendance-view').then((m) => ({
    default: m.AttendanceView,
  }))
);

export const DocumentsView = lazy(() =>
  import('@/pages/shared/documents-view').then((m) => ({
    default: m.DocumentsView,
  }))
);

export const CalendarView = lazy(() =>
  import('@/pages/shared/calendar-view').then((m) => ({
    default: m.CalendarView,
  }))
);

export const ProfileView = lazy(() =>
  import('@/pages/shared/profile-view').then((m) => ({
    default: m.ProfileView,
  }))
);

export const DivisionDashboardView = lazy(() =>
  import('@/pages/shared/division-dashboard-view').then((m) => ({
    default: m.DivisionDashboardView,
  }))
);

export const DepartmentDashboardPage = lazy(() =>
  import('@/pages/shared/department-dashboard-page').then((m) => ({
    default: m.DepartmentDashboardPage,
  }))
);

export const ActivityHistoryView = lazy(() =>
  import('@/pages/shared/activity-history-view').then((m) => ({
    default: m.ActivityHistoryView,
  }))
);
