import { INDEXED_DB } from '@/utils/storage-keys';
import {
  apiBlobRequest,
  apiRequest,
  getApiBaseUrl,
  isApiConfigured,
} from './api-client';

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

export async function listDocumentTypes() {
  if (isApiConfigured()) {
    return apiRequest('/api/documents/types');
  }
  return [];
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
    const formData = new FormData();
    if (record?.file instanceof Blob) {
      formData.append(
        'file',
        record.file,
        record.fileName || record.name || 'document'
      );
    }
    if (record?.docType) formData.append('doc_type', record.docType);
    if (record?.documentTypeId) {
      formData.append('document_type_id', String(record.documentTypeId));
    }
    if (record?.fileName || record?.name) {
      formData.append('original_filename', record.fileName || record.name);
    }
    return apiRequest('/api/documents', {
      method: 'POST',
      body: formData,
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

export function getDocumentDownloadUrl(id) {
  return `${getApiBaseUrl()}/api/documents/${encodeURIComponent(id)}/download`;
}

export async function downloadDocument(id) {
  if (isApiConfigured()) {
    return apiBlobRequest(`/api/documents/${encodeURIComponent(id)}/download`);
  }
  const docs = await listDocuments();
  const match = docs.find((d) => String(d.id) === String(id));
  if (!match?.blob) {
    throw new Error('Document file not found in local storage.');
  }
  return match.blob;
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
