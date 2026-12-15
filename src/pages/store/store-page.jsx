import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Flame,
  FlameKindling,
  Gift,
  Heart,
  Mail,
  Moon,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Sun,
  Truck,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  clearCurrentUser,
  getCurrentUser,
  normalizeRole,
  setCurrentUser,
} from '@/utils/auth-session';
import { STORE_PRODUCTS } from './store-products';
import { StoreCheckoutModal } from './store-checkout-modal';
import {
  computeWarrantyYears,
  createCustomerOrder,
} from '@/services/customer-orders-service';
import '@/styles/pages/store.css';

const DEAL_COUNT = 5;
const FLASH_DURATION = 60 * 60 * 1000;
const PROMOTION_DURATION = 24 * 60 * 60 * 1000;
const DEAL_KEYS = {
  flash: 'lgchem_flash_deal_cycle_v1',
  promotion: 'lgchem_promotion_cycle_v1',
};

const CATEGORIES = [
  { key: 'Extinguishers', Icon: Flame, label: 'Fire Extinguishers' },
  { key: 'Suppression', Icon: FlameKindling, label: 'Fire Suppression' },
  { key: 'Services', Icon: Wrench, label: 'Refilling & Services' },
];

const FILTERS = [
  'All',
  'Extinguishers',
  'Suppression',
  'Services',
];

function shuffledProductIndexes() {
  const indexes = STORE_PRODUCTS.map((_, i) => i);
  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }
  return indexes.slice(0, Math.min(DEAL_COUNT, indexes.length));
}

function loadDealCycle(type, duration) {
  const key = DEAL_KEYS[type];
  let cycle = null;
  try {
    cycle = JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    cycle = null;
  }
  const now = Date.now();
  if (
    !cycle ||
    !Array.isArray(cycle.indexes) ||
    !cycle.indexes.length ||
    cycle.indexes.some((idx) => !STORE_PRODUCTS[idx]) ||
    !Number.isFinite(cycle.endsAt) ||
    cycle.endsAt <= now
  ) {
    cycle = { indexes: shuffledProductIndexes(), endsAt: now + duration };
    try {
      localStorage.setItem(key, JSON.stringify(cycle));
    } catch {
      // Ignore storage errors
    }
  }
  return cycle;
}

function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

function productMatchesFilter(product, filter) {
  if (filter === 'All') return true;
  if (filter === 'Extinguishers') {
    return /extinguisher/i.test(product.cat) || /extinguisher/i.test(product.name);
  }
  if (filter === 'Suppression') {
    return (
      /suppression/i.test(product.cat) ||
      /suppression|sprinkler/i.test(product.name)
    );
  }
  if (filter === 'Services') return /service|refill/i.test(product.cat);
  return product.cat === filter;
}

function priceNumber(product) {
  return Number(String(product?.price || '').replace(/[^0-9.]/g, '')) || 0;
}

function discountPercent(product) {
  const current = priceNumber(product);
  const previous =
    Number(String(product?.old || '').replace(/[^0-9.]/g, '')) || 0;
  if (!current || !previous || previous <= current) return 0;
  return Math.round(((previous - current) / previous) * 100);
}

function isGmailAddress(email) {
  return /^[A-Z0-9._%+-]+@gmail\.com$/i.test(String(email || '').trim());
}

function loadCustomerAccounts() {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.CUSTOMER_ACCOUNTS) || '[]'
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCustomerSession() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
    );
    if (stored) return stored;
    const current = getCurrentUser();
    if (current && normalizeRole(current.role) === 'customer') {
      return {
        name: current.name || current.username,
        username: current.username,
        email: current.email || '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadStoreCart(hasCustomer) {
  if (!hasCustomer) return [];
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.STORE_CART) || '[]'
    );
    return Array.isArray(saved)
      ? saved
          .filter((x) => STORE_PRODUCTS[x.index] && Number(x.qty) > 0)
          .map((x) => ({
            index: Number(x.index),
            qty: Math.floor(Number(x.qty)),
            selected: x.selected !== false,
          }))
      : [];
  } catch {
    return [];
  }
}

