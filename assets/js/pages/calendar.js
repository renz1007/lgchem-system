'use strict';

/* =====================================
   GENERAL HELPERS
===================================== */

const $ = id => document.getElementById(id);

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function safeStorageGet(key, fallback = '[]') {
    try {
        return localStorage.getItem(key) ?? fallback;
    } catch (error) {
        console.error('Storage read error:', error);
        return fallback;
    }
}

/* =====================================
   ANNOUNCEMENTS
===================================== */

const ANNOUNCEMENT_STORAGE = 'lgchem_company_announcements';

const CATEGORY_LABELS = {
    general:'General',
    sales:'Sales Department',
    accounting:'Accounting Department',
    events:'Company Events',
    important:'Important Notices'
};

let announcements = [];

function formatAnnouncementDate(value) {
    if (!value) return 'Date unavailable';

    const date = new Date(value + 'T12:00:00');

    if (Number.isNaN(date.getTime())) return 'Date unavailable';

    return date.toLocaleDateString('en-PH', {
        year:'numeric',
        month:'long',
        day:'numeric'
    });
}

function loadAnnouncements() {
    try {
        const saved = JSON.parse(
            safeStorageGet(ANNOUNCEMENT_STORAGE)
        );

        announcements = Array.isArray(saved)
            ? saved.filter(item =>
                item &&
                typeof item.id === 'string' &&
                typeof item.title === 'string'
            )
            : [];

    } catch (error) {
        console.error('Announcement loading error:', error);
        announcements = [];
    }

    renderAnnouncements();
}

