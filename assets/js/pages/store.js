"use strict";

/* Product catalog
   Keep product images inside your project and use relative paths.
   If an image is unavailable, the product's icon is shown instead.
*/
const products = [
  /*Extinguishers and Suppression*/
  {
    name: "ABC Dry Chemical Fire Extinguisher",
    cat: "Extinguishers",
    price: "₱1,250",
    old: "₱1,500",
    image: "../../assets/images/products/extinguishers-and-suppression/abc-dry-chemical-fire-extinguisher.jpg",
    tag: "POPULAR",
    rating: "4.9",
    sold: "120 sold"
  },
  {
    name: "AFFF Fire Extinguisher",
    cat: "Extinguishers",
    price: "₱2,850",
    old: "₱3,200",
    image: "../../assets/images/products/extinguishers-and-suppression/afff-fire-extinguisher.jpg",
    tag: "",
    rating: "4.8",
    sold: "86 sold"
  },
  {
    name: "Automatic Fire Suppression System",
    cat: "Suppression",
    price: "₱8,500",
    old: "₱9,500",
    image: "../../assets/images/products/extinguishers-and-suppression/automatic-sprinkler-fire-extinguisher.jpg",
    tag: "FEATURED",
    rating: "4.9",
    sold: "32 sold"
  },
  {
    name: "Blue Modular Foam Fire Extinguisher",
    cat: "Extinguishers",
    price: "₱650",
    old: "₱790",
    image: "../../assets/images/products/extinguishers-and-suppression/blue-modular-foam-fire-extinguisher.jpg",
    tag: "",
    rating: "4.8",
    sold: "210 sold"
  },
  {
    name: "Carbon Dioxide (CO₂) Fire Extinguisher",
    cat: "Extinguisher",
    price: "₱480",
    old: "₱550",
    image: "../../assets/images/products/extinguishers-and-suppression/carbon-dioxide-fire-extinguisher.jpg",
    tag: "",
    rating: "4.7",
    sold: "74 sold"
  },
  {
    name: "Ceiling Fire Extinguisher Sprinker",
    cat: "Extinguisher",
    price: "₱1,990",
    old: "₱2,300",
    image: "../../assets/images/products/extinguishers-and-suppression/ceiling-fire-extinguisher-sprinkler.jpg",
    tag: "",
    rating: "4.8",
    sold: "95 sold"
  },
  {
    name: "Clean Agent Fire Extinguishers",
    cat: "Extinguisher",
    price: "₱950",
    old: "₱1,100",
    image: "../../assets/images/products/extinguishers-and-suppression/clean-agent-fire-extinguisher.jpg",
    tag: "",
    rating: "4.9",
    sold: "63 sold"
  },
  {
    name: "Flame Defender Automatic Fire Extinguisher" ,
    cat: "Extinguisher",
    price: "₱780",
    old: "₱900",
    image: "../../assets/images/products/extinguishers-and-suppression/flame-defender-automatic-fire-extinguisher.jpg",
    tag: "",
    rating: "4.7",
    sold: "51 sold"
  },
  {
    name: "Hanging Fire Suppression Unit",
    cat: "Suppression",
    price: "₱350",
    old: "",
    image: "../../assets/images/products/extinguishers-and-suppression/hanging-fire-suppression-unit.jpg",
    tag: "SERVICE",
    rating: "4.9",
    sold: "180 served"
  },
  {
    name: "Mollimax Modular Automatic Extinguisher",
    cat: "Extinguisher",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/extinguishers-and-suppression/mollimax-modular-automatic-fire-extinguisher.jpg",
    tag: "",
    rating: "4.6",
    sold: "190 served"
  },
  {
    name: "Stainless Steel Kitchen Fire Extinguisher",
    cat: "Extinguisher",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/extinguishers-and-suppression/stainless-steel-kitchen-fire-extinguisher.jpg",
    tag: "",
    rating: "4.9",
    sold: "170 served"
  },
  /*Fire and Smoke Detection Devices*/
  {
    name: "Heat Detector",
    cat: "Fire and Smoke Detection",
    price: "₱800",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/heat-detector.jpg",
    tag: "",
    rating: "4.3",
    sold: "190 served"
  },
  {
    name: "Horn Strobe",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/horn-strobe.jpg",
    tag: "",
    rating: "4.0",
    sold: "170 served"
  },
  {
    name: "Ionization Smoke Detector",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/ionization-smoke-detector.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Manual Pull Station",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/manual-pull-station.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Photelectric Smoke Detector",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/photoelectric-smoke-detector.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Rate of Rise Heat Detector",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/rate-of-rise-heat-detector.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Smoke and Carbon Monoxide Detector",
    cat: "Fire and Smoke Detection",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/fire-and-smoke-detection/smoke-and-carbon-monoxide-detector.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /*CCTV*/
  {
    name: "Analog CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/analog-cctv-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Bullet CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/bullet-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Dome CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/dome-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "DVR Digital Video Recorder",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/dvr-digital-video-recorder.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "IP Camera Internet Protocol",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/ip-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "NVR Network Video Recorder",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/nvr-network-video-recorder.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "PTZ Camera Pan Tilt CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/ptz-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Thermal CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/thermal-cctv-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Turret CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/turret-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Wireless CCTV Camera",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/wireless-cctv-camera.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "XVR Hybrid Video Recorder",
    cat: "CCTV",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/cctv/xvr-hybrid-video-recorder.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /*Safety & PPE*/
  /*Body Protection*/
  {
    name: "Chemical Protective Suit",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/body-protection/chemical-protective-suit.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  }, 
  {
    name: "Fire Resistant Cloting",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/body-protection/fire-resistant-clothing.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  }, 
  {
    name: "Protective Coveralls",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/body-protection/protective-coveralls.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Reflective Safety Vest",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/body-protection/reflective-safety-vest.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /* Eye and Face Protection */
    {
    name: "Face Shield Protects Face",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/eye-and-face-protection/face-shield.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Glasses",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/eye-and-face-protection/safety-glasses.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Goggles",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/eye-and-face-protection/safety-goggles.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Welding Helmet",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/eye-and-face-protection/welding-helmet.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /*Fall Protection */
  {
    name: "Anchorage Connector",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/fall-protection/anchorage-connector.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Full Body Harness",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/fall-protection/full-body-harness.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Lanyard",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/fall-protection/safety-lanyard.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
    {
    name: "Self Retracting Lifeline",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/fall-protection/self-retracting-lifeline.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /* Foot Protection */
   {
    name: "Anti-Slip Safety Shoes",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/foot-protection/anti-slip-safety-shoes.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Metatarsal Guard Boots",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/foot-protection/metatarsal-guard-boots.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Rubber Safety Boots",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/foot-protection/rubber-safety-boots.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Steel Toe Shoes",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/foot-protection/steel-toe-boots.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /* Hand Protection */
  {
    name: "Chemical Resistant Gloves",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hand-protection/chemical-resistant-gloves.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Cut Resistant Gloves",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hand-protection/cut-resistant-gloves.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  }, 
  {
    name: "Heat Resistant Gloves",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hand-protection/heat-resistant-gloves.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Leather Gloves",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hand-protection/leather-gloves.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Helmet Blue",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-blue.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Helmet Brown",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-brown.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
    {
    name: "Safety Helmet Gray",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-gray.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Safety Helmet Green",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-green.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Safety Helmet Orange",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-orange.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Safety Helmet Pink",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-pink.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
    {
    name: "Safety Helmet Red",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-red.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
    {
    name: "Safety Helmet White",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-white.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Safety Helmet Yellow",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/head-protection/safety-helmet-yellow.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /* Hearing Protection */
  {
    name: "Earmuffs Protect Hearing",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hearing-protection/earmuffs.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Earplugs",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/hearing-protection/earplugs.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
   {
    name: "Half Face Respirator",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/respiratory-protection/half-face-respirator.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "N95 Respirator",
    cat: "Safety & PPE",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/safety-and-ppe/respiratory-protection/n95-respirator.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  /*Services*/
  {
    name: "Package 3 Fire Extinguisher",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/fire-extinguisher-package-3.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 5 Fire Extinguisher",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/fire-extinguisher-package-5.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 10 Fire Extinguisher",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/fire-extinguisher-package-10.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 20 Fire Extinguisher",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/fire-extinguisher-package-20.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 3 CCTV Camera and 2 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-3-cameras-2-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 3 CCTV Camera and 1 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-3-cameras-1-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 5 CCTV Camera and 1 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-5-cameras-1-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 5 CCTV Camera and 2 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-5-cameras-2-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 10 CCTV Camera and 2 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-10-cameras-2-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 20 CCTV Camera and 1 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-20-cameras-1-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 10 CCTV Camera and 1 DVR",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/cctv-package-10-cameras-1-dvr.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 20 PPE and 20 Safety Items",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/safety-and-ppe-package-20.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Package 10 PPE and 10 Safety Items",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/safety-and-ppe-package-10.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
  {
    name: "Full Set PPE and Safety Items",
    cat: "Services",
    price: "₱600",
    old: "",
    image: "../../assets/images/products/services/safety-and-ppe-full-package.jpg",
    tag: "",
    rating: "4.5",
    sold: "150 served"
  },
];
let activeFilter = "All";
let cartCount = 0;
let query = "";
let toastTimer = null;
const wishlist = new Set();

const grid = document.getElementById("productGrid");
const resultCount = document.getElementById("resultCount");
const cartCountElement = document.getElementById("cartCount");
const toastElement = document.getElementById("toast");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>\"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

function productMatchesFilter(product) {
  if (activeFilter === "All") return true;
  if (activeFilter === "Extinguishers") return /extinguisher/i.test(product.cat) || /extinguisher/i.test(product.name);
  if (activeFilter === "Suppression") return /suppression/i.test(product.cat) || /suppression|sprinkler/i.test(product.name);
  if (activeFilter === "CCTV") return /cctv/i.test(product.cat);
  if (activeFilter === "Safety & PPE") return /safety|ppe/i.test(product.cat);
  if (activeFilter === "Services") return /service|refill/i.test(product.cat);
  return product.cat === activeFilter;
}

const DEAL_COUNT = 5;
const FLASH_DURATION = 60 * 60 * 1000;
const PROMOTION_DURATION = 24 * 60 * 60 * 1000;
const dealStorageKeys = { flash: "lgchem_flash_deal_cycle_v1", promotion: "lgchem_promotion_cycle_v1" };
function shuffledProductIndexes() {
  const indexes = products.map((_, i) => i);
  for (let i = indexes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }
  return indexes.slice(0, Math.min(DEAL_COUNT, indexes.length));
}
function loadDealCycle(type, duration) {
  const key = dealStorageKeys[type];
  let cycle;
  try { cycle = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
  const now = Date.now();
  if (!cycle || !Array.isArray(cycle.indexes) || !cycle.indexes.length || !Number.isFinite(cycle.endsAt) || cycle.endsAt <= now) {
    cycle = { indexes: shuffledProductIndexes(), endsAt: now + duration };
    try { localStorage.setItem(key, JSON.stringify(cycle)); } catch {}
  }
  return cycle;
}
let flashCycle = loadDealCycle("flash", FLASH_DURATION);
let promotionCycle = loadDealCycle("promotion", PROMOTION_DURATION);
function dealCard(index, label) {
  const p = products[index];
  if (!p) return "";
  const name = escapeHTML(p.name), image = p.image ? escapeHTML(p.image) : "";
  return `<article class="product"><div class="product-art"><span class="product-fallback" aria-hidden="true">${escapeHTML(p.icon || "📦")}</span>${image ? `<img class="product-image" src="${image}" alt="${name}" loading="lazy" onerror="this.remove();">` : ""}<span class="tag">${label}</span></div><div class="product-info"><div class="product-name">${name}</div><div class="price">${escapeHTML(p.price)}${p.old ? `<span class="old">${escapeHTML(p.old)}</span>` : ""}</div><div class="meta"><span>★ ${escapeHTML(p.rating || "N/A")}</span><span>${escapeHTML(p.sold || "")}</span></div><button class="add" type="button" data-add="${index}">＋ ADD TO CART</button></div></article>`;
}
function renderDealGrids() {
  document.getElementById("flashDealGrid").innerHTML = flashCycle.indexes.map(i => dealCard(i, "FLASH DEAL")).join("");
  document.getElementById("promotionProductGrid").innerHTML = promotionCycle.indexes.map(i => dealCard(i, "PROMOTION")).join("");
}
function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  return [h, m, sec].map(v => String(v).padStart(2, "0")).join(":");
}
function updateDealCountdowns() {
  const now = Date.now();
  if (now >= flashCycle.endsAt) { flashCycle = { indexes: shuffledProductIndexes(), endsAt: now + FLASH_DURATION }; try { localStorage.setItem(dealStorageKeys.flash, JSON.stringify(flashCycle)); } catch {} renderDealGrids(); }
  if (now >= promotionCycle.endsAt) { promotionCycle = { indexes: shuffledProductIndexes(), endsAt: now + PROMOTION_DURATION }; try { localStorage.setItem(dealStorageKeys.promotion, JSON.stringify(promotionCycle)); } catch {} renderDealGrids(); }
  document.getElementById("flashCountdown").textContent = formatCountdown(flashCycle.endsAt - now);
  document.getElementById("promotionCountdown").textContent = formatCountdown(promotionCycle.endsAt - now);
}
function startDealTimers() { renderDealGrids(); updateDealCountdowns(); setInterval(updateDealCountdowns, 1000); }

function renderProducts() {
  if (!grid || !resultCount) return;
  const normalizedQuery = query.toLocaleLowerCase();
  const shown = products.map((product, originalIndex) => ({ product, originalIndex }))
    .filter(({ product }) => productMatchesFilter(product) &&
      `${product.name} ${product.cat}`.toLocaleLowerCase().includes(normalizedQuery));

  resultCount.textContent = `Showing ${shown.length} product(s)`;
  if (!shown.length) {
    grid.innerHTML = '<div class="empty">No products found. Try another keyword or category.</div>';
    return;
  }

  grid.innerHTML = shown.map(({ product, originalIndex }) => {
    const name = escapeHTML(product.name);
    const icon = escapeHTML(product.icon || "📦");
    const image = product.image ? escapeHTML(product.image) : "";
    const tag = product.tag ? `<span class="tag">${escapeHTML(product.tag)}</span>` : "";
    const oldPrice = product.old ? `<span class="old">${escapeHTML(product.old)}</span>` : "";
    const liked = wishlist.has(originalIndex);
    return `
      <article class="product">
        <div class="product-art">
          <span class="product-fallback" aria-hidden="true">${icon}</span>
          ${image ? `<img class="product-image" src="${image}" alt="${name}" loading="lazy" onerror="this.remove();">` : ""}
          ${tag}
          <button class="heart ${liked ? "liked" : ""}" type="button" aria-label="${liked ? "Remove" : "Add"} ${name} ${liked ? "from" : "to"} wishlist" aria-pressed="${liked}" data-wishlist="${originalIndex}">${liked ? "♥" : "♡"}</button>
        </div>
        <div class="product-info">
          <div class="product-name">${name}</div>
          <div class="price">${escapeHTML(product.price)}${oldPrice}</div>
          <div class="meta"><span>★ ${escapeHTML(product.rating || "N/A")}</span><span>${escapeHTML(product.sold || "")}</span></div>
          <button class="add" type="button" data-add="${originalIndex}">＋ ADD TO CART</button>
        </div>
      </article>`;
  }).join("");
}

function showToast(message) {
  if (!toastElement) return;
  toastElement.textContent = message;
  toastElement.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastElement.classList.remove("show"), 2200);
}

const ACCOUNT_STORAGE_KEY="lgchem_customer_accounts_v1";
const SESSION_STORAGE_KEY="lgchem_customer_session_v1";
let currentCustomer=(()=>{try{return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)||"null")}catch{return null}})();
let pendingCartProduct=null;
function getAccounts(){try{const a=JSON.parse(localStorage.getItem(ACCOUNT_STORAGE_KEY)||"[]");return Array.isArray(a)?a:[]}catch{return []}}
function isGmailAddress(email){return /^[A-Z0-9._%+-]+@gmail\.com$/i.test(String(email||"").trim());}
function updateAccountLink(){const el=document.getElementById("accountLink");if(el)el.textContent=currentCustomer?`Hi, ${currentCustomer.name} / Logout`:"Login / Sign Up";updateCartAccess();}
function handleAccountClick(){if(!currentCustomer){openAuth();return;}currentCustomer=null;pendingCartProduct=null;try{localStorage.removeItem(SESSION_STORAGE_KEY);localStorage.removeItem(CART_STORAGE_KEY);}catch{}cart=[];closeCart();closeAuth();updateAccountLink();renderCart();}
function updateCartAccess(){const link=document.getElementById("cartLink");if(!link)return;const enabled=!!currentCustomer;link.classList.toggle("cart-disabled",!enabled);link.setAttribute("aria-disabled",String(!enabled));link.setAttribute("tabindex",enabled?"0":"-1");link.title=enabled?"Open shopping cart":"Log in to enable your shopping cart";}
function openAuth(){document.getElementById("authOverlay").classList.add("open");document.getElementById("authOverlay").setAttribute("aria-hidden","false");switchAuth("login");}
function closeAuth(){const o=document.getElementById("authOverlay");o.classList.remove("open");o.setAttribute("aria-hidden","true");}
let pendingSignup=null;
let demoVerificationCode="";
let demoVerificationExpiresAt=0;
function showVerificationScreen(signup){
  document.getElementById("signupForm").style.display="none";
  document.getElementById("loginForm").style.display="none";
  document.getElementById("verificationForm").style.display="grid";
  document.getElementById("verificationInfo").innerHTML="Sample verification code for <strong>"+escapeHTML(signup.email)+"</strong>:<br><strong style=\"display:inline-block;margin:10px 0;padding:10px 18px;border-radius:10px;background:#fff0f2;color:#D20A2E;font-size:25px;letter-spacing:7px\">"+demoVerificationCode+"</strong><br>Enter this code below to complete your sample verification.";
  document.getElementById("verificationCode").value="";
  document.getElementById("authMessage").textContent="Enter the sample code shown above to verify your email.";
}
function switchAuth(mode){const login=mode==="login";document.getElementById("loginForm").style.display=login?"grid":"none";document.getElementById("signupForm").style.display=login?"none":"grid";document.getElementById("verificationForm").style.display="none";document.getElementById("loginTab").classList.toggle("active",login);document.getElementById("signupTab").classList.toggle("active",!login);document.getElementById("authMessage").textContent=login?"Log in to continue adding products to your cart.":"Create an account. Complete the sample email verification to activate it.";}
function requestEmailVerification(signup){
  pendingSignup=signup;
  demoVerificationCode=String(Math.floor(100000+Math.random()*900000));
  demoVerificationExpiresAt=Date.now()+5*60*1000;
  showVerificationScreen(signup);
  showToast("Sample verification code generated.");
  return true;
}
function verifyPendingSignup(){
  if(!pendingSignup){showToast("Please sign up again to request a verification code.");return;}
  const code=document.getElementById("verificationCode").value.trim();
  if(Date.now()>demoVerificationExpiresAt){showToast("This code has expired. Please request a new code.");return;}
  if(!/^\d{6}$/.test(code)||code!==demoVerificationCode){showToast("Incorrect verification code. Please try again.");return;}
  const accounts=getAccounts();
  if(accounts.some(a=>a.email===pendingSignup.email)){showToast("This email already has an account. Please log in.");pendingSignup=null;demoVerificationCode="";switchAuth("login");return;}
  const customer={name:pendingSignup.name,email:pendingSignup.email,password:pendingSignup.password,verified:true};
  accounts.push(customer);
  try{localStorage.setItem(ACCOUNT_STORAGE_KEY,JSON.stringify(accounts));}catch{showToast("Could not save the sample account in this browser.");return;}
  pendingSignup=null;demoVerificationCode="";demoVerificationExpiresAt=0;finishCustomerLogin(customer);
}
function finishCustomerLogin(customer){currentCustomer={name:customer.name,email:customer.email};try{localStorage.setItem(SESSION_STORAGE_KEY,JSON.stringify(currentCustomer))}catch{}updateAccountLink();closeAuth();showToast("Welcome, "+currentCustomer.name+"!");if(pendingCartProduct!==null){const index=pendingCartProduct;pendingCartProduct=null;addCart(index);}}
document.getElementById("authOverlay").addEventListener("click",e=>{if(e.target.id==="authOverlay")closeAuth();});
document.getElementById("loginForm").addEventListener("submit",e=>{e.preventDefault();const email=document.getElementById("loginEmail").value.trim().toLowerCase(),password=document.getElementById("loginPassword").value;if(!isGmailAddress(email)){showToast("Only valid @gmail.com addresses are accepted.");document.getElementById("loginEmail").focus();return;}const user=getAccounts().find(a=>a.email===email&&a.password===password);if(!user){showToast("Incorrect email or password. Please sign up if new.");return;}finishCustomerLogin(user);});
document.getElementById("signupForm").addEventListener("submit",e=>{e.preventDefault();const name=document.getElementById("signupName").value.trim(),email=document.getElementById("signupEmail").value.trim().toLowerCase(),password=document.getElementById("signupPassword").value,confirmPassword=document.getElementById("signupConfirm").value;if(!name){showToast("Please enter your full name.");return;}if(!isGmailAddress(email)){showToast("Only valid @gmail.com addresses are accepted.");document.getElementById("signupEmail").focus();return;}if(password.length<6){showToast("Password must be at least 6 characters.");return;}if(password!==confirmPassword){showToast("Passwords do not match.");return;}if(getAccounts().some(a=>a.email===email)){showToast("This email already has an account. Please log in.");switchAuth("login");document.getElementById("loginEmail").value=email;return;}pendingSignup={name,email,password};requestEmailVerification(pendingSignup);});
document.getElementById("verificationForm").addEventListener("submit",e=>{e.preventDefault();verifyPendingSignup();});
document.getElementById("resendCodeBtn").addEventListener("click",()=>{if(pendingSignup)requestEmailVerification(pendingSignup);});
updateAccountLink();

const CART_STORAGE_KEY = "lgchem_store_cart_v1";
let cart = loadStoreCart();
function loadStoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(x => products[x.index] && Number(x.qty) > 0).map(x => ({index:Number(x.index),qty:Math.floor(Number(x.qty)),selected:x.selected !== false})) : [];
  } catch { return []; }
}
function saveStoreCart() {
  try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch(e) { console.warn("Cart storage unavailable", e); }
}
function addCart(productIndex) {
  const product = products[productIndex];
  if (!product) return;
  if (!currentCustomer) { pendingCartProduct=productIndex; openAuth(); showToast("Please log in or sign up to add items."); return; }
  const existing = cart.find(item => item.index === productIndex);
  if (existing) existing.qty++;
  else cart.push({index:productIndex,qty:1,selected:true});
  saveStoreCart(); renderCart();
  showToast(`${product.name} added to cart`);
}

function setActiveFilter(filter) {
  activeFilter = filter || "All";
  document.querySelectorAll("[data-filter]").forEach(button => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  renderProducts();
}

function scrollToProducts() {
  document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

if (searchForm && searchInput) {
  searchForm.addEventListener("submit", event => {
    event.preventDefault();
    query = searchInput.value.trim();
    renderProducts();
    scrollToProducts();
  });
  searchInput.addEventListener("input", () => {
    query = searchInput.value.trim();
    renderProducts();
  });
}

document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => setActiveFilter(button.dataset.filter));
});

document.querySelectorAll(".category[data-category]").forEach(category => {
  category.addEventListener("click", () => {
    setActiveFilter(category.dataset.category);
    scrollToProducts();
  });
  category.setAttribute("role", "button");
  category.setAttribute("tabindex", "0");
  category.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      category.click();
    }
  });
});

if (grid) {
  grid.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add]");
    if (addButton) {
      addCart(Number(addButton.dataset.add));
      return;
    }
    const wishlistButton = event.target.closest("[data-wishlist]");
    if (wishlistButton) {
      const productIndex = Number(wishlistButton.dataset.wishlist);
      const liked = wishlist.has(productIndex);
      if (liked) wishlist.delete(productIndex);
      else wishlist.add(productIndex);
      renderProducts();
      showToast(liked ? "Removed from wishlist" : "Added to wishlist");
    }
  });
}

renderProducts();

// Integrated cart operations
[document.getElementById("flashDealGrid"), document.getElementById("promotionProductGrid")].forEach(dealGrid => {
  dealGrid.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add]");
    if (addButton) addCart(Number(addButton.dataset.add));
  });
});
startDealTimers();