function ProductCard({
  product,
  index,
  badge,
  showWishlist = false,
  isLiked = false,
  onToggleWishlist,
  onAddToCart,
  onViewProduct,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  function handleAddClick() {
    if (onViewProduct) {
      onViewProduct(index);
      return;
    }
    onAddToCart(index);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 900);
  }

  const warrantyYears = computeWarrantyYears(product.name, 'brand-new');
  const briefDesc =
    product.desc ||
    `LGChem ${product.cat} solution engineered for reliable commercial and industrial fire safety.`;

  return (
    <article className="st-product">
      <div
        className="st-product-art st-product-clickable"
        role="button"
        tabIndex={0}
        aria-label={`View details for ${product.name}`}
        onClick={() => onViewProduct?.(index)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewProduct?.(index);
          }
        }}
      >
        <span className="st-product-fallback" aria-hidden="true">
          <Package size={42} />
        </span>
        {product.image && !imgFailed && (
          <img
            className="st-product-image"
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
        <div className="st-product-hover-detail" aria-hidden="true">
          <span className="st-hover-badge">
            {product.cat} · {warrantyYears}y Warranty
          </span>
          <p>{briefDesc}</p>
          <span className="st-hover-cta">Click for Quick View →</span>
        </div>
        {badge && <span className="st-tag">{badge}</span>}
        {showWishlist && (
          <button
            className={`st-heart${isLiked ? ' liked' : ''}`}
            type="button"
            aria-label={`${isLiked ? 'Remove' : 'Add'} ${product.name} ${isLiked ? 'from' : 'to'} wishlist`}
            aria-pressed={isLiked}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(index);
            }}
          >
            <Heart
              size={16}
              fill={isLiked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        )}
      </div>
      <div className="st-product-info">
        <div
          className="st-product-name st-product-clickable"
          onClick={() => onViewProduct?.(index)}
        >
          {product.name}
        </div>
        <div className="st-price">
          {product.price}
          {product.old && <span className="st-old">{product.old}</span>}
          {discountPercent(product) > 0 && (
            <span className="st-discount">-{discountPercent(product)}%</span>
          )}
        </div>
        <div className="st-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Star size={12} fill="currentColor" aria-hidden="true" />{' '}
            {product.rating || 'N/A'}
          </span>
          <span>{product.sold || ''}</span>
        </div>
        <button
          className={`st-add${justAdded ? ' added' : ''}`}
          type="button"
          onClick={handleAddClick}
        >
          {justAdded ? (
            <>
              <Check size={14} aria-hidden="true" /> ADDED
            </>
          ) : (
            <>
              <Plus size={14} aria-hidden="true" /> ADD TO CART
            </>
          )}
        </button>
      </div>
    </article>
  );
}

function readStoreTheme() {
  try {
    return localStorage.getItem(STORAGE_KEYS.STORE_THEME) === 'true';
  } catch {
    return false;
  }
}

