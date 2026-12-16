import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BellRing,
  Building2,
  Camera,
  Eye,
  Flame,
  FlameKindling,
  HardHat,
  LayoutDashboard,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  RefreshCw,
  Shield,
  Sun,
  Target,
  Truck,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { getCurrentUser, normalizeRole } from '@/utils/auth-session';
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
  const [activeSection, setActiveSection] = useState('home');
  const [isDark, setIsDark] = useState(readHomeTheme);
  const year = new Date().getFullYear();

  const portalDestination = (() => {
    const activeUser = getCurrentUser();
    if (activeUser?.role && normalizeRole(activeUser.role) === 'customer') {
      return '/customer';
    }
    try {
      const customerSession = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
      );
      if (customerSession && typeof customerSession === 'object') {
        return '/customer';
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  })();

  useEffect(() => {
    const ids = ['home', 'about', 'services', 'mission-vision', 'contact'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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
          A Total Fire Protection &amp; Services Company • Est. 2000
        </span>
        <span>“Quality You Can Count On, Safety You Can Trust”</span>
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
                LGCHEM TRADING &amp;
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
            <a
              href="#home"
              className={activeSection === 'home' ? 'active' : undefined}
              onClick={closeMenu}
            >
              Home
            </a>
            <a
              href="#about"
              className={activeSection === 'about' ? 'active' : undefined}
              onClick={closeMenu}
            >
              About Us
            </a>
            <a
              href="#services"
              className={activeSection === 'services' ? 'active' : undefined}
              onClick={closeMenu}
            >
              Services
            </a>
            <a
              href="#mission-vision"
              className={
                activeSection === 'mission-vision' ? 'active' : undefined
              }
              onClick={closeMenu}
            >
              Mission &amp; Vision
            </a>
            <a
              href="#contact"
              className={activeSection === 'contact' ? 'active' : undefined}
              onClick={closeMenu}
            >
              Contact
            </a>
            <Link
              to={portalDestination || '/login'}
              state={portalDestination ? undefined : { portal: 'customer' }}
              className="portal-link"
              onClick={closeMenu}
            >
              {portalDestination ? (
                <>
                  <LayoutDashboard size={15} aria-hidden="true" /> My Portal
                </>
              ) : (
                <>
                  <LogIn size={15} aria-hidden="true" /> Portal Login
                </>
              )}
            </Link>
            <Link
              to="/store"
              className="product-link"
              onClick={closeMenu}
            >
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
              <Link
                className="hp-btn hp-btn-outline"
                to="/store"
              >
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

        <section className="hp-trust-bar" aria-label="LGChem highlights">
          <div className="hp-container hp-trust-grid">
            <div className="hp-trust-item">
              <Award size={20} aria-hidden="true" />
              <div>
                <strong>DTI / BPS &amp; BFP Certified</strong>
                <span>PS-marked &amp; BFP-compliant equipment</span>
              </div>
            </div>
            <div className="hp-trust-item">
              <Truck size={20} aria-hidden="true" />
              <div>
                <strong>FirePro Supply &amp; Refill</strong>
                <span>Pickup, recharge &amp; delivery since 2000</span>
              </div>
            </div>
            <div className="hp-trust-item">
              <Building2 size={20} aria-hidden="true" />
              <div>
                <strong>Commercial &amp; Industrial</strong>
                <span>Warehouses, plants &amp; corporate offices</span>
              </div>
            </div>
            <div className="hp-trust-item">
              <Phone size={20} aria-hidden="true" />
              <div>
                <strong>Direct Office Lines</strong>
                <span>(02) 8809-4889 • 0917 133 3207</span>
              </div>
            </div>
          </div>
        </section>

        <section className="hp-section hp-about" id="about">
          <div className="hp-container hp-about-grid">
            <div className="hp-about-visual">
              <img
                src="/images/brand/company-logo.jpg"
                alt="LGChem Trading and Manufacturing"
              />
            </div>
            <div className="hp-about-copy">
              <div className="hp-kicker">About LGChem • Est. 2000</div>
              <h2>Your Partner in Fire Safety Solutions</h2>
              <p>
                Established in 2000, LGChem Trading &amp; Manufacturing (home of
                the <strong>FirePro</strong> brand) is a total fire protection
                and services provider. Backed by DTI/BPS Philippine Standard
                (PS) Quality Marks and BFP compliance, we supply, install, and
                maintain fire safety systems for commercial and industrial
                facilities nationwide.
              </p>
              <ul className="hp-checks">
                <li>
                  DTI/BPS PS-certified Dry Chemical, AFFF, CO₂ &amp; Clean Agent
                  extinguishers
                </li>
                <li>
                  Engineered FDAS &amp; suppression systems with trusted global
                  partner brands
                </li>
                <li>
                  Serving industrial plants, logistics warehouses &amp;
                  corporate facilities nationwide
                </li>
              </ul>
              <Link
                className="hp-btn hp-btn-primary"
                to="/store"
              >
                Explore Products&nbsp; →
              </Link>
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
                <Link
                  to="/store"
                  className="hp-service-card"
                  key={title}
                >
                  <div className="hp-service-icon">
                    <Icon size={24} aria-hidden="true" />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <span className="hp-service-link">
                    Browse in Store <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              ))}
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

        <section className="hp-section hp-contact" id="contact">
          <div className="hp-container hp-contact-grid">
            <div className="hp-contact-copy">
              <div className="hp-kicker">Get In Touch</div>
              <h2>Visit or Contact LGChem</h2>
              <p>
                Need bulk fire extinguishers, suppression system quotes, or
                scheduled cylinder refilling? Reach our Alabang office directly
                or browse our catalog online.
              </p>
              <div className="hp-actions">
                <Link
                className="hp-btn hp-btn-primary"
                to="/store"
              >
                  Browse Storefront <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link
                  className="hp-btn hp-btn-soft"
                  to={portalDestination || '/login'}
                  state={portalDestination ? undefined : { portal: 'customer' }}
                >
                  {portalDestination ? 'Open My Portal' : 'Portal Login'}
                </Link>
              </div>
            </div>

            <div className="hp-contact-cards">
              <div className="hp-contact-item">
                <div className="hp-service-icon">
                  <MapPin size={20} aria-hidden="true" />
                </div>
                <div>
                  <strong>Main Office — Alabang, Muntinlupa</strong>
                  <p>
                    Alabang Corporate Center, West Service Road, Cupang,
                    Muntinlupa City • Tel: (02) 8809-4889
                  </p>
                </div>
              </div>
              <div className="hp-contact-item">
                <div className="hp-service-icon">
                  <Building2 size={20} aria-hidden="true" />
                </div>
                <div>
                  <strong>Plant &amp; Refilling Facility — Cavite</strong>
                  <p>Bacoor, Cavite • Tel: (02) 8659-2030</p>
                </div>
              </div>
              <div className="hp-contact-item">
                <div className="hp-service-icon">
                  <Mail size={20} aria-hidden="true" />
                </div>
                <div>
                  <strong>Sales &amp; Inquiries</strong>
                  <p>sales@lgchem.com.ph • 0917 133 3207</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="hp-footer">
        <div className="hp-footer-grid">
          <div>
            <h3>
              LGCHEM TRADING &amp;
              <br />
              MANUFACTURING
            </h3>
            <p>
              “Quality You Can Count On, Safety You Can Trust.” Serving
              industrial, commercial, and institutional fire safety needs since
              2000. Visit us at www.lgchem.com.ph.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <div className="hp-footer-links">
              <a href="#home">Home</a>
              <a href="#about">About Us</a>
              <a href="#services">Our Services</a>
              <a href="#mission-vision">Mission &amp; Vision</a>
              <a href="#contact">Contact</a>
              <Link to="/store">
                Products
              </Link>
              <Link
                to={portalDestination || '/login'}
                state={portalDestination ? undefined : { portal: 'customer' }}
              >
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
