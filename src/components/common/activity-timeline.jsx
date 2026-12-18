import { useCallback, useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { listActivityLogs } from '@/services/activity-log-service';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/activity-history.css';

const ACTION_TONES = {
  CREATED: 'info',
  STATUS_CHANGED: 'warning',
  PAYMENT_SUBMITTED: 'info',
  RECONCILED: 'success',
  PAID: 'success',
  APPROVED: 'success',
  EMAILED: 'info',
  CANCELLED: 'danger',
  VOIDED: 'danger',
};

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ActivityTimeline({
  refs = [],
  entityRef = null,
  orderRef = null,
  title = 'Activity Timeline',
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const refsKey = (refs || []).filter(Boolean).join('|');

  const load = useCallback(() => {
    let active = true;
    const validRefs = refsKey ? refsKey.split('|') : [];
    if (!validRefs.length && !entityRef && !orderRef) {
      setLogs([]);
      setLoading(false);
      return () => {};
    }
    setLoading(true);
    listActivityLogs({
      refs: validRefs.length ? validRefs : null,
      entityRef: validRefs.length ? null : entityRef,
      orderRef: validRefs.length ? null : orderRef,
    })
      .then((data) => {
        if (active) setLogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setLogs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refsKey, entityRef, orderRef]);

  useEffect(() => {
    const cancel = load();
    function onStorage(event) {
      if (event.key === STORAGE_KEYS.ACTIVITY_LOGS) load();
    }
    window.addEventListener('storage', onStorage);
    return () => {
      cancel();
      window.removeEventListener('storage', onStorage);
    };
  }, [load]);

  return (
    <div className="act-timeline" aria-label={title}>
      <div className="act-timeline__head">
        <span>
          <Clock size={13} aria-hidden="true" /> {title}
        </span>
        <small>{logs.length} event{logs.length === 1 ? '' : 's'}</small>
      </div>
      {loading ? (
        <div className="act-timeline__empty">Loading activity...</div>
      ) : logs.length === 0 ? (
        <div className="act-timeline__empty">
          No recorded activity for this reference yet.
        </div>
      ) : (
        <ul className="act-timeline__list">
          {logs.map((log) => (
            <li key={log.id} className="act-timeline__item">
              <div className="act-timeline__top">
                <span
                  className="act-badge"
                  data-tone={ACTION_TONES[log.action] || 'neutral'}
                >
                  {log.action.replace(/_/g, ' ')}
                </span>
                <span className="act-dept-tag">
                  {String(log.department || '').replace(/_/g, ' ')}
                </span>
                <time>{formatTime(log.createdAt)}</time>
              </div>
              <p className="act-timeline__summary">{log.summary}</p>
              <div className="act-timeline__meta">
                <span>
                  {log.actorName} ({log.actorRole})
                </span>
                {log.oldValue && log.newValue && (
                  <span>
                    {String(log.oldValue)} → {String(log.newValue)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
