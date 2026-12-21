import { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  createCalendarRecord,
  deleteCalendarRecord,
  listCalendarRecords,
  updateCalendarRecord,
} from '@/services/calendar-service';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/calendar.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateLabel(value) {
  if (!value) return 'No date';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function CalendarView({ portalName = 'Administration' }) {
  const [records, setRecords] = useState([]);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [activeTab, setActiveTab] = useState('event'); // 'event' | 'task' | 'birthday'

  // Form state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => toDateKey(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [priority, setPriority] = useState('normal');
  const [department, setDepartment] = useState(portalName);
  const [description, setDescription] = useState('');

  const todayKey = toDateKey(new Date());

  useEffect(() => {
    let active = true;
    listCalendarRecords()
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

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = firstDay - 1; i >= 0; i -= 1) {
      const d = new Date(year, month, -i);
      cells.push({ dateKey: toDateKey(d), day: d.getDate(), otherMonth: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(year, month, day);
      cells.push({ dateKey: toDateKey(d), day, otherMonth: false });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - firstDay - daysInMonth + 1;
      const d = new Date(year, month + 1, nextDay);
      cells.push({ dateKey: toDateKey(d), day: d.getDate(), otherMonth: true });
    }
    return cells;
  }, [viewMonth]);

  const recordsByDate = useMemo(() => {
    const map = {};
    records.forEach((rec) => {
      if (!rec.date) return;
      if (!map[rec.date]) map[rec.date] = [];
      map[rec.date].push(rec);
    });
    return map;
  }, [records]);

  const activeList = useMemo(
    () =>
      records
        .filter((r) => r.type === activeTab)
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))),
    [records, activeTab]
  );

  async function handleAddRecord(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const entry = {
      id: window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `cal-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type: activeTab,
      title: trimmed,
      date: date || selectedDate,
      startTime: activeTab === 'event' ? startTime : '',
      endTime: activeTab === 'event' ? endTime : '',
      priority: activeTab === 'task' ? priority : 'normal',
      completed: false,
      department: activeTab === 'birthday' ? department : portalName,
      description: description.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = await createCalendarRecord(entry);
      setRecords((prev) => [saved, ...prev]);
      setTitle('');
      setDescription('');
    } catch {
      window.alert('Unable to save calendar records.');
    }
  }

  async function handleToggleComplete(id) {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;
    await updateCalendarRecord(id, { completed: nextCompleted });
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: nextCompleted } : r))
    );
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this calendar entry?')) return;
    await deleteCalendarRecord(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const events = records.filter((item) => item.type === 'event');
    const tasks = records.filter((item) => item.type === 'task');
    const birthdays = records.filter((item) => item.type === 'birthday');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(163, 8, 36);
    doc.text('LGChem Trading & Manufacturing — Calendar Report', 14, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `Portal: ${portalName} | Generated: ${new Date().toLocaleString('en-PH')}`,
      14,
      23
    );

    let currentY = 32;
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(40, 20, 25);
    doc.text('1. COMPANY EVENTS AND APPOINTMENTS', 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Event Title', 'Date', 'Start Time', 'End Time', 'Description']],
      body: events.length
        ? events.map((item) => [
            item.title,
            formatDateLabel(item.date),
            item.startTime || '-',
            item.endTime || '-',
            item.description || '-',
          ])
        : [['No events recorded', '-', '-', '-', '-']],
      headStyles: { fillColor: [210, 10, 46] },
    });

    currentY = (doc.lastAutoTable?.finalY || 60) + 12;
    if (currentY > 170) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('2. TO-DO LIST AND TASKS', 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Task Title', 'Target Date', 'Priority', 'Status', 'Description']],
      body: tasks.length
        ? tasks.map((item) => [
            item.title,
            item.date ? formatDateLabel(item.date) : 'No target date',
            (item.priority || 'normal').toUpperCase(),
            item.completed ? 'Completed' : 'Pending',
            item.description || '-',
          ])
        : [['No tasks recorded', '-', '-', '-', '-']],
      headStyles: { fillColor: [163, 8, 36] },
    });

    currentY = (doc.lastAutoTable?.finalY || 110) + 12;
    if (currentY > 170) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('3. EMPLOYEE BIRTHDAYS', 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Employee / Celebrant', 'Birthday', 'Department', 'Schedule']],
      body: birthdays.length
        ? birthdays.map((item) => [
            item.title,
            formatDateLabel(item.date),
            item.department || 'Not specified',
            'Annual Celebration',
          ])
        : [['No birthdays recorded', '-', '-', '-']],
      headStyles: { fillColor: [121, 8, 23] },
    });

    doc.save(`lgchem-calendar-${todayKey}.pdf`);
  }

  const monthLabel = viewMonth.toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="dashboard-view calendar-view">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGCHEM TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>{portalName} — Company Calendar, Tasks &amp; Birthdays</p>
          </section>

          <section className="cal-card">
            <div className="cal-header">
              <h2>
                <i className="fa-regular fa-calendar" /> {monthLabel}
              </h2>
              <div className="cal-nav">
                <button
                  type="button"
                  className="cal-btn cal-btn-soft"
                  onClick={() =>
                    setViewMonth(
                      (prev) =>
                        new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                >
                  <i className="fa-solid fa-chevron-left" />
                </button>
                <button
                  type="button"
                  className="cal-btn cal-btn-soft"
                  onClick={() => {
                    const now = new Date();
                    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(toDateKey(now));
                    setDate(toDateKey(now));
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="cal-btn cal-btn-soft"
                  onClick={() =>
                    setViewMonth(
                      (prev) =>
                        new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                >
                  <i className="fa-solid fa-chevron-right" />
                </button>
                <button
                  type="button"
                  className="cal-btn"
                  onClick={handleExportPdf}
                >
                  <i className="fa-solid fa-file-pdf" /> Export PDF
                </button>
              </div>
            </div>

            <div className="cal-grid-header">
              {WEEKDAYS.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>

            <div className="cal-grid">
              {calendarCells.map((cell) => {
                const dayEntries = recordsByDate[cell.dateKey] || [];
                return (
                  <div
                    key={cell.dateKey}
                    className={[
                      'cal-day',
                      cell.otherMonth ? 'other-month' : '',
                      cell.dateKey === todayKey ? 'today' : '',
                      cell.dateKey === selectedDate ? 'selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setSelectedDate(cell.dateKey);
                      setDate(cell.dateKey);
                    }}
                  >
                    <span className="cal-day-num">{cell.day}</span>
                    {dayEntries.length > 0 && (
                      <div className="cal-dots">
                        {dayEntries.slice(0, 5).map((entry) => (
                          <span
                            key={entry.id}
                            className={`cal-dot cal-dot--${entry.type}`}
                            title={entry.title}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="cal-card">
            <div className="cal-tabs">
              <button
                type="button"
                className={`cal-tab${activeTab === 'event' ? ' active' : ''}`}
                onClick={() => setActiveTab('event')}
              >
                <i className="fa-solid fa-calendar-day" /> Events
              </button>
              <button
                type="button"
                className={`cal-tab${activeTab === 'task' ? ' active' : ''}`}
                onClick={() => setActiveTab('task')}
              >
                <i className="fa-solid fa-list-check" /> To-Do Tasks
              </button>
              <button
                type="button"
                className={`cal-tab${activeTab === 'birthday' ? ' active' : ''}`}
                onClick={() => setActiveTab('birthday')}
              >
                <i className="fa-solid fa-cake-candles" /> Birthdays
              </button>
            </div>

            <form className="cal-form" onSubmit={handleAddRecord}>
              <div>
                <label htmlFor="calTitle">
                  {activeTab === 'birthday' ? 'Employee Name' : 'Title'}
                </label>
                <input
                  id="calTitle"
                  type="text"
                  placeholder={
                    activeTab === 'event'
                      ? 'Event title'
                      : activeTab === 'task'
                        ? 'Task title'
                        : 'Celebrant name'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="calDate">Date</label>
                <input
                  id="calDate"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {activeTab === 'event' && (
                <>
                  <div>
                    <label htmlFor="calStart">Start Time</label>
                    <input
                      id="calStart"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="calEnd">End Time</label>
                    <input
                      id="calEnd"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </>
              )}

              {activeTab === 'task' && (
                <div className="full">
                  <label htmlFor="calPriority">Priority</label>
                  <select
                    id="calPriority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              )}

              {activeTab === 'birthday' && (
                <div className="full">
                  <label htmlFor="calDept">Department</label>
                  <input
                    id="calDept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
              )}

              <div className="full">
                <label htmlFor="calDesc">Notes / Description</label>
                <textarea
                  id="calDesc"
                  rows={2}
                  placeholder="Optional details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="full">
                <button type="submit" className="cal-btn">
                  <i className="fa-solid fa-plus" /> Add{' '}
                  {activeTab === 'event'
                    ? 'Event'
                    : activeTab === 'task'
                      ? 'Task'
                      : 'Birthday'}
                </button>
              </div>
            </form>

            <div className="cal-list">
              {activeList.length === 0 ? (
                <div className="cal-empty">
                  No {activeTab} entries recorded yet.
                </div>
              ) : (
                activeList.map((item) => (
                  <div
                    key={item.id}
                    className={`cal-item${item.completed ? ' completed' : ''}`}
                  >
                    <div>
                      <strong>{item.title}</strong>
                      <div className="cal-item-meta">
                        {formatDateLabel(item.date)}
                        {item.startTime && ` · ${item.startTime}–${item.endTime}`}
                        {item.type === 'task' &&
                          ` · ${(item.priority || 'normal').toUpperCase()}`}
                        {item.type === 'birthday' &&
                          item.department &&
                          ` · ${item.department}`}
                      </div>
                      {item.description && (
                        <div className="cal-item-meta">{item.description}</div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {item.type === 'task' && (
                        <button
                          type="button"
                          className="cal-btn cal-btn-soft"
                          onClick={() => handleToggleComplete(item.id)}
                        >
                          <i
                            className={`fa-solid ${
                              item.completed ? 'fa-rotate-left' : 'fa-check'
                            }`}
                          />
                        </button>
                      )}
                      <button
                        type="button"
                        className="cal-btn cal-btn-danger"
                        onClick={() => handleDelete(item.id)}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
