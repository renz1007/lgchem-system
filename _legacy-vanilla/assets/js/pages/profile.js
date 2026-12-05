"use strict";

/* Configuration */
const PROFILE_KEY = "lgchem_admin_profile";
const THEME_KEY = "lgchem_theme";
const LOGIN_PAGE = "../auth/login.html";
const $ = id => document.getElementById(id);

/* Safe local storage helpers */
function readStorage(key, fallback = null) {
 try {
  const value = localStorage.getItem(key);
  return value === null ? fallback : JSON.parse(value);
 } catch (error) {
  console.warn("Storage read failed:", error);
  return fallback;
 }
}
function writeStorage(key, value) {
 try {
  localStorage.setItem(key, JSON.stringify(value));
  return true;
 } catch (error) {
  console.error("Storage write failed:", error);
  showToast("Unable to save. Browser storage may be full.", true);
  return false;
 }
}

/* Toast message */
let toastTimer;
function showToast(message, isError = false) {
 const toast = $("toast");
 toast.textContent = message;
 toast.style.background = isError ? "#b42318" : "#198754";
 toast.classList.add("show");
 clearTimeout(toastTimer);
 toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

/* Profile form */
function getProfileFormData() {
 return {
  firstName: $("firstName").value.trim(),
  lastName: $("lastName").value.trim(),
  email: $("email").value.trim(),
  phone: $("phone").value.trim(),
  username: $("username").value.trim(),
  role: "Administrator",
  profileImage: currentProfileImage
 };
}
let currentProfileImage = "";

function updateProfileDisplay() {
 const first = $("firstName").value.trim();
 const last = $("lastName").value.trim();
 const username = $("username").value.trim();
 $("displayName").textContent = [first, last].filter(Boolean).join(" ") || username || "User";
 const avatar = $("profileAvatar");
 avatar.replaceChildren();
 if (currentProfileImage) {
  const image = document.createElement("img");
  image.src = currentProfileImage;
  image.alt = "Profile picture";
  avatar.appendChild(image);
 } else {
  const icon = document.createElement("i");
  icon.className = "fa-solid fa-user";
  avatar.appendChild(icon);
 }
}

function loadProfile() {
 const profile = readStorage(PROFILE_KEY, null);
 if (!profile || typeof profile !== "object") {
  updateProfileDisplay();
  return;
 }
 ["firstName", "lastName", "email", "phone", "username"].forEach(id => {
  $(id).value = typeof profile[id] === "string" ? profile[id] : "";
 });
 currentProfileImage = typeof profile.profileImage === "string" ? profile.profileImage : "";
 updateProfileDisplay();
}

$("profileForm").addEventListener("submit", event => {
 event.preventDefault();
 const phone = $("phone").value.trim();
 if (!/^09\d{9}$/.test(phone)) {
  $("phone").setCustomValidity("Enter exactly 11 digits beginning with 09.");
  $("phone").reportValidity();
  $("phone").setCustomValidity("");
  return;
 }
 if (!$("profileForm").reportValidity()) return;
 const profile = getProfileFormData();
 if (writeStorage(PROFILE_KEY, profile)) {
  updateProfileDisplay();
  showToast("Profile information saved successfully.");
 }
});

$("clearProfileButton").addEventListener("click", () => {
 if (!confirm("Clear all profile fields? This will not delete the saved profile until you save the blank form.")) return;
 $("profileForm").reset();
 currentProfileImage = "";
 updateProfileDisplay();
 showToast("Profile fields cleared. Save changes to store the cleared profile.");
});

/* Contact number: digits only, maximum 11 */
$("phone").addEventListener("input", event => {
 const cleaned = event.target.value.replace(/\D/g, "").slice(0, 11);
 event.target.value = cleaned;
 event.target.setCustomValidity("");
});
["firstName", "lastName", "username"].forEach(id => {
 $(id).addEventListener("input", updateProfileDisplay);
});

/* Profile image upload and camera capture */
let activeCameraStream = null;
const cameraModal = $("cameraModal");
const cameraVideo = $("cameraVideo");
const capturePhotoButton = $("capturePhotoButton");

function stopCamera() {
 if (activeCameraStream) {
  activeCameraStream.getTracks().forEach(track => track.stop());
  activeCameraStream = null;
 }
 cameraVideo.srcObject = null;
 capturePhotoButton.disabled = true;
 cameraModal.classList.remove("show");
}

$("uploadPhotoButton").addEventListener("click", () => $("profileImageInput").click());

$("openCameraButton").addEventListener("click", async () => {
 if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  showToast("Camera access requires HTTPS or localhost and a supported browser.", true);
  return;
 }
 cameraModal.classList.add("show");
 $("cameraStatus").textContent = "Requesting camera permission...";
 try {
  activeCameraStream = await navigator.mediaDevices.getUserMedia({
   video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
   audio: false
  });
  cameraVideo.srcObject = activeCameraStream;
  await cameraVideo.play();
  capturePhotoButton.disabled = false;
  $("cameraStatus").textContent = "Position your face in the frame, then select Capture Photo.";
 } catch (error) {
  console.error("Camera access error:", error);
  $("cameraStatus").textContent = error.name === "NotAllowedError"
   ? "Camera permission was denied. Allow camera access in your browser settings."
   : "Unable to start the camera. Check that it is connected and not being used by another app.";
  showToast("Unable to access camera.", true);
 }
});

