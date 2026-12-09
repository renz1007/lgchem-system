import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Camera,
  Eye,
  Flame,
  FlameKindling,
  HardHat,
  Menu,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  Target,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { getCurrentUser, getDefaultDestination } from '@/utils/auth-session';
import '@/styles/pages/homepage.css';

const SERVICES = [
  {
    Icon: Flame,
    title: 'Fire Extinguisher',
    description:
      'Fire extinguisher products and solutions to support preparedness and first response.',
  },
  {
    Icon: FlameKindling,
    title: 'Fire Suppression',
    description:
      'Fire suppression solutions designed to help protect critical spaces and equipment.',
  },
  {
    Icon: BellRing,
    title: 'Fire Alarm System',
    description:
      'Fire alarm system solutions that help provide timely alerts and improve emergency awareness.',
  },
  {
    Icon: Camera,
    title: 'CCTV & Emergency System',
    description:
      'Monitoring and emergency system solutions that support facility safety and security.',
  },
  {
    Icon: RefreshCw,
    title: 'Refilling & Recharging Services',
    description:
      'Refilling and recharging services to help keep fire extinguishers ready for use.',
  },
  {
    Icon: HardHat,
    title: 'Safety Equipment & PPE',
    description:
      'Safety equipment and personal protective equipment for workplace protection.',
  },
];

function readHomeTheme() {
  try {
    return localStorage.getItem(STORAGE_KEYS.HOME_THEME) === 'true';
  } catch {
    return false;
  }
}

