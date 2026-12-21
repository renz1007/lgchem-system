import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { INDEXED_DB } from '@/utils/storage-keys';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/documents.css';

const DOCUMENT_CATEGORIES = {
  sales: {
    label: 'Sales',
    items: [
      ['Sales Quotation', 'Customer quotations and proposed pricing.'],
      ['Sales Order', 'Confirmed customer sales orders.'],
      ['Delivery Receipt', 'Proof of goods delivered to customers.'],
      ['Sales Invoice', 'Customer billing and sales invoices.'],
      ['Official Receipt', 'Payment receipts and acknowledgements.'],
    ],
  },
  source: {
    label: 'Source Documents',
    items: [
      ['Purchase Order', 'Orders issued to suppliers.'],
      ['Supplier Invoice', 'Invoices received from suppliers.'],
      ['Receiving Report', 'Records of received goods and materials.'],
      ['Disbursement Voucher', 'Supporting documents for payments.'],
      ['Collection Receipt', 'Records supporting customer collections.'],
    ],
  },
  journals: {
    label: 'Books of Original Entry',
    items: [
      ['Sales Journal', 'Chronological record of credit sales.'],
      ['Purchases Journal', 'Chronological record of credit purchases.'],
      ['Cash Receipts Journal', 'Records of cash received.'],
      ['Cash Disbursements Journal', 'Records of cash payments.'],
    ],
  },
  ledgers: {
    label: 'Ledgers & Summary',
    items: [
      ['General Ledger', 'Main ledger accounts and balances.'],
      ['Accounts Receivable Ledger', 'Customer balances and transactions.'],
      ['Accounts Payable Ledger', 'Supplier balances and transactions.'],
      ['Inventory Ledger', 'Stock movement and inventory balances.'],
    ],
  },
  statements: {
    label: 'Financial Statements',
    items: [
      ['Trial Balance', 'List of ledger account balances.'],
      ['Income Statement', 'Revenue, expenses, and net income.'],
      ['Balance Sheet', 'Assets, liabilities, and equity.'],
      ['Cash Flow Statement', 'Cash inflows and outflows.'],
      ['Statement of Changes in Equity', "Movements in owners' equity."],
    ],
  },
};

const ALL_DOC_TYPES = Object.values(DOCUMENT_CATEGORIES).flatMap((c) =>
  c.items.map((x) => x[0])
);
const MAX_FILE_SIZE = 25 * 1024 * 1024;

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
    request.onerror = () =>
      reject(request.error || new Error('Could not open document storage.'));
  });
}

