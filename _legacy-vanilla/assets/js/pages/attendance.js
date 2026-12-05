/* =========================================
   CONFIGURATION
========================================= */

const ATTENDANCE_KEY = "lgchem_attendance_records";
const THEME_KEY = "lgchem_theme";

const LOGIN_PAGE = "../auth/login.html";

const DEPARTMENT = "Administration";

/* =========================================
   ELEMENT HELPERS
========================================= */

const $ = id => document.getElementById(id);

/* =========================================
   PHILIPPINE TIME
========================================= */

function getPhilippineDateParts() {

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const values = {};

    parts.forEach(part => {
        values[part.type] = part.value;
    });

    return {
        year: values.year,
        month: values.month,
        day: values.day,
        key: `${values.year}-${values.month}-${values.day}`
    };
}

function getPhilippineTime() {

    return new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(new Date());
}

function getPhilippineDateTime() {

    return new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(new Date());
}

function getTimeInMinutes(timestamp) {

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date(timestamp));

    const hour = Number(
        parts.find(p => p.type === "hour").value
    );

    const minute = Number(
        parts.find(p => p.type === "minute").value
    );

    return hour * 60 + minute;
}

/* =========================================
   ATTENDANCE STORAGE
========================================= */

function loadAttendance() {

    try {

        const data = localStorage.getItem(ATTENDANCE_KEY);

        if (!data) return [];

        const records = JSON.parse(data);

        if (!Array.isArray(records)) return [];

        return records.filter(record =>
            record &&
            typeof record === "object" &&
            typeof record.id === "string" &&
            typeof record.date === "string" &&
            typeof record.timeIn === "number"
        );

    } catch (error) {

        console.error("Attendance loading error:", error);

        alert("Unable to load attendance records.");

        return [];
    }
}

let attendanceRecords = loadAttendance();

function saveAttendance() {

    try {

        localStorage.setItem(
            ATTENDANCE_KEY,
            JSON.stringify(attendanceRecords)
        );

        return true;

    } catch (error) {

        console.error("Attendance saving error:", error);

        alert("Unable to save attendance records.");

        return false;
    }
}

/* =========================================
   FORMAT TIME
========================================= */

function formatTime(timestamp) {

    if (!timestamp) return "Not recorded";

    return new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(new Date(timestamp));
}

function calculateHours(timeIn, timeOut) {

    if (!timeIn || !timeOut || timeOut < timeIn) {
        return 0;
    }

    return (timeOut - timeIn) / 3600000;
}

function formatHours(hours) {

    return hours.toFixed(2) + " hours";
}

/* =========================================
   CLOCK
========================================= */

function updateClock() {

    $("philippineTime").textContent =
        getPhilippineTime();

    $("philippineDate").textContent =
        getPhilippineDateTime();
}

/* =========================================
   DATE CARD
========================================= */

function updateDate() {

    const now = new Date();

    $("month").textContent =
        new Intl.DateTimeFormat("en-PH", {
            timeZone: "Asia/Manila",
            month: "long",
            day: "numeric"
        }).format(now);

    $("year").textContent =
        new Intl.DateTimeFormat("en-PH", {
            timeZone: "Asia/Manila",
            year: "numeric"
        }).format(now);

    $("day").textContent =
        new Intl.DateTimeFormat("en-PH", {
            timeZone: "Asia/Manila",
            weekday: "long"
        }).format(now);

    $("footerYear").textContent =
        new Intl.DateTimeFormat("en-PH", {
            timeZone: "Asia/Manila",
            year: "numeric"
        }).format(now);
}

/* =========================================
   TODAY'S ATTENDANCE
========================================= */

function getTodayRecords() {

    const today = getPhilippineDateParts().key;

    return attendanceRecords.filter(record =>
        record.date === today
    );
}

function getOpenAttendance() {

    const todayRecords = getTodayRecords();

    return todayRecords.find(record =>
        !record.timeOut
    ) || null;
}

