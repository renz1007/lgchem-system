import { useEffect, useState } from 'react';
import { Phone, RefreshCw, WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    function handleOffline() {
      setIsOffline(true);
    }
    function handleOnline() {
      setIsOffline(false);
    }

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="lgchem-offline-banner" role="alert" aria-live="assertive">
      <div className="lgchem-offline-banner__inner">
        <span className="lgchem-offline-banner__msg">
          <WifiOff size={14} aria-hidden="true" />
          <strong>You are offline.</strong> Need assistance? Call{' '}
          <a href="tel:+63288094889">(02) 8809-4889</a> or{' '}
          <a href="tel:+639171333207">0917 133 3207</a>.
        </span>
        <div className="lgchem-offline-banner__actions">
          <a href="tel:+63288094889" className="lgchem-offline-banner__btn">
            <Phone size={12} aria-hidden="true" /> Call
          </a>
          <button
            type="button"
            className="lgchem-offline-banner__btn"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={12} aria-hidden="true" /> Retry
          </button>
        </div>
      </div>
    </div>
  );
}
