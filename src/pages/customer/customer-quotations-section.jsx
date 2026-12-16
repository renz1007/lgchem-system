import { useCallback, useEffect, useState } from 'react';
import { FileText, Mail, Phone } from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { listDepartmentRecords } from '@/services/department-records-service';
import { exportOfficialQuotationPdf } from '@/utils/sales-quotation-pdf';
import { formatPhp } from '@/pages/customer/customer-exports';

function getQuoteTone(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'approved' || s === 'closed won') return 'success';
  if (s === 'emailed') return 'info';
  if (s === 'cancelled' || s === 'declined' || s === 'closed lost') {
    return 'danger';
  }
  if (s === 'quoted') return 'warning';
  return 'warning';
}

function matchesCustomerQuote(record, customer) {
  if (!record || !customer) return false;
  if (record.metadata?.channel === 'Online Storefront') return false;

  const custEmail = String(customer.email || '').trim().toLowerCase();
  const custKey = String(customer.username || '').trim().toLowerCase();
  const custName = String(customer.name || '').trim().toLowerCase();

  const recEmail = String(record.metadata?.customerEmail || '')
    .trim()
    .toLowerCase();
  const recKey = String(record.metadata?.customerKey || '')
    .trim()
    .toLowerCase();
  const recAccount = String(record.metadata?.accountName || '')
    .trim()
    .toLowerCase();

  if (custEmail && recEmail && custEmail === recEmail) return true;
  if (custKey && recKey && custKey === recKey) return true;
  if (custName && recAccount && custName === recAccount) return true;
  return false;
}

export function CustomerQuotationsSection({ customer, onNotify }) {
  const [quotes, setQuotes] = useState([]);
  const [downloadingId, setDownloadingId] = useState('');

  const loadQuotes = useCallback(() => {
    let active = true;
    listDepartmentRecords('sales')
      .then((records) => {
        if (!active || !Array.isArray(records)) return;
        const matched = records
          .filter((r) => matchesCustomerQuote(r, customer))
          .sort((a, b) =>
            String(b.recordDate || '').localeCompare(String(a.recordDate || ''))
          );
        setQuotes(matched);
      })
      .catch(() => {
        if (active) setQuotes([]);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  useEffect(() => {
    const cancel = loadQuotes();

    function handleStorageSync(event) {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        loadQuotes();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', loadQuotes);
    return () => {
      cancel();
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', loadQuotes);
    };
  }, [loadQuotes]);

  async function handleDownloadQuotePdf(quote) {
    setDownloadingId(quote.id);
    try {
      await exportOfficialQuotationPdf(quote, 'LGChem Sales Department');
      onNotify(`Saved official quotation PDF for ${quote.referenceNo}.`);
    } catch {
      onNotify('Could not generate quotation PDF. Please try again.');
    } finally {
      setDownloadingId('');
    }
  }

  return (
    <>
      {quotes.length > 0 && (
        <section className="cp-card" aria-label="My Formal Quotations">
          <div className="cp-card__header">
            <h2 className="cp-card__title">
              <FileText size={18} aria-hidden="true" /> My Quotations
              <span className="cp-group-count">{quotes.length}</span>
            </h2>
            <span className="cp-service-hint">
              Issued by LGChem Sales · Read-only
            </span>
          </div>
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>Quote Ref #</th>
                  <th>Quotation / Scope</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Official PDF</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id}>
                    <td>
                      <strong>{quote.referenceNo}</strong>
                    </td>
                    <td>
                      <div>{quote.title}</div>
                      {quote.division && (
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--color-text-muted)',
                            marginTop: 2,
                          }}
                        >
                          {quote.division}
                        </div>
                      )}
                    </td>
                    <td>{quote.recordDate || '—'}</td>
                    <td>
                      <strong>{formatPhp(quote.amount)}</strong>
                    </td>
                    <td>
                      <span
                        className="cp-status-pill"
                        data-tone={getQuoteTone(quote.status)}
                      >
                        {quote.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="cp-btn"
                        disabled={downloadingId === quote.id}
                        onClick={() => handleDownloadQuotePdf(quote)}
                      >
                        <FileText size={13} aria-hidden="true" />{' '}
                        {downloadingId === quote.id
                          ? 'Saving...'
                          : 'Save Quote PDF'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section
        className="cp-card cp-sales-cta"
        aria-label="Contact Sales for Custom Quotations"
      >
        <div className="cp-sales-cta__text">
          <strong>Need a bulk, corporate, or custom quotation?</strong>
          <span>
            For engineered FDAS/suppression projects, BFP compliance packages, or
            volume pricing, coordinate directly with our Sales team.
          </span>
        </div>
        <div className="cp-sales-cta__actions">
          <a href="tel:+63288094889" className="cp-btn">
            <Phone size={13} aria-hidden="true" /> (02) 8809-4889
          </a>
          <a
            href="mailto:sales@lgchem.com.ph?subject=Corporate%20%2F%20Bulk%20Quotation%20Inquiry"
            className="cp-btn cp-btn--primary"
          >
            <Mail size={13} aria-hidden="true" /> Contact Sales
          </a>
        </div>
      </section>
    </>
  );
}
