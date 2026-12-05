"use strict";

/* Shared storage keys: these must match the login page. */
const HISTORY_KEY = "lgchem_login_logout_history";
const CURRENT_USER_KEY = "lgchem_current_user";
const SESSION_ID_KEY = "lgchem_active_session";
const THEME_KEY = "lgchem_theme";
const LOGIN_PAGE = "../auth/login.html";
const $ = id => document.getElementById(id);

/* Philippine date and time */
function phDateTime(timestamp = Date.now()) {
 return new Intl.DateTimeFormat("en-PH", {
  timeZone:"Asia/Manila",year:"numeric",month:"long",day:"numeric",
  hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true
 }).format(new Date(timestamp));
}
function phYear() {
 return new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",year:"numeric"}).format(new Date());
}
function updateDateCard() {
 const now = new Date();
 $("month").textContent = new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",month:"long",day:"numeric"}).format(now);
 $("year").textContent = phYear();
 $("day").textContent = new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",weekday:"long"}).format(now);
 $("footerYear").textContent = phYear();
}

/* History storage */
function loadHistory() {
 try {
  const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  return Array.isArray(parsed) ? parsed.filter(item => item && typeof item === "object") : [];
 } catch (error) {
  console.error("Unable to read login history:",error);
  return [];
 }
}
function saveHistory(records) {
 try { localStorage.setItem(HISTORY_KEY,JSON.stringify(records)); return true; }
 catch(error) { console.error("Unable to save login history:",error); alert("Unable to save account history. Check browser storage."); return false; }
}
function getCurrentUser() {
 try {
  const raw = sessionStorage.getItem(CURRENT_USER_KEY);
  if(!raw) return null;
  const user = JSON.parse(raw);
  if(!user || typeof user !== "object") return null;
  return {
   id:String(user.id || user.userId || user.accountId || user.email || user.username || "unknown"),
   name:user.fullName || user.name || user.username || "Unknown Account",
   username:user.username || user.userName || "",
   email:user.email || user.gmail || user.emailAddress || "",
   role:normalizeRole(user.role || user.accountRole || user.userRole || "Employee")
  };
 } catch(error) { console.error("Current account error:",error); return null; }
}
function normalizeRole(role) {
 const value = String(role || "Employee").trim().toLowerCase();
 const roles = {administrator:"Administrator",admin:"Administrator",manager:"Manager",staff:"Staff",employee:"Employee"};
 return roles[value] || (value ? value.charAt(0).toUpperCase()+value.slice(1) : "Employee");
}
function generateSessionId() {
 return window.crypto && typeof window.crypto.randomUUID === "function"
  ? window.crypto.randomUUID()
  : "SESSION-" + Date.now() + "-" + Math.random().toString(36).slice(2,10);
}

