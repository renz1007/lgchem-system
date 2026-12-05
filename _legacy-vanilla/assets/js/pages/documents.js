"use strict";



/* Document catalog: 23 document types grouped into the five categories. */

const CATEGORIES = {

 sales:{label:"Sales",items:[

  ["Sales Quotation","Customer quotations and proposed pricing."],

  ["Sales Order","Confirmed customer sales orders."],

  ["Delivery Receipt","Proof of goods delivered to customers."],

  ["Sales Invoice","Customer billing and sales invoices."],

  ["Official Receipt","Payment receipts and acknowledgements."]

 ]},

 source:{label:"Source Documents",items:[

  ["Purchase Order","Orders issued to suppliers."],

  ["Supplier Invoice","Invoices received from suppliers."],

  ["Receiving Report","Records of received goods and materials."],

  ["Disbursement Voucher","Supporting documents for payments."],

  ["Collection Receipt","Records supporting customer collections."]

 ]},

 journals:{label:"Books of Original Entry",items:[

  ["Sales Journal","Chronological record of credit sales."],

  ["Purchases Journal","Chronological record of credit purchases."],

  ["Cash Receipts Journal","Records of cash received."],

  ["Cash Disbursements Journal","Records of cash payments."]

 ]},

 ledgers:{label:"Ledgers & Summary",items:[

  ["General Ledger","Main ledger accounts and balances."],

  ["Accounts Receivable Ledger","Customer balances and transactions."],

  ["Accounts Payable Ledger","Supplier balances and transactions."],

  ["Inventory Ledger","Stock movement and inventory balances."]

 ]},

 statements:{label:"Financial Statements",items:[

  ["Trial Balance","List of ledger account balances."],

  ["Income Statement","Revenue, expenses, and net income."],

  ["Balance Sheet","Assets, liabilities, and equity."],

  ["Cash Flow Statement","Cash inflows and outflows."],

  ["Statement of Changes in Equity","Movements in owners' equity."]

 ]}

};

const DB_NAME="LG_CHEM_DocumentManagement";

const DB_VERSION=1;

const STORE="documents";

const MAX_FILE_SIZE=25*1024*1024;

let activeCategory="sales";

let activeDocType=null;

let db=null;

let toastTimer=null;

const $=id=>document.getElementById(id);

const allTypes=Object.values(CATEGORIES).flatMap(c=>c.items.map(x=>x[0]));

$("totalTypes").textContent=allTypes.length;



function showToast(message){

 const el=$("toast");el.textContent=message;el.classList.add("show");

 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),3500);

}

function openDatabase(){

 return new Promise((resolve,reject)=>{

  if(!("indexedDB" in window)){reject(new Error("This browser does not support IndexedDB."));return;}

  const request=indexedDB.open(DB_NAME,DB_VERSION);

  request.onupgradeneeded=()=>{const database=request.result;if(!database.objectStoreNames.contains(STORE)){const store=database.createObjectStore(STORE,{keyPath:"id"});store.createIndex("docType","docType",{unique:false});store.createIndex("uploadedAt","uploadedAt",{unique:false});}};

  request.onsuccess=()=>resolve(request.result);

  request.onerror=()=>reject(request.error||new Error("Could not open document storage."));

 });

}

function transaction(mode,action){

 return new Promise((resolve,reject)=>{

  if(!db){reject(new Error("Document storage is not ready."));return;}

  const tx=db.transaction(STORE,mode);const store=tx.objectStore(STORE);

  let result;

  try{result=action(store);}catch(error){reject(error);return;}

  tx.oncomplete=()=>resolve(result?.result);

  tx.onerror=()=>reject(tx.error||new Error("Document storage operation failed."));

  tx.onabort=()=>reject(tx.error||new Error("Document storage operation was cancelled."));

 });

}