export function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(readHomeTheme);
  const year = new Date().getFullYear();

  const portalDestination = (() => {
    const activeUser = getCurrentUser();
    if (activeUser?.role) {
      const dest = getDefaultDestination(activeUser.role);
      if (dest) return dest;
    }
    try {
      const customerSession = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
      );
      if (customerSession) return '/customer';
    } catch {
      // Ignore storage errors
    }
    return null;
  })();

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEYS.HOME_THEME, next ? 'true' : 'false');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className={`homepage-page${isDark ? ' dark' : ''}`}>
      <div className="hp-topbar">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Shield size={14} aria-hidden="true" />
          Fire Protection Products &amp; Services
        </span>
        <span>Committed to safety, quality, and continuous improvement</span>
      </div>

      <header className="hp-header">
        <nav className="hp-nav" aria-label="Main navigation">
          <a className="hp-brand" href="#home">
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Trading & Manufacturing Logo"
            />
            <span>
              <strong>
                LGChem TRADING &amp;
                <br />
                MANUFACTURING
              </strong>
              <small>YOUR PARTNER IN FIRE SAFETY SOLUTIONS</small>
            </span>
          </a>

          <button
            className="hp-menu-btn"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Menu size={22} aria-hidden="true" />
          </button>

          <div
            className={`hp-navlinks${menuOpen ? ' open' : ''}`}
            id="navlinks"
          >
            <a href="#home" onClick={closeMenu}>
              Home
            </a>
            <a href="#about" onClick={closeMenu}>
              About Us
            </a>
            <a href="#services" onClick={closeMenu}>
              Services
            </a>
            <a href="#mission-vision" onClick={closeMenu}>
              Mission &amp; Vision
            </a>
            <Link to={portalDestination || '/login'} onClick={closeMenu}>
              {portalDestination ? 'My Portal' : 'Portal Login'}
            </Link>
            <Link to="/store" className="product-link" onClick={closeMenu}>
              Products
            </Link>
            <button
              type="button"
              className="hp-theme-btn"
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {isDark ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>
      </header>

      <main>
        <section className="hp-hero" id="home">
          <div className="hp-hero-inner">
            <div className="hp-eyebrow">
              Fire safety • Protection • Reliability
            </div>
            <h1>
              Protecting What <em>Matters Most.</em>
            </h1>
            <p>
              Your trusted partner in fire safety solutions. We provide fire
              protection products, systems, equipment, and services designed to
              help safeguard people, properties, and businesses.
            </p>
            <div className="hp-actions">
              <a className="hp-btn hp-btn-primary" href="#services">
                Explore Our Services&nbsp; →
              </a>
              <Link className="hp-btn hp-btn-outline" to="/store">
                View Products
              </Link>
            </div>
            <div className="hp-hero-note">
              <span>Fire Protection Solutions</span>
              <span>Quality-Focused Service</span>
              <span>Customer Commitment</span>
            </div>
          </div>
        </section>

        <section className="hp-section hp-services" id="services">
          <div className="hp-container">
            <div className="hp-section-head">
              <div className="hp-kicker">What We Do</div>
              <h2>Complete Fire Safety Solutions</h2>
              <p>
                Explore our range of fire protection products and services for
                safer workplaces, facilities, and communities.
              </p>
            </div>
            <div className="hp-service-grid">
              {SERVICES.map(({ Icon, title, description }) => (
                <article className="hp-service-card" key={title}>
                  <div className="hp-service-icon">
                    <Icon size={24} aria-hidden="true" />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="hp-section" id="about">
          <div className="hp-container hp-about-grid">
            <div className="hp-about-visual">
              <img
                src="/images/brand/company-logo.jpg"
                alt="LGChem Trading and Manufacturing"
              />
            </div>
            <div className="hp-about-copy">
              <div className="hp-kicker">About LGChem</div>
              <h2>Your Partner in Fire Safety Solutions</h2>
              <p>
                LGChem Trading and Manufacturing is focused on providing fire
                protection products and services that support safer
                environments. We aim to strengthen product quality, respond to
                customer requirements, and continuously improve the way we serve
                the fire protection industry.
              </p>
              <ul className="hp-checks">
                <li>Fire protection products and services</li>
                <li>Customer-focused solutions</li>
                <li>Commitment to quality and improvement</li>
              </ul>
              <Link className="hp-btn hp-btn-primary" to="/store">
                Explore Products&nbsp; →
              </Link>
            </div>
          </div>
        </section>

        <section className="hp-section hp-values" id="mission-vision">
          <div className="hp-container">
            <div className="hp-section-head">
              <div className="hp-kicker hp-kicker--gold">Our Direction</div>
              <h2>Mission &amp; Vision</h2>
              <p>
                Guided by quality, customer satisfaction, and continuous
                improvement.
              </p>
            </div>
            <div className="hp-value-grid">
              <article className="hp-value-card">
                <div className="hp-symbol">
                  <Eye size={24} aria-hidden="true" />
                </div>
                <h3>Our Vision</h3>
                <p>
                  Upgrading product quality and specializing in fire protection
                  products and services.
                </p>
              </article>
              <article className="hp-value-card">
                <div className="hp-symbol">
                  <Target size={24} aria-hidden="true" />
                </div>
                <h3>Our Mission</h3>
                <p>
                  Surpassing customer requirements through effective resource
                  utilization, maintaining an effective quality system, and
                  driving continuous improvement in the fire protection
                  industry.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="hp-cta" id="product-cta">
          <div className="hp-cta-panel">
            <div className="hp-kicker hp-kicker--gold">Our Products</div>
            <h2>Explore Our Fire Safety Products.</h2>
            <p>
              Explore our fire protection products, equipment, and solutions
              designed to support safer environments.
            </p>
            <Link className="hp-btn" to="/store">
              View Products&nbsp; →
            </Link>
          </div>
        </section>
      </main>

      <footer className="hp-footer">
        <div className="hp-footer-grid">
          <div>
            <h3>
              LGChem TRADING &amp;
              <br />
              MANUFACTURING
            </h3>
            <p>
              Your Partner in Fire Safety Solutions. Committed to product
              quality, customer requirements, and continuous improvement.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <div className="hp-footer-links">
              <a href="#home">Home</a>
              <a href="#about">About Us</a>
              <a href="#services">Our Services</a>
              <a href="#mission-vision">Mission &amp; Vision</a>
              <Link to="/store">Products</Link>
              <Link to={portalDestination || '/login'}>
                {portalDestination ? 'My Portal' : 'Portal Login'}
              </Link>
            </div>
          </div>
          <div>
            <h4>Our Services</h4>
            <div className="hp-footer-links">
              <a href="#services">Fire Extinguisher</a>
              <a href="#services">Fire Suppression</a>
              <a href="#services">Fire Alarm System</a>
              <a href="#services">Safety Equipment &amp; PPE</a>
            </div>
          </div>
        </div>
        <div className="hp-copyright">
          © <span>{year}</span> LGChem Trading &amp; Manufacturing. All rights
          reserved.
        </div>
      </footer>
    </div>
  );
}
