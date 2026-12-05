/* =====================================
   CONFIGURATION
===================================== */

const ACCOUNT_STORAGE_KEY = "lgchem_user_accounts";
const THEME_KEY = "lgchem_theme";

// Change this if your login HTML file has another filename.
const LOGIN_PAGE = "../auth/login.html";

const VALID_ROLES = [
    "Administrator",
    "Manager",
    "Staff",
    "Employee"
];

const VALID_STATUSES = [
    "Active",
    "Pending",
    "Deactivated"
];

/* =====================================
   ACCOUNT STORAGE
===================================== */

function createAccountId() {

    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return "account-" + Date.now() + "-" +
        Math.random().toString(16).slice(2);
}

function loadAccounts() {

    try {

        const saved = localStorage.getItem(ACCOUNT_STORAGE_KEY);

        if (!saved) return [];

        const parsed = JSON.parse(saved);

        if (!Array.isArray(parsed)) return [];

        return parsed
            .filter(account =>
                account && typeof account === "object"
            )
            .map(account => ({

                id: String(account.id || createAccountId()),

                fullName: String(account.fullName || ""),

                username: String(account.username || ""),

                email: String(account.email || ""),

                role: VALID_ROLES.includes(account.role)
                    ? account.role
                    : "Employee",

                status: VALID_STATUSES.includes(account.status)
                    ? account.status
                    : "Pending",

                dateCreated: String(account.dateCreated || "")

            }));

    } catch (error) {

        console.error("Account loading error:", error);

        alert("Unable to read account information from browser storage.");

        return [];
    }
}

let accounts = loadAccounts();

function saveAccounts() {

    try {

        localStorage.setItem(
            ACCOUNT_STORAGE_KEY,
            JSON.stringify(accounts)
        );

        return true;

    } catch (error) {

        console.error("Account saving error:", error);

        alert(
            "Unable to save account information. " +
            "Please check your browser storage."
        );

        return false;
    }
}

/* =====================================
   SIDEBAR
===================================== */