function getAllDocuments(){

 return new Promise((resolve,reject)=>{

  const request=db.transaction(STORE,"readonly").objectStore(STORE).getAll();

  request.onsuccess=()=>resolve(request.result||[]);

  request.onerror=()=>reject(request.error);

 });

}

function formatSize(bytes){

 if(bytes<1024)return bytes+" B";

 const units=["KB","MB","GB"];let value=bytes/1024,index=0;

 while(value>=1024&&index<units.length-1){value/=1024;index++;}

 return value.toFixed(value>=10?1:2)+" "+units[index];

}

function formatDate(value){

 return new Intl.DateTimeFormat("en-PH",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Manila"}).format(new Date(value));

}

function iconForFile(file){

 const name=(typeof file==="string"?file:file.name).toLowerCase();

 if(name.endsWith(".pdf"))return "fa-file-pdf";

 if(/\.(doc|docx|rtf)$/.test(name))return "fa-file-word";

 if(/\.(xls|xlsx|csv)$/.test(name))return "fa-file-excel";

 if(/\.(ppt|pptx)$/.test(name))return "fa-file-powerpoint";

 if(/\.(png|jpe?g|gif|webp|svg)$/.test(name))return "fa-file-image";

 if(/\.(zip|rar|7z)$/.test(name))return "fa-file-zipper";

 return "fa-file-lines";

}

function escapeHTML(value){

 return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

}

function renderDocuments(){

 const category=CATEGORIES[activeCategory];

 const query=$("documentSearch").value.trim().toLowerCase();

 const grid=$("recordsGrid");grid.replaceChildren();

 const items=category.items.filter(([name,description])=>{

  const filesCache=window.currentDocuments||[];

  return !query||name.toLowerCase().includes(query)||description.toLowerCase().includes(query)||filesCache.some(f=>f.docType===name&&f.name.toLowerCase().includes(query));

 });

 if(!items.length){grid.innerHTML='<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-magnifying-glass"></i>No matching document types found.</div>';return;}

 items.forEach(([name,description])=>{

  const count=(window.currentDocuments||[]).filter(f=>f.docType===name).length;

  const card=document.createElement("article");card.className="document-card";

  card.innerHTML=`<div class="doc-card-top"><div class="doc-icon"><i class="fa-solid fa-folder-open"></i></div><div><h3>${escapeHTML(name)}</h3><p>${escapeHTML(description)}</p></div></div><div class="doc-count"><i class="fa-regular fa-file"></i> ${count} uploaded ${count===1?"file":"files"}</div><div class="doc-card-actions"><button class="btn btn-primary upload-for-type" type="button"><i class="fa-solid fa-upload"></i> Upload</button><button class="btn btn-light view-for-type" type="button"><i class="fa-regular fa-folder-open"></i> View files</button></div>`;

  card.querySelector(".upload-for-type").addEventListener("click",()=>openUpload(name));

  card.querySelector(".view-for-type").addEventListener("click",()=>{ $("documentSearch").value="";renderFileList(name);document.querySelector(".uploaded-section").scrollIntoView({behavior:"smooth",block:"start"});});

  grid.appendChild(card);

 });

}

function renderFileList(filterType=null){

 const list=$("fileList");list.replaceChildren();

 let docs=(window.currentDocuments||[]).filter(doc=>!filterType||doc.docType===filterType);

 const query=$("documentSearch").value.trim().toLowerCase();

 if(query)docs=docs.filter(doc=>doc.name.toLowerCase().includes(query)||doc.docType.toLowerCase().includes(query));

 docs.sort((a,b)=>b.uploadedAt-a.uploadedAt);

 $("uploadedCount").textContent=`${docs.length} ${docs.length===1?"file":"files"}`;

 if(!docs.length){list.innerHTML='<div class="empty-state"><i class="fa-regular fa-folder-open"></i>No documents found. Upload a file to get started.</div>';return;}

 docs.forEach(doc=>{

  const row=document.createElement("div");row.className="file-row";

  row.innerHTML=`<div class="file-type-icon"><i class="fa-solid ${iconForFile(doc.name)}"></i></div><div class="file-info"><strong>${escapeHTML(doc.name)}</strong><small>${escapeHTML(doc.docType)} · ${formatSize(doc.size)} · ${formatDate(doc.uploadedAt)}</small></div><div class="file-actions"><button type="button" class="preview-file" title="Preview"><i class="fa-regular fa-eye"></i></button><button type="button" class="download-file" title="Download"><i class="fa-solid fa-download"></i></button><button type="button" class="delete-file" title="Delete"><i class="fa-solid fa-trash"></i></button></div>`;

  row.querySelector(".preview-file").addEventListener("click",()=>previewDocument(doc.id));

  row.querySelector(".download-file").addEventListener("click",()=>downloadDocument(doc.id));

  row.querySelector(".delete-file").addEventListener("click",()=>deleteDocument(doc.id));

  list.appendChild(row);

 });

}

async function refreshDocuments(){

 window.currentDocuments=await getAllDocuments();

 $("totalFiles").textContent=window.currentDocuments.length;

 renderDocuments();renderFileList();

}

function switchCategory(category,button){

 if(!CATEGORIES[category])return;

 activeCategory=category;

 document.querySelectorAll(".category-btn").forEach(btn=>btn.classList.toggle("active",btn.dataset.category===category));

 renderDocuments();renderFileList();

}

$("categoryTabs").addEventListener("click",event=>{

 const button=event.target.closest("[data-category]");if(button)switchCategory(button.dataset.category,button);

});

$("documentSearch").addEventListener("input",()=>{renderDocuments();renderFileList();});

function openUpload(docType){

 activeDocType=docType;$("uploadTitle").textContent="Upload: "+docType;

 $("uploadDescription").textContent="Select one or more files for "+docType+".";

 $("fileInput").value="";$("uploadModal").classList.add("show");

}

$("confirmUpload").addEventListener("click",async()=>{

 const files=Array.from($("fileInput").files||[]);

 if(!files.length){showToast("Please select at least one file.");return;}

 const invalid=files.find(file=>file.size>MAX_FILE_SIZE);

 if(invalid){showToast(`${invalid.name} exceeds the 25 MB per-file limit.`);return;}

 if(!activeDocType){showToast("Choose a document type first.");return;}

 const button=$("confirmUpload");button.disabled=true;button.textContent="Uploading...";

 try{

  for(const file of files){

   const record={id:crypto.randomUUID?crypto.randomUUID():"doc-"+Date.now()+"-"+Math.random().toString(16).slice(2),docType:activeDocType,name:file.name,type:file.type||"application/octet-stream",size:file.size,uploadedAt:Date.now(),blob:file};

   await transaction("readwrite",store=>store.add(record));

  }

  $("uploadModal").classList.remove("show");await refreshDocuments();showToast(`${files.length} file(s) uploaded successfully.`);

 }catch(error){console.error(error);showToast("Upload failed. Browser storage may be full or unavailable.");}

 finally{button.disabled=false;button.textContent="Upload selected files";}

});

async function getDocument(id){

 return new Promise((resolve,reject)=>{

  const request=db.transaction(STORE,"readonly").objectStore(STORE).get(id);

  request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);

 });

}