function getAllDocs(db) {
  return new Promise((resolve, reject) => {
    const req = db
      .transaction(INDEXED_DB.DOCUMENTS_STORE, 'readonly')
      .objectStore(INDEXED_DB.DOCUMENTS_STORE)
      .getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function putDoc(db, record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(INDEXED_DB.DOCUMENTS_STORE, 'readwrite');
    tx.objectStore(INDEXED_DB.DOCUMENTS_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function deleteDoc(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(INDEXED_DB.DOCUMENTS_STORE, 'readwrite');
    tx.objectStore(INDEXED_DB.DOCUMENTS_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function formatSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[index]}`;
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date(value));
}

export function DocumentsView({ portalName = 'Administration' }) {
  const [activeCategory, setActiveCategory] = useState('sales');
  const [activeDocType, setActiveDocType] = useState('Sales Quotation');
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [dbReady, setDbReady] = useState(false);

  const dbRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  const refreshDocuments = useCallback(async () => {
    if (!dbRef.current) return;
    try {
      const list = await getAllDocs(dbRef.current);
      setDocuments(list);
    } catch {
      showToast('Unable to read documents from IndexedDB.');
    }
  }, [showToast]);

  useEffect(() => {
    let mounted = true;
    openDocsDb()
      .then((db) => {
        if (!mounted) {
          db.close();
          return;
        }
        dbRef.current = db;
        setDbReady(true);
        return getAllDocs(db).then((list) => {
          if (mounted) setDocuments(list);
        });
      })
      .catch(() => {
        if (mounted) showToast('IndexedDB document storage is unavailable.');
      });

    return () => {
      mounted = false;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (dbRef.current) {
        dbRef.current.close();
        dbRef.current = null;
      }
    };
  }, [showToast]);

  const countsByType = useMemo(() => {
    const map = {};
    documents.forEach((d) => {
      map[d.docType] = (map[d.docType] || 0) + 1;
    });
    return map;
  }, [documents]);

  const totalStorageBytes = useMemo(
    () => documents.reduce((sum, d) => sum + Number(d.size || 0), 0),
    [documents]
  );

  const visibleDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((d) => d.docType === activeDocType)
      .filter((d) => !q || String(d.name || '').toLowerCase().includes(q))
      .sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
  }, [documents, activeDocType, search]);

  async function handleUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length || !dbRef.current) return;

    let uploaded = 0;
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        showToast(`${file.name} exceeds the 25 MB limit.`);
        continue;
      }
      const record = {
        id: window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        docType: activeDocType,
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        uploadedAt: new Date().toISOString(),
        file,
      };
      try {
        await putDoc(dbRef.current, record);
        uploaded += 1;
      } catch {
        showToast(`Failed to save ${file.name}.`);
      }
    }

    event.target.value = '';
    if (uploaded > 0) {
      await refreshDocuments();
      showToast(`Uploaded ${uploaded} file(s) to ${activeDocType}.`);
    }
  }

  function handleDownload(doc) {
    if (!doc.file) return;
    const blob = doc.file instanceof Blob ? doc.file : new Blob([doc.file]);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.name || 'document';
    link.click();
    URL.revokeObjectURL(url);
  }

  function handlePreview(doc) {
    if (!doc.file) return;
    const blob = doc.file instanceof Blob ? doc.file : new Blob([doc.file]);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleDelete(doc) {
    if (!dbRef.current) return;
    if (!window.confirm(`Delete "${doc.name}"?`)) return;
    try {
      await deleteDoc(dbRef.current, doc.id);
      await refreshDocuments();
      showToast('Document deleted.');
    } catch {
      showToast('Unable to delete document.');
    }
  }

  const category = DOCUMENT_CATEGORIES[activeCategory];

  return (
    <div className="dashboard-view documents-view">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGCHEM TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>{portalName} — Document Management (IndexedDB)</p>
          </section>

          <div className="doc-summary-grid">
            <div className="doc-summary-card">
              <small>DOCUMENT TYPES</small>
              <h2>{ALL_DOC_TYPES.length}</h2>
            </div>
            <div className="doc-summary-card">
              <small>STORED FILES</small>
              <h2>{documents.length}</h2>
            </div>
            <div className="doc-summary-card">
              <small>STORAGE USED</small>
              <h2>{formatSize(totalStorageBytes)}</h2>
            </div>
          </div>

          <section className="doc-card">
            <div className="doc-tabs">
              {Object.entries(DOCUMENT_CATEGORIES).map(([key, cat]) => (
                <button
                  key={key}
                  type="button"
                  className={`doc-tab${activeCategory === key ? ' active' : ''}`}
                  onClick={() => {
                    setActiveCategory(key);
                    setActiveDocType(cat.items[0][0]);
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="doc-types-grid">
              {category.items.map(([typeName, desc]) => (
                <article
                  key={typeName}
                  className={`doc-type-card${activeDocType === typeName ? ' selected' : ''}`}
                >
                  <div>
                    <h4>{typeName}</h4>
                    <p>{desc}</p>
                  </div>
                  <div className="doc-type-foot">
                    <span className="doc-count-pill">
                      {countsByType[typeName] || 0} file(s)
                    </span>
                    <button
                      type="button"
                      className="doc-btn doc-btn-soft"
                      onClick={() => setActiveDocType(typeName)}
                    >
                      Open
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="doc-card">
            <h3 style={{ margin: '0 0 12px', color: 'var(--color-primary-dark)' }}>
              <i className="fa-solid fa-folder-open" /> {activeDocType}
            </h3>

            <div className="doc-upload-bar">
              <div>
                <strong>Upload files to {activeDocType}</strong>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                  Stored locally in IndexedDB ({INDEXED_DB.DOCUMENTS_DB}) · Max
                  25 MB per file.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="search"
                  placeholder="Filter files..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg-card)',
                    color: 'var(--color-text-primary)',
                  }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  hidden
                  onChange={handleUpload}
                />
                <button
                  type="button"
                  className="doc-btn"
                  disabled={!dbReady}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="fa-solid fa-upload" /> Upload Files
                </button>
              </div>
            </div>

            <div className="doc-file-list">
              {visibleDocs.length === 0 ? (
                <div className="doc-empty">
                  No files uploaded under <strong>{activeDocType}</strong> yet.
                </div>
              ) : (
                visibleDocs.map((doc) => (
                  <div className="doc-file-row" key={doc.id}>
                    <div className="doc-file-info">
                      <strong>
                        <i className="fa-regular fa-file-lines" /> {doc.name}
                      </strong>
                      <span>
                        {formatSize(doc.size)} · Uploaded{' '}
                        {formatDate(doc.uploadedAt)}
                      </span>
                    </div>
                    <div className="doc-file-actions">
                      <button
                        type="button"
                        className="doc-btn doc-btn-soft"
                        onClick={() => handlePreview(doc)}
                      >
                        <i className="fa-solid fa-eye" /> Preview
                      </button>
                      <button
                        type="button"
                        className="doc-btn doc-btn-soft"
                        onClick={() => handleDownload(doc)}
                      >
                        <i className="fa-solid fa-download" /> Download
                      </button>
                      <button
                        type="button"
                        className="doc-btn doc-btn-danger"
                        onClick={() => handleDelete(doc)}
                      >
                        <i className="fa-solid fa-trash" /> Delete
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

      {toast && (
        <div className="doc-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
