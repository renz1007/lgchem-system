import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/dashboard.css';

const CATEGORY_LABELS = {
  general: 'General',
  sales: 'Sales Department',
  accounting: 'Accounting Department',
  credit: 'Credit & Collection Department',
  aftersales: 'After Sales Department',
};

const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'txt',
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getManilaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getManilaDateParts() {
  const now = new Date();
  const options = { timeZone: 'Asia/Manila' };
  return {
    year: now.toLocaleDateString('en-PH', { ...options, year: 'numeric' }),
    month: now.toLocaleDateString('en-PH', {
      ...options,
      month: 'long',
      day: 'numeric',
    }),
    day: now.toLocaleDateString('en-PH', { ...options, weekday: 'long' }),
  };
}

function formatAnnouncementDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function weatherDescription(code) {
  const map = {
    0: ['Clear sky', 'fa-sun'],
    1: ['Mainly clear', 'fa-sun'],
    2: ['Partly cloudy', 'fa-cloud-sun'],
    3: ['Overcast', 'fa-cloud'],
    45: ['Fog', 'fa-smog'],
    48: ['Fog', 'fa-smog'],
    51: ['Light drizzle', 'fa-cloud-rain'],
    53: ['Drizzle', 'fa-cloud-rain'],
    55: ['Heavy drizzle', 'fa-cloud-showers-heavy'],
    61: ['Light rain', 'fa-cloud-rain'],
    63: ['Rain', 'fa-cloud-rain'],
    65: ['Heavy rain', 'fa-cloud-showers-heavy'],
    80: ['Rain showers', 'fa-cloud-showers-heavy'],
    81: ['Rain showers', 'fa-cloud-showers-heavy'],
    82: ['Heavy showers', 'fa-cloud-showers-heavy'],
    95: ['Thunderstorm', 'fa-cloud-bolt'],
    96: ['Thunderstorm', 'fa-cloud-bolt'],
    99: ['Severe thunderstorm', 'fa-cloud-bolt'],
  };
  return map[code] || ['Weather conditions', 'fa-cloud'];
}

function loadAnnouncements() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS) || '[]'
    );
    return Array.isArray(saved)
      ? saved.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string'
        )
      : [];
  } catch {
    return [];
  }
}

