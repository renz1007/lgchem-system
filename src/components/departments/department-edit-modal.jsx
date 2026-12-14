import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Shared centered Edit Modal for department division records.
 * Keeps header and footer sticky while allowing the 2-column form body to scroll.
 */
export function DepartmentEditModal({
  isOpen,
  title,
  referenceNo,
  subtitle,
  onClose,
  onSubmit,
  saving = false,
  saveLabel = 'Save Changes',
  savingLabel = 'Saving...',
  wide = false,
  className = '',
  summary = null,
  children,
}) {
  const headingId = useId();
  const formId = useId();
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const rafId = window.requestAnimationFrame(() => {
      const container = bodyRef.current;
      if (!container) return;
      const firstEditable = container.querySelector(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
      );
      if (firstEditable && typeof firstEditable.focus === 'function') {
        firstEditable.focus();
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose, saving]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="dept-edit-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className={`dept-edit-modal${wide ? ' dept-edit-modal-wide' : ''}${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
      >
        <div className="dept-edit-modal-header">
          <div className="dept-edit-modal-title-group">
            <h4 id={headingId}>{title}</h4>
            {referenceNo && (
              <span className="dept-edit-modal-ref">{referenceNo}</span>
            )}
          </div>
          <button
            type="button"
            className="dept-edit-modal-close"
            onClick={() => {
              if (!saving) onClose();
            }}
            aria-label="Close edit modal"
            disabled={saving}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {subtitle && <p className="dept-edit-modal-subtitle">{subtitle}</p>}

        <form
          id={formId}
          className="dept-edit-modal-form"
          onSubmit={onSubmit}
        >
          <div ref={bodyRef} className="dept-edit-modal-body">
            {children}
          </div>

          {summary && <div className="dept-edit-modal-summary">{summary}</div>}

          <div className="dept-edit-modal-footer">
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              {saving ? savingLabel : saveLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