function updateAttendanceSummary() {

    const todayRecords = getTodayRecords();

    const latest = todayRecords.length
        ? todayRecords[todayRecords.length - 1]
        : null;

    const openRecord = getOpenAttendance();

    $("todayTimeIn").textContent =
        latest ? formatTime(latest.timeIn) : "Not recorded";

    $("todayTimeOut").textContent =
        latest && latest.timeOut
            ? formatTime(latest.timeOut)
            : "Not recorded";

    let totalHours = 0;

    todayRecords.forEach(record => {

        if (record.timeOut) {

            totalHours += calculateHours(
                record.timeIn,
                record.timeOut
            );
        }

    });

    // Include currently running session in the live total.
    if (openRecord) {

        totalHours += calculateHours(
            openRecord.timeIn,
            Date.now()
        );
    }

    $("todayHours").textContent =
        formatHours(totalHours);

    $("pendingTimeIn").textContent =
        latest
            ? formatTime(latest.timeIn)
            : "No time recorded";

    $("pendingTimeOut").textContent =
        latest && latest.timeOut
            ? formatTime(latest.timeOut)
            : "No time recorded";

    $("timeInButton").disabled = !!openRecord;

    $("timeOutButton").disabled = !openRecord;
}

/* =========================================
   TIME IN
========================================= */

function timeIn() {

    const today = getPhilippineDateParts().key;

    if (getOpenAttendance()) {

        alert("You already have an active Time In record.");

        return;
    }

    const now = Date.now();

    const record = {

        id: window.crypto?.randomUUID
            ? crypto.randomUUID()
            : "attendance-" + now + "-" + Math.random(),

        date: today,

        department: DEPARTMENT,

        timeIn: now,

        timeOut: null,

        status: "Present"

    };

    attendanceRecords.push(record);

    if (!saveAttendance()) {

        attendanceRecords.pop();

        return;
    }

    renderAttendance();

    alert(
        "Time In recorded successfully!\n\n" +
        "Philippine Time: " + formatTime(now)
    );
}

/* =========================================
   TIME OUT
========================================= */

function timeOut() {

    const record = getOpenAttendance();

    if (!record) {

        alert("Please record your Time In first.");

        return;
    }

    const now = Date.now();

    if (now < record.timeIn) {

        alert("Invalid Time Out.");

        return;
    }

    const previousTimeOut = record.timeOut;

    record.timeOut = now;

    if (!saveAttendance()) {

        record.timeOut = previousTimeOut;

        return;
    }

    renderAttendance();

    alert(
        "Time Out recorded successfully!\n\n" +
        "Time Out: " + formatTime(now) +
        "\nHours Worked: " +
        formatHours(calculateHours(record.timeIn, now))
    );
}

/* =========================================
   ATTENDANCE TABLE
========================================= */

function renderAttendance() {

    const tbody = $("attendanceTableBody");

    tbody.replaceChildren();

    const records = [...attendanceRecords].sort(
        (a, b) => b.timeIn - a.timeIn
    );

    if (records.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 7;

        cell.className = "empty-records";

        cell.textContent =
            "No attendance records saved yet.";

        row.appendChild(cell);

        tbody.appendChild(row);

    } else {

        records.forEach(record => {

            const row = document.createElement("tr");

            const values = [

                record.date,

                record.department || DEPARTMENT,

                record.id.slice(0, 8),

                formatTime(record.timeIn),

                record.timeOut
                    ? formatTime(record.timeOut)
                    : "Pending",

                record.timeOut
                    ? formatHours(
                        calculateHours(
                            record.timeIn,
                            record.timeOut
                        )
                    )
                    : "In progress",

                record.timeOut
                    ? "Completed"
                    : "Active"

            ];

            values.forEach((value, index) => {

                const cell = document.createElement("td");

                if (index === 6) {

                    const badge = document.createElement("span");

                    badge.className = "attendance-status";

                    badge.textContent = value;

                    cell.appendChild(badge);

                } else {

                    cell.textContent = value;

                }

                row.appendChild(cell);

            });

            tbody.appendChild(row);

        });

    }

    $("attendanceCount").textContent =
        "Showing " + records.length +
        " attendance records";

    updateAttendanceSummary();
}

/* =========================================
   EXPORT ATTENDANCE CSV
========================================= */

