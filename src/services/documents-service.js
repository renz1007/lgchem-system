import { INDEXED_DB } from '@/utils/storage-keys';
import { apiRequest, isApiConfigured } from './api-client';

function openDocsDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser does not support IndexedDB.'));
      return;
    }
    const request = indexedDB.open(INDEXED_DB.DOCUMENTS_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(INDEXED_DB.DOCUMENTS_STORE)) {
        const store = db.createObjectStore(INDEXED_DB.DOCUMENTS_STORE, {
          keyPath: 'id',
        });
        store.createIndex('docType', 'docType', { unique: false });
        store.createIndex('uploadedAt', 'uploadedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listDocuments() {
  if (isApiConfigured()) {
    return apiRequest('/api/documents');
  }
  const db = await openDocsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(INDEXED_DB.DOCUMENTS_STORE, 'readonly');
    const store = tx.objectStore(INDEXED_DB.DOCUMENTS_STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function saveDocument(record) {
  if (isApiConfigured()) {
    return apiRequest('/api/documents', {
      method: 'POST',
      body: JSON.stringify(record),
    });
  }
  const db = await openDocsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(INDEXED_DB.DOCUMENTS_STORE, 'readwrite');
    tx.objectStore(INDEXED_DB.DOCUMENTS_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteDocument(id) {
  if (isApiConfigured()) {
    return apiRequest(`/api/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }
  const db = await openDocsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(INDEXED_DB.DOCUMENTS_STORE, 'readwrite');
    tx.objectStore(INDEXED_DB.DOCUMENTS_STORE).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve({ deleted: true, id });
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