/* Called by the login page only after credentials are verified. */
function recordLogin(userData) {
 if(!userData || typeof userData !== "object") return false;
 const sessionId = generateSessionId();
 const now = Date.now();
 const record = {
  id:generateSessionId(),sessionId,
  accountId:String(userData.id || userData.userId || userData.accountId || userData.email || userData.username || "unknown"),
  name:userData.fullName || userData.name || userData.username || "Unknown Account",
  username:userData.username || userData.userName || "",
  email:userData.email || userData.gmail || userData.emailAddress || "",
  role:normalizeRole(userData.role || userData.accountRole || userData.userRole),
  action:"LOGIN",timestamp:now,dateTime:phDateTime(now)
 };
 const records = loadHistory();
 records.push(record);
 if(!saveHistory(records)) return false;
 try { sessionStorage.setItem(SESSION_ID_KEY,sessionId); } catch(error) { console.error(error); }
 return true;
}
function recordLogout() {
 const user = getCurrentUser();
 let sessionId = null;
 try { sessionId = sessionStorage.getItem(SESSION_ID_KEY); } catch(error) { console.error(error); }
 if(!user || !sessionId) {
  console.warn("Logout history was not recorded: current user or session ID is missing.");
  return false;
 }
 const records = loadHistory();
 const login = records.find(item => item.sessionId === sessionId && item.action === "LOGIN");
 const alreadyLoggedOut = records.some(item => item.sessionId === sessionId && item.action === "LOGOUT");
 if(!login || alreadyLoggedOut) return false;
 const now = Date.now();
 records.push({
  id:generateSessionId(),sessionId,accountId:user.id,name:user.name,
  username:user.username,email:user.email,role:user.role,
  action:"LOGOUT",timestamp:now,dateTime:phDateTime(now)
 });
 return saveHistory(records);
}
function getFilteredHistory() {
 const search = ($("historySearch").value || "").trim().toLowerCase();
 const role = $("historyRole").value;
 const action = $("historyAction").value;
 return loadHistory().filter(record => {
  const haystack = [record.name,record.username,record.email,record.accountId,record.sessionId].join(" ").toLowerCase();
  return (!search || haystack.includes(search)) &&
   (role === "all" || normalizeRole(record.role) === role) &&
   (action === "all" || record.action === action);
 }).sort((a,b) => Number(b.timestamp || 0)-Number(a.timestamp || 0));
}
function activeSessionCount(records) {
 const latestBySession = new Map();
 records.forEach(record => {
  if(!record.sessionId) return;
  const old = latestBySession.get(record.sessionId);
  if(!old || Number(record.timestamp || 0) > Number(old.timestamp || 0)) latestBySession.set(record.sessionId,record);
 });
 return [...latestBySession.values()].filter(record => record.action === "LOGIN").length;
}
function appendCell(row,text) {
 const cell = document.createElement("td");
 cell.textContent = text == null || text === "" ? "—" : String(text);
 row.appendChild(cell);
 return cell;
}
function renderHistory() {
 const all = loadHistory();
 const filtered = getFilteredHistory();
 $("historyLogins").textContent = all.filter(r => r.action === "LOGIN").length;
 $("historyLogouts").textContent = all.filter(r => r.action === "LOGOUT").length;
 $("historyActive").textContent = activeSessionCount(all);
 const tbody = $("loginHistoryRows");
 tbody.replaceChildren();
 if(!filtered.length) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 5;cell.className = "history-empty";
  cell.textContent = all.length ? "No matching history records found." : "No login or logout records yet.";
  row.appendChild(cell);tbody.appendChild(row);
 } else {
  filtered.forEach(record => {
   const row = document.createElement("tr");
   const account = document.createElement("td");
   const name = document.createElement("span");name.className = "history-account-name";name.textContent = record.name || "Unknown Account";
   const detail = document.createElement("span");detail.className = "history-account-email";detail.textContent = record.email || record.username || "No email available";
   account.append(name,detail);row.appendChild(account);
   appendCell(row,normalizeRole(record.role));
   const actionCell = document.createElement("td");
   const actionBadge = document.createElement("span");
   actionBadge.className = "history-badge " + (record.action === "LOGIN" ? "login" : "logout");
   actionBadge.textContent = record.action === "LOGIN" ? "Login" : "Logout";
   actionCell.appendChild(actionBadge);row.appendChild(actionCell);
   appendCell(row,record.timestamp ? phDateTime(Number(record.timestamp)) : (record.dateTime || "Unknown date"));
   const sessionCell = document.createElement("td");
   const sessionBadge = document.createElement("span");
   sessionBadge.className = "history-badge " + (record.action === "LOGIN" ? "active" : "closed");
   sessionBadge.textContent = record.action === "LOGIN" ? "Session Started" : "Session Ended";
   sessionCell.appendChild(sessionBadge);row.appendChild(sessionCell);
   tbody.appendChild(row);
  });
 }
 $("historyCount").textContent = `Showing ${filtered.length} of ${all.length} records`;
}