function exportAttendance() {

    if (attendanceRecords.length === 0) {

        alert("There are no attendance records to export.");

        return;
    }

    const headers = [

        "Date",
        "Department",
        "Session ID",
        "Time In",
        "Time Out",
        "Hours Worked",
        "Status"

    ];

    function escapeCSV(value) {

        return '"' +
            String(value ?? "").replace(/"/g, '""') +
            '"';
    }

    const rows = attendanceRecords.map(record => [

        record.date,

        record.department || DEPARTMENT,

        record.id,

        formatTime(record.timeIn),

        record.timeOut
            ? formatTime(record.timeOut)
            : "Pending",

        record.timeOut
            ? calculateHours(
                record.timeIn,
                record.timeOut
            ).toFixed(2)
            : "In progress",

        record.timeOut ? "Completed" : "Active"

    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "LG_CHEM_Attendance_" +
        getPhilippineDateParts().key +
        ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* =========================================
   SIDEBAR
========================================= */

function toggleSidebar() {

    const sidebar = $("sidebar");

    const main = $("main");

    const button = $("sidebarToggle");

    if (window.innerWidth <= 900) {

        sidebar.classList.toggle("open");

        button.setAttribute(
            "aria-expanded",
            sidebar.classList.contains("open")
        );

    } else {

        sidebar.classList.toggle("collapsed");

        main.classList.toggle("expanded");

        button.setAttribute(
            "aria-expanded",
            !sidebar.classList.contains("collapsed")
        );
    }
}

$("sidebarToggle").addEventListener(
    "click",
    toggleSidebar
);

document.addEventListener("click", event => {

    const sidebar = $("sidebar");

    if (
        window.innerWidth <= 900 &&
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !$("sidebarToggle").contains(event.target)
    ) {

        sidebar.classList.remove("open");

        $("sidebarToggle").setAttribute(
            "aria-expanded",
            "false"
        );
    }
});

$("sidebar").querySelectorAll("nav a").forEach(link => {

    link.addEventListener("click", () => {

        if (window.innerWidth <= 900) {

            $("sidebar").classList.remove("open");

            $("sidebarToggle").setAttribute(
                "aria-expanded",
                "false"
            );
        }
    });

});

/* =========================================
   DARK MODE
========================================= */

function applyTheme(isDark) {

    document.body.classList.toggle("dark", isDark);

    const icon = $("themeToggle").querySelector("i");

    icon.className = isDark
        ? "fa-solid fa-sun"
        : "fa-solid fa-moon";

    $("themeToggle").title = isDark
        ? "Light mode"
        : "Dark mode";
}

function toggleTheme() {

    const isDark =
        !document.body.classList.contains("dark");

    applyTheme(isDark);

    try {

        localStorage.setItem(
            THEME_KEY,
            String(isDark)
        );

    } catch (error) {

        console.error("Theme error:", error);
    }
}

$("themeToggle").addEventListener(
    "click",
    toggleTheme
);

try {

    applyTheme(
        localStorage.getItem(THEME_KEY) === "true"
    );

} catch (error) {

    applyTheme(false);
}

/* =========================================
   PROFILE DROPDOWN
========================================= */

function closeProfileMenu() {

    $("profileDropdown").classList.remove("show");

    $("profileButton").setAttribute(
        "aria-expanded",
        "false"
    );
}

$("profileButton").addEventListener("click", event => {

    event.stopPropagation();

    const dropdown = $("profileDropdown");

    dropdown.classList.toggle("show");

    $("profileButton").setAttribute(
        "aria-expanded",
        dropdown.classList.contains("show")
    );
});

document.addEventListener("click", event => {

    if (!event.target.closest(".profile-container")) {

        closeProfileMenu();
    }
});

/* =========================================
   LOGOUT
========================================= */

function logout() {

    if (!confirm("Are you sure you want to logout?")) {
        return;
    }

    try {

        sessionStorage.removeItem("lgchem_current_user");

    } catch (error) {

        console.error("Session error:", error);
    }

    window.location.replace(LOGIN_PAGE);
}

$("logoutButton").addEventListener("click", logout);

/* =========================================
   KEYBOARD
========================================= */

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeProfileMenu();

        $("sidebar").classList.remove("open");

        $("sidebarToggle").setAttribute(
            "aria-expanded",
            "false"
        );
    }
});

/* =========================================
   WEATHER FORECAST
   OPEN-METEO API
========================================= */

function weatherDescription(code) {

    const conditions = {

        0: ["Clear sky", "fa-sun"],
        1: ["Mainly clear", "fa-sun"],
        2: ["Partly cloudy", "fa-cloud-sun"],
        3: ["Overcast", "fa-cloud"],
        45: ["Fog", "fa-smog"],
        48: ["Rime fog", "fa-smog"],
        51: ["Light drizzle", "fa-cloud-rain"],
        53: ["Drizzle", "fa-cloud-rain"],
        55: ["Heavy drizzle", "fa-cloud-showers-heavy"],
        61: ["Light rain", "fa-cloud-rain"],
        63: ["Rain", "fa-cloud-rain"],
        65: ["Heavy rain", "fa-cloud-showers-heavy"],
        71: ["Light snow", "fa-snowflake"],
        73: ["Snow", "fa-snowflake"],
        75: ["Heavy snow", "fa-snowflake"],
        80: ["Rain showers", "fa-cloud-showers-heavy"],
        81: ["Rain showers", "fa-cloud-showers-heavy"],
        82: ["Heavy showers", "fa-cloud-showers-heavy"],
        95: ["Thunderstorm", "fa-cloud-bolt"],
        96: ["Thunderstorm with hail", "fa-cloud-bolt"],
        99: ["Severe thunderstorm", "fa-cloud-bolt"]

    };

    return conditions[code] || [
        "Weather conditions",
        "fa-cloud"
    ];
}

async function loadWeather() {

    const currentBox = $("weatherCurrent");

    const forecastBox = $("weatherForecast");

    const detailsBox = $("weatherDetails");

    const updatedBox = $("weatherUpdated");

    const refreshButton = $("weatherRefresh");

    refreshButton.disabled = true;

    refreshButton.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i>';

    const url =
        "https://api.open-meteo.com/v1/forecast?" +
        "latitude=14.424624&longitude=121.045152" +
        "&current=temperature_2m,relative_humidity_2m," +
        "apparent_temperature,is_day,precipitation," +
        "weather_code,wind_speed_10m" +
        "&daily=weather_code,temperature_2m_max," +
        "temperature_2m_min,precipitation_probability_max" +
        "&forecast_days=5&timezone=Asia%2FManila";

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather service unavailable.");
        }

        const data = await response.json();

        if (!data.current || !data.daily) {
            throw new Error("Incomplete weather data.");
        }

        const current = data.current;

        const condition = weatherDescription(
            current.weather_code
        );

        const icon = current.is_day
            ? condition[1]
            : "fa-moon";

        const main = currentBox.querySelector(
            ".weather-current-main"
        );

        main.replaceChildren();

        const iconElement = document.createElement("span");

        iconElement.className = "weather-icon";

        const weatherIcon = document.createElement("i");

        weatherIcon.className = "fa-solid " + icon;

        iconElement.appendChild(weatherIcon);

        const information = document.createElement("div");

        const temperature = document.createElement("div");

        temperature.className = "weather-temp";

        temperature.textContent =
            Math.round(current.temperature_2m) + "°C";

        const description = document.createElement("div");

        description.className = "weather-condition";

        description.textContent = condition[0];

        const feels = document.createElement("div");

        feels.className = "weather-feels";

        feels.textContent =
            "Feels like " +
            Math.round(current.apparent_temperature) +
            "°C";

        information.append(
            temperature,
            description,
            feels
        );

        main.append(iconElement, information);

        /* DETAILS */

        const details = [

            {
                icon: "fa-droplet",
                value: current.relative_humidity_2m + "%",
                label: "Humidity"
            },

            {
                icon: "fa-wind",
                value: Math.round(current.wind_speed_10m) + " km/h",
                label: "Wind"
            },

            {
                icon: "fa-cloud-rain",
                value: (current.precipitation ?? 0) + " mm",
                label: "Precipitation"
            }

        ];

        detailsBox.replaceChildren();

        details.forEach(item => {

            const box = document.createElement("div");

            box.className = "weather-detail";

            const icon = document.createElement("i");

            icon.className = "fa-solid " + item.icon;

            const value = document.createElement("strong");

            value.textContent = item.value;

            const label = document.createElement("span");

            label.textContent = item.label;

            box.append(icon, value, label);

            detailsBox.appendChild(box);

        });

        /* FIVE DAY FORECAST */

        forecastBox.replaceChildren();

        data.daily.time.forEach((date, index) => {

            const day = new Date(date + "T12:00:00");

            const label = index === 0
                ? "Today"
                : day.toLocaleDateString("en-PH", {
                    weekday: "short",
                    timeZone: "Asia/Manila"
                });

            const forecastCondition = weatherDescription(
                data.daily.weather_code[index]
            );

            const item = document.createElement("div");

            item.className = "weather-forecast-day";

            const dayName = document.createElement("span");

            dayName.textContent = index === 0
                ? label
                : label + " · " +
                    day.toLocaleDateString("en-PH", {
                        month: "short",
                        day: "numeric",
                        timeZone: "Asia/Manila"
                    });

            const weatherIconElement =
                document.createElement("span");

            weatherIconElement.className = "forecast-icon";

            weatherIconElement.title = forecastCondition[0];

            const icon = document.createElement("i");

            icon.className =
                "fa-solid " + forecastCondition[1];

            weatherIconElement.appendChild(icon);

            const temperature = document.createElement("span");

            temperature.className = "forecast-temp";

            temperature.textContent =
                Math.round(data.daily.temperature_2m_max[index]) +
                "° / " +
                Math.round(data.daily.temperature_2m_min[index]) +
                "°";

            item.append(
                dayName,
                weatherIconElement,
                temperature
            );

            const rain =
                data.daily.precipitation_probability_max[index];

            if (rain !== null && rain !== undefined) {
                item.title = "Rain chance: " + rain + "%";
            }

            forecastBox.appendChild(item);

        });

        updatedBox.textContent =
            "Updated " +
            new Date(current.time).toLocaleTimeString("en-PH", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: "Asia/Manila"
            }) +
            " · Forecast by Open-Meteo";

    } catch (error) {

        console.error("Weather error:", error);

        currentBox.querySelector(
            ".weather-current-main"
        ).innerHTML = `
            <span class="weather-icon">
                <i class="fa-solid fa-cloud"></i>
            </span>
            <div>
                <div class="weather-condition">
                    Weather unavailable
                </div>
                <div class="weather-feels">
                    Please try again.
                </div>
            </div>
        `;

        forecastBox.innerHTML = `
            <p class="weather-error">
                Unable to load weather forecast.
                Please check your internet connection.
            </p>
        `;

        updatedBox.textContent =
            "Weather data could not be retrieved.";

    } finally {

        refreshButton.disabled = false;

        refreshButton.innerHTML =
            '<i class="fa-solid fa-rotate"></i>';
    }
}

