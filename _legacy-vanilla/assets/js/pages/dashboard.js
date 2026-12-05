const __DASHBOARD_SCRIPT_SRC__ = document.currentScript ? document.currentScript.src : window.location.href;

'use strict';

/* SETTINGS */
const ANNOUNCEMENT_STORAGE = 'lgchem_company_announcements';
const CATEGORY_LABELS = {
    general:'General',
    sales:'Sales Department',
    accounting:'Accounting Department',
    credit:'Credit & Collection Department',
    aftersales:'After Sales Department'
};
const ALLOWED_EXTENSIONS = ['pdf','doc','docx','xls','xlsx','ppt','pptx','jpg','jpeg','png','txt'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

let announcements = [];
let activeCategory = 'all';
let isSavingAnnouncement = false;

const $ = id => document.getElementById(id);

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[char]);
}

function safeId() {
    return window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : 'announcement-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function getManilaDate() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'
    }).format(new Date());
}

function formatAnnouncementDate(value) {
    if (!value) return 'Date unavailable';
    const date = new Date(value + 'T12:00:00');
    if (Number.isNaN(date.getTime())) return 'Date unavailable';
    return date.toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'});
}

/* STORAGE */
function loadAnnouncements() {
    try {
        const saved = JSON.parse(localStorage.getItem(ANNOUNCEMENT_STORAGE) || '[]');
        announcements = Array.isArray(saved) ? saved.filter(item =>
            item && typeof item.id === 'string' && typeof item.title === 'string'
        ) : [];
    } catch (error) {
        console.error('Announcement loading error:',error);
        announcements = [];
    }
    renderAnnouncements();
}

function persistAnnouncements() {
    try {
        localStorage.setItem(ANNOUNCEMENT_STORAGE,JSON.stringify(announcements));
        return true;
    } catch (error) {
        console.error('Announcement saving error:',error);
        alert('Unable to save announcements. Browser storage may be full. Try removing large attachments.');
        return false;
    }
}

/* RENDER ANNOUNCEMENTS */
function attachmentMarkup(item) {
    const file = item.attachment;
    if (!file || !file.data) return '';

    return `
        <div class="announcement-attachment">
            <i class="fa-solid fa-paperclip"></i>
            <a href="${escapeHtml(file.data)}" download="${escapeHtml(file.name || 'attachment')}">
                ${escapeHtml(file.name || 'Download attachment')}
            </a>
            <small>(${(Number(file.size || 0)/1024).toFixed(1)} KB)</small>
        </div>`;
}

function renderAnnouncements() {
    const grid = $('announcementsGrid');
    const searchEl = $('announcementSearch');
    const keyword = searchEl ? searchEl.value.trim().toLowerCase() : '';

    const filtered = announcements.filter(item => {
        const categoryMatch = activeCategory === 'all' || item.category === activeCategory;
        const searchable = [
            item.title,item.description,item.category,item.priority,item.status
        ].join(' ').toLowerCase();
        return categoryMatch && searchable.includes(keyword);
    }).sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    if ($('totalAnnouncements')) $('totalAnnouncements').textContent = announcements.length;
    if ($('publishedAnnouncements')) $('publishedAnnouncements').textContent = announcements.filter(item => item.status === 'published').length;
    if ($('draftAnnouncements')) $('draftAnnouncements').textContent = announcements.filter(item => item.status === 'draft').length;

    if (!grid) {
        renderRecentAnnouncements();
        return;
    }

    if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state"><i class="fa-solid fa-bullhorn"></i><br>No matching announcements found.</div>';
    } else {
        grid.innerHTML = filtered.map(item => {
            const priority = ['normal','important','urgent'].includes(item.priority) ? item.priority : 'normal';
            const status = item.status === 'published' ? 'published' : 'draft';

            return `
                <article class="announcement-card">
                    <h4>${escapeHtml(item.title)}</h4>
                    <span class="announcement-badge badge-${priority}">${escapeHtml(priority.toUpperCase())}</span>
                    <span class="announcement-badge badge-${status}">${status.toUpperCase()}</span>
                    <p>${escapeHtml(item.description)}</p>
                    <div class="announcement-meta">
                        <span><i class="fa-solid fa-building"></i> ${escapeHtml(CATEGORY_LABELS[item.category] || 'General')}</span>
                        <span><i class="fa-regular fa-calendar"></i> ${escapeHtml(formatAnnouncementDate(item.date))}</span>
                    </div>
                    ${attachmentMarkup(item)}
                    <div class="announcement-actions">
                        <button class="announcement-view" type="button" data-action="view" data-id="${escapeHtml(item.id)}"><i class="fa-solid fa-eye"></i> View</button>
                        <button class="announcement-edit" type="button" data-action="edit" data-id="${escapeHtml(item.id)}"><i class="fa-solid fa-pen"></i> Edit</button>
                        <button class="announcement-delete" type="button" data-action="delete" data-id="${escapeHtml(item.id)}"><i class="fa-solid fa-trash"></i> Delete</button>
                    </div>
                </article>`;
        }).join('');
    }
    renderRecentAnnouncements();
}

