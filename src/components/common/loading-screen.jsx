export function LoadingScreen({
  label = 'Loading LGChem workspace...',
  variant = 'fullscreen',
}) {
  const isInline = variant === 'inline';

  return (
    <div
      className={`lgchem-loader${isInline ? ' lgchem-loader--inline' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="lgchem-loader__card">
        <div className="lgchem-loader__ring-wrap" aria-hidden="true">
          <div className="lgchem-loader__ring" />
          <img
            src="/images/brand/company-logo.jpg"
            alt=""
            className="lgchem-loader__logo"
          />
        </div>
        <strong className="lgchem-loader__brand">
          LGChem Trading &amp; Manufacturing
        </strong>
        <span className="lgchem-loader__label">{label}</span>
      </div>
    </div>
  );
}