function toggleSidebar() {

    const sidebar = document.getElementById("sidebar");

    const main = document.getElementById("main");

    const button = document.getElementById("sidebarToggle");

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

document.querySelectorAll("#sidebar nav a").forEach(link => {

    link.addEventListener("click", function() {

        if (window.innerWidth <= 900) {

            document.getElementById("sidebar").classList.remove("open");

            document.getElementById("sidebarToggle")
                .setAttribute("aria-expanded", "false");
        }
    });

});

document.addEventListener("click", function(event) {

    const sidebar = document.getElementById("sidebar");

    const button = document.getElementById("sidebarToggle");

    if (
        window.innerWidth <= 900 &&
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !button.contains(event.target)
    ) {

        sidebar.classList.remove("open");

        button.setAttribute("aria-expanded", "false");
    }

});

/* =====================================
   DARK MODE
===================================== */

function applyTheme(isDark) {

    document.body.classList.toggle("dark", isDark);

    const icon = document.querySelector(
        ".top-actions > button i"
    );

    if (icon) {

        icon.className = isDark
            ? "fa-solid fa-sun"
            : "fa-solid fa-moon";
    }
}

function toggleTheme() {

    const isDark = !document.body.classList.contains("dark");

    applyTheme(isDark);

    try {

        localStorage.setItem(
            THEME_KEY,
            isDark ? "true" : "false"
        );

    } catch (error) {

        console.error("Theme saving error:", error);
    }
}

try {

    applyTheme(
        localStorage.getItem(THEME_KEY) === "true"
    );

} catch (error) {

    console.error("Theme loading error:", error);
}

/* =====================================
   PROFILE DROPDOWN
===================================== */

function toggleProfileMenu(event) {

    event.stopPropagation();

    const dropdown = document.getElementById("profileDropdown");

    const button = document.getElementById("profileButton");

    dropdown.classList.toggle("show");

    button.setAttribute(
        "aria-expanded",
        dropdown.classList.contains("show")
    );
}

function closeProfileMenu() {

    document.getElementById("profileDropdown")
        .classList.remove("show");

    document.getElementById("profileButton")
        .setAttribute("aria-expanded", "false");
}

document.addEventListener("click", function(event) {

    if (
        event.target instanceof Element &&
        !event.target.closest(".profile-container")
    ) {

        closeProfileMenu();
    }
});

/* =========================================
   LOGOUT
========================================= */

function logout() {
    // Clear the active user session, then return to the login page.
    try {
        sessionStorage.removeItem("lgchem_current_user");
    } catch (error) {
        console.warn("Unable to clear the current session.", error);
    }

    // The admin page is expected to be inside its admin folder,
    // while the login folder is one level above it.
    window.location.replace(LOGIN_PAGE);
}

/* =====================================
   DATE
===================================== */

function updateDate() {

    const now = new Date();

    document.getElementById("month").textContent =
        now.toLocaleDateString("en-PH", {
            month: "long",
            day: "numeric"
        });

    document.getElementById("year").textContent =
        now.getFullYear();

    document.getElementById("day").textContent =
        now.toLocaleDateString("en-PH", {
            weekday: "long"
        });

    document.getElementById("footerYear").textContent =
        now.getFullYear();
}

/* =====================================
   ACCOUNT SUMMARY
===================================== */

function updateAccountSummary() {

    const total = accounts.length;

    const active = accounts.filter(
        account => account.status === "Active"
    ).length;

    const pending = accounts.filter(
        account => account.status === "Pending"
    ).length;

    const deactivated = accounts.filter(
        account => account.status === "Deactivated"
    ).length;

    document.getElementById("totalAccounts").textContent = total;

    document.getElementById("activeAccounts").textContent = active;

    document.getElementById("pendingAccounts").textContent = pending;

    document.getElementById("deactivatedAccounts").textContent = deactivated;
}

/* =====================================
   ACCOUNT TABLE
===================================== */

function renderAccounts() {

    const tableBody = document.getElementById("accountTableBody");

    const searchValue = document.getElementById("accountSearch")
        .value.trim().toLowerCase();

    const roleFilter = document.getElementById("accountRoleFilter").value;

    const statusFilter = document.getElementById("accountStatusFilter").value;

    const filteredAccounts = accounts.filter(account => {

        const matchesSearch =
            account.fullName.toLowerCase().includes(searchValue) ||
            account.username.toLowerCase().includes(searchValue) ||
            account.email.toLowerCase().includes(searchValue);

        const matchesRole =
            roleFilter === "all" || account.role === roleFilter;

        const matchesStatus =
            statusFilter === "all" || account.status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });

    tableBody.replaceChildren();

    if (filteredAccounts.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.style.textAlign = "center";

        cell.style.padding = "25px";

        cell.textContent = accounts.length === 0
            ? "No accounts have been added yet."
            : "No matching accounts found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

    } else {

        filteredAccounts.forEach(account => {

            const row = document.createElement("tr");

            // ACCOUNT INFORMATION

            const informationCell = document.createElement("td");

            const name = document.createElement("span");

            name.className = "account-name";

            name.textContent = account.fullName;

            const email = document.createElement("span");

            email.className = "account-email";

            email.textContent = account.email;

            informationCell.append(name, email);

            // USERNAME

            const usernameCell = document.createElement("td");

            usernameCell.textContent = account.username;

            // ROLE

            const roleCell = document.createElement("td");

            roleCell.textContent = account.role;

            // DATE CREATED

            const dateCell = document.createElement("td");

            dateCell.textContent = account.dateCreated;

            // STATUS

            const statusCell = document.createElement("td");

            const badge = document.createElement("span");

            badge.className =
                "account-status status-" +
                account.status.toLowerCase();

            badge.textContent = account.status;

            statusCell.appendChild(badge);

            // ACTIONS

            const actionsCell = document.createElement("td");

            actionsCell.className = "account-actions-cell";

            const editButton = document.createElement("button");

            editButton.type = "button";

            editButton.className = "edit-account-btn";

            editButton.title = "Edit account";

            editButton.setAttribute("aria-label", "Edit account");

            editButton.innerHTML =
                '<i class="fa-solid fa-pen"></i>';

            editButton.addEventListener("click", function() {

                editAccount(account.id);

            });

            const toggleButton = document.createElement("button");

            toggleButton.type = "button";

            toggleButton.className = "toggle-account-btn";

            toggleButton.title = "Change account status";

            toggleButton.setAttribute(
                "aria-label",
                "Change account status"
            );

            toggleButton.innerHTML =
                '<i class="fa-solid fa-power-off"></i>';

            toggleButton.addEventListener("click", function() {

                toggleAccountStatus(account.id);

            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";

            deleteButton.className = "delete-account-btn";

            deleteButton.title = "Delete account";

            deleteButton.setAttribute(
                "aria-label",
                "Delete account"
            );

            deleteButton.innerHTML =
                '<i class="fa-solid fa-trash"></i>';

            deleteButton.addEventListener("click", function() {

                deleteAccount(account.id);

            });

            actionsCell.append(
                editButton,
                toggleButton,
                deleteButton
            );

            row.append(
                informationCell,
                usernameCell,
                roleCell,
                dateCell,
                statusCell,
                actionsCell
            );

            tableBody.appendChild(row);

        });

    }

    document.getElementById("accountCount").textContent =
        "Showing " + filteredAccounts.length +
        " of " + accounts.length + " accounts";

    updateAccountSummary();
}

/* =====================================
   ACCOUNT MODAL
===================================== */

function openAccountModal() {

    document.getElementById("accountForm").reset();

    document.getElementById("accountId").value = "";

    document.getElementById("accountModalTitle").innerHTML =
        '<i class="fa-solid fa-user-plus"></i> Add New Account';

    document.getElementById("accountModal").classList.add("show");

    document.body.style.overflow = "hidden";

    document.getElementById("accountFullName").focus();
}

function closeAccountModal() {

    document.getElementById("accountModal").classList.remove("show");

    document.getElementById("accountForm").reset();

    document.getElementById("accountId").value = "";

    document.body.style.overflow = "";
}

function clearAccountForm() {

    const id = document.getElementById("accountId").value;

    document.getElementById("accountForm").reset();

    document.getElementById("accountId").value = id;

    document.getElementById("accountFullName").focus();
}

/* =====================================
   ADD AND UPDATE ACCOUNT
===================================== */

document.getElementById("accountForm")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    const id = document.getElementById("accountId").value;

    const fullName = document.getElementById("accountFullName")
        .value.trim();

    const username = document.getElementById("accountUsername")
        .value.trim();

    const email = document.getElementById("accountEmail")
        .value.trim();

    const role = document.getElementById("accountRole").value;

    const status = document.getElementById("accountStatus").value;

    if (!fullName || !username || !email || !role || !status) {

        alert("Please complete all required fields.");

        return;
    }

    if (!VALID_ROLES.includes(role) || !VALID_STATUSES.includes(status)) {

        alert("Please select a valid account role and status.");

        return;
    }

    // CHECK DUPLICATE USERNAME AND EMAIL

    const duplicate = accounts.some(account => {

        if (account.id === id) return false;

        return (
            account.username.toLowerCase() === username.toLowerCase() ||
            account.email.toLowerCase() === email.toLowerCase()
        );

    });

    if (duplicate) {

        alert("Username or email address already exists.");

        return;
    }

    // UPDATE EXISTING ACCOUNT

    if (id) {

        const index = accounts.findIndex(
            account => account.id === id
        );

        if (index === -1) {

            alert("Account could not be found.");

            return;
        }

        const previousAccount = { ...accounts[index] };

        accounts[index] = {

            ...accounts[index],

            fullName,
            username,
            email,
            role,
            status

        };

        if (!saveAccounts()) {

            accounts[index] = previousAccount;

            return;
        }

        alert("Account updated successfully!");

    } else {

        // CREATE NEW ACCOUNT

        const newAccount = {

            id: createAccountId(),

            fullName,

            username,

            email,

            role,

            status,

            dateCreated: new Date().toLocaleDateString("en-PH")

        };

        accounts.push(newAccount);

        if (!saveAccounts()) {

            accounts.pop();

            return;
        }

        alert("New account added successfully!");
    }

    closeAccountModal();

    renderAccounts();

});

/* =====================================
   EDIT ACCOUNT
===================================== */

function editAccount(id) {

    const account = accounts.find(
        item => item.id === id
    );

    if (!account) {

        alert("Account not found.");

        return;
    }

    document.getElementById("accountId").value = account.id;

    document.getElementById("accountFullName").value =
        account.fullName;

    document.getElementById("accountUsername").value =
        account.username;

    document.getElementById("accountEmail").value =
        account.email;

    document.getElementById("accountRole").value =
        account.role;

    document.getElementById("accountStatus").value =
        account.status;

    document.getElementById("accountModalTitle").innerHTML =
        '<i class="fa-solid fa-user-pen"></i> Edit Account';

    document.getElementById("accountModal").classList.add("show");

    document.body.style.overflow = "hidden";

    document.getElementById("accountFullName").focus();
}

/* =====================================
   ACTIVATE / DEACTIVATE
===================================== */

function toggleAccountStatus(id) {

    const account = accounts.find(
        item => item.id === id
    );

    if (!account) {

        alert("Account not found.");

        return;
    }

    const previousStatus = account.status;

    account.status = account.status === "Active"
        ? "Deactivated"
        : "Active";

    if (!saveAccounts()) {

        account.status = previousStatus;

        return;
    }

    renderAccounts();

    alert(
        "Account status changed to " +
        account.status + "."
    );
}

/* =====================================
   DELETE ACCOUNT
===================================== */

function deleteAccount(id) {

    const accountIndex = accounts.findIndex(
        item => item.id === id
    );

    if (accountIndex === -1) return;

    const account = accounts[accountIndex];

    const confirmed = confirm(
        "Are you sure you want to delete the account of " +
        account.fullName + "?"
    );

    if (!confirmed) return;

    const deletedAccount = accounts.splice(
        accountIndex,
        1
    )[0];

    if (!saveAccounts()) {

        accounts.splice(
            accountIndex,
            0,
            deletedAccount
        );

        return;
    }

    renderAccounts();

    alert("Account deleted successfully.");
}

/* =====================================
   EXPORT CSV
===================================== */

function exportAccounts() {

    if (accounts.length === 0) {

        alert("There are no accounts available to export.");

        return;
    }

    const headers = [
        "Full Name",
        "Username",
        "Email",
        "Role",
        "Date Created",
        "Status"
    ];

    function escapeCSV(value) {

        return '"' +
            String(value ?? "").replace(/"/g, '""') +
            '"';
    }

    const rows = accounts.map(account => [

        account.fullName,

        account.username,

        account.email,

        account.role,

        account.dateCreated,

        account.status

    ]);

    const csvContent = [

        headers,

        ...rows

    ].map(row =>

        row.map(escapeCSV).join(",")

    ).join("\r\n");

    const blob = new Blob(

        ["\uFEFF" + csvContent],

        { type: "text/csv;charset=utf-8;" }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    const today = new Date().toISOString().slice(0,10);

    link.href = url;

    link.download =
        "LG_CHEM_Account_Report_" + today + ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);

    alert("Account data exported successfully!");
}

/* =====================================
   MODAL EVENTS
===================================== */

document.getElementById("accountModal")
    .addEventListener("click", function(event) {

        if (event.target === this) {

            closeAccountModal();
        }

    });

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        closeAccountModal();

        closeProfileMenu();

        const sidebar = document.getElementById("sidebar");

        if (sidebar.classList.contains("open")) {

            sidebar.classList.remove("open");

            document.getElementById("sidebarToggle")
                .setAttribute("aria-expanded", "false");
        }
    }

});

