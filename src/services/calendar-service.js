import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, isApiConfigured } from './api-client';

function readLocalCalendar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CALENDAR_RECORDS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalCalendar(records) {
  localStorage.setItem(STORAGE_KEYS.CALENDAR_RECORDS, JSON.stringify(records));
}

export async function listCalendarRecords() {
  if (isApiConfigured()) {
    return apiRequest('/api/calendar');
  }
  return readLocalCalendar();
}

export async function createCalendarRecord(entry) {
  if (isApiConfigured()) {
    return apiRequest('/api/calendar', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }
  const all = readLocalCalendar();
  writeLocalCalendar([entry, ...all]);
  return entry;
}

export async function updateCalendarRecord(id, updates) {
  if (isApiConfigured()) {
    return apiRequest(`/api/calendar/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }
  const all = readLocalCalendar();
  let updated = null;
  const next = all.map((r) => {
    if (r.id !== id) return r;
    updated = { ...r, ...updates };
    return updated;
  });
  writeLocalCalendar(next);
  return updated;
}

export async function deleteCalendarRecord(id) {
  if (isApiConfigured()) {
    return apiRequest(`/api/calendar/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }
  const all = readLocalCalendar();
  writeLocalCalendar(all.filter((r) => r.id !== id));
  return { deleted: true, id };
}