export function StorePage() {
  const [isDark, setIsDark] = useState(readStoreTheme);
  const [currentCustomer, setCurrentCustomer] = useState(loadCustomerSession);

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEYS.STORE_THEME, next ? 'true' : 'false');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }
  const [cart, setCart] = useState(() =>
    loadStoreCart(Boolean(loadCustomerSession()))
  );
  const [activeFilter, setActiveFilter] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [query, setQuery] = useState('');
  const [wishlist, setWishlist] = useState(() => new Set());
  const [toast, setToast] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCartClosing, setIsCartClosing] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const cartCloseTimerRef = useRef(null);
  const [selectedProductIndex, setSelectedProductIndex] = useState(null);
  const [modalQty, setModalQty] = useState(1);

  // Deal cycles & countdowns
  const [flashCycle, setFlashCycle] = useState(() =>
    loadDealCycle('flash', FLASH_DURATION)
  );
  const [promoCycle, setPromoCycle] = useState(() =>
    loadDealCycle('promotion', PROMOTION_DURATION)
  );
  const [now, setNow] = useState(() => Date.now());
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setShowBackToTop(window.scrollY > 600);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Customer auth modal state
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup' | 'verify'
  const [pendingCartIndex, setPendingCartIndex] = useState(null);
  const [pendingSignup, setPendingSignup] = useState(null);
  const [demoCode, setDemoCode] = useState('');
  const [demoCodeExpiresAt, setDemoCodeExpiresAt] = useState(0);

  // Auth form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [verifyInput, setVerifyInput] = useState('');

  const toastTimerRef = useRef(null);
  const headerRef = useRef(null);
  const productsRef = useRef(null);
  const selectAllRef = useRef(null);
  const year = new Date().getFullYear();

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync session & cart across same-origin tabs
  useEffect(() => {
    function handleStorageSync(event) {
      if (
        event.key === STORAGE_KEYS.CUSTOMER_SESSION ||
        event.key === STORAGE_KEYS.ACTIVE_SESSION
      ) {
        try {
          const next = JSON.parse(
            localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
          );
          setCustomerSession(next);
        } catch {
          setCustomerSession(null);
        }
      } else if (event.key === STORAGE_KEYS.STORE_CART) {
        try {
          const nextCart = JSON.parse(event.newValue || '[]');
          setCart(Array.isArray(nextCart) ? nextCart : []);
        } catch {
          setCart([]);
        }
      }
    }

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Persist cart when logged in
  useEffect(() => {
    try {
      if (!currentCustomer) {
        localStorage.removeItem(STORAGE_KEYS.STORE_CART);
      } else {
        localStorage.setItem(STORAGE_KEYS.STORE_CART, JSON.stringify(cart));
      }
    } catch {
      // Ignore storage errors
    }
  }, [cart, currentCustomer]);

  // Live countdown ticker for Flash Deals & Daily Promotions
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNow(current);

      setFlashCycle((prev) => {
        if (current < prev.endsAt) return prev;
        const next = {
          indexes: shuffledProductIndexes(),
          endsAt: current + FLASH_DURATION,
        };
        try {
          localStorage.setItem(DEAL_KEYS.flash, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      setPromoCycle((prev) => {
        if (current < prev.endsAt) return prev;
        const next = {
          indexes: shuffledProductIndexes(),
          endsAt: current + PROMOTION_DURATION,
        };
        try {
          localStorage.setItem(DEAL_KEYS.promotion, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const openCart = useCallback(() => {
    window.clearTimeout(cartCloseTimerRef.current);
    setIsCartClosing(false);
    setIsCartOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsCartOpen((currentlyOpen) => {
      if (!currentlyOpen) return false;
      setIsCartClosing(true);
      window.clearTimeout(cartCloseTimerRef.current);
      cartCloseTimerRef.current = window.setTimeout(() => {
        setIsCartOpen(false);
        setIsCartClosing(false);
      }, 220);
      return true;
    });
  }, []);

  useEffect(() => () => window.clearTimeout(cartCloseTimerRef.current), []);

  // Escape key closes cart or auth modal
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        closeCart();
        setAuthOpen(false);
        setSelectedProductIndex(null);
        setIsCheckoutOpen(false);
        setConfirmedOrder(null);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeCart]);

  // Lock background page scroll while viewing a product, cart, or auth modal
  useEffect(() => {
    const isModalOpen =
      selectedProductIndex !== null || isCartOpen || authOpen || isCheckoutOpen;
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedProductIndex, isCartOpen, authOpen, isCheckoutOpen]);

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    const list = STORE_PRODUCTS.map((product, index) => ({
      product,
      index,
    })).filter(
      ({ product }) =>
        productMatchesFilter(product, activeFilter) &&
        `${product.name} ${product.cat}`
          .toLocaleLowerCase()
          .includes(normalized)
    );

    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) => priceNumber(a.product) - priceNumber(b.product)
      );
    }
    if (sortBy === 'price-desc') {
      return [...list].sort(
        (a, b) => priceNumber(b.product) - priceNumber(a.product)
      );
    }
    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) =>
        a.product.name.localeCompare(b.product.name)
      );
    }
    return list;
  }, [activeFilter, query, sortBy]);

  const cartQtyTotal = useMemo(
    () => (currentCustomer ? cart.reduce((sum, item) => sum + item.qty, 0) : 0),
    [cart, currentCustomer]
  );

  const selectedItems = useMemo(
    () => cart.filter((item) => item.selected),
    [cart]
  );

  const selectedQty = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.qty, 0),
    [selectedItems]
  );

  const selectedTotal = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + priceNumber(STORE_PRODUCTS[item.index]) * item.qty,
        0
      ),
    [selectedItems]
  );

  useEffect(() => {
    if (!selectAllRef.current) return;
    selectAllRef.current.indeterminate =
      selectedItems.length > 0 && selectedItems.length < cart.length;
  }, [selectedItems.length, cart.length]);

  const addItemToCart = useCallback(
    (productIndex, customerOverride = null, qtyToAdd = 1) => {
      const product = STORE_PRODUCTS[productIndex];
      if (!product) return;

      const activeCustomer = customerOverride || currentCustomer;
      if (!activeCustomer) {
        setPendingCartIndex(productIndex);
        setAuthMode('login');
        setAuthOpen(true);
        showToast('Please log in or sign up to add items.');
        return;
      }

      const amount = Math.max(1, Number(qtyToAdd || 1));
      setCart((prev) => {
        const existing = prev.find((item) => item.index === productIndex);
        if (existing) {
          return prev.map((item) =>
            item.index === productIndex
              ? { ...item, qty: item.qty + amount }
              : item
          );
        }
        return [...prev, { index: productIndex, qty: amount, selected: true }];
      });
      showToast(`${product.name} added to cart`);
    },
    [currentCustomer, showToast]
  );

  function finishCustomerLogin(customer) {
    const session = { name: customer.name, email: customer.email };
    setCurrentCustomer(session);
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_SESSION,
        JSON.stringify(session)
      );
    } catch {
      // Ignore
    }
    setCurrentUser(
      {
        name: customer.name,
        username: customer.email,
        email: customer.email,
        role: 'customer',
      },
      true
    );
    setAuthOpen(false);
    showToast(`Welcome, ${session.name}!`);

    if (pendingCartIndex !== null) {
      const idx = pendingCartIndex;
      setPendingCartIndex(null);
      addItemToCart(idx, session);
    }
  }

  function handleAccountClick() {
    if (!currentCustomer) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }

    setCurrentCustomer(null);
    setPendingCartIndex(null);
    setCart([]);
    closeCart();
    setAuthOpen(false);
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
      localStorage.removeItem(STORAGE_KEYS.STORE_CART);
    } catch {
      // Ignore
    }
    const currentUser = getCurrentUser();
    if (currentUser && normalizeRole(currentUser.role) === 'customer') {
      clearCurrentUser();
    }
    showToast('Logged out.');
  }

  function requestVerification(signupData) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setPendingSignup(signupData);
    setDemoCode(code);
    setDemoCodeExpiresAt(Date.now() + 5 * 60 * 1000);
    setVerifyInput('');
    setAuthMode('verify');
    showToast('Sample verification code generated.');
  }

  function handleCustomerLogin(event) {
    event.preventDefault();
    const identity = loginEmail.trim().toLowerCase();

    if (identity === 'customer' && loginPassword === 'customer123') {
      setLoginPassword('');
      finishCustomerLogin({ name: 'Demo Customer', email: 'customer' });
      return;
    }

    if (identity.includes('@') && !isGmailAddress(identity)) {
      showToast('Only valid @gmail.com addresses are accepted.');
      return;
    }

    const user = loadCustomerAccounts().find(
      (a) => a.email === identity && a.password === loginPassword
    );
    if (!user) {
      showToast('Incorrect credentials. Try customer / customer123 or sign up.');
      return;
    }
    setLoginPassword('');
    finishCustomerLogin(user);
  }

  function handleCustomerSignup(event) {
    event.preventDefault();
    const name = signupName.trim();
    const email = signupEmail.trim().toLowerCase();
    if (!name) {
      showToast('Please enter your full name.');
      return;
    }
    if (!isGmailAddress(email)) {
      showToast('Only valid @gmail.com addresses are accepted.');
      return;
    }
    if (signupPassword.length < 6) {
      showToast('Password must be at least 6 characters.');
      return;
    }
    if (signupPassword !== signupConfirm) {
      showToast('Passwords do not match.');
      return;
    }
    if (loadCustomerAccounts().some((a) => a.email === email)) {
      showToast('This email already has an account. Please log in.');
      setLoginEmail(email);
      setAuthMode('login');
      return;
    }
    requestVerification({ name, email, password: signupPassword });
  }

  function handleVerifySignup(event) {
    event.preventDefault();
    if (!pendingSignup) {
      showToast('Please sign up again to request a verification code.');
      return;
    }
    if (Date.now() > demoCodeExpiresAt) {
      showToast('This code has expired. Please request a new code.');
      return;
    }
    const code = verifyInput.trim();
    if (!/^\d{6}$/.test(code) || code !== demoCode) {
      showToast('Incorrect verification code. Please try again.');
      return;
    }

    const accounts = loadCustomerAccounts();
    if (accounts.some((a) => a.email === pendingSignup.email)) {
      showToast('This email already has an account. Please log in.');
      setPendingSignup(null);
      setDemoCode('');
      setAuthMode('login');
      return;
    }

    const customer = {
      name: pendingSignup.name,
      email: pendingSignup.email,
      password: pendingSignup.password,
      verified: true,
    };
    accounts.push(customer);
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ACCOUNTS,
        JSON.stringify(accounts)
      );
    } catch {
      showToast('Could not save the sample account in this browser.');
      return;
    }

    setPendingSignup(null);
    setDemoCode('');
    setDemoCodeExpiresAt(0);
    setSignupName('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupConfirm('');
    finishCustomerLogin(customer);
  }

  function handleToggleWishlist(productIndex) {
    setWishlist((prev) => {
      const next = new Set(prev);
      const liked = next.has(productIndex);
      if (liked) {
        next.delete(productIndex);
        showToast('Removed from wishlist');
      } else {
        next.add(productIndex);
        showToast('Added to wishlist');
      }
      return next;
    });
  }

  function scrollToElement(target) {
    if (!target) return;
    const headerHeight =
      headerRef.current?.getBoundingClientRect().height || 140;
    const top =
      target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function scrollToSection(event, id) {
    event.preventDefault();
    scrollToElement(document.getElementById(id));
  }

  function scrollToProducts() {
    scrollToElement(productsRef.current);
  }

  function handleUpdateQty(productIndex, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.index === productIndex
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function handleDeleteCartItem(productIndex) {
    setCart((prev) => prev.filter((item) => item.index !== productIndex));
    showToast('Item removed from cart');
  }

  function handleToggleCartItem(productIndex, checked) {
    setCart((prev) =>
      prev.map((item) =>
        item.index === productIndex ? { ...item, selected: checked } : item
      )
    );
  }

  function handleOpenProduct(index) {
    setSelectedProductIndex(index);
    setModalQty(1);
  }

  function handleToggleSelectAll(checked) {
    setCart((prev) => prev.map((item) => ({ ...item, selected: checked })));
  }

  const selectedCheckoutItems = useMemo(
    () =>
      selectedItems
        .map((item) => {
          const product = STORE_PRODUCTS[item.index];
          if (!product) return null;
          return {
            index: item.index,
            name: product.name,
            qty: Number(item.qty || 1),
            price: priceNumber(product),
          };
        })
        .filter(Boolean),
    [selectedItems]
  );

  function handleCheckout() {
    if (!selectedItems.length) {
      showToast('Select an item to checkout.');
      return;
    }
    closeCart();
    setConfirmedOrder(null);
    setIsCheckoutOpen(true);
  }

  function handleConfirmCheckout(checkoutDetails) {
    const order = createCustomerOrder({
      customer: currentCustomer || getCurrentUser(),
      items: selectedCheckoutItems,
      total: selectedTotal,
      checkoutDetails,
    });

    const willEmptyCart = selectedItems.length === cart.length;
    setCart((prev) => prev.filter((item) => !item.selected));
    if (willEmptyCart) closeCart();
    setConfirmedOrder(order);
    showToast(`Order ${order.referenceNo} placed! Track it in Customer Portal.`);
  }

  return (
    <div className={`store-page${isDark ? ' dark' : ''}`}>
      <div className="st-sticky-chrome" ref={headerRef}>
        <div className="st-topline">
        <div className="st-topline-inner">
          <span>Welcome to LGChem Trading &amp; Manufacturing</span>
          <span>
            <Link to="/">Company Site</Link>
            <a href="#about" onClick={(e) => scrollToSection(e, 'about')}>
              About Us
            </a>
            <a href="#contact" onClick={(e) => scrollToSection(e, 'contact')}>
              Contact
            </a>
            {currentCustomer ? (
              <div className="st-account-menu">
                <button
                  className="st-account-trigger"
                  id="accountLink"
                  type="button"
                >
                  <User size={14} aria-hidden="true" />
                  <span>{currentCustomer.name}</span>
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
                <div className="st-account-dropdown" role="menu">
                  <Link to="/customer" role="menuitem">
                    My Account &amp; Purchases
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleAccountClick}
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="st-account-link"
                id="accountLink"
                type="button"
                onClick={handleAccountClick}
              >
                Login / Sign Up
              </button>
            )}
            <button
              type="button"
              className="st-theme-btn"
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {isDark ? (
                <Sun size={14} aria-hidden="true" />
              ) : (
                <Moon size={14} aria-hidden="true" />
              )}
            </button>
          </span>
        </div>
      </div>

      <header className="st-header">
        <div className="st-head-inner">
          <Link
            className="st-brand"
            to="/store"
            title="Back to top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Trading & Manufacturing Logo"
            />
            <span className="st-brand-name">
              LGChem
              <small>FIRE SAFETY STORE</small>
            </span>
          </Link>

          <form
            className="st-search-wrap"
            id="searchForm"
            onSubmit={(e) => {
              e.preventDefault();
              scrollToProducts();
            }}
          >
            <input
              id="searchInput"
              type="search"
              placeholder="Search for fire safety products..."
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">SEARCH</button>
          </form>

          <div className="st-cart-wrap">
            <button
              className={`st-cart${!currentCustomer ? ' cart-disabled' : ''}`}
              id="cartLink"
              type="button"
              aria-label="Open shopping cart"
              aria-disabled={!currentCustomer}
              title={
                currentCustomer
                  ? 'Open shopping cart'
                  : 'Log in to enable your shopping cart'
              }
              onClick={() => {
                if (!currentCustomer) {
                  setAuthMode('login');
                  setAuthOpen(true);
                  showToast('Please log in to open your shopping cart.');
                  return;
                }
                openCart();
              }}
            >
              <span className="st-cart-icon" aria-hidden="true">
                <ShoppingCart size={20} />
              </span>
              <span>
                Cart (<b id="cartCount">{cartQtyTotal}</b>)
              </span>
            </button>

            <div className="st-cart-popover" role="region" aria-label="Cart preview">
              <div className="st-cart-popover-head">
                <span>Recently Added Products</span>
                {cart.length > 0 && (
                  <small>{cartQtyTotal} item{cartQtyTotal === 1 ? '' : 's'}</small>
                )}
              </div>
              {cart.length === 0 ? (
                <div className="st-cart-popover-empty">
                  <Package size={24} aria-hidden="true" />
                  <span>No products added yet.</span>
                </div>
              ) : (
                <>
                  <ul className="st-cart-popover-list">
                    {cart.slice(0, 5).map((item) => {
                      const p = STORE_PRODUCTS[item.index];
                      if (!p) return null;
                      return (
                        <li key={item.index} className="st-cart-popover-item">
                          <div className="st-cart-popover-thumb">
                            {p.image ? (
                              <img src={p.image} alt={p.name} />
                            ) : (
                              <Package size={16} aria-hidden="true" />
                            )}
                          </div>
                          <div className="st-cart-popover-name">
                            <span>{p.name}</span>
                            <small>Qty: {item.qty}</small>
                          </div>
                          <strong className="st-cart-popover-price">
                            {p.price}
                          </strong>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="st-cart-popover-foot">
                    <span>
                      {cart.length > 5
                        ? `+${cart.length - 5} more in cart`
                        : `${cart.length} product${cart.length === 1 ? '' : 's'} in cart`}
                    </span>
                    <button
                      type="button"
                      className="st-cart-popover-btn"
                      onClick={() => {
                        if (!currentCustomer) {
                          setAuthMode('login');
                          setAuthOpen(true);
                          showToast('Please log in to open your shopping cart.');
                          return;
                        }
                        openCart();
                      }}
                    >
                      View My Shopping Cart
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <nav className="st-nav" aria-label="Store navigation">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Home
          </a>
          <a
            href="#categories"
            onClick={(e) => scrollToSection(e, 'categories')}
          >
            Categories
          </a>
          <a href="#products" onClick={(e) => scrollToSection(e, 'products')}>
            All Products
          </a>
          <a href="#deals" onClick={(e) => scrollToSection(e, 'deals')}>
            Promotions
          </a>
          <a href="#contact" onClick={(e) => scrollToSection(e, 'contact')}>
            Contact Us
          </a>
        </nav>
      </header>
      </div>

      <main className="st-page">
        <div className="st-hero">
          <img
            className="st-hero-banner"
            src="/images/brand/company-banner.png"
            alt="LGChem Fire Protection Solutions"
          />
          <aside className="st-hero-side">
            <h3>Safety starts here.</h3>
            <p>
              Find dependable fire protection equipment and safety solutions for
              your home, office, and business.
            </p>
            <button type="button" onClick={scrollToProducts}>
              SHOP PRODUCTS
            </button>
          </aside>
        </div>

        <div className="st-trust">
          <div className="st-trust-item">
            <span className="st-trust-icon">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <span>
              <b>Fire Safety First</b>Protection you can rely on
            </span>
          </div>
          <div className="st-trust-item">
            <span className="st-trust-icon">
              <Truck size={20} aria-hidden="true" />
            </span>
            <span>
              <b>Convenient Ordering</b>Easy product browsing
            </span>
          </div>
          <div className="st-trust-item">
            <span className="st-trust-icon">
              <Flame size={20} aria-hidden="true" />
            </span>
            <span>
              <b>Safety Solutions</b>Equipment for every need
            </span>
          </div>
          <div className="st-trust-item">
            <span className="st-trust-icon">
              <Phone size={20} aria-hidden="true" />
            </span>
            <span>
              <b>Customer Support</b>We&apos;re here to help
            </span>
          </div>
        </div>

        <section className="st-section" id="categories">
          <div className="st-section-head">
            <h2>SHOP BY CATEGORY</h2>
            <span>Browse our safety essentials</span>
          </div>
          <div className="st-categories">
            {CATEGORIES.map(({ key, Icon, label }) => (
              <button
                key={key}
                type="button"
                className="st-category"
                onClick={() => {
                  setActiveFilter(key);
                  scrollToProducts();
                }}
              >
                <span className="st-emoji">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <strong>{label}</strong>
                <small className="st-category-count">
                  {
                    STORE_PRODUCTS.filter((p) => productMatchesFilter(p, key))
                      .length
                  }{' '}
                  items
                </small>
              </button>
            ))}
          </div>
        </section>

        <div className="st-promo" id="deals">
          <div>
            <h2>Be prepared. Stay protected.</h2>
            <p>
              Explore fire protection and workplace safety essentials from
              LGChem.
            </p>
          </div>
          <button type="button" onClick={scrollToProducts}>
            EXPLORE NOW
          </button>
        </div>

        <section className="st-deal-section flash" id="flashDeals">
          <div className="st-deal-heading">
            <div>
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Zap size={18} aria-hidden="true" /> FLASH DEALS
              </h2>
              <div className="st-deal-label">
                Limited-time featured deals · Products refresh when the
                countdown ends
              </div>
            </div>
            <div className="st-deal-timer" id="flashCountdown">
              {formatCountdown(flashCycle.endsAt - now)}
            </div>
          </div>
          <div className="st-products" id="flashDealGrid">
            {flashCycle.indexes
              .filter((idx) => Boolean(STORE_PRODUCTS[idx]))
              .map((idx) => (
                <ProductCard
                  key={`flash-${idx}`}
                  product={STORE_PRODUCTS[idx]}
                  index={idx}
                  badge="FLASH DEAL"
                  onAddToCart={addItemToCart}
                  onViewProduct={handleOpenProduct}
                />
              ))}
          </div>
        </section>

        <section className="st-deal-section daily" id="dailyPromotions">
          <div className="st-deal-heading">
            <div>
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Gift size={18} aria-hidden="true" /> PROMOTION PRODUCTS
              </h2>
              <div className="st-deal-label">
                Daily promotional picks · Products refresh every 24 hours
              </div>
            </div>
            <div className="st-deal-timer" id="promotionCountdown">
              {formatCountdown(promoCycle.endsAt - now)}
            </div>
          </div>
          <div className="st-products" id="promotionProductGrid">
            {promoCycle.indexes
              .filter((idx) => Boolean(STORE_PRODUCTS[idx]))
              .map((idx) => (
                <ProductCard
                  key={`promo-${idx}`}
                  product={STORE_PRODUCTS[idx]}
                  index={idx}
                  badge="PROMOTION"
                  onAddToCart={addItemToCart}
                  onViewProduct={handleOpenProduct}
                />
              ))}
          </div>
        </section>

        <section className="st-section" id="products" ref={productsRef}>
          <div className="st-section-head">
            <h2>FEATURED PRODUCTS</h2>
            <span id="resultCount">
              Showing {filteredProducts.length} product(s)
            </span>
          </div>
          <div className="st-toolbar">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                className={activeFilter === filter ? 'active' : undefined}
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
            <select
              className="st-sort-select"
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A–Z</option>
            </select>
          </div>
          <div className="st-products" id="productGrid">
            {filteredProducts.length === 0 ? (
              <div className="st-empty">
                <div>No products found. Try another keyword or category.</div>
                <button
                  type="button"
                  className="st-empty-reset"
                  onClick={() => {
                    setQuery('');
                    setActiveFilter('All');
                    setSortBy('featured');
                  }}
                >
                  Reset Search &amp; Filters
                </button>
              </div>
            ) : (
              filteredProducts.map(({ product, index }) => (
                <ProductCard
                  key={`prod-${index}`}
                  product={product}
                  index={index}
                  badge={product.tag}
                  showWishlist
                  isLiked={wishlist.has(index)}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={addItemToCart}
                  onViewProduct={handleOpenProduct}
                />
              ))
            )}
          </div>
        </section>

        <section
          className="st-section st-sales-cta"
          aria-label="Custom and Bulk Quotations"
        >
          <div className="st-sales-cta__text">
            <strong>Need a bulk, corporate, or custom quotation?</strong>
            <span>
              Standard fixed-price items can be ordered directly here. For
              corporate volume pricing, FDAS/suppression projects, or BFP
              compliance packages, contact LGChem Sales.
            </span>
          </div>
          <div className="st-sales-cta__actions">
            <a href="tel:+63288094889" className="st-sales-cta__btn">
              <Phone size={14} aria-hidden="true" /> (02) 8809-4889
            </a>
            <a
              href="mailto:sales@lgchem.com.ph?subject=Corporate%20%2F%20Bulk%20Quotation%20Inquiry"
              className="st-sales-cta__btn st-sales-cta__btn--primary"
            >
              <Mail size={14} aria-hidden="true" /> Contact Sales
            </a>
          </div>
        </section>

        <section className="st-section" id="about">
          <div className="st-section-head">
            <h2>ABOUT LGChem</h2>
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--muted)', margin: 0 }}>
            LGChem Trading and Manufacturing provides fire protection and
            safety-related products and services. Browse the catalog to explore
            fire extinguishers, fire suppression, alarm and emergency systems,
            safety equipment, and refilling services.
          </p>
        </section>
      </main>

      <footer className="st-footer" id="contact">
        <div className="st-foot-inner">
          <div className="st-foot-col">
            <div className="st-foot-title">LGCHEM TRADING &amp; MANUFACTURING</div>
            Your Partner in Fire Safety Solutions. West Service Road, Alabang,
            Muntinlupa City, Metro Manila, Philippines.
          </div>
          <div className="st-foot-col">
            <div className="st-foot-title">Contact Us</div>
            Email: lgchemt@gmail.com
            <br />
            Phone: 0917 133 3207
          </div>
          <div className="st-foot-col">
            <div className="st-foot-title">Quick Links</div>
            <Link to="/">Company Homepage</Link>
            <br />
            <Link to={currentCustomer ? '/customer' : '/login'}>
              {currentCustomer ? 'Customer Portal' : 'Portal Login'}
            </Link>
          </div>
        </div>
        <div className="st-copyright">
          © {year} LGChem Trading &amp; Manufacturing. All rights reserved.
        </div>
      </footer>

      {authOpen && (
        <div
          className="st-auth-overlay"
          id="authOverlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthOpen(false);
          }}
        >
          <section
            className={`st-auth-card${authMode === 'verify' ? ' verifying' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="authHeading"
          >
            <button
              className="st-auth-close"
              type="button"
              aria-label="Close login"
              onClick={() => setAuthOpen(false)}
            >
              ×
            </button>
            <h2 id="authHeading">Customer Account</h2>
            <p id="authMessage">
              {authMode === 'login' &&
                'Log in to continue adding products to your cart.'}
              {authMode === 'signup' &&
                'Create an account. Complete the sample email verification to activate it.'}
              {authMode === 'verify' &&
                'Enter the sample code shown below to verify your email.'}
            </p>

            {authMode !== 'verify' && (
              <div className="st-auth-tabs">
                <button
                  type="button"
                  className={authMode === 'login' ? 'active' : undefined}
                  onClick={() => setAuthMode('login')}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={authMode === 'signup' ? 'active' : undefined}
                  onClick={() => setAuthMode('signup')}
                >
                  Sign Up
                </button>
              </div>
            )}

            {authMode === 'login' && (
              <form className="st-auth-form" onSubmit={handleCustomerLogin}>
                <input
                  type="text"
                  placeholder="Username or Gmail address"
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
                <button className="st-auth-submit" type="submit">
                  LOGIN
                </button>
              </form>
            )}

            {authMode === 'signup' && (
              <form className="st-auth-form" onSubmit={handleCustomerSignup}>
                <input
                  type="text"
                  placeholder="Full name"
                  autoComplete="name"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  placeholder="Gmail address (example@gmail.com)"
                  autoComplete="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Password (min. 6 characters)"
                  autoComplete="new-password"
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  minLength={6}
                  value={signupConfirm}
                  onChange={(e) => setSignupConfirm(e.target.value)}
                  required
                />
                <button className="st-auth-submit" type="submit">
                  SIGN UP
                </button>
              </form>
            )}

            {authMode === 'verify' && pendingSignup && (
              <form
                className="st-auth-form st-verification-panel"
                onSubmit={handleVerifySignup}
              >
                <div className="st-verification-emblem" aria-hidden="true">
                  <Mail size={28} />
                </div>
                <div className="st-verification-eyebrow">ACCOUNT SECURITY</div>
                <h3 className="st-verification-title">Verify your email</h3>
                <p>
                  Sample verification code for{' '}
                  <strong>{pendingSignup.email}</strong>:
                  <br />
                  <span className="st-verification-sample">{demoCode}</span>
                </p>
                <input
                  className="st-verification-code-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={verifyInput}
                  onChange={(e) =>
                    setVerifyInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  required
                />
                <button className="st-auth-submit" type="submit">
                  VERIFY EMAIL &amp; CREATE ACCOUNT
                </button>
                <button
                  type="button"
                  className="st-verification-resend"
                  onClick={() => requestVerification(pendingSignup)}
                >
                  Resend verification code
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {isCartOpen && (
        <div
          className={`st-cart-overlay${isCartClosing ? ' is-closing' : ''}`}
          id="cartOverlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCartClosing) closeCart();
          }}
        >
          <section
            className={`st-cart-panel${isCartClosing ? ' is-closing' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cartHeading"
          >
            <div className="st-cart-header">
              <h2
                id="cartHeading"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <ShoppingCart size={20} aria-hidden="true" /> Shopping Cart
              </h2>
              <button
                className="st-close-cart"
                type="button"
                aria-label="Close cart"
                onClick={closeCart}
              >
                ×
              </button>
            </div>

            <div className="st-cart-items" id="cartItems">
              {cart.length === 0 ? (
                <div className="st-cart-empty">
                  <div style={{ color: 'var(--red)' }}>
                    <ShoppingCart size={42} aria-hidden="true" />
                  </div>
                  <strong>Your cart is empty.</strong>
                  <p>Add products to get started.</p>
                </div>
              ) : (
                cart.map((item) => {
                  const p = STORE_PRODUCTS[item.index];
                  const warrantyYears = computeWarrantyYears(
                    p.name,
                    'brand-new'
                  );
                  const briefDesc =
                    p.desc ||
                    `LGChem ${p.cat} solution engineered for commercial and industrial fire safety.`;
                  return (
                    <div className="st-cart-row" key={item.index}>
                      <input
                        type="checkbox"
                        checked={item.selected}
                        aria-label={`Select ${p.name}`}
                        onChange={(e) =>
                          handleToggleCartItem(item.index, e.target.checked)
                        }
                      />
                      {p.image && <img src={p.image} alt={p.name} />}
                      <div className="st-cart-row-info">
                        <div className="st-cart-row-name">{p.name}</div>
                        <div className="st-cart-row-price">{p.price}</div>
                        <div className="st-cart-row-hover">
                          <span className="st-cart-hover-meta">
                            {p.cat} · {warrantyYears}y Warranty
                          </span>
                          <p>{briefDesc}</p>
                        </div>
                        <div className="st-cart-qty">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.index, -1)}
                          >
                            −
                          </button>
                          <span>{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.index, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        className="st-cart-delete"
                        type="button"
                        onClick={() => handleDeleteCartItem(item.index)}
                      >
                        Delete
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="st-cart-footer">
              <div className="st-cart-footer-top">
                <label>
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={
                      cart.length > 0 && cart.every((item) => item.selected)
                    }
                    onChange={(e) => handleToggleSelectAll(e.target.checked)}
                  />
                  Select All
                </label>
                <span id="selectedItemsCount">
                  {selectedQty} item(s) selected
                </span>
              </div>
              <div className="st-cart-footer-bottom">
                <div>
                  Total Payment
                  <strong id="cartTotal">
                    ₱
                    {selectedTotal.toLocaleString('en-PH', {
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </div>
                <button
                  className="st-checkout"
                  id="checkoutButton"
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={handleCheckout}
                >
                  Check Out ({selectedQty})
                </button>
              </div>
              <p className="st-checkout-note">
                Demo cart only. No actual payment will be processed.
              </p>
            </div>
          </section>
        </div>
      )}

      {selectedProductIndex !== null && STORE_PRODUCTS[selectedProductIndex] && (() => {
        const viewed = STORE_PRODUCTS[selectedProductIndex];
        const isLiked = wishlist.has(selectedProductIndex);
        return (
          <div
            className="st-product-modal-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedProductIndex(null);
            }}
          >
            <section
              className="st-product-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="productModalTitle"
            >
              <button
                type="button"
                className="st-product-modal-close"
                aria-label="Close product view"
                onClick={() => setSelectedProductIndex(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>

              <div className="st-product-modal-media">
                {viewed.image ? (
                  <img src={viewed.image} alt={viewed.name} />
                ) : (
                  <Package size={64} aria-hidden="true" />
                )}
              </div>

              <div className="st-product-modal-body">
                <div className="st-product-modal-badges">
                  <span className="st-product-cat-pill">{viewed.cat}</span>
                  {viewed.tag && <span className="st-tag-inline">{viewed.tag}</span>}
                </div>

                <h2 id="productModalTitle">{viewed.name}</h2>

                <div className="st-product-modal-price">
                  <strong>{viewed.price}</strong>
                  {viewed.old && <span className="st-old">{viewed.old}</span>}
                </div>

                <div className="st-product-modal-meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Star size={14} fill="currentColor" aria-hidden="true" />{' '}
                    {viewed.rating || '4.8'} rating
                  </span>
                  <span>·</span>
                  <span>{viewed.sold || 'In Stock'}</span>
                </div>

                <p className="st-product-modal-desc">
                  {viewed.desc
                    ? `${viewed.desc} `
                    : `Certified LGChem ${viewed.cat.toLowerCase()} equipment built for commercial, industrial, and residential fire safety compliance. `}
                  Includes {computeWarrantyYears(viewed.name, 'brand-new')}-year
                  brand-new warranty (
                  {computeWarrantyYears(viewed.name, 'refilled')}-year on
                  refill) and after-sales support.
                </p>

                <div className="st-product-modal-actions">
                  <div className="st-modal-qty" aria-label="Quantity">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span>{modalQty}</span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.min(99, q + 1))}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="st-modal-add-btn"
                    onClick={() => {
                      addItemToCart(selectedProductIndex, null, modalQty);
                      setSelectedProductIndex(null);
                    }}
                  >
                    <Plus size={16} aria-hidden="true" /> Add to Cart · ₱
                    {(priceNumber(viewed) * modalQty).toLocaleString('en-PH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </button>

                  <button
                    type="button"
                    className={`st-modal-wish-btn${isLiked ? ' liked' : ''}`}
                    aria-label="Toggle wishlist"
                    onClick={() => handleToggleWishlist(selectedProductIndex)}
                  >
                    <Heart
                      size={16}
                      fill={isLiked ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      <StoreCheckoutModal
        isOpen={isCheckoutOpen}
        customer={currentCustomer || getCurrentUser()}
        items={selectedCheckoutItems}
        total={selectedTotal}
        confirmedOrder={confirmedOrder}
        onClose={() => {
          setIsCheckoutOpen(false);
          setConfirmedOrder(null);
        }}
        onConfirmOrder={handleConfirmCheckout}
      />

      {showBackToTop && (
        <button
          type="button"
          className="st-back-to-top"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      )}

      {toast && (
        <div
          className="st-toast"
          data-tone={
            /placed|added|welcome|signed|verified/i.test(toast)
              ? 'success'
              : 'info'
          }
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