capturePhotoButton.addEventListener("click", () => {
 if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) {
  showToast("Camera is not ready yet. Please try again.", true);
  return;
 }
 const canvas = document.createElement("canvas");
 const maxDimension = 900;
 const scale = Math.min(1, maxDimension / Math.max(cameraVideo.videoWidth, cameraVideo.videoHeight));
 canvas.width = Math.round(cameraVideo.videoWidth * scale);
 canvas.height = Math.round(cameraVideo.videoHeight * scale);
 const context = canvas.getContext("2d");
 context.translate(canvas.width, 0);
 context.scale(-1, 1);
 context.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
 currentProfileImage = canvas.toDataURL("image/jpeg", 0.82);
 updateProfileDisplay();
 stopCamera();
 showToast("Photo captured. Select Save Changes to keep it.");
});

$("closeCameraButton").addEventListener("click", stopCamera);
cameraModal.addEventListener("click", event => {
 if (event.target === cameraModal) stopCamera();
});
document.addEventListener("keydown", event => {
 if (event.key === "Escape" && cameraModal.classList.contains("show")) stopCamera();
});

$("profileImageInput").addEventListener("change", event => {
 const file = event.target.files && event.target.files[0];
 if (!file) return;
 if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
  showToast("Please choose a JPG, PNG, or WEBP image.", true);
  event.target.value = "";
  return;
 }
 const maxSize = 3 * 1024 * 1024;
 if (file.size > maxSize) {
  showToast("Image must be 3 MB or smaller.", true);
  event.target.value = "";
  return;
 }
 const reader = new FileReader();
 reader.onload = () => {
  if (typeof reader.result !== "string") {
   showToast("Unable to read the selected image.", true);
   return;
  }
  currentProfileImage = reader.result;
  updateProfileDisplay();
  showToast("Profile picture preview updated. Save Changes to keep it.");
 };
 reader.onerror = () => showToast("Unable to read the selected image.", true);
 reader.readAsDataURL(file);
});

window.addEventListener("beforeunload", stopCamera);

/* Philippine date */
function updateDate() {
 const now = new Date();
 $("month").textContent = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", month: "long", day: "numeric"
 }).format(now);
 $("year").textContent = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", year: "numeric"
 }).format(now);
 $("day").textContent = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", weekday: "long"
 }).format(now);
 $("footerYear").textContent = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", year: "numeric"
 }).format(now);
}