async function previewDocument(id){

 try{

  const doc=await getDocument(id);if(!doc)throw new Error("Document not found.");

  const url=URL.createObjectURL(doc.blob);const body=$("previewBody");body.replaceChildren();

  $("previewTitle").textContent=doc.name;

  if(doc.type.startsWith("image/")){

   const img=document.createElement("img");img.src=url;img.alt=doc.name;img.className="preview-image";body.appendChild(img);

  }else if(doc.type==="application/pdf"||doc.name.toLowerCase().endsWith(".pdf")){

   const frame=document.createElement("iframe");frame.src=url;frame.className="preview-frame";frame.title="PDF preview";body.appendChild(frame);

  }else if(doc.type.startsWith("text/")||/\.(txt|csv|json|md|log)$/i.test(doc.name)){

   const pre=document.createElement("pre");pre.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;max-height:65vh;overflow:auto;padding:12px;background:var(--page);border-radius:8px";

   pre.textContent=await doc.blob.text();body.appendChild(pre);

  }else{

   const message=document.createElement("p");message.textContent="Preview is not available for this file type. Use Download to open it with a compatible application.";body.appendChild(message);

   const link=document.createElement("a");link.href=url;link.download=doc.name;link.className="btn btn-primary";link.textContent="Download file";body.appendChild(link);

  }

  $("previewModal").classList.add("show");

  $("previewModal").dataset.objectUrl=url;

 }catch(error){console.error(error);showToast("Unable to preview this document.");}

}