function createId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `announcement-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function DashboardView({
  portalSubtitle = 'Management System Dashboard',
  canManageAnnouncements = true,
  showAnnouncements = true,
  children = null,
}) {
  const [announcements, setAnnouncements] = useState(loadAnnouncements);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('general');
  const [formPriority, setFormPriority] = useState('normal');
  const [formDate, setFormDate] = useState(getManilaDate);
  const [formDescription, setFormDescription] = useState('');
  const [formAttachment, setFormAttachment] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);

  // Live widgets state
  const [dateParts, setDateParts] = useState(getManilaDateParts);
  const [weather, setWeather] = useState({
    loading: true,
    error: false,
    current: null,
    daily: null,
    updatedAt: 'Weather data updates automatically.',
  });
  const [fireNews, setFireNews] = useState({
    loading: true,
    error: false,
    items: [],
  });

  const fetchWeather = useCallback(async () => {
    setWeather((prev) => ({ ...prev, loading: true, error: false }));
    const url =
      'https://api.open-meteo.com/v1/forecast?' +
      'latitude=14.4297&longitude=120.9367' +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&forecast_days=5&timezone=Asia%2FManila';

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather unavailable');
      const data = await response.json();
      if (!data.current || !data.daily) throw new Error('Incomplete weather');

      setWeather({
        loading: false,
        error: false,
        current: data.current,
        daily: data.daily,
        updatedAt: `Updated ${new Date().toLocaleTimeString('en-PH', {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
      });
    } catch {
      setWeather((prev) => ({
        ...prev,
        loading: false,
        error: true,
        updatedAt: 'Unable to load live weather right now.',
      }));
    }
  }, []);

  const fetchFireNews = useCallback(async () => {
    setFireNews({ loading: true, error: false, items: [] });
    const query = encodeURIComponent(
      'fire incident OR fire accident OR wildfire OR fire safety OR fire prevention'
    );
    const rss = `https://news.google.com/rss/search?q=${query}&hl=en-PH&gl=PH&ceid=PH:en`;
    const url = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rss)}`;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('News unavailable');
      const data = await response.json();
      if (data.status !== 'ok' || !Array.isArray(data.items) || !data.items.length) {
        throw new Error('No articles');
      }

      const validItems = data.items
        .slice(0, 5)
        .filter((item) => {
          try {
            const parsed = new URL(item.link);
            return parsed.protocol === 'https:' || parsed.protocol === 'http:';
          } catch {
            return false;
          }
        })
        .map((item) => ({
          title: item.title || 'Open news article',
          link: item.link,
          pubDate: item.pubDate,
        }));

      setFireNews({ loading: false, error: validItems.length === 0, items: validItems });
    } catch {
      setFireNews({ loading: false, error: true, items: [] });
    }
  }, []);

  useEffect(() => {
    fetchWeather();
    fetchFireNews();

    const dateTimer = window.setInterval(() => setDateParts(getManilaDateParts()), 60000);
    const weatherTimer = window.setInterval(fetchWeather, 15 * 60 * 1000);
    const newsTimer = window.setInterval(fetchFireNews, 15 * 60 * 1000);

    return () => {
      window.clearInterval(dateTimer);
      window.clearInterval(weatherTimer);
      window.clearInterval(newsTimer);
    };
  }, [fetchWeather, fetchFireNews]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setModalOpen(false);
        setViewingItem(null);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function persist(nextList) {
    try {
      localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(nextList));
      setAnnouncements(nextList);
      return true;
    } catch {
      window.alert(
        'Unable to save announcements. Browser storage may be full. Try removing large attachments.'
      );
      return false;
    }
  }

  function openCreateModal() {
    setEditingId('');
    setFormTitle('');
    setFormCategory('general');
    setFormPriority('normal');
    setFormDate(getManilaDate());
    setFormDescription('');
    setFormAttachment(null);
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item.id);
    setFormTitle(item.title || '');
    setFormCategory(item.category || 'general');
    setFormPriority(item.priority || 'normal');
    setFormDate(item.date || getManilaDate());
    setFormDescription(item.description || '');
    setFormAttachment(item.attachment || null);
    setModalOpen(true);
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      window.alert('Unsupported file type.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      window.alert('File exceeds the 5 MB limit.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormAttachment({
        name: file.name,
        size: file.size,
        type: file.type,
        data: reader.result,
      });
    };
    reader.readAsDataURL(file);
  }

  function saveAnnouncement(status) {
    const title = formTitle.trim();
    const description = formDescription.trim();
    if (!title || !description) {
      window.alert('Please enter both a title and announcement details.');
      return;
    }

    const nowIso = new Date().toISOString();
    let nextList;

    if (editingId) {
      nextList = announcements.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title,
              category: formCategory,
              priority: formPriority,
              date: formDate,
              description,
              status,
              attachment: formAttachment,
              updatedAt: nowIso,
            }
          : item
      );
    } else {
      nextList = [
        {
          id: createId(),
          title,
          category: formCategory,
          priority: formPriority,
          date: formDate,
          description,
          status,
          attachment: formAttachment,
          createdAt: nowIso,
        },
        ...announcements,
      ];
    }

    if (persist(nextList)) {
      setModalOpen(false);
    }
  }

  function handleDelete(id) {
    if (!window.confirm('Delete this announcement?')) return;
    persist(announcements.filter((item) => item.id !== id));
  }

  const publishedList = useMemo(
    () =>
      announcements
        .filter((item) => item.status === 'published')
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
    [announcements]
  );

  const filteredAnnouncements = useMemo(() => {
    const base = canManageAnnouncements ? announcements : publishedList;
    const keyword = searchQuery.trim().toLowerCase();

    return base
      .filter((item) => {
        const categoryMatch =
          activeCategory === 'all' || item.category === activeCategory;
        const searchable = [
          item.title,
          item.description,
          item.category,
          item.priority,
          item.status,
        ]
          .join(' ')
          .toLowerCase();
        return categoryMatch && searchable.includes(keyword);
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [
    announcements,
    publishedList,
    canManageAnnouncements,
    activeCategory,
    searchQuery,
  ]);

  const draftCount = useMemo(
    () => announcements.filter((item) => item.status === 'draft').length,
    [announcements]
  );

  const currentCondition = weather.current
    ? weatherDescription(weather.current.weather_code)
    : null;

  return (
    <div className="dashboard-view">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGCHEM TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>{portalSubtitle}</p>
          </section>

          {showAnnouncements && (
            <section className="dv-card">
              <div className="dv-section-heading">
              <div>
                <h2>
                  <i className="fa-solid fa-bullhorn" /> Company Announcements
                </h2>
                <p>
                  {canManageAnnouncements
                    ? 'Publish, organize, and manage important company announcements and updates.'
                    : 'Latest published company announcements and department updates.'}
                </p>
              </div>
            </div>

            {canManageAnnouncements && (
              <>
                <div className="dv-summary-grid">
                  <div className="dv-summary-card">
                    <small>TOTAL ANNOUNCEMENTS</small>
                    <h2>{announcements.length}</h2>
                  </div>
                  <div className="dv-summary-card">
                    <small>PUBLISHED ANNOUNCEMENTS</small>
                    <h2>{publishedList.length}</h2>
                  </div>
                  <div className="dv-summary-card">
                    <small>DRAFT ANNOUNCEMENTS</small>
                    <h2>{draftCount}</h2>
                  </div>
                </div>

                <div className="dv-category-tabs">
                  <button
                    className={`dv-category-btn${activeCategory === 'all' ? ' active' : ''}`}
                    type="button"
                    onClick={() => setActiveCategory('all')}
                  >
                    All
                  </button>
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      className={`dv-category-btn${activeCategory === key ? ' active' : ''}`}
                      type="button"
                      onClick={() => setActiveCategory(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="dv-toolbar">
                  <div className="dv-search-box">
                    <input
                      type="search"
                      placeholder="Search announcements..."
                      aria-label="Search announcements"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="dv-primary-btn"
                    onClick={openCreateModal}
                  >
                    <i className="fa-solid fa-plus" /> Create Announcement
                  </button>
                </div>
              </>
            )}

            <div className="dv-records-grid">
              {filteredAnnouncements.length === 0 ? (
                <div className="dv-empty-state">
                  <i className="fa-solid fa-bullhorn" />
                  <br />
                  No matching announcements found.
                </div>
              ) : (
                filteredAnnouncements.map((item) => {
                  const priority = ['normal', 'important', 'urgent'].includes(
                    item.priority
                  )
                    ? item.priority
                    : 'normal';
                  const status = item.status === 'published' ? 'published' : 'draft';

                  return (
                    <article className="dv-announcement-card" key={item.id}>
                      <h4>{item.title}</h4>
                      <div>
                        <span className={`dv-badge badge-${priority}`}>
                          {priority.toUpperCase()}
                        </span>
                        <span className={`dv-badge badge-${status}`}>
                          {status.toUpperCase()}
                        </span>
                      </div>
                      <p>{item.description}</p>
                      <div className="dv-announcement-meta">
                        <span>
                          <i className="fa-solid fa-tag" />{' '}
                          {CATEGORY_LABELS[item.category] || 'General'}
                        </span>
                        <span>
                          <i className="fa-regular fa-calendar" />{' '}
                          {formatAnnouncementDate(item.date)}
                        </span>
                      </div>

                      {item.attachment?.data && (
                        <div className="dv-announcement-attachment">
                          <i className="fa-solid fa-paperclip" />
                          <a
                            href={item.attachment.data}
                            download={item.attachment.name || 'attachment'}
                          >
                            {item.attachment.name || 'Download attachment'}
                          </a>
                          <small>
                            ({(Number(item.attachment.size || 0) / 1024).toFixed(1)}{' '}
                            KB)
                          </small>
                        </div>
                      )}

                      <div className="dv-announcement-actions">
                        <button
                          type="button"
                          className="dv-action-view"
                          onClick={() => setViewingItem(item)}
                        >
                          <i className="fa-solid fa-eye" /> View
                        </button>
                        {canManageAnnouncements && (
                          <>
                            <button
                              type="button"
                              className="dv-action-edit"
                              onClick={() => openEditModal(item)}
                            >
                              <i className="fa-solid fa-pen" /> Edit
                            </button>
                            <button
                              type="button"
                              className="dv-action-delete"
                              onClick={() => handleDelete(item.id)}
                            >
                              <i className="fa-solid fa-trash" /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            <div className="dv-recent-section">
              <h3>
                Recent Published Announcements{' '}
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--color-text-muted)',
                    fontWeight: 400,
                  }}
                >
                  ({publishedList.length})
                </span>
              </h3>
              <div className="dv-recent-list">
                {publishedList.length === 0 ? (
                  <div className="dv-empty-state">No recent announcements.</div>
                ) : (
                  publishedList.slice(0, 5).map((item) => (
                    <div className="dv-recent-item" key={`recent-${item.id}`}>
                      <div className="dv-recent-icon">
                        <i className="fa-solid fa-bullhorn" />
                      </div>
                      <div className="dv-recent-info">
                        <strong>{item.title}</strong>
                        <span>
                          {CATEGORY_LABELS[item.category] || 'General'} ·{' '}
                          {formatAnnouncementDate(item.date)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                </div>
              </div>
            </section>
          )}

          {children}
        </div>

        <aside className="dv-right">
          <section className="dv-side-card dv-date-card">
            <h3>
              <i className="fa-regular fa-calendar" /> Today
            </h3>
            <div className="dv-date-year">{dateParts.year}</div>
            <div className="dv-date-month">{dateParts.month}</div>
            <div className="dv-date-day">{dateParts.day}</div>
          </section>

          <section className="dv-side-card">
            <h3>
              <i className="fa-solid fa-cloud-sun" /> Weather Forecast
            </h3>
            <p className="dv-weather-location">
              <i className="fa-solid fa-location-dot" /> Alabang, Muntinlupa
              City, Philippines
            </p>

            <div className="dv-weather-current">
              <div className="dv-weather-current-main">
                <span className="dv-weather-icon">
                  {weather.loading ? (
                    <i className="fa-solid fa-spinner fa-spin" />
                  ) : weather.current && currentCondition ? (
                    <i
                      className={`fa-solid ${
                        weather.current.is_day ? currentCondition[1] : 'fa-moon'
                      }`}
                    />
                  ) : (
                    <i className="fa-solid fa-cloud" />
                  )}
                </span>
                <div>
                  <div className="dv-weather-temp">
                    {weather.current
                      ? `${Math.round(weather.current.temperature_2m)}°C`
                      : '--°C'}
                  </div>
                  <div className="dv-weather-condition">
                    {weather.loading
                      ? 'Loading weather...'
                      : currentCondition
                        ? currentCondition[0]
                        : 'Unavailable'}
                  </div>
                  {weather.current && (
                    <div className="dv-weather-feels">
                      Feels like{' '}
                      {Math.round(weather.current.apparent_temperature)}°C
                    </div>
                  )}
                </div>
              </div>
              <button
                className="dv-weather-refresh"
                type="button"
                aria-label="Refresh weather"
                disabled={weather.loading}
                onClick={fetchWeather}
              >
                <i
                  className={`fa-solid ${
                    weather.loading ? 'fa-spinner fa-spin' : 'fa-rotate'
                  }`}
                />
              </button>
            </div>

            <div className="dv-weather-details">
              <div className="dv-weather-detail">
                <i className="fa-solid fa-droplet" />
                <strong>
                  {weather.current
                    ? `${weather.current.relative_humidity_2m}%`
                    : '--%'}
                </strong>
                <span>Humidity</span>
              </div>
              <div className="dv-weather-detail">
                <i className="fa-solid fa-wind" />
                <strong>
                  {weather.current
                    ? `${Math.round(weather.current.wind_speed_10m)} km/h`
                    : '-- km/h'}
                </strong>
                <span>Wind</span>
              </div>
              <div className="dv-weather-detail">
                <i className="fa-solid fa-cloud-rain" />
                <strong>
                  {weather.current ? `${weather.current.precipitation} mm` : '--'}
                </strong>
                <span>Rain</span>
              </div>
            </div>

            <p className="dv-weather-forecast-title">5-Day Forecast</p>
            <div className="dv-weather-forecast-list">
              {weather.daily?.time ? (
                weather.daily.time.map((dayStr, i) => {
                  const cond = weatherDescription(
                    weather.daily.weather_code[i]
                  );
                  const d = new Date(`${dayStr}T12:00:00`);
                  const label = d.toLocaleDateString('en-PH', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <div className="dv-weather-forecast-day" key={dayStr}>
                      <span>{label}</span>
                      <i className={`fa-solid ${cond[1]}`} />
                      <span>
                        {Math.round(weather.daily.temperature_2m_min[i])}° /{' '}
                        <strong>
                          {Math.round(weather.daily.temperature_2m_max[i])}°
                        </strong>
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="dv-weather-updated">
                  {weather.loading ? 'Loading forecast...' : 'Forecast unavailable.'}
                </p>
              )}
            </div>
            <p className="dv-weather-updated">{weather.updatedAt}</p>
          </section>

          <section className="dv-side-card">
            <h3>
              <i className="fa-solid fa-map-location-dot" /> Company Location
            </h3>
            <p className="dv-weather-location">
              LGChem Trading &amp; Manufacturing
              <br />
              Address: West Service Road, Alabang, Muntinlupa, Metro Manila
            </p>
            <div className="dv-map-container">
              <iframe
                title="LGChem Trading & Manufacturing - Exact Location"
                src="https://www.google.com/maps?q=14.424624,121.045152&z=18&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <a
              className="dv-map-link"
              href="https://maps.app.goo.gl/XUumrzyfrPjsm6Vq8"
              target="_blank"
              rel="noopener noreferrer"
            >
              <i className="fa-solid fa-arrow-up-right-from-square" /> Open
              Location in Google Maps
            </a>
          </section>

          <section className="dv-side-card">
            <h3>
              <i className="fa-solid fa-fire" style={{ color: '#D20A2E' }} />{' '}
              Daily Fire News
            </h3>
            <p className="dv-weather-location">
              Latest updates and reports about fire incidents.
            </p>
            <div>
              {fireNews.loading ? (
                <p className="dv-weather-updated">Loading latest fire news...</p>
              ) : fireNews.error || fireNews.items.length === 0 ? (
                <p className="dv-weather-updated">
                  Unable to load fire news right now. Please try again later.
                </p>
              ) : (
                fireNews.items.map((article) => {
                  const dt = new Date(article.pubDate);
                  return (
                    <div className="dv-fire-news-item" key={article.link}>
                      <a
                        href={article.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {article.title}
                      </a>
                      <div className="dv-fire-news-meta">
                        {Number.isNaN(dt.getTime())
                          ? 'Publication date unavailable'
                          : dt.toLocaleString('en-PH', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <a
              className="dv-view-all"
              href="https://news.google.com/search?q=fire%20incident%20OR%20fire%20accident%20OR%20fire%20safety&hl=en-PH&gl=PH&ceid=PH%3Aen"
              target="_blank"
              rel="noopener noreferrer"
            >
              View All Fire News{' '}
              <i className="fa-solid fa-arrow-up-right-from-square" />
            </a>
          </section>

          <section className="dv-side-card">
            <h3>
              <i className="fa-solid fa-address-book" /> Social Media &amp;
              Contacts
            </h3>
            <p className="dv-social-subtitle">
              Connect with LGChem Trading and Manufacturing or contact our team
              directly.
            </p>
            <div className="dv-social-links">
              <a
                className="dv-social-link"
                href="https://www.facebook.com/lgchemTrading/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fa-brands fa-facebook" />
                <span>LGChem Trading - Facebook</span>
              </a>
              <a className="dv-social-link" href="tel:+639171333207">
                <i className="fa-solid fa-phone" />
                <span>0917 133 3207</span>
              </a>
              <a
                className="dv-social-link"
                href="https://mail.google.com/mail/?view=cm&fs=1&to=lgchemt@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fa-solid fa-envelope" />
                <span>lgchemt@gmail.com</span>
              </a>
            </div>
          </section>
        </aside>
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          className="dv-modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="dv-modal-content">
            <div className="dv-modal-header">
              <h3>
                {editingId ? 'Edit Announcement' : 'Create Announcement'}
              </h3>
              <button
                className="dv-modal-close"
                type="button"
                aria-label="Close"
                onClick={() => setModalOpen(false)}
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveAnnouncement('published');
              }}
            >
              <label htmlFor="dvTitle">Announcement Title</label>
              <input
                id="dvTitle"
                type="text"
                maxLength={150}
                placeholder="Enter announcement title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
              />

              <label htmlFor="dvCategory">Department / Category</label>
              <select
                id="dvCategory"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                required
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <label htmlFor="dvPriority">Priority Level</label>
              <select
                id="dvPriority"
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value)}
                required
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>

              <label htmlFor="dvDate">Announcement Date</label>
              <input
                id="dvDate"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                required
              />

              <label htmlFor="dvDesc">Announcement Details</label>
              <textarea
                id="dvDesc"
                rows={6}
                maxLength={5000}
                placeholder="Write your company announcement..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                required
              />

              <label htmlFor="dvFile">
                <i className="fa-solid fa-paperclip" /> Attach File (Optional)
              </label>
              <div className="dv-file-upload">
                <input
                  id="dvFile"
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.txt"
                  onChange={handleFileChange}
                />
                <small>
                  Supported: PDF, Word, Excel, PowerPoint, JPG, PNG, TXT.
                  Maximum 5 MB.
                </small>
                {formAttachment && (
                  <>
                    <div className="dv-file-preview">
                      <i className="fa-solid fa-file" /> {formAttachment.name} (
                      {(Number(formAttachment.size || 0) / 1024).toFixed(1)} KB)
                    </div>
                    <button
                      type="button"
                      className="dv-remove-file"
                      onClick={() => setFormAttachment(null)}
                    >
                      <i className="fa-solid fa-trash" /> Remove Attachment
                    </button>
                  </>
                )}
              </div>

              <div className="dv-modal-actions">
                <button
                  type="button"
                  className="dv-cancel-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="dv-draft-btn"
                  onClick={() => saveAnnouncement('draft')}
                >
                  Save Draft
                </button>
                <button type="submit" className="dv-publish-btn">
                  <i className="fa-solid fa-paper-plane" /> Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {viewingItem && (
        <div
          className="dv-modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingItem(null);
          }}
        >
          <div className="dv-modal-content">
            <div className="dv-modal-header">
              <h3>{viewingItem.title}</h3>
              <button
                className="dv-modal-close"
                type="button"
                aria-label="Close"
                onClick={() => setViewingItem(null)}
              >
                &times;
              </button>
            </div>
            <div className="dv-announcement-meta" style={{ marginBottom: 14 }}>
              <span>
                <i className="fa-solid fa-tag" />{' '}
                {CATEGORY_LABELS[viewingItem.category] || 'General'}
              </span>
              <span>
                <i className="fa-regular fa-calendar" />{' '}
                {formatAnnouncementDate(viewingItem.date)}
              </span>
            </div>
            <p style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>
              {viewingItem.description}
            </p>
            {viewingItem.attachment?.data && (
              <div className="dv-announcement-attachment">
                <i className="fa-solid fa-paperclip" />
                <a
                  href={viewingItem.attachment.data}
                  download={viewingItem.attachment.name || 'attachment'}
                >
                  {viewingItem.attachment.name || 'Download attachment'}
                </a>
              </div>
            )}
            <div className="dv-modal-actions">
              <button
                type="button"
                className="dv-primary-btn"
                onClick={() => setViewingItem(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