/* CSV export */
function exportHistory() {
 const records = getFilteredHistory();
 if(!records.length) { alert("There are no history records to export."); return; }
 const headers = ["Account ID","Full Name","Username","Email","Role","Activity","Date and Time","Session ID"];
 const quote = value => '"' + String(value ?? "").replace(/"/g,'""') + '"';
 const rows = records.map(r => [r.accountId,r.name,r.username,r.email,normalizeRole(r.role),r.action,r.timestamp ? phDateTime(Number(r.timestamp)) : r.dateTime,r.sessionId]);
 const csv = [headers,...rows].map(row => row.map(quote).join(",")).join("\r\n");
 const blob = new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
 const url = URL.createObjectURL(blob);
 const link = document.createElement("a");
 link.href = url;link.download = "LG_CHEM_Login_Logout_History_" + new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila"}).format(new Date()) + ".csv";
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

/* Sidebar and profile */
function toggleSidebar() {
 const sidebar = $("sidebar"),main = $("main"),button = $("sidebarToggle");
 if(window.innerWidth <= 900) sidebar.classList.toggle("open");
 else {sidebar.classList.toggle("collapsed");main.classList.toggle("expanded");}
 button.setAttribute("aria-expanded",String(window.innerWidth <= 900 ? sidebar.classList.contains("open") : !sidebar.classList.contains("collapsed")));
}
function closeProfileMenu() {
 $("profileDropdown").classList.remove("show");
 $("profileButton").setAttribute("aria-expanded","false");
}
$("sidebarToggle").addEventListener("click",toggleSidebar);
document.addEventListener("click",event=>{
 if(window.innerWidth <= 900 && $("sidebar").classList.contains("open") &&
  !$("sidebar").contains(event.target) && !$("sidebarToggle").contains(event.target)) {
  $("sidebar").classList.remove("open");$("sidebarToggle").setAttribute("aria-expanded","false");
 }
 if(!event.target.closest(".profile-container")) closeProfileMenu();
});
$("profileButton").addEventListener("click",event=>{
 event.stopPropagation();const menu=$("profileDropdown");menu.classList.toggle("show");
 $("profileButton").setAttribute("aria-expanded",String(menu.classList.contains("show")));
});
$("logoutButton").addEventListener("click",()=>{
 if(!confirm("Are you sure you want to logout?")) return;
 const saved = recordLogout();
 if(!saved && getCurrentUser()) {
  alert("Logout history could not be saved. You will remain signed in so you can try again.");
  return;
 }
 try {sessionStorage.removeItem(CURRENT_USER_KEY);sessionStorage.removeItem(SESSION_ID_KEY);} catch(error){console.error(error);}
 window.location.replace(LOGIN_PAGE);
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"){closeProfileMenu();$("sidebar").classList.remove("open");$("sidebarToggle").setAttribute("aria-expanded","false");}
});

/* Theme */
function applyTheme(isDark) {
 document.body.classList.toggle("dark",isDark);
 $("themeToggle").querySelector("i").className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
 $("themeToggle").title = isDark ? "Light mode" : "Dark mode";
}
try {applyTheme(localStorage.getItem(THEME_KEY)==="true");} catch(error){applyTheme(false);}
$("themeToggle").addEventListener("click",()=>{
 const dark = !document.body.classList.contains("dark");applyTheme(dark);
 try {localStorage.setItem(THEME_KEY,String(dark));} catch(error){console.error(error);}
});

/* Weather: Open-Meteo, Alabang coordinates */
const weatherText = code => {
 const map = {0:["Clear sky","fa-sun"],1:["Mainly clear","fa-sun"],2:["Partly cloudy","fa-cloud-sun"],3:["Overcast","fa-cloud"],45:["Fog","fa-smog"],48:["Fog","fa-smog"],51:["Light drizzle","fa-cloud-rain"],53:["Drizzle","fa-cloud-rain"],55:["Heavy drizzle","fa-cloud-rain"],61:["Light rain","fa-cloud-showers-heavy"],63:["Rain","fa-cloud-rain"],65:["Heavy rain","fa-cloud-showers-heavy"],71:["Light snow","fa-snowflake"],80:["Rain showers","fa-cloud-showers-heavy"],81:["Rain showers","fa-cloud-showers-heavy"],82:["Heavy showers","fa-cloud-showers-heavy"],95:["Thunderstorm","fa-cloud-bolt"],96:["Thunderstorm","fa-cloud-bolt"],99:["Thunderstorm","fa-cloud-bolt"]};
 return map[code] || ["Variable conditions","fa-cloud"];
};
async function loadWeather() {
 const refresh = $("weatherRefresh");refresh.disabled = true;
 try {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=14.4246&longitude=121.0452&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FManila&forecast_days=5";
  const response = await fetch(url);
  if(!response.ok) throw new Error("Weather service unavailable");
  const data = await response.json(), current = data.current, condition = weatherText(current.weather_code);
  $("weatherCurrent").querySelector(".weather-icon").innerHTML = `<i class="fa-solid ${condition[1]}"></i>`;
  $("weatherCurrent").querySelector(".weather-temp").textContent = Math.round(current.temperature_2m)+"°C";
  $("weatherCurrent").querySelector(".weather-condition").textContent = condition[0];
  $("weatherDetails").innerHTML = `
   <div class="weather-detail"><i class="fa-solid fa-droplet"></i><strong>${current.relative_humidity_2m}%</strong><span>Humidity</span></div>
   <div class="weather-detail"><i class="fa-solid fa-wind"></i><strong>${Math.round(current.wind_speed_10m)} km/h</strong><span>Wind</span></div>
   <div class="weather-detail"><i class="fa-solid fa-cloud-rain"></i><strong>${current.precipitation} mm</strong><span>Rain</span></div>`;
  const forecast = $("weatherForecast");forecast.replaceChildren();
  data.daily.time.forEach((date,index)=>{
   const day = document.createElement("div");day.className="weather-forecast-day";
   const label = index===0 ? "Today" : new Intl.DateTimeFormat("en-PH",{weekday:"short",timeZone:"Asia/Manila"}).format(new Date(date+"T12:00:00+08:00"));
   const icon = weatherText(data.daily.weather_code[index]);
   day.innerHTML = `<span>${label}</span><span class="forecast-icon"><i class="fa-solid ${icon[1]}"></i></span><span class="forecast-temp">${Math.round(data.daily.temperature_2m_min[index])}° / ${Math.round(data.daily.temperature_2m_max[index])}°C</span>`;
   forecast.appendChild(day);
  });
  $("weatherUpdated").textContent = "Updated " + new Intl.DateTimeFormat("en-PH",{timeZone:"Asia/Manila",hour:"2-digit",minute:"2-digit"}).format(new Date());
 } catch(error) {
  console.error("Weather error:",error);
  $("weatherCurrent").querySelector(".weather-condition").textContent="Weather unavailable";
  $("weatherForecast").innerHTML='<p class="weather-error">Unable to load forecast. Please try again later.</p>';
  $("weatherUpdated").textContent="Check your internet connection.";
 } finally {refresh.disabled=false;}
}

/* Events and initialization */
$("historySearch").addEventListener("input",renderHistory);
$("historyRole").addEventListener("change",renderHistory);
$("historyAction").addEventListener("change",renderHistory);
$("refreshHistory").addEventListener("click",renderHistory);
$("exportHistory").addEventListener("click",exportHistory);
$("weatherRefresh").addEventListener("click",loadWeather);
window.addEventListener("storage",event=>{if(event.key===HISTORY_KEY)renderHistory();});
function initializePage() {
 updateDateCard();renderHistory();loadWeather();
 window.setInterval(updateDateCard,60000);
 window.setInterval(loadWeather,15*60*1000);
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",initializePage);
else initializePage();

/* Expose login helper for use by the separate login page after authentication. */
window.LGCHEM_AUTH = window.LGCHEM_AUTH || {};
window.LGCHEM_AUTH.recordLogin = recordLogin;