async function downloadDocument(id){

 try{

  const doc=await getDocument(id);if(!doc)throw new Error("Document not found.");

  const url=URL.createObjectURL(doc.blob);const link=document.createElement("a");link.href=url;link.download=doc.name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);

 }catch(error){console.error(error);showToast("Unable to download this document.");}

}

async function deleteDocument(id){

 const doc=await getDocument(id);if(!doc)return;

 if(!confirm(`Delete "${doc.name}" permanently from this browser?`))return;

 try{

  await transaction("readwrite",store=>store.delete(id));await refreshDocuments();showToast("Document deleted.");

 }catch(error){console.error(error);showToast("Could not delete the document.");}

}

document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>closeModal(button.dataset.close)));

document.querySelectorAll(".modal-backdrop").forEach(modal=>modal.addEventListener("click",event=>{if(event.target===modal)closeModal(modal.id);}));

function closeModal(id){

 const modal=$(id);if(!modal)return;

 modal.classList.remove("show");

 if(id==="previewModal"&&modal.dataset.objectUrl){URL.revokeObjectURL(modal.dataset.objectUrl);delete modal.dataset.objectUrl;}

}

document.addEventListener("keydown",event=>{if(event.key==="Escape"){closeModal("uploadModal");closeModal("previewModal");$("profileDropdown").classList.remove("show");}});



/* Shared shell controls */

$("sidebarToggle").addEventListener("click",()=>{

 const side=$("sidebar"),main=$("main");

 if(innerWidth<=920)side.classList.toggle("open");else{side.classList.toggle("collapsed");main.classList.toggle("expanded");}

});

document.addEventListener("click",event=>{if(innerWidth<=920&&$("sidebar").classList.contains("open")&&!$("sidebar").contains(event.target)&&!$("sidebarToggle").contains(event.target))$("sidebar").classList.remove("open");});

$("themeToggle").addEventListener("click",()=>{

 const dark=!document.body.classList.contains("dark");document.body.classList.toggle("dark",dark);

 $("themeToggle").innerHTML=dark?'<i class="fa-solid fa-sun"></i>':'<i class="fa-solid fa-moon"></i>';

 try{localStorage.setItem("lgchem_theme",String(dark));}catch(e){}

});

try{if(localStorage.getItem("lgchem_theme")==="true"){$("themeToggle").click();}}catch(e){}

$("profileButton").addEventListener("click",event=>{event.stopPropagation();$("profileDropdown").classList.toggle("show");});

document.addEventListener("click",event=>{if(!event.target.closest(".profile-container"))$("profileDropdown").classList.remove("show");});

$("logoutButton").addEventListener("click",()=>{

 if(!confirm("Are you sure you want to logout?"))return;

 try{sessionStorage.removeItem("lgchem_current_user");}catch(e){}

 window.location.href="../auth/login.html";

});



/* Date, weather, and fire-news sidebar */

