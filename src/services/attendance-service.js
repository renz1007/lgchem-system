import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, isApiConfigured } from './api-client';

function readLocalAttendance() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ATTENDANCE_RECORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (r) =>
            r &&
            typeof r === 'object' &&
            typeof r.id === 'string' &&
            typeof r.date === 'string' &&
            typeof r.timeIn === 'number'
        )
      : [];
  } catch {
    return [];
  }
}

function writeLocalAttendance(records) {
  localStorage.setItem(
    STORAGE_KEYS.ATTENDANCE_RECORDS,
    JSON.stringify(records)
  );
}

export async function listAttendanceRecords() {
  if (isApiConfigured()) {
    return apiRequest('/api/attendance');
  }
  return readLocalAttendance();
}

export async function recordTimeIn(entry) {
  if (isApiConfigured()) {
    return apiRequest('/api/attendance', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }
  const all = readLocalAttendance();
  const next = [entry, ...all];
  writeLocalAttendance(next);
  return entry;
}

export async function recordTimeOut(id, timeOutTimestamp) {
  if (isApiConfigured()) {
    return apiRequest(`/api/attendance/${encodeURIComponent(id)}/timeout`, {
      method: 'PATCH',
      body: JSON.stringify({ timeOut: timeOutTimestamp }),
    });
  }
  const all = readLocalAttendance();
  let updated = null;
  const next = all.map((r) => {
    if (r.id !== id) return r;
    updated = { ...r, timeOut: timeOutTimestamp };
    return updated;
  });
  writeLocalAttendance(next);
  return updated;
}
