import { STORAGE_KEYS } from '@/utils/storage-keys';
import { apiRequest, getApiBaseUrl, isApiConfigured } from './api-client';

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

export function getIdProfilePhotoUrl(employeeId) {
  return `${getApiBaseUrl()}/api/id-register/${encodeURIComponent(employeeId)}/photo`;
}

export async function createIdProfile(entry) {
  if (isApiConfigured()) {
    if (entry?.photoFile instanceof Blob) {
      const formData = new FormData();
      Object.entries(entry).forEach(([key, value]) => {
        if (key === 'photoFile' || value === undefined || value === null) return;
        formData.append(key, String(value));
      });
      formData.append(
        'profile_photo',
        entry.photoFile,
        entry.photoFile.name || 'photo.jpg'
      );
      return apiRequest('/api/id-register', {
        method: 'POST',
        body: formData,
      });
    }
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