function renderRecentAnnouncements() {
    const countEl = $('recentAnnouncementCount');
    const listEl = $('recentAnnouncements');
    if (!countEl && !listEl) return;

    const latest = announcements.filter(item => item.status === 'published')
        .sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0,5);

    if (countEl) countEl.textContent = '(' + latest.length + ')';

    if (listEl) listEl.innerHTML = latest.length ? latest.map(item => `
        <div class="recent-item">
            <div class="recent-icon"><i class="fa-solid fa-bullhorn"></i></div>
            <div class="recent-info">
                <strong>${escapeHtml(item.title)}</strong>
                <span>${escapeHtml(CATEGORY_LABELS[item.category] || 'General')} · ${escapeHtml(formatAnnouncementDate(item.date))}</span>
            </div>
        </div>`).join('') : '<div class="empty-state">No recent published announcements.</div>';
}

/* CATEGORY FILTER */
function switchCategory(category) {
    activeCategory = category;
    document.querySelectorAll('.category-btn').forEach(button => {
        button.classList.toggle('active',button.dataset.category === category);
    });
    renderAnnouncements();
}

/* MODAL */
function resetAttachmentPreview() {
    $('announcementFile').value = '';
    $('announcementFilePreview').style.display = 'none';
    $('announcementFilePreview').textContent = '';
    $('removeAnnouncementFile').style.display = 'none';
    $('announcementRemoveAttachment').value = 'false';
}

function showExistingAttachment(file) {
    if (!file || !file.name) return;
    $('announcementFilePreview').style.display = 'block';
    $('announcementFilePreview').innerHTML = `
        <i class="fa-solid fa-paperclip"></i>
        <strong>${escapeHtml(file.name)}</strong><br>
        <small>${(Number(file.size || 0)/1024).toFixed(2)} KB · Existing attachment</small>`;
    $('removeAnnouncementFile').style.display = 'inline-block';
}

function openAnnouncementModal() {
    $('announcementForm').reset();
    $('announcementId').value = '';
    resetAttachmentPreview();
    $('announcementDate').value = getManilaDate();
    $('announcementModalTitle').textContent = 'Create Announcement';
    $('announcementModal').classList.add('show');
    $('announcementTitle').focus();
}

function closeAnnouncementModal() {
    $('announcementModal').classList.remove('show');
}

/* FILE VALIDATION */
function validateAnnouncementFile(file) {
    if (!file) return true;
    const extension = file.name.split('.').pop().toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
        alert('This file type is not supported.');
        return false;
    }
    if (file.size > MAX_FILE_SIZE) {
        alert('File size must not exceed 5 MB.');
        return false;
    }
    return true;
}