function updateDate(){

 const now=new Date(),opts={timeZone:"Asia/Manila"};

 $("month").textContent=new Intl.DateTimeFormat("en-PH",{...opts,month:"long",day:"numeric"}).format(now);

 $("year").textContent=new Intl.DateTimeFormat("en-PH",{...opts,year:"numeric"}).format(now);

 $("day").textContent=new Intl.DateTimeFormat("en-PH",{...opts,weekday:"long"}).format(now);

 $("footerYear").textContent=new Intl.DateTimeFormat("en-PH",{...opts,year:"numeric"}).format(now);

}

async function loadWeather(){

 const button=$("weatherRefresh");button.disabled=true;button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>';

 try{

  const url="https://api.open-meteo.com/v1/forecast?latitude=14.424624&longitude=121.045152&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FManila&forecast_days=5";

  const response=await fetch(url);if(!response.ok)throw new Error("Weather service unavailable");

  const data=await response.json(),c=data.current,d=data.daily;

  $("weatherCurrent").querySelector("div").innerHTML=`<div class="weather-temp">${Math.round(c.temperature_2m)}°C</div><div class="weather-condition">Feels like ${Math.round(c.apparent_temperature)}°C · Code ${c.weather_code}</div>`;

  $("weatherDetails").innerHTML=`<div class="weather-detail"><strong>${c.relative_humidity_2m}%</strong><span>Humidity</span></div><div class="weather-detail"><strong>${Math.round(c.wind_speed_10m)} km/h</strong><span>Wind</span></div><div class="weather-detail"><strong>${c.precipitation} mm</strong><span>Rain</span></div>`;

  $("weatherForecast").innerHTML=d.time.map((date,i)=>`<div class="weather-forecast-day"><span>${new Intl.DateTimeFormat("en-PH",{weekday:"short",timeZone:"Asia/Manila"}).format(new Date(date+"T12:00:00"))}</span><span>${Math.round(d.temperature_2m_min[i])}° / ${Math.round(d.temperature_2m_max[i])}°C</span></div>`).join("");

 }catch(error){$("weatherCurrent").querySelector("div").innerHTML='<div class="weather-condition">Weather unavailable</div>';$("weatherForecast").textContent="Unable to load forecast. Check your internet connection.";}

 finally{button.disabled=false;button.innerHTML='<i class="fa-solid fa-rotate"></i>';}

}

$("weatherRefresh").addEventListener("click",loadWeather);

async function loadFireNews(){

 const target=$("fireNewsList");

 try{

  const response=await fetch("https://news.google.com/rss/search?q=fire%20incidents%20OR%20wildfires%20OR%20fire%20safety&hl=en-PH&gl=PH&ceid=PH:en");

  if(!response.ok)throw new Error("News feed unavailable");

  const xml=new DOMParser().parseFromString(await response.text(),"text/xml");

  const items=Array.from(xml.querySelectorAll("item")).slice(0,4);

  if(!items.length)throw new Error("No news items");

  target.replaceChildren();

  items.forEach(item=>{

   const title=item.querySelector("title")?.textContent||"Fire safety update";

   const link=item.querySelector("link")?.textContent||"https://news.google.com/";

   const date=item.querySelector("pubDate")?.textContent||"";

   const wrapper=document.createElement("div");wrapper.className="fire-news-item";

   const anchor=document.createElement("a");anchor.href=link;anchor.target="_blank";anchor.rel="noopener noreferrer";anchor.textContent=title;

   const meta=document.createElement("div");meta.className="fire-news-meta";meta.textContent=date;

   wrapper.append(anchor,meta);target.appendChild(wrapper);

  });

 }catch(error){target.textContent="Fire news feed could not be loaded. Use View All Fire News to see current reports.";}

}

async function initializePage(){

 updateDate();

 try{db=await openDatabase();await refreshDocuments();}

 catch(error){console.error(error);$("recordsGrid").innerHTML='<div class="empty-state" style="grid-column:1/-1">Document storage could not be initialized. Please use a modern browser with IndexedDB enabled.</div>';showToast("Document storage is unavailable.");}

 loadWeather();loadFireNews();

}

initializePage();