/* Sidebar */
function toggleSidebar() {
 const sidebar = $("sidebar");
 const main = $("main");
 const button = $("sidebarToggle");
 if (window.innerWidth <= 900) {
  sidebar.classList.toggle("open");
  button.setAttribute("aria-expanded", String(sidebar.classList.contains("open")));
 } else {
  sidebar.classList.toggle("collapsed");
  main.classList.toggle("expanded");
  button.setAttribute("aria-expanded", String(!sidebar.classList.contains("collapsed")));
 }
}
$("sidebarToggle").addEventListener("click", toggleSidebar);
document.addEventListener("click", event => {
 const sidebar = $("sidebar");
 if (window.innerWidth <= 900 && sidebar.classList.contains("open") &&
     !sidebar.contains(event.target) && !$("sidebarToggle").contains(event.target)) {
  sidebar.classList.remove("open");
  $("sidebarToggle").setAttribute("aria-expanded", "false");
 }
});
$("sidebar").querySelectorAll("nav a").forEach(link => {
 link.addEventListener("click", () => {
  if (window.innerWidth <= 900) {
   $("sidebar").classList.remove("open");
   $("sidebarToggle").setAttribute("aria-expanded", "false");
  }
 });
});
window.addEventListener("resize", () => {
 if (window.innerWidth > 900) $("sidebar").classList.remove("open");
});

/* Theme */
function applyTheme(isDark) {
 document.body.classList.toggle("dark", isDark);
 const icon = $("themeToggle").querySelector("i");
 icon.className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
 $("themeToggle").title = isDark ? "Light mode" : "Dark mode";
}
$("themeToggle").addEventListener("click", () => {
 const isDark = !document.body.classList.contains("dark");
 applyTheme(isDark);
 try { localStorage.setItem(THEME_KEY, String(isDark)); }
 catch (error) { console.warn("Theme preference could not be saved:", error); }
});
try { applyTheme(localStorage.getItem(THEME_KEY) === "true"); }
catch (error) { applyTheme(false); }

/* Profile dropdown */
function closeProfileMenu() {
 $("profileDropdown").classList.remove("show");
 $("profileButton").setAttribute("aria-expanded", "false");
}
$("profileButton").addEventListener("click", event => {
 event.stopPropagation();
 const open = $("profileDropdown").classList.toggle("show");
 $("profileButton").setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", event => {
 if (!event.target.closest(".profile-container")) closeProfileMenu();
});

/* Logout */
$("logoutButton").addEventListener("click", () => {
 if (!confirm("Are you sure you want to logout?")) return;
 try {
  sessionStorage.removeItem("lgchem_current_user");
 } catch (error) {
  console.warn("Session storage cleanup failed:", error);
 }
 window.location.replace(LOGIN_PAGE);
});
document.addEventListener("keydown", event => {
 if (event.key === "Escape") {
  closeProfileMenu();
  $("sidebar").classList.remove("open");
  if (window.innerWidth <= 900) $("sidebarToggle").setAttribute("aria-expanded", "false");
 }
});