function renderAnnouncements() {

    const grid = $('announcementsGrid');
    const recent = $('recentAnnouncements');
    if (!grid && !recent) return;

    const published = announcements
        .filter(item => item.status === 'published')
        .sort((a,b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        );

    if (grid) {
    if (!published.length) {
        grid.innerHTML =
            '<div class="empty-state">No published announcements available.</div>';
    } else {

        grid.innerHTML = published.map(item => {

            const priority = [
                'normal','important','urgent'
            ].includes(item.priority)
                ? item.priority
                : 'normal';

            return `
                <article class="announcement-card">

                    <h4>${escapeHtml(item.title)}</h4>

                    <span class="announcement-badge badge-${priority}">
                        ${escapeHtml(priority.toUpperCase())}
                    </span>

                    <span class="announcement-badge badge-published">
                        PUBLISHED
                    </span>

                    <p>${escapeHtml(item.description || '')}</p>

                    <div class="announcement-meta">

                        <span>
                            <i class="fa-solid fa-building"></i>
                            ${escapeHtml(CATEGORY_LABELS[item.category] || 'General')}
                        </span>

                        <span>
                            <i class="fa-regular fa-calendar"></i>
                            ${escapeHtml(formatAnnouncementDate(item.date))}
                        </span>

                    </div>

                </article>
            `;

        }).join('');
    }
    }

    if (recent) {
    recent.innerHTML = published.length
        ? published.slice(0,5).map(item => `
            <div class="recent-item">

                <div class="recent-icon">
                    <i class="fa-solid fa-bullhorn"></i>
                </div>

                <div class="recent-info">

                    <strong>${escapeHtml(item.title)}</strong>

                    <span>
                        ${escapeHtml(CATEGORY_LABELS[item.category] || 'General')}
                        ·
                        ${escapeHtml(formatAnnouncementDate(item.date))}
                    </span>

                </div>

            </div>
        `).join('')
        : '<div class="empty-state">No recent announcements.</div>';
    }
}

/* =====================================
   SIDEBAR
===================================== */

function toggleSidebar() {

    const sidebar = $('sidebar');
    const main = $('main');

    if (window.innerWidth <= 900) {

        sidebar.classList.toggle('open');

    } else {

        sidebar.classList.toggle('collapsed');
        main.classList.toggle('expanded');

    }
}

function closeMobileSidebar() {
    if (window.innerWidth <= 900) {
        $('sidebar').classList.remove('open');
    }
}

/* =====================================
   DARK MODE
===================================== */

function applyTheme(enabled) {

    document.body.classList.toggle('dark', enabled);

    $('themeToggle').innerHTML = enabled
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

function toggleTheme() {

    const enabled = !document.body.classList.contains('dark');

    applyTheme(enabled);

    try {
        localStorage.setItem('lgchem_theme', String(enabled));
    } catch (error) {
        console.warn('Unable to save theme preference:', error);
    }
}

/* =====================================
   PROFILE MENU
===================================== */

function toggleProfileMenu(event) {

    event.stopPropagation();

    const menu = $('profileDropdown');

    menu.classList.toggle('show');

    $('profileButton').setAttribute(
        'aria-expanded',
        String(menu.classList.contains('show'))
    );
}

function closeProfileMenu() {

    $('profileDropdown').classList.remove('show');

    $('profileButton').setAttribute('aria-expanded','false');
}

/* =====================================
   LOGOUT
===================================== */

function logout() {

    if (!confirm('Are you sure you want to log out?')) return;

    try {
        sessionStorage.removeItem('lgchem_current_user');
    } catch (error) {
        console.warn(error);
    }

    window.location.href = '../auth/login.html';
}

/* =====================================
   DATE AND CLOCK
===================================== */

function updateDate() {

    const now = new Date();

    const options = {timeZone:'Asia/Manila'};

    $('year').textContent =
        now.toLocaleDateString('en-PH',{
            ...options,
            year:'numeric'
        });

    $('month').textContent =
        now.toLocaleDateString('en-PH',{
            ...options,
            month:'long',
            day:'numeric'
        });

    $('day').textContent =
        now.toLocaleDateString('en-PH',{
            ...options,
            weekday:'long'
        });

    $('footerYear').textContent =
        now.toLocaleDateString('en-PH',{
            ...options,
            year:'numeric'
        });
}

/* =====================================
   WEATHER
===================================== */

function weatherDescription(code) {

    const map = {
        0:['Clear sky','fa-sun'],
        1:['Mainly clear','fa-sun'],
        2:['Partly cloudy','fa-cloud-sun'],
        3:['Overcast','fa-cloud'],
        45:['Fog','fa-smog'],
        48:['Fog','fa-smog'],
        51:['Light drizzle','fa-cloud-rain'],
        53:['Drizzle','fa-cloud-rain'],
        55:['Heavy drizzle','fa-cloud-showers-heavy'],
        61:['Light rain','fa-cloud-rain'],
        63:['Rain','fa-cloud-rain'],
        65:['Heavy rain','fa-cloud-showers-heavy'],
        80:['Rain showers','fa-cloud-showers-heavy'],
        81:['Rain showers','fa-cloud-showers-heavy'],
        82:['Heavy showers','fa-cloud-showers-heavy'],
        95:['Thunderstorm','fa-cloud-bolt'],
        96:['Thunderstorm','fa-cloud-bolt'],
        99:['Severe thunderstorm','fa-cloud-bolt']
    };

    return map[code] || ['Weather conditions','fa-cloud'];
}

async function loadWeather() {

    const box = $('weatherCurrent');
    const forecast = $('weatherForecast');
    const refresh = $('weatherRefresh');

    refresh.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    refresh.disabled = true;

    const url =
        'https://api.open-meteo.com/v1/forecast' +
        '?latitude=14.4297' +
        '&longitude=120.9367' +
        '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        '&forecast_days=5&timezone=Asia%2FManila';

    try {

        const response = await fetch(url);

        if (!response.ok) throw new Error('Weather unavailable');

        const data = await response.json();

        if (!data.current || !data.daily) {
            throw new Error('Incomplete weather data');
        }

        const c = data.current;
        const condition = weatherDescription(c.weather_code);

        box.querySelector('.weather-current-main').innerHTML = `
            <span class="weather-icon">
                <i class="fa-solid ${
                    c.is_day ? condition[1] : 'fa-moon'
                }"></i>
            </span>

            <div>
                <div class="weather-temp">
                    ${Math.round(c.temperature_2m)}°C
                </div>

                <div class="weather-condition">
                    ${condition[0]}
                </div>

                <div class="weather-feels">
                    Feels like ${Math.round(c.apparent_temperature)}°C
                </div>
            </div>
        `;

        $('weatherDetails').innerHTML = `

            <div class="weather-detail">
                <i class="fa-solid fa-droplet"></i>
                <strong>${c.relative_humidity_2m}%</strong>
                <span>Humidity</span>
            </div>

            <div class="weather-detail">
                <i class="fa-solid fa-wind"></i>
                <strong>${Math.round(c.wind_speed_10m)} km/h</strong>
                <span>Wind</span>
            </div>

            <div class="weather-detail">
                <i class="fa-solid fa-cloud-rain"></i>
                <strong>${c.precipitation ?? 0} mm</strong>
                <span>Rain</span>
            </div>
        `;

        forecast.replaceChildren();

        data.daily.time.forEach((date,index) => {

            const day = new Date(date + 'T12:00:00');

            const desc = weatherDescription(
                data.daily.weather_code[index]
            );

            const item = document.createElement('div');

            item.className = 'weather-forecast-day';

            const label = document.createElement('span');

            label.textContent = index === 0
                ? 'Today'
                : day.toLocaleDateString('en-PH',{
                    weekday:'short',
                    month:'short',
                    day:'numeric'
                });

            const icon = document.createElement('span');

            icon.innerHTML =
                `<i class="fa-solid ${desc[1]}"></i>`;

            icon.title = desc[0];

            const temperature = document.createElement('span');

            temperature.textContent =
                `${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°`;

            item.append(label,icon,temperature);

            forecast.append(item);
        });

        $('weatherUpdated').textContent =
            'Updated ' +
            new Date(c.time).toLocaleTimeString('en-PH',{
                hour:'numeric',
                minute:'2-digit'
            }) +
            ' · Open-Meteo';

    } catch(error) {

        console.error('Weather error:',error);

        box.querySelector('.weather-current-main').innerHTML = `
            <span class="weather-icon">
                <i class="fa-solid fa-cloud"></i>
            </span>
            <div>
                <div class="weather-condition">Weather unavailable</div>
                <div class="weather-feels">Please try again.</div>
            </div>
        `;

        forecast.textContent =
            'Unable to load forecast. Check your internet connection.';

        $('weatherUpdated').textContent =
            'Weather data could not be retrieved.';

    } finally {

        refresh.innerHTML = '<i class="fa-solid fa-rotate"></i>';
        refresh.disabled = false;
    }
}

/* =====================================
   FIRE NEWS
===================================== */

async function loadFireNews() {

    const container = $('fireNewsList');

    const query = encodeURIComponent(
        'fire incident OR fire accident OR wildfire OR fire safety OR fire prevention'
    );

    const rss =
        'https://news.google.com/rss/search?q=' +
        query +
        '&hl=en-PH&gl=PH&ceid=PH:en';

    const url =
        'https://api.rss2json.com/v1/api.json?rss_url=' +
        encodeURIComponent(rss);

    try {

        const response = await fetch(url);

        if (!response.ok) throw new Error('News unavailable');

        const data = await response.json();

        if (data.status !== 'ok' ||
            !Array.isArray(data.items) ||
            !data.items.length) {
            throw new Error('No articles available');
        }

        container.replaceChildren();

        data.items.slice(0,5).forEach(article => {

            const item = document.createElement('div');

            item.className = 'fire-news-item';

            const link = document.createElement('a');

            try {
                const articleUrl = new URL(article.link);

                if (!['http:','https:'].includes(articleUrl.protocol)) {
                    return;
                }

                link.href = articleUrl.href;

            } catch {
                return;
            }

            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = article.title || 'Open news article';

            const meta = document.createElement('div');

            meta.className = 'fire-news-meta';

            const date = new Date(article.pubDate);

            meta.textContent = Number.isNaN(date.getTime())
                ? 'Publication date unavailable'
                : date.toLocaleDateString('en-PH');

            item.append(link,meta);

            container.append(item);
        });

    } catch(error) {

        console.error('Fire news error:',error);

        container.textContent =
            'Unable to load fire news right now.';
    }
}

/* =====================================
   CALENDAR MANAGEMENT
===================================== */

const CALENDAR_STORAGE = 'lgchem_calendar_records';

let calendarRecords = [];

let calendarMonth = new Date();

let selectedCalendarDate = getLocalDateString(new Date());

function getLocalDateString(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth()+1).padStart(2,'0');

    const day = String(date.getDate()).padStart(2,'0');

    return `${year}-${month}-${day}`;
}

function loadCalendarData() {

    try {

        const saved = JSON.parse(
            safeStorageGet(CALENDAR_STORAGE)
        );

        calendarRecords = Array.isArray(saved)
            ? saved.filter(item =>
                item &&
                typeof item.id === 'string' &&
                ['event','task','birthday'].includes(item.type) &&
                typeof item.title === 'string'
            )
            : [];

    } catch(error) {

        console.error('Calendar loading error:',error);

        calendarRecords = [];
    }

    renderCalendar();
    renderTasks();
    renderBirthdays();
}

function saveCalendarData() {

    try {

        localStorage.setItem(
            CALENDAR_STORAGE,
            JSON.stringify(calendarRecords)
        );

        return true;

    } catch(error) {

        console.error('Calendar storage error:',error);

        alert('Unable to save. Browser storage may be unavailable or full.');

        return false;
    }
}

function formatCalendarDate(value) {

    if (!value) return 'No target date';

    const date = new Date(value + 'T12:00:00');

    if (Number.isNaN(date.getTime())) {
        return 'Invalid date';
    }

    return date.toLocaleDateString('en-PH',{
        year:'numeric',
        month:'long',
        day:'numeric'
    });
}

function getRecordsForDate(date) {

    return calendarRecords.filter(item => {

        if (item.type === 'birthday') {
            return item.date &&
                item.date.slice(5) === date.slice(5);
        }

        return item.date === date;
    });
}

/* =====================================
   RENDER CALENDAR
===================================== */

function renderCalendar() {

    const grid = $('calendarGrid');

    const year = calendarMonth.getFullYear();

    const month = calendarMonth.getMonth();

    $('calendarMonthYear').textContent =
        calendarMonth.toLocaleDateString('en-PH',{
            month:'long',
            year:'numeric'
        });

    grid.replaceChildren();

    const weekdays = [
        'Sun','Mon','Tue','Wed','Thu','Fri','Sat'
    ];

    weekdays.forEach(day => {

        const heading = document.createElement('div');

        heading.className = 'calendar-weekday';

        heading.textContent = day;

        grid.append(heading);
    });

    const firstDay = new Date(year,month,1).getDay();

    const daysInMonth = new Date(year,month+1,0).getDate();

    const previousMonthDays = new Date(year,month,0).getDate();

    const totalCells =
        Math.ceil((firstDay+daysInMonth)/7)*7;

    const today = getLocalDateString(new Date());

    for(let i=0;i<totalCells;i++) {

        let date;

        let otherMonth = false;

        if(i<firstDay) {

            date = new Date(
                year,
                month-1,
                previousMonthDays-firstDay+i+1
            );

            otherMonth = true;

        } else if(i>=firstDay+daysInMonth) {

            date = new Date(
                year,
                month+1,
                i-firstDay-daysInMonth+1
            );

            otherMonth = true;

        } else {

            date = new Date(
                year,
                month,
                i-firstDay+1
            );
        }

        const dateString = getLocalDateString(date);

        const records = getRecordsForDate(dateString);

        const cell = document.createElement('div');

        cell.className = 'calendar-day';

        if(otherMonth) cell.classList.add('other-month');

        if(dateString===today) cell.classList.add('today');

        if(dateString===selectedCalendarDate) {
            cell.classList.add('selected');
        }

        const number = document.createElement('span');

        number.className = 'day-number';

        number.textContent = date.getDate();

        cell.append(number);

        records.slice(0,3).forEach(record => {

            const label = document.createElement('span');

            label.className = 'day-event ' + record.type;

            const prefix = record.type === 'birthday'
                ? '🎂 '
                : record.type === 'task'
                    ? '✓ '
                    : '';

            label.textContent = prefix + record.title;

            label.title = record.title;

            cell.append(label);
        });

        if(records.length>3) {

            const more = document.createElement('span');

            more.className = 'day-event';

            more.textContent = `+${records.length-3} more`;

            cell.append(more);
        }

        cell.addEventListener('click',() => {

            selectedCalendarDate = dateString;

            renderCalendar();
        });

        grid.append(cell);
    }

    renderSelectedDate();
}

/* =====================================
   SELECTED DATE
===================================== */

function renderSelectedDate() {

    const container = $('selectedDateItems');

    $('selectedDateHeading').textContent =
        formatCalendarDate(selectedCalendarDate);

    const records = getRecordsForDate(selectedCalendarDate);

    if(!records.length) {

        container.innerHTML =
            '<div class="empty-state">No scheduled events, tasks, or birthdays for this date.</div>';

        return;
    }

    container.replaceChildren();

    records.forEach(record => {

        const item = document.createElement('div');

        item.className = 'selected-schedule-item';

        const icon = document.createElement('div');

        icon.className = 'schedule-icon';

        const icons = {
            event:'fa-calendar-check',
            task:'fa-list-check',
            birthday:'fa-cake-candles'
        };

        icon.innerHTML =
            `<i class="fa-solid ${icons[record.type]}"></i>`;

        const details = document.createElement('div');

        details.className = 'schedule-details';

        const title = document.createElement('strong');

        title.textContent = record.title;

        const info = document.createElement('span');

        if(record.type==='event') {

            info.textContent =
                `Event · ${record.startTime || 'No start time'}${record.endTime ? ' – '+record.endTime : ''}`;

        } else if(record.type==='birthday') {

            info.textContent =
                `Birthday · Annual celebration${record.department ? ' · '+record.department : ''}`;

        } else {

            info.textContent =
                `Task · ${record.completed ? 'Completed' : 'Pending'} · ${record.priority || 'normal'}`;
        }

        details.append(title,info);

        if(record.description) {

            const description = document.createElement('span');

            description.textContent = record.description;

            details.append(description);
        }

        const remove = document.createElement('button');

        remove.className = 'schedule-delete';

        remove.type = 'button';

        remove.title = 'Delete record';

        remove.innerHTML = '<i class="fa-solid fa-trash"></i>';

        remove.addEventListener('click',() =>
            deleteCalendarRecord(record.id)
        );

        item.append(icon,details,remove);

        container.append(item);
    });
}

/* =====================================
   MONTH NAVIGATION
===================================== */

$('previousMonth').addEventListener('click',() => {

    calendarMonth.setDate(1);

    calendarMonth.setMonth(calendarMonth.getMonth()-1);

    renderCalendar();
});

$('nextMonth').addEventListener('click',() => {

    calendarMonth.setDate(1);

    calendarMonth.setMonth(calendarMonth.getMonth()+1);

    renderCalendar();
});

$('todayButton').addEventListener('click',() => {

    calendarMonth = new Date();

    selectedCalendarDate = getLocalDateString(new Date());

    renderCalendar();
});

/* =====================================
   TAB NAVIGATION
===================================== */

document.querySelectorAll('.calendar-tab').forEach(tab => {

    tab.addEventListener('click',() => {

        document.querySelectorAll('.calendar-tab')
            .forEach(button => button.classList.remove('active'));

        tab.classList.add('active');

        $('calendarView').hidden =
            tab.dataset.tab !== 'calendar';

        $('tasksView').hidden =
            tab.dataset.tab !== 'tasks';

        $('birthdaysView').hidden =
            tab.dataset.tab !== 'birthdays';

        if(tab.dataset.tab==='tasks') renderTasks();

        if(tab.dataset.tab==='birthdays') renderBirthdays();
    });
});

/* =====================================
   FORM CATEGORY
===================================== */

function updateCalendarFormFields() {

    const type = $('itemType').value;

    $('eventTimeFields').hidden = type !== 'event';

    $('taskFields').hidden = type !== 'task';

    $('birthdayFields').hidden = type !== 'birthday';

    $('eventStart').required = type === 'event';

    $('eventEnd').required = type === 'event';

    $('itemDate').required = type !== 'task';

    $('itemTitleLabel').textContent =
        type==='birthday' ? 'Birthday Celebrant Name'
        : type==='task' ? 'Task Title'
        : 'Event Title';

    $('itemDateLabel').textContent =
        type==='birthday' ? 'Birthday Date'
        : type==='task' ? 'Target Date (Optional)'
        : 'Event Date';

    $('calendarFormHeading').textContent =
        type==='birthday' ? 'Add Birthday Celebrant'
        : type==='task' ? 'Add New Task'
        : 'Add Calendar Event';
}

$('itemType').addEventListener('change',updateCalendarFormFields);

/* =====================================
   MODAL
===================================== */

function openCalendarModal(type='event') {

    $('calendarForm').reset();

    $('itemType').value = type;

    $('itemDate').value = selectedCalendarDate;

    updateCalendarFormFields();

    $('calendarModal').hidden = false;

    $('itemTitle').focus();
}

function closeCalendarModal() {

    $('calendarModal').hidden = true;
}

$('addCalendarItem').addEventListener('click',() =>
    openCalendarModal()
);

$('closeCalendarModal').addEventListener('click',closeCalendarModal);

$('cancelCalendarForm').addEventListener('click',closeCalendarModal);

$('calendarModal').addEventListener('click',event => {

    if(event.target === $('calendarModal')) {
        closeCalendarModal();
    }
});

/* =====================================
   SAVE RECORD
===================================== */

$('calendarForm').addEventListener('submit',event => {

    event.preventDefault();

    const type = $('itemType').value;

    const title = $('itemTitle').value.trim();

    const date = $('itemDate').value;

    const startTime = $('eventStart').value;

    const endTime = $('eventEnd').value;

    if(!title) {
        alert('Please enter a title.');
        return;
    }

    if(type!=='task' && !date) {
        alert('Please select a date.');
        return;
    }

    if(type==='event') {

        if(!startTime || !endTime) {
            alert('Please enter the start and end times.');
            return;
        }

        if(endTime<=startTime) {
            alert('End time must be later than start time.');
            return;
        }
    }

    const record = {

        id:'cal_'+Date.now()+'_'+
            Math.random().toString(36).slice(2,8),

        type,

        title,

        date:date || '',

        startTime:type==='event' ? startTime : '',

        endTime:type==='event' ? endTime : '',

        description:$('itemDescription').value.trim(),

        department:type==='birthday'
            ? $('birthdayDepartment').value.trim()
            : '',

        priority:type==='task'
            ? $('taskPriority').value
            : '',

        completed:false,

        createdAt:new Date().toISOString()
    };

    calendarRecords.push(record);

    if(!saveCalendarData()) {

        calendarRecords.pop();

        return;
    }

    if(record.date) {

        selectedCalendarDate = record.date;

        calendarMonth = new Date(record.date+'T12:00:00');
    }

    closeCalendarModal();

    renderCalendar();

    renderTasks();

    renderBirthdays();

    
});

/* =====================================
   DELETE RECORD
===================================== */

function deleteCalendarRecord(id) {

    if(!confirm('Are you sure you want to delete this record?')) {
        return;
    }

    const previousRecords = calendarRecords;

    calendarRecords = calendarRecords.filter(
        item => item.id !== id
    );

    if(!saveCalendarData()) {

        calendarRecords = previousRecords;

        return;
    }

    renderCalendar();

    renderTasks();

    renderBirthdays();
}

/* =====================================
   TASK MANAGEMENT
===================================== */

function renderTasks() {

    const container = $('taskList');

    const tasks = calendarRecords
        .filter(item => item.type==='task')
        .sort((a,b) => {

            if(a.completed!==b.completed) {
                return a.completed ? 1 : -1;
            }

            return (a.date || '9999-12-31')
                .localeCompare(b.date || '9999-12-31');
        });

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = tasks.length-completed;

    $('taskSummary').textContent =
        `Total Tasks: ${tasks.length} | Pending: ${pending} | Completed: ${completed}`;

    if(!tasks.length) {

        container.innerHTML =
            '<div class="empty-state">No tasks yet. Click Add New to create your first task.</div>';

        return;
    }

    container.replaceChildren();

    tasks.forEach(task => {

        const item = document.createElement('div');

        item.className =
            'task-item'+(task.completed ? ' completed' : '');

        const checkbox = document.createElement('input');

        checkbox.type = 'checkbox';

        checkbox.className = 'task-checkbox';

        checkbox.checked = Boolean(task.completed);

        checkbox.setAttribute(
            'aria-label',
            'Mark task completed'
        );

        checkbox.addEventListener('change',() => {

            const previous = task.completed;

            task.completed = checkbox.checked;

            if(!saveCalendarData()) {

                task.completed = previous;

                checkbox.checked = previous;

                return;
            }

            renderTasks();

            renderCalendar();
        });

        const details = document.createElement('div');

        details.className = 'task-details';

        const title = document.createElement('strong');

        title.textContent = task.title;

        const info = document.createElement('span');

        info.textContent = task.date
            ? 'Target date: '+formatCalendarDate(task.date)
            : 'No target date assigned';

        const priority = document.createElement('span');

        const validPriority = [
            'normal','important','urgent'
        ].includes(task.priority)
            ? task.priority
            : 'normal';

        priority.className =
            'task-priority priority-'+validPriority;

        priority.textContent = validPriority.toUpperCase();

        details.append(title,info,priority);

        if(task.description) {

            const note = document.createElement('span');

            note.textContent = task.description;

            details.append(note);
        }

        const remove = document.createElement('button');

        remove.className = 'task-delete';

        remove.type = 'button';

        remove.title = 'Delete task';

        remove.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        remove.addEventListener('click',() =>
            deleteCalendarRecord(task.id)
        );

        item.append(checkbox,details,remove);

        container.append(item);
    });
}

/* =====================================
   BIRTHDAY MANAGEMENT
===================================== */

function renderBirthdays() {

    const container = $('birthdayList');

    const birthdays = calendarRecords
        .filter(item =>
            item.type==='birthday' && item.date
        )
        .sort((a,b) =>
            a.date.slice(5).localeCompare(b.date.slice(5))
        );

    if(!birthdays.length) {

        container.innerHTML =
            '<div class="empty-state">No birthday celebrants registered yet.</div>';

        return;
    }

    container.replaceChildren();

    const today = getLocalDateString(new Date());

    const todayMonthDay = today.slice(5);

    birthdays.forEach(person => {

        const item = document.createElement('div');

        item.className = 'birthday-item';

        const icon = document.createElement('div');

        icon.className = 'birthday-icon';

        icon.innerHTML =
            '<i class="fa-solid fa-cake-candles"></i>';

        const details = document.createElement('div');

        details.className = 'birthday-details';

        const name = document.createElement('strong');

        name.textContent = person.title;

        const date = document.createElement('span');

        date.textContent = formatCalendarDate(person.date);

        const department = document.createElement('span');

        department.textContent =
            person.department || 'Department not specified';

        const status = document.createElement('span');

        status.textContent =
            person.date.slice(5)===todayMonthDay
                ? '🎉 Birthday Today!'
                : 'Annual Birthday Celebration';

        details.append(name,date,department,status);

        const remove = document.createElement('button');

        remove.className = 'schedule-delete';

        remove.type = 'button';

        remove.title = 'Delete birthday';

        remove.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        remove.addEventListener('click',() =>
            deleteCalendarRecord(person.id)
        );

        item.append(icon,details,remove);

        container.append(item);
    });
}

/* =====================================
   INITIALIZATION
===================================== */

document.addEventListener('DOMContentLoaded',() => {

    // Restore saved theme
    try {
        applyTheme(
            localStorage.getItem('lgchem_theme') === 'true'
        );
    } catch(error) {
        applyTheme(false);
    }

    // Restore dashboard information
    loadAnnouncements();

    updateDate();

    loadCalendarData();

    // Navigation
    $('sidebarToggle').addEventListener(
        'click',
        toggleSidebar
    );

    $('themeToggle').addEventListener(
        'click',
        toggleTheme
    );

    // Profile
    $('profileButton').addEventListener(
        'click',
        toggleProfileMenu
    );

    $('logoutButton').addEventListener(
        'click',
        logout
    );

    // Weather
    $('weatherRefresh').addEventListener(
        'click',
        loadWeather
    );

    // Outside click
    document.addEventListener('click',event => {

        if(!event.target.closest('.profile-container')) {
            closeProfileMenu();
        }

        if(
            window.innerWidth<=900 &&
            $('sidebar').classList.contains('open') &&
            !event.target.closest('#sidebar') &&
            !event.target.closest('#sidebarToggle')
        ) {
            closeMobileSidebar();
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown',event => {

        if(event.key==='Escape') {

            closeProfileMenu();

            closeMobileSidebar();

            closeCalendarModal();
        }
    });

    // Mobile navigation
    document.querySelectorAll('#sidebar nav a')
        .forEach(link => {
            link.addEventListener('click',closeMobileSidebar);
        });

    // Initial external data
    loadWeather();

    loadFireNews();

    // Automatic refresh
    setInterval(updateDate,60000);

    setInterval(loadWeather,15*60*1000);

    setInterval(loadFireNews,15*60*1000);

});
/* ==========================================
   EXPORT CALENDAR TO PDF
========================================== */

function exportCalendarPDF() {

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('PDF library is unavailable. Please check your internet connection.');
        return;
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    });

    const today = new Date();

    const events = calendarRecords.filter(item =>
        item.type === 'event'
    );

    const tasks = calendarRecords.filter(item =>
        item.type === 'task'
    );

    const birthdays = calendarRecords.filter(item =>
        item.type === 'birthday'
    );

    const green = [7, 92, 59];

    // COMPANY HEADER
    doc.setFillColor(...green);
    doc.rect(0, 0, 297, 35, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(19);
    doc.setFont('helvetica', 'bold');

    doc.text('LG CHEM TRADING AND MANUFACTURING', 14, 15);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    doc.text('Calendar & Schedule Management Report', 14, 24);

    doc.setFontSize(9);
    doc.text(
        'Generated: ' + today.toLocaleDateString('en-PH'),
        280,
        24,
        { align: 'right' }
    );

    // SUMMARY
    doc.setTextColor(35, 53, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');

    doc.text('REPORT SUMMARY', 14, 46);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    doc.text('Total Events: ' + events.length, 14, 54);
    doc.text('Total Tasks: ' + tasks.length, 85, 54);
    doc.text('Completed Tasks: ' + tasks.filter(t => t.completed).length, 150, 54);
    doc.text('Total Birthdays: ' + birthdays.length, 225, 54);

    // EVENTS TABLE
    let currentY = 66;

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('1. COMPANY EVENTS AND APPOINTMENTS', 14, currentY);

    doc.autoTable({
        startY: currentY + 5,
        head: [[
            'Event Title',
            'Date',
            'Start Time',
            'End Time',
            'Description'
        ]],
        body: events.length
            ? events.map(item => [
                item.title,
                formatCalendarDate(item.date),
                item.startTime || '-',
                item.endTime || '-',
                item.description || '-'
            ])
            : [['No events recorded', '-', '-', '-', '-']],
        theme: 'grid',
        headStyles: {
            fillColor: green,
            textColor: 255
        },
        styles: {
            fontSize: 8,
            cellPadding: 3,
            overflow: 'linebreak'
        },
        margin: { left: 14, right: 14 }
    });

    // TASKS TABLE
    currentY = doc.lastAutoTable.finalY + 13;

    if (currentY > 170) {
        doc.addPage();
        currentY = 20;
    }

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('2. TO-DO LIST AND TASKS', 14, currentY);

    doc.autoTable({
        startY: currentY + 5,
        head: [[
            'Task Title',
            'Target Date',
            'Priority',
            'Status',
            'Description'
        ]],
        body: tasks.length
            ? tasks.map(item => [
                item.title,
                item.date ? formatCalendarDate(item.date) : 'No target date',
                (item.priority || 'normal').toUpperCase(),
                item.completed ? 'Completed' : 'Pending',
                item.description || '-'
            ])
            : [['No tasks recorded', '-', '-', '-', '-']],
        theme: 'grid',
        headStyles: {
            fillColor: green,
            textColor: 255
        },
        styles: {
            fontSize: 8,
            cellPadding: 3,
            overflow: 'linebreak'
        },
        margin: { left: 14, right: 14 }
    });

    // BIRTHDAYS TABLE
    currentY = doc.lastAutoTable.finalY + 13;

    if (currentY > 170) {
        doc.addPage();
        currentY = 20;
    }

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('3. EMPLOYEE BIRTHDAYS', 14, currentY);

    doc.autoTable({
        startY: currentY + 5,
        head: [[
            'Employee / Celebrant',
            'Birthday',
            'Department',
            'Schedule'
        ]],
        body: birthdays.length
            ? birthdays.map(item => [
                item.title,
                formatCalendarDate(item.date),
                item.department || 'Not specified',
                'Annual Celebration'
            ])
            : [['No birthdays recorded', '-', '-', '-']],
        theme: 'grid',
        headStyles: {
            fillColor: green,
            textColor: 255
        },
        styles: {
            fontSize: 8,
            cellPadding: 3,
            overflow: 'linebreak'
        },
        margin: { left: 14, right: 14 }
    });

    // PAGE FOOTERS
    const pageCount = doc.internal.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);

        doc.setFontSize(8);
        doc.setTextColor(110, 120, 115);

        doc.text(
            'LG CHEM Trading and Manufacturing | Confidential Company Report',
            14,
            202
        );

        doc.text(
            `Page ${i} of ${pageCount}`,
            283,
            202,
            { align: 'right' }
        );
    }

    // DOWNLOAD PDF
    const filename =
        'LGCHEM_Calendar_Report_' +
        today.toISOString().slice(0, 10) +
        '.pdf';

    doc.save(filename);
}

// EXPORT BUTTON EVENT
$('addCalendarExport').addEventListener('click', exportCalendarPDF);
