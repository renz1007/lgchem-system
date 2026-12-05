import { Link, useLocation } from 'react-router-dom';

export function PagePlaceholder({
  portal,
  title,
  legacyFile,
  description = 'This route is scaffolded and ready for React page porting from the archived vanilla source.',
  standalone = false,
  quickLinks = [],
}) {
  const { pathname } = useLocation();

  const card = (
    <section className="page-placeholder" aria-label={title}>
      <div className="page-placeholder__header">
        <span className="page-placeholder__badge">
          <i className="fa-solid fa-cubes" /> Ready to Port
        </span>
        <span className="page-placeholder__portal">{portal}</span>
      </div>

      <h1 className="page-placeholder__title">{title}</h1>
      <p className="page-placeholder__subtitle">{description}</p>

      <div className="page-placeholder__meta">
        <div className="page-placeholder__meta-item">
          <span className="page-placeholder__meta-label">Active Route</span>
          <span className="page-placeholder__meta-value">{pathname}</span>
        </div>
        <div className="page-placeholder__meta-item">
          <span className="page-placeholder__meta-label">Legacy Source</span>
          <span className="page-placeholder__meta-value">{legacyFile}</span>
        </div>
      </div>

      {quickLinks.length > 0 && (
        <div className="page-placeholder__links">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`page-placeholder__btn${link.primary ? ' page-placeholder__btn--primary' : ''}`}
            >
              {link.icon && <i className={link.icon} />} {link.label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );

  if (standalone) {
    return <div className="placeholder-shell">{card}</div>;
  }

  return card;
}