/* =====================================
   WEATHER FORECAST
   OPEN-METEO API
===================================== */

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

    const currentBox = document.getElementById("weatherCurrent");

    const forecastBox = document.getElementById("weatherForecast");

    const detailsBox = document.getElementById("weatherDetails");

    const updatedBox = document.getElementById("weatherUpdated");

    if (!currentBox || !forecastBox) return;

    const refreshButton = currentBox.querySelector(".weather-refresh");

    if (refreshButton) {

        refreshButton.disabled = true;

        refreshButton.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i>';
    }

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

        const currentMain = currentBox.querySelector(
            ".weather-current-main"
        );

        currentMain.replaceChildren();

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

        currentMain.append(
            iconElement,
            information
        );

        // WEATHER DETAILS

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

        // FIVE-DAY FORECAST

        forecastBox.replaceChildren();

        data.daily.time.forEach((date, index) => {

            const day = new Date(date + "T12:00:00");

            const label = index === 0
                ? "Today"
                : day.toLocaleDateString("en-PH", {
                    weekday: "short"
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
                        day: "numeric"
                    });

            const weatherIconElement = document.createElement("span");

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

        const timestamp = new Date(current.time);

        updatedBox.textContent =
            "Updated " +
            timestamp.toLocaleTimeString("en-PH", {
                hour: "numeric",
                minute: "2-digit"
            }) +
            " · Forecast by Open-Meteo";

    } catch (error) {

        console.error("Weather error:", error);

        const currentMain = currentBox.querySelector(
            ".weather-current-main"
        );

        currentMain.innerHTML = `
            <span class="weather-icon">
                <i class="fa-solid fa-cloud"></i>
            </span>
            <div>
                <div class="weather-condition">Weather unavailable</div>
                <div class="weather-feels">Please try again.</div>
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

        if (refreshButton) {

            refreshButton.disabled = false;

            refreshButton.innerHTML =
                '<i class="fa-solid fa-rotate"></i>';
        }
    }
}

/* =====================================
   DAILY FIRE NEWS
===================================== */

async function loadFireNews() {

    const newsContainer = document.getElementById("fireNewsList");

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

    newsContainer.innerHTML = `
        <p class="news-loading">
            <i class="fa-solid fa-spinner fa-spin"></i>
            Loading latest fire news...
        </p>
    `;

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

        newsContainer.replaceChildren();

        data.items.slice(0, 5).forEach(article => {

            const newsItem = document.createElement("div");

            newsItem.className = "fire-news-item";

            const link = document.createElement("a");

            link.href = article.link;

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            link.textContent = article.title || "Untitled article";

            const meta = document.createElement("div");

            meta.className = "fire-news-meta";

            const date = new Date(article.pubDate);

            meta.textContent = isNaN(date.getTime())
                ? "Publication date unavailable"
                : date.toLocaleString("en-PH", {
                    dateStyle: "medium",
                    timeStyle: "short"
                });

            newsItem.append(link, meta);

            newsContainer.appendChild(newsItem);

        });

    } catch (error) {

        console.error("Fire news error:", error);

        newsContainer.innerHTML = `
            <p class="news-error">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Unable to load fire news right now.
                <br>
                Check your internet connection or try again later.
            </p>
        `;
    }
}

/* =====================================
   AUTOMATIC REFRESH
===================================== */

loadWeather();

loadFireNews();

setInterval(loadWeather, 15 * 60 * 1000);

setInterval(loadFireNews, 15 * 60 * 1000);

/* =====================================
   INITIALIZE PAGE
===================================== */

updateDate();

renderAccounts();

// The profile button already uses its inline toggleProfileMenu(event) handler.
document.getElementById("logoutButton")
    .addEventListener("click", logout);