function previewAnnouncementFile() {
    const input = $('announcementFile');
    const file = input.files[0];
    if (!file) return;

    if (!validateAnnouncementFile(file)) {
        input.value = '';
        return;
    }

    $('announcementRemoveAttachment').value = 'false';
    $('announcementFilePreview').style.display = 'block';
    $('announcementFilePreview').innerHTML = `
        <i class="fa-solid fa-file"></i>
        <strong>${escapeHtml(file.name)}</strong><br>
        <small>${(file.size/1024).toFixed(2)} KB</small>`;
    $('removeAnnouncementFile').style.display = 'inline-block';
}

function clearAnnouncementAttachment() {
    $('announcementFile').value = '';
    $('announcementFilePreview').style.display = 'none';
    $('announcementFilePreview').innerHTML = '';
    $('removeAnnouncementFile').style.display = 'none';
    $('announcementRemoveAttachment').value = 'true';
}

function readAnnouncementFile(file) {
    return new Promise((resolve,reject) => {
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = () => resolve({
            name:file.name,type:file.type,size:file.size,data:reader.result
        });
        reader.onerror = () => reject(new Error('Unable to read uploaded file.'));
        reader.readAsDataURL(file);
    });
}

/* SAVE AND PUBLISH */
async function saveAnnouncement(status) {
    if (isSavingAnnouncement) return;
    isSavingAnnouncement = true;

    const saveButton = $('saveDraft');
    const publishButton = $('announcementForm').querySelector('[type="submit"]');
    saveButton.disabled = true;
    publishButton.disabled = true;

    try {
        const id = $('announcementId').value;
        const title = $('announcementTitle').value.trim();
        const category = $('announcementCategory').value;
        const priority = $('announcementPriority').value;
        const date = $('announcementDate').value;
        const description = $('announcementDescription').value.trim();
        const selectedFile = $('announcementFile').files[0];

        if (!title || !description || !date) {
            alert('Please complete all required fields.');
            return;
        }

        if (!validateAnnouncementFile(selectedFile)) return;

        const old = announcements.find(item => item.id === id);
        let attachment = old?.attachment || null;

        if ($('announcementRemoveAttachment').value === 'true') attachment = null;
        if (selectedFile) attachment = await readAnnouncementFile(selectedFile);

        const record = {
            id:id || safeId(),
            title,category,priority,date,description,status,attachment,
            createdAt:old?.createdAt || new Date().toISOString(),
            updatedAt:new Date().toISOString()
        };

        const previous = announcements.slice();

        if (old) {
            announcements = announcements.map(item => item.id === id ? record : item);
        } else {
            announcements.unshift(record);
        }

        if (!persistAnnouncements()) {
            announcements = previous;
            return;
        }

        renderAnnouncements();
        closeAnnouncementModal();
        alert(status === 'published' ? 'Announcement published successfully!' : 'Announcement saved as draft successfully!');

    } catch (error) {
        console.error('Announcement save error:',error);
        alert('Unable to save the announcement. Please try again.');
    } finally {
        isSavingAnnouncement = false;
        saveButton.disabled = false;
        publishButton.disabled = false;
    }
}

/* EDIT */
function editAnnouncement(id) {
    const item = announcements.find(record => record.id === id);
    if (!item) return;

    $('announcementForm').reset();
    resetAttachmentPreview();

    $('announcementId').value = item.id;
    $('announcementTitle').value = item.title || '';
    $('announcementCategory').value = item.category || 'general';
    $('announcementPriority').value = item.priority || 'normal';
    $('announcementDate').value = item.date || getManilaDate();
    $('announcementDescription').value = item.description || '';

    if (item.attachment) showExistingAttachment(item.attachment);

    $('announcementModalTitle').textContent = 'Edit Announcement';
    $('announcementModal').classList.add('show');
    $('announcementTitle').focus();
}