const cartOverlay=document.getElementById("cartOverlay");
function moneyFromText(value){return Number(String(value||"").replace(/[^0-9.]/g,""))||0;}
function priceNumber(product){return moneyFromText(product.price);}
function cartTotal(){return cart.filter(x=>x.selected).reduce((sum,x)=>sum+priceNumber(products[x.index])*x.qty,0);}
function cartQuantity(){return cart.reduce((sum,x)=>sum+x.qty,0);}
function renderCart(){
  const box=document.getElementById("cartItems"); if(!box)return;
  if(!currentCustomer){cart=[];try{localStorage.removeItem(CART_STORAGE_KEY)}catch{}}
  const count=document.getElementById("cartCount"); if(count)count.textContent=currentCustomer?cartQuantity():0;
  const selected=cart.filter(x=>x.selected); const selectAll=document.getElementById("selectAllCart");
  if(!cart.length){box.innerHTML='<div class="cart-empty"><div style="font-size:42px">🛒</div><strong>Your cart is empty.</strong><p>Add products to get started.</p></div>';}
  else box.innerHTML=cart.map(item=>{const p=products[item.index];const img=p.image?escapeHTML(p.image):"";return `<div class="cart-row"><input type="checkbox" data-cart-select="${item.index}" ${item.selected?'checked':''} aria-label="Select ${escapeHTML(p.name)}"><img src="${img}" alt="${escapeHTML(p.name)}" onerror="this.style.display='none'"><div class="cart-row-info"><div class="cart-row-name">${escapeHTML(p.name)}</div><div class="cart-row-price">${escapeHTML(p.price)}</div><div class="cart-qty"><button data-cart-qty="minus" data-index="${item.index}">−</button><span>${item.qty}</span><button data-cart-qty="plus" data-index="${item.index}">+</button></div></div><button class="cart-delete" data-cart-delete="${item.index}">Delete</button></div>`}).join("");
  if(selectAll){selectAll.checked=cart.length>0&&cart.every(x=>x.selected);selectAll.indeterminate=selected.length>0&&selected.length<cart.length;}
  const qty=selected.reduce((n,x)=>n+x.qty,0);document.getElementById("selectedItemsCount").textContent=`${qty} item(s) selected`;
  document.getElementById("cartTotal").textContent="₱"+cartTotal().toLocaleString("en-PH",{maximumFractionDigits:2});
  const checkout=document.getElementById("checkoutButton");checkout.textContent=`Check Out (${qty})`;checkout.disabled=!selected.length;
}
function openCart(){if(!currentCustomer){return;}cartOverlay.classList.add("open");cartOverlay.setAttribute("aria-hidden","false");document.body.classList.add("cart-open");renderCart();}
function closeCart(){cartOverlay.classList.remove("open");cartOverlay.setAttribute("aria-hidden","true");document.body.classList.remove("cart-open");}
cartOverlay.addEventListener("click",e=>{if(e.target===cartOverlay)closeCart();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&cartOverlay.classList.contains("open"))closeCart();});
document.getElementById("cartItems").addEventListener("click",e=>{const qtyBtn=e.target.closest("[data-cart-qty]");const del=e.target.closest("[data-cart-delete]");if(qtyBtn){const i=Number(qtyBtn.dataset.index),item=cart.find(x=>x.index===i);if(item){item.qty+=qtyBtn.dataset.cartQty==="plus"?1:-1;if(item.qty<1)cart=cart.filter(x=>x!==item);saveStoreCart();renderCart();}}if(del){cart=cart.filter(x=>x.index!==Number(del.dataset.cartDelete));saveStoreCart();renderCart();showToast("Item removed from cart");}});
document.getElementById("cartItems").addEventListener("change",e=>{if(e.target.matches("[data-cart-select]")){const item=cart.find(x=>x.index===Number(e.target.dataset.cartSelect));if(item)item.selected=e.target.checked;saveStoreCart();renderCart();}});
document.getElementById("selectAllCart").addEventListener("change",e=>{cart.forEach(item=>item.selected=e.target.checked);saveStoreCart();renderCart();});
function checkoutCart(){const selected=cart.filter(x=>x.selected);if(!selected.length){showToast("Select an item to checkout.");return;}const total=cartTotal(),quantity=selected.reduce((sum,x)=>sum+x.qty,0);if(!confirm("CONFIRM DEMO ORDER\n\nItems: "+quantity+"\nTotal: ₱"+total.toLocaleString("en-PH")+"\n\nContinue?"))return;cart=cart.filter(x=>!x.selected);saveStoreCart();renderCart();showToast("Demo checkout complete!");if(!cart.length)closeCart();}
if(!currentCustomer){cart=[];try{localStorage.removeItem(CART_STORAGE_KEY)}catch{}}
updateCartAccess();
renderCart();