/* Weather: Open-Meteo */
function weatherDescription(code) {
 const conditions = {
  0:["Clear sky","fa-sun"],1:["Mainly clear","fa-sun"],2:["Partly cloudy","fa-cloud-sun"],3:["Overcast","fa-cloud"],
  45:["Fog","fa-smog"],48:["Rime fog","fa-smog"],51:["Light drizzle","fa-cloud-rain"],53:["Drizzle","fa-cloud-rain"],
  55:["Heavy drizzle","fa-cloud-showers-heavy"],61:["Light rain","fa-cloud-rain"],63:["Rain","fa-cloud-rain"],
  65:["Heavy rain","fa-cloud-showers-heavy"],71:["Light snow","fa-snowflake"],73:["Snow","fa-snowflake"],
  75:["Heavy snow","fa-snowflake"],80:["Rain showers","fa-cloud-showers-heavy"],81:["Rain showers","fa-cloud-showers-heavy"],
  82:["Heavy showers","fa-cloud-showers-heavy"],95:["Thunderstorm","fa-cloud-bolt"],96:["Thunderstorm with hail","fa-cloud-bolt"],
  99:["Severe thunderstorm","fa-cloud-bolt"]
 };
 return conditions[code] || ["Weather conditions","fa-cloud"];
}
function makeWeatherError(message) {
 const p = document.createElement("p");
 p.className = "weather-error";
 p.textContent = message;
 return p;
}
let weatherLoading = false;
async function loadWeather() {
 if (weatherLoading) return;
 weatherLoading = true;
 const currentBox = $("weatherCurrent");
 const forecastBox = $("weatherForecast");
 const detailsBox = $("weatherDetails");
 const updatedBox = $("weatherUpdated");
 const refreshButton = $("weatherRefresh");
 refreshButton.disabled = true;
 refreshButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
 const url = "https://api.open-meteo.com/v1/forecast?latitude=14.424624&longitude=121.045152" +
  "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
  "&forecast_days=5&timezone=Asia%2FManila";
 try {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Weather service unavailable.");
  const data = await response.json();
  if (!data.current || !data.daily || !Array.isArray(data.daily.time)) throw new Error("Incomplete weather data.");
  const current = data.current;
  const condition = weatherDescription(current.weather_code);
  const currentMain = currentBox.querySelector(".weather-current-main");
  currentMain.replaceChildren();
  const iconWrap = document.createElement("span");
  iconWrap.className = "weather-icon";
  const icon = document.createElement("i");
  icon.className = "fa-solid " + (current.is_day ? condition[1] : "fa-moon");
  iconWrap.appendChild(icon);
  const info = document.createElement("div");
  const temp = document.createElement("div");
  temp.className = "weather-temp";
  temp.textContent = Math.round(current.temperature_2m) + "°C";
  const desc = document.createElement("div");
  desc.className = "weather-condition";
  desc.textContent = condition[0];
  const feels = document.createElement("div");
  feels.className = "weather-feels";
  feels.textContent = "Feels like " + Math.round(current.apparent_temperature) + "°C";
  info.append(temp, desc, feels);
  currentMain.append(iconWrap, info);

  detailsBox.replaceChildren();
  [
   {icon:"fa-droplet",value:current.relative_humidity_2m + "%",label:"Humidity"},
   {icon:"fa-wind",value:Math.round(current.wind_speed_10m) + " km/h",label:"Wind"},
   {icon:"fa-cloud-rain",value:(current.precipitation ?? 0) + " mm",label:"Precipitation"}
  ].forEach(item => {
   const box = document.createElement("div"); box.className = "weather-detail";
   const i = document.createElement("i"); i.className = "fa-solid " + item.icon;
   const strong = document.createElement("strong"); strong.textContent = item.value;
   const span = document.createElement("span"); span.textContent = item.label;
   box.append(i, strong, span); detailsBox.appendChild(box);
  });

  forecastBox.replaceChildren();
  data.daily.time.forEach((date, index) => {
   const day = new Date(date + "T12:00:00");
   const label = index === 0 ? "Today" : day.toLocaleDateString("en-PH",{weekday:"short",timeZone:"Asia/Manila"});
   const forecastCondition = weatherDescription(data.daily.weather_code[index]);
   const item = document.createElement("div"); item.className = "weather-forecast-day";
   const dayName = document.createElement("span");
   dayName.textContent = index === 0 ? label : label + " · " + day.toLocaleDateString("en-PH",{month:"short",day:"numeric",timeZone:"Asia/Manila"});
   const iconWrap2 = document.createElement("span"); iconWrap2.className = "forecast-icon"; iconWrap2.title = forecastCondition[0];
   const icon2 = document.createElement("i"); icon2.className = "fa-solid " + forecastCondition[1]; iconWrap2.appendChild(icon2);
   const temperatures = document.createElement("span"); temperatures.className = "forecast-temp";
   temperatures.textContent = Math.round(data.daily.temperature_2m_max[index]) + "° / " + Math.round(data.daily.temperature_2m_min[index]) + "°";
   item.append(dayName, iconWrap2, temperatures);
   const rain = data.daily.precipitation_probability_max[index];
   if (rain !== null && rain !== undefined) item.title = "Rain chance: " + rain + "%";
   forecastBox.appendChild(item);
  });
  updatedBox.textContent = "Updated " + new Date(current.time).toLocaleTimeString("en-PH",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Manila"}) + " · Forecast by Open-Meteo";
 } catch (error) {
  console.error("Weather error:", error);
  currentBox.querySelector(".weather-current-main").replaceChildren();
  const errorInfo = document.createElement("div");
  const title = document.createElement("div"); title.className = "weather-condition"; title.textContent = "Weather unavailable";
  const detail = document.createElement("div"); detail.className = "weather-feels"; detail.textContent = "Please try again.";
  errorInfo.append(title, detail);
  const cloud = document.createElement("span"); cloud.className = "weather-icon";
  const cloudIcon = document.createElement("i"); cloudIcon.className = "fa-solid fa-cloud"; cloud.appendChild(cloudIcon);
  currentBox.querySelector(".weather-current-main").append(cloud, errorInfo);
  forecastBox.replaceChildren(makeWeatherError("Unable to load weather forecast. Please check your internet connection."));
  updatedBox.textContent = "Weather data could not be retrieved.";
 } finally {
  weatherLoading = false;
  refreshButton.disabled = false;
  refreshButton.innerHTML = '<i class="fa-solid fa-rotate"></i>';
 }
}
$("weatherRefresh").addEventListener("click", loadWeather);

/* Daily fire news */
let newsLoading = false;
async function loadFireNews() {
 if (newsLoading) return;
 newsLoading = true;
 const container = $("fireNewsList");
 container.replaceChildren();
 const loading = document.createElement("p");
 loading.className = "news-loading";
 loading.textContent = "Loading latest fire news...";
 container.appendChild(loading);
 const query = encodeURIComponent("fire incident OR fire accident OR wildfire OR fire safety OR fire prevention OR fire department");
 const rssUrl = "https://news.google.com/rss/search?q=" + query + "&hl=en-PH&gl=PH&ceid=PH:en";
 const apiUrl = "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(rssUrl);
 try {
  const response = await fetch(apiUrl);
  if (!response.ok) throw new Error("Unable to retrieve news.");
  const data = await response.json();
  if (data.status !== "ok" || !Array.isArray(data.items) || data.items.length === 0) throw new Error("No articles available.");
  container.replaceChildren();
  data.items.slice(0,5).forEach(article => {
   const item = document.createElement("div"); item.className = "fire-news-item";
   const link = document.createElement("a");
   const safeUrl = (() => { try { const u = new URL(article.link); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; } catch { return ""; } })();
   if (safeUrl) { link.href = safeUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; }
   link.textContent = article.title || "Untitled article";
   const meta = document.createElement("div"); meta.className = "fire-news-meta";
   const date = new Date(article.pubDate);
   meta.textContent = isNaN(date.getTime()) ? "Publication date unavailable" : date.toLocaleString("en-PH",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Manila"});
   item.append(link, meta); container.appendChild(item);
  });
 } catch (error) {
  console.error("Fire news error:", error);
  container.replaceChildren();
  const message = document.createElement("p"); message.className = "news-error";
  message.textContent = "Unable to load fire news right now. Check your internet connection.";
  container.appendChild(message);
 } finally {
  newsLoading = false;
 }
}

/* Initialize */
function initializePage() {
 loadProfile();
 updateDate();
 loadWeather();
 loadFireNews();
 setInterval(updateDate, 60 * 1000);
 setInterval(loadWeather, 15 * 60 * 1000);
 setInterval(loadFireNews, 15 * 60 * 1000);
}
initializePage();