/* VIEW */
function viewAnnouncement(id) {
    const item = announcements.find(record => record.id === id);
    if (!item) return;

    const viewer = window.open('','_blank');
    if (!viewer) {
        alert('Please allow pop-ups to view announcements.');
        return;
    }

    const file = item.attachment;
    const fileName = file?.name || '';
    const fileType = (file?.type || '').toLowerCase();
    const extension = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';

    let fileSection = '<div class="no-file">No attachment uploaded.</div>';

    if (file && typeof file.data === 'string' &&
        /^data:[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+;base64,/.test(file.data)) {

        const safeData = file.data;
        const safeName = escapeHtml(fileName || 'Attachment');

        if (fileType.startsWith('image/') || ['jpg','jpeg','png'].includes(extension)) {
            fileSection = `<div class="file-frame image-frame"><img src="${safeData}" alt="${safeName}"></div>`;
        } else if (fileType === 'application/pdf' || extension === 'pdf') {
            fileSection = `<div class="file-frame"><iframe title="${safeName}" src="${safeData}"></iframe></div>`;
        } else {
            fileSection = `<div class="unsupported-preview"><i class="fa-solid fa-file-circle-check"></i><p>This file cannot be previewed directly.</p></div>`;
        }

        fileSection += `<p class="download-row"><a href="${safeData}" download="${safeName}"><i class="fa-solid fa-download"></i> Download ${safeName}</a></p>`;
    }

    const detailHtml = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(item.title)} - LGChem Announcement</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:25px;background:#FFF4F6;color:#3D1721;font:15px/1.6 Arial,sans-serif}
.wrap{max-width:1000px;margin:auto}.top{background:linear-gradient(120deg,#8F0621,#D20A2E);color:white;padding:25px;border-radius:12px 12px 0 0}
.top h1{overflow-wrap:anywhere}.panel{background:white;padding:25px;border:1px solid #F0C5D0;border-radius:0 0 12px 12px}
.tags{display:flex;gap:8px;flex-wrap:wrap}.tag{padding:5px 10px;border-radius:20px;background:#FBE1E7;color:#A30824;font-size:11px;font-weight:bold}
.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.meta div{padding:12px;background:#FCE8ED;border-radius:9px}
.meta small{display:block;color:#8C6872;font-size:10px;font-weight:bold}.description{white-space:pre-wrap;overflow-wrap:anywhere}
.file-frame{height:70vh;border:1px solid #F0C5D0;border-radius:9px;overflow:hidden}.file-frame iframe{width:100%;height:100%;border:0}
.image-frame{height:auto;min-height:180px;padding:15px;display:flex;justify-content:center}.image-frame img{max-width:100%;max-height:70vh;object-fit:contain}
.no-file,.unsupported-preview{padding:25px;text-align:center;border:1px dashed #F0C5D0}.download-row a{color:#D20A2E;font-weight:bold}
@media(max-width:600px){body{padding:10px}.meta{grid-template-columns:1fr}.panel{padding:16px}}
</style></head><body><main class="wrap">
<header class="top"><small>LGChem TRADING &amp; MANUFACTURING · COMPANY ANNOUNCEMENT</small><h1>${escapeHtml(item.title)}</h1></header>
<section class="panel">
<div class="tags"><span class="tag">${escapeHtml((item.priority || 'normal').toUpperCase())}</span><span class="tag">${escapeHtml((item.status || 'draft').toUpperCase())}</span></div>
<div class="meta">
<div><small>Department / Category</small><strong>${escapeHtml(CATEGORY_LABELS[item.category] || 'General')}</strong></div>
<div><small>Announcement Date</small><strong>${escapeHtml(formatAnnouncementDate(item.date))}</strong></div>
<div><small>Attachment</small><strong>${escapeHtml(fileName || 'None')}</strong></div>
</div>
<h2>Announcement Details</h2><div class="description">${escapeHtml(item.description)}</div>
<h2>Attached File</h2>${fileSection}
</section></main></body></html>`;

    viewer.document.open();
    viewer.document.write(detailHtml);
    viewer.document.close();
}

/* DELETE */
function deleteAnnouncement(id) {
    const item = announcements.find(record => record.id === id);
    if (!item) return;
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    const previous = announcements.slice();
    announcements = announcements.filter(record => record.id !== id);

    if (!persistAnnouncements()) announcements = previous;
    renderAnnouncements();
}

/* SIDEBAR - SINGLE IMPLEMENTATION */
function updateSidebarState() {
    const sidebar = $('sidebar');
    const main = $('main');
    const button = $('sidebarToggle');
    const isMobile = window.innerWidth <= 900;

    if (isMobile) {
        sidebar.classList.remove('collapsed');
        main.classList.remove('expanded');
        button.setAttribute('aria-expanded',String(sidebar.classList.contains('open')));
    } else {
        sidebar.classList.remove('open');
        main.classList.toggle('expanded',sidebar.classList.contains('collapsed'));
        button.setAttribute('aria-expanded',String(!sidebar.classList.contains('collapsed')));
    }
}

function toggleSidebar() {
    const sidebar = $('sidebar');

    if (window.innerWidth <= 900) {
        sidebar.classList.toggle('open');
    } else {
        sidebar.classList.toggle('collapsed');
    }
    updateSidebarState();
}

function closeMobileSidebar() {
    if (window.innerWidth <= 900) {
        $('sidebar').classList.remove('open');
        updateSidebarState();
    }
}

/* THEME */
function toggleTheme() {
    document.body.classList.toggle('dark');
    const enabled = document.body.classList.contains('dark');

    try {
        localStorage.setItem('lgchem_theme',enabled ? 'true' : 'false');
    } catch (error) {
        console.warn('Theme preference could not be saved.',error);
    }

    $('themeToggle').innerHTML = enabled
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

/* PROFILE AND LOGOUT */
function toggleProfileMenu(event) {
    event.stopPropagation();
    const menu = $('profileDropdown');
    menu.classList.toggle('show');
    $('profileButton').setAttribute('aria-expanded',String(menu.classList.contains('show')));
}

function closeProfileMenu() {
    $('profileDropdown').classList.remove('show');
    $('profileButton').setAttribute('aria-expanded','false');
}

function logout() {
    try {
        sessionStorage.removeItem('lgchem_current_user');
    } catch (error) {
        console.warn('Unable to clear the current session.',error);
    }

    const loginUrl = new URL('../../../pages/auth/login.html', __DASHBOARD_SCRIPT_SRC__);
    window.location.replace(loginUrl.href);
}

/* DATE */
function updateDate() {
    const now = new Date();
    const options = {timeZone:'Asia/Manila'};

    $('year').textContent = now.toLocaleDateString('en-PH',{...options,year:'numeric'});
    $('month').textContent = now.toLocaleDateString('en-PH',{...options,month:'long',day:'numeric'});
    $('day').textContent = now.toLocaleDateString('en-PH',{...options,weekday:'long'});
    $('footerYear').textContent = now.toLocaleDateString('en-PH',{...options,year:'numeric'});
}

/* WEATHER */
function weatherDescription(code) {
    const map = {
        0:['Clear sky','fa-sun'],1:['Mainly clear','fa-sun'],2:['Partly cloudy','fa-cloud-sun'],
        3:['Overcast','fa-cloud'],45:['Fog','fa-smog'],48:['Fog','fa-smog'],
        51:['Light drizzle','fa-cloud-rain'],53:['Drizzle','fa-cloud-rain'],55:['Heavy drizzle','fa-cloud-showers-heavy'],
        61:['Light rain','fa-cloud-rain'],63:['Rain','fa-cloud-rain'],65:['Heavy rain','fa-cloud-showers-heavy'],
        80:['Rain showers','fa-cloud-showers-heavy'],81:['Rain showers','fa-cloud-showers-heavy'],
        82:['Heavy showers','fa-cloud-showers-heavy'],95:['Thunderstorm','fa-cloud-bolt'],
        96:['Thunderstorm','fa-cloud-bolt'],99:['Severe thunderstorm','fa-cloud-bolt']
    };
    return map[code] || ['Weather conditions','fa-cloud'];
}

async function loadWeather() {
    const box = $('weatherCurrent');
    const forecast = $('weatherForecast');
    const refresh = $('weatherRefresh');

    refresh.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    refresh.disabled = true;

    const url = 'https://api.open-meteo.com/v1/forecast?' +
        'latitude=14.4297&longitude=120.9367' +
        '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        '&forecast_days=5&timezone=Asia%2FManila';

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Weather service unavailable');

        const data = await response.json();
        if (!data.current || !data.daily) throw new Error('Incomplete weather data');

        const c = data.current;
        const condition = weatherDescription(c.weather_code);

        box.querySelector('.weather-current-main').innerHTML = `
            <span class="weather-icon"><i class="fa-solid ${c.is_day ? condition[1] : 'fa-moon'}"></i></span>
            <div>
                <div class="weather-temp">${Math.round(c.temperature_2m)}°C</div>
                <div class="weather-condition">${escapeHtml(condition[0])}</div>
                <div class="weather-feels">Feels like ${Math.round(c.apparent_temperature)}°C</div>
            </div>`;

        $('weatherDetails').innerHTML = `
            <div class="weather-detail"><i class="fa-solid fa-droplet"></i><strong>${c.relative_humidity_2m}%</strong><span>Humidity</span></div>
            <div class="weather-detail"><i class="fa-solid fa-wind"></i><strong>${Math.round(c.wind_speed_10m)} km/h</strong><span>Wind</span></div>
            <div class="weather-detail"><i class="fa-solid fa-cloud-rain"></i><strong>${c.precipitation ?? 0} mm</strong><span>Precipitation</span></div>`;

        forecast.replaceChildren();

        data.daily.time.forEach((date,index) => {
            const day = new Date(date + 'T12:00:00');
            const desc = weatherDescription(data.daily.weather_code[index]);
            const item = document.createElement('div');
            item.className = 'weather-forecast-day';

            const label = document.createElement('span');
            label.textContent = index === 0 ? 'Today' : day.toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'});

            const icon = document.createElement('span');
            const iconElement = document.createElement('i');
            iconElement.className = 'fa-solid ' + desc[1];
            icon.title = desc[0];
            icon.append(iconElement);

            const temp = document.createElement('span');
            temp.textContent = `${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°`;

            item.append(label,icon,temp);
            forecast.append(item);
        });

        $('weatherUpdated').textContent = 'Updated ' +
            new Date(c.time).toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'}) +
            ' · Forecast by Open-Meteo';

    } catch (error) {
        console.error('Weather error:',error);
        box.querySelector('.weather-current-main').innerHTML = `
            <span class="weather-icon"><i class="fa-solid fa-cloud"></i></span>
            <div><div class="weather-condition">Weather unavailable</div><div class="weather-feels">Please try again.</div></div>`;
        forecast.textContent = 'Unable to load forecast. Check your internet connection.';
        $('weatherUpdated').textContent = 'Weather data could not be retrieved.';
    } finally {
        refresh.innerHTML = '<i class="fa-solid fa-rotate"></i>';
        refresh.disabled = false;
    }
}

/* FIRE NEWS */
async function loadFireNews() {
    const container = $('fireNewsList');
    const query = encodeURIComponent('fire incident OR fire accident OR wildfire OR fire safety OR fire prevention');
    const rss = 'https://news.google.com/rss/search?q=' + query + '&hl=en-PH&gl=PH&ceid=PH:en';
    const url = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(rss);

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('News service unavailable');

        const data = await response.json();
        if (data.status !== 'ok' || !Array.isArray(data.items) || !data.items.length) {
            throw new Error('No articles found');
        }

        container.replaceChildren();

        data.items.slice(0,5).forEach(article => {
            const item = document.createElement('div');
            item.className = 'fire-news-item';

            const link = document.createElement('a');
            let articleUrl;

            try {
                articleUrl = new URL(article.link);
            } catch {
                return;
            }

            if (articleUrl.protocol !== 'https:' && articleUrl.protocol !== 'http:') return;

            link.href = articleUrl.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = article.title || 'Open news article';

            const meta = document.createElement('div');
            meta.className = 'fire-news-meta';
            const date = new Date(article.pubDate);

            meta.textContent = Number.isNaN(date.getTime())
                ? 'Publication date unavailable'
                : date.toLocaleString('en-PH',{dateStyle:'medium',timeStyle:'short'});

            item.append(link,meta);
            container.append(item);
        });

        if (!container.children.length) throw new Error('No valid articles found');

    } catch (error) {
        console.error('Fire news error:',error);
        container.textContent = 'Unable to load fire news right now. Please try again later.';
    }
}

/* EVENT LISTENERS - REGISTERED ONCE */
document.addEventListener('DOMContentLoaded',() => {

    /* Load saved theme */
    try {
        if (localStorage.getItem('lgchem_theme') === 'true') {
            document.body.classList.add('dark');
            $('themeToggle').innerHTML = '<i class="fa-solid fa-sun"></i>';
        }
    } catch (error) {
        console.warn('Theme preference could not be loaded.',error);
    }

    /* Initial dashboard data */
    loadAnnouncements();
    updateDate();
    loadWeather();
    loadFireNews();
    updateSidebarState();

    /* Sidebar */
    $('sidebarToggle').addEventListener('click',toggleSidebar);
    window.addEventListener('resize',updateSidebarState);

    /* Theme */
    $('themeToggle')?.addEventListener('click',toggleTheme);

    /* Profile */
    $('profileButton')?.addEventListener('click',toggleProfileMenu);
    $('logoutButton')?.addEventListener('click',logout);

    /* Announcement modal */
    $('createAnnouncement')?.addEventListener('click',openAnnouncementModal);
    $('closeAnnouncement')?.addEventListener('click',closeAnnouncementModal);
    $('cancelAnnouncement')?.addEventListener('click',closeAnnouncementModal);

    /* Search and category */
    $('announcementSearch')?.addEventListener('input',renderAnnouncements);

    document.querySelectorAll('.category-btn').forEach(button => {
        button.addEventListener('click',() => switchCategory(button.dataset.category));
    });

    /* Attachments */
    $('announcementFile')?.addEventListener('change',previewAnnouncementFile);
    $('removeAnnouncementFile')?.addEventListener('click',clearAnnouncementAttachment);

    /* Save draft and publish */
    $('saveDraft')?.addEventListener('click',() => saveAnnouncement('draft'));

    $('announcementForm')?.addEventListener('submit',event => {
        event.preventDefault();
        saveAnnouncement('published');
    });

    /* Announcement action buttons */
    $('announcementsGrid')?.addEventListener('click',event => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        if (action === 'view') viewAnnouncement(id);
        if (action === 'edit') editAnnouncement(id);
        if (action === 'delete') deleteAnnouncement(id);
    });

    /* Close modal by clicking outside */
    $('announcementModal')?.addEventListener('click',event => {
        if (event.target === $('announcementModal')) closeAnnouncementModal();
    });

    /* Weather refresh */
    $('weatherRefresh')?.addEventListener('click',loadWeather);

    /* Close dropdown/sidebar when clicking outside */
    document.addEventListener('click',event => {
        if (!event.target.closest('.profile-container')) closeProfileMenu();

        if (
            window.innerWidth <= 900 &&
            $('sidebar').classList.contains('open') &&
            !event.target.closest('#sidebar') &&
            !event.target.closest('#sidebarToggle')
        ) {
            closeMobileSidebar();
        }
    });

    /* Escape key */
    document.addEventListener('keydown',event => {
        if (event.key === 'Escape') {
            closeProfileMenu();
            closeAnnouncementModal();
            closeMobileSidebar();
        }
    });

    /* Close mobile sidebar after choosing a page */
    document.querySelectorAll('#sidebar nav a').forEach(link => {
        link.addEventListener('click',closeMobileSidebar);
    });

    /* Automatic updates */
    window.setInterval(updateDate,60000);
    window.setInterval(loadWeather,15 * 60 * 1000);
    window.setInterval(loadFireNews,15 * 60 * 1000);
});
