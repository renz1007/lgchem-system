import { useEffect, useMemo, useState } from 'react';
import {
  listAttendanceRecords,
  recordTimeIn,
  recordTimeOut,
} from '@/services/attendance-service';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/attendance.css';

function getManilaDateKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatManilaTime(timestamp) {
  if (!timestamp) return 'Not recorded';
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(new Date(timestamp));
}

function formatManilaDateTime(date) {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

function calculateHours(timeIn, timeOut) {
  if (!timeIn || !timeOut || timeOut < timeIn) return 0;
  return (timeOut - timeIn) / 3600000;
}

export function AttendanceView({ department = 'Administration' }) {
  const [records, setRecords] = useState([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    listAttendanceRecords()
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
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayKey = getManilaDateKey();
  const todayRecords = useMemo(
    () => records.filter((r) => r.date === todayKey),
    [records, todayKey]
  );
  const openRecord = useMemo(
    () => todayRecords.find((r) => !r.timeOut) || null,
    [todayRecords]
  );
  const latestToday = todayRecords.length
    ? todayRecords[todayRecords.length - 1]
    : null;

  const todayHours = useMemo(() => {
    let total = 0;
    todayRecords.forEach((r) => {
      if (r.timeOut) total += calculateHours(r.timeIn, r.timeOut);
    });
    if (openRecord) total += calculateHours(openRecord.timeIn, now);
    return total;
  }, [todayRecords, openRecord, now]);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => b.timeIn - a.timeIn),
    [records]
  );

  async function handleTimeIn() {
    if (openRecord) {
      window.alert('You already have an active Time In record.');
      return;
    }
    const timestamp = Date.now();
    const entry = {
      id: window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `attendance-${timestamp}-${Math.random().toString(16).slice(2)}`,
      date: getManilaDateKey(),
      department,
      timeIn: timestamp,
      timeOut: null,
      status: 'Present',
    };
    try {
      const saved = await recordTimeIn(entry);
      setRecords((prev) => [saved, ...prev]);
      window.alert(
        `Time In recorded successfully!\n\nPhilippine Time: ${formatManilaTime(timestamp)}`
      );
    } catch {
      window.alert('Unable to save attendance records.');
    }
  }

  async function handleTimeOut() {
    if (!openRecord) {
      window.alert('Please record your Time In first.');
      return;
    }
    const timestamp = Date.now();
    if (timestamp < openRecord.timeIn) {
      window.alert('Invalid Time Out.');
      return;
    }
    try {
      const updated = await recordTimeOut(openRecord.id, timestamp);
      setRecords((prev) =>
        prev.map((r) =>
          r.id === openRecord.id ? updated || { ...r, timeOut: timestamp } : r
        )
      );
      window.alert(
        `Time Out recorded successfully!\n\nTime Out: ${formatManilaTime(timestamp)}\nHours Worked: ${calculateHours(openRecord.timeIn, timestamp).toFixed(2)} hours`
      );
    } catch {
      window.alert('Unable to save attendance records.');
    }
  }

  function handleExportCsv() {
    if (sortedRecords.length === 0) {
      window.alert('No attendance records to export.');
      return;
    }
    const headers = [
      'Date',
      'Department',
      'Session',
      'Time In',
      'Time Out',
      'Hours Worked',
      'Status',
    ];
    const rows = sortedRecords.map((r) => [
      r.date,
      r.department || department,
      r.id.slice(0, 8),
      formatManilaTime(r.timeIn),
      r.timeOut ? formatManilaTime(r.timeOut) : 'Pending',
      r.timeOut ? `${calculateHours(r.timeIn, r.timeOut).toFixed(2)} hours` : 'In Progress',
      r.status || 'Present',
    ]);
    const csv = [headers, ...rows]
      .map((cols) =>
        cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lgchem-attendance-${todayKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="dashboard-view attendance-view">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGChem TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>{department} — Employee Timekeeping</p>
          </section>

          <h2 className="att-section-title">
            <i className="fa-solid fa-business-time" /> Employee Timekeeping
          </h2>

          <article className="att-card">
            <div className="att-heading">
              <div>
                <h3>
                  <i className="fa-solid fa-clock" /> Attendance Tracker
                </h3>
                <p className="att-muted">Record your daily attendance.</p>
              </div>
            </div>

            <div className="att-pst-display">
              <div>
                <div className="att-pst-label">
                  <i className="fa-solid fa-clock" /> Philippine Standard Time
                </div>
                <div className="att-pst-time">{formatManilaTime(now)}</div>
              </div>
              <div className="att-pst-date">
                {formatManilaDateTime(new Date(now))}
              </div>
            </div>

            <div className="att-summary">
              <div className="att-stat">
                <span>
                  <i className="fa-solid fa-right-to-bracket" /> Latest Time In
                </span>
                <strong>
                  {latestToday ? formatManilaTime(latestToday.timeIn) : 'Not recorded'}
                </strong>
              </div>
              <div className="att-stat">
                <span>
                  <i className="fa-solid fa-right-from-bracket" /> Latest Time
                  Out
                </span>
                <strong>
                  {latestToday?.timeOut
                    ? formatManilaTime(latestToday.timeOut)
                    : 'Not recorded'}
                </strong>
              </div>
              <div className="att-stat">
                <span>
                  <i className="fa-solid fa-hourglass-half" /> Total Hours Today
                </span>
                <strong>{todayHours.toFixed(2)} hours</strong>
              </div>
            </div>

            <div className="att-actions-grid">
              <section className="att-action-box">
                <div className="att-action-icon">
                  <i className="fa-solid fa-right-to-bracket" />
                </div>
                <h3>Time In</h3>
                <div className="att-captured">
                  {latestToday
                    ? formatManilaTime(latestToday.timeIn)
                    : 'No time recorded'}
                </div>
                <button
                  type="button"
                  className="att-btn"
                  disabled={Boolean(openRecord)}
                  onClick={handleTimeIn}
                >
                  <i className="fa-solid fa-clock" /> Time In
                </button>
              </section>

              <section className="att-action-box">
                <div className="att-action-icon">
                  <i className="fa-solid fa-right-from-bracket" />
                </div>
                <h3>Time Out</h3>
                <div className="att-captured">
                  {latestToday?.timeOut
                    ? formatManilaTime(latestToday.timeOut)
                    : 'No time recorded'}
                </div>
                <button
                  type="button"
                  className="att-btn"
                  disabled={!openRecord}
                  onClick={handleTimeOut}
                >
                  <i className="fa-solid fa-clock" /> Time Out
                </button>
              </section>
            </div>
          </article>

          <article className="att-card">
            <div className="att-heading">
              <div>
                <h3>
                  <i className="fa-solid fa-calendar-check" /> Attendance
                  Records
                </h3>
                <p className="att-muted">Your saved attendance history.</p>
              </div>
              <button
                type="button"
                className="att-btn"
                onClick={handleExportCsv}
              >
                <i className="fa-solid fa-file-arrow-down" /> Export Records
              </button>
            </div>

            <div className="att-table-wrap">
              <table className="att-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Department</th>
                    <th>Session</th>
                    <th>Time In</th>
                    <th>Time Out</th>
                    <th>Hours Worked</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="att-empty">
                        No attendance records saved yet.
                      </td>
                    </tr>
                  ) : (
                    sortedRecords.map((record) => (
                      <tr key={record.id}>
                        <td>{record.date}</td>
                        <td>{record.department || department}</td>
                        <td>{record.id.slice(0, 8)}</td>
                        <td>{formatManilaTime(record.timeIn)}</td>
                        <td>
                          {record.timeOut
                            ? formatManilaTime(record.timeOut)
                            : 'Pending'}
                        </td>
                        <td>
                          {record.timeOut
                            ? `${calculateHours(record.timeIn, record.timeOut).toFixed(2)} hours`
                            : 'In Progress'}
                        </td>
                        <td>
                          {(() => {
                            const label = record.status || 'Present';
                            const normalized = label.toLowerCase();
                            let tone = 'success';
                            if (normalized.includes('absent')) tone = 'danger';
                            else if (
                              normalized.includes('late') ||
                              normalized.includes('pending') ||
                              normalized.includes('progress')
                            ) {
                              tone = 'warning';
                            }
                            return (
                              <span className="att-status-pill" data-tone={tone}>
                                {label}
                              </span>
                            );
                          })()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="att-footer-count">
              Showing {sortedRecords.length} attendance record(s)
            </div>
          </article>
        </div>

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
