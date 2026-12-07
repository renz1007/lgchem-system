import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, isApiConfigured } from './api-client';

function readLocalProfiles() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ID_REGISTER);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalProfiles(profiles) {
  localStorage.setItem(STORAGE_KEYS.ID_REGISTER, JSON.stringify(profiles));
}

export async function listIdProfiles() {
  if (isApiConfigured()) {
    return apiRequest('/api/id-register');
  }
  return readLocalProfiles();
}

export async function createIdProfile(entry) {
  if (isApiConfigured()) {
    return apiRequest('/api/id-register', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }
  const all = readLocalProfiles();
  writeLocalProfiles([entry, ...all]);
  return entry;
}

export async function deleteIdProfile(id) {
  if (isApiConfigured()) {
    return apiRequest(`/api/id-register/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }
  const all = readLocalProfiles();
  writeLocalProfiles(all.filter((p) => p.id !== id));
  return { deleted: true, id };
}