$("weatherRefresh").addEventListener(
    "click",
    loadWeather
);

/* =========================================
   DAILY FIRE NEWS
========================================= */

async function loadFireNews() {

    const container = $("fireNewsList");

    container.innerHTML = `
        <p class="news-loading">
            <i class="fa-solid fa-spinner fa-spin"></i>
            Loading latest fire news...
        </p>
    `;

    const query = encodeURIComponent(
        "fire incident OR fire accident OR wildfire OR " +
        "fire safety OR fire prevention OR fire department"
    );

    const rssUrl =
        "https://news.google.com/rss/search?q=" +
        query +
        "&hl=en-PH&gl=PH&ceid=PH:en";

    const apiUrl =
        "https://api.rss2json.com/v1/api.json?rss_url=" +
        encodeURIComponent(rssUrl);

    try {

        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Unable to retrieve news.");
        }

        const data = await response.json();

        if (
            data.status !== "ok" ||
            !Array.isArray(data.items) ||
            data.items.length === 0
        ) {
            throw new Error("No articles available.");
        }

        container.replaceChildren();

        data.items.slice(0, 5).forEach(article => {

            const item = document.createElement("div");

            item.className = "fire-news-item";

            const link = document.createElement("a");

            link.href = article.link;

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            link.textContent =
                article.title || "Untitled article";

            const meta = document.createElement("div");

            meta.className = "fire-news-meta";

            const date = new Date(article.pubDate);

            meta.textContent = isNaN(date.getTime())
                ? "Publication date unavailable"
                : date.toLocaleString("en-PH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Manila"
                });

            item.append(link, meta);

            container.appendChild(item);

        });

    } catch (error) {

        console.error("Fire news error:", error);

        container.innerHTML = `
            <p class="news-error">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Unable to load fire news right now.
                Check your internet connection.
            </p>
        `;
    }
}

/* =========================================
   EVENT LISTENERS
========================================= */

$("timeInButton").addEventListener(
    "click",
    timeIn
);

$("timeOutButton").addEventListener(
    "click",
    timeOut
);

$("exportAttendanceButton").addEventListener(
    "click",
    exportAttendance
);

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {

    updateClock();

    updateDate();

    renderAttendance();

    loadWeather();

    loadFireNews();

    // Refresh clock and live working hours.
    setInterval(() => {

        updateClock();

        updateAttendanceSummary();

    }, 1000);

    // Refresh weather every 15 minutes.
    setInterval(loadWeather, 15 * 60 * 1000);

    // Refresh fire news every 15 minutes.
    setInterval(loadFireNews, 15 * 60 * 1000);
}

initializePage();
