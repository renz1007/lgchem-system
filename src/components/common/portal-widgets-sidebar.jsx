import { useCallback, useEffect, useState } from 'react';
import '@/styles/pages/dashboard.css';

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

export function PortalWidgetsSidebar() {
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

      setFireNews({
        loading: false,
        error: validItems.length === 0,
        items: validItems,
      });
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

  const currentCondition = weather.current
    ? weatherDescription(weather.current.weather_code)
    : null;

  return (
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
          <i className="fa-solid fa-location-dot" /> Alabang, Muntinlupa City,
          Philippines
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
                  Feels like {Math.round(weather.current.apparent_temperature)}
                  °C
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
              const cond = weatherDescription(weather.daily.weather_code[i]);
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
          <i className="fa-solid fa-arrow-up-right-from-square" /> Open Location
          in Google Maps
        </a>
      </section>

      <section className="dv-side-card">
        <h3>
          <i className="fa-solid fa-fire" style={{ color: '#D20A2E' }} /> Daily
          Fire News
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
          <i className="fa-solid fa-address-book" /> Social Media &amp; Contacts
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
  );
}
