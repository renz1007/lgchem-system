import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Phone,
  Save,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { useTheme } from '@/hooks/use-theme';
import {
  clearCurrentUser,
  getCurrentUser,
  recordAuthEvent,
} from '@/utils/auth-session';
import {
  listCustomerOrders,
  requestOrderFollowUp,
  requestOrderService,
} from '@/services/customer-orders-service';
import {
  REFILLING_PRICELIST,
  detectExtinguisherFromName,
  getRefillingRate,
} from '@/config/refilling-pricelist';
import '@/styles/pages/customer.css';

function readCustomer() {
  try {
    return (
      JSON.parse(
        localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
      ) ||
      JSON.parse(sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null')
    );
  } catch {
    return null;
  }
}

function readCartCount() {
  try {
    const items = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.STORE_CART) || '[]'
    );
    return Array.isArray(items)
      ? items.reduce((sum, item) => sum + Number(item.qty || 0), 0)
      : 0;
  } catch {
    return 0;
  }
}

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function formatPdfPhp(value) {
  return `PHP ${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getOrderTone(status) {
  if (status === 'Delivered') return 'success';
  if (status === 'Processing' || status === 'Service Requested') {
    return 'warning';
  }
  return 'info';
}

const SERVICE_REASON_PRESETS = {
  'Installation & Setup': [
    'Wall Mounting',
    'FDAS / Alarm Setup',
    'Suppression Commissioning',
    'Signage & Exit Light Setup',
  ],
  'Onboarding & Training': [
    'PASS Extinguisher Demo',
    'Staff Safety Briefing',
    'FDAS Panel Walkthrough',
    'Annual Safety Refresher',
  ],
  'Refilling & Recharging': [
    'Annual Refill',
    'Discharged / Used',
    'Low Pressure Gauge',
    'Hydrostatic Test',
  ],
  'Warranty Claim': [
    'Pressure Drop (Sealed)',
    'Faulty Gauge / Valve',
    'Cylinder Leak',
    'Missing / Defective Part',
  ],
  'Return / Exchange': [
    'Wrong Size / Capacity',
    'Damaged in Transit',
    'Wrong Item Delivered',
    'Defective on Arrival',
  ],
};

const SERVICE_MODE_OPTIONS = [
  'Pickup & Delivery',
  'On-Site Technician Visit',
  'Alabang Office Drop-off',
  'Bacoor Plant Drop-off',
];

const TIME_SLOTS = [
  'Morning (8:00 AM – 12:00 PM)',
  'Afternoon (1:00 PM – 5:00 PM)',
];

const FOLLOW_UP_INQUIRY_TYPES = [
  'Delivery / Dispatch Status',
  'Update Delivery Address / Landmark',
  'BFP / Official Receipt Request',
  'Cancel / Modify Order',
];

const FOLLOW_UP_CONTACTS = ['Portal Notification', 'SMS / Call', 'Email'];

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getDefaultServiceMode(type) {
  if (type === 'Installation & Setup' || type === 'Onboarding & Training') {
    return 'On-Site Technician Visit';
  }
  return 'Pickup & Delivery';
}

function getStatusSortRank(status) {
  if (status === 'Processing' || status === 'Order Placed') return 0;
  if (status === 'Service Requested') return 1;
  if (status === 'Delivered') return 2;
  if (status === 'Cancelled') return 3;
  return 2;
}

export function CustomerPage({ section = 'home' }) {
  const isAccount = section === 'account' || section === 'referrals';
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [customer, setCustomer] = useState(readCustomer);
  const [cartCount, setCartCount] = useState(readCartCount);
  const [orders, setOrders] = useState(() => listCustomerOrders(readCustomer()));

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === STORAGE_KEYS.STORE_CART) {
        setCartCount(readCartCount());
      } else if (event.key === STORAGE_KEYS.CUSTOMER_ORDERS) {
        setOrders(listCustomerOrders(readCustomer()));
      } else if (
        event.key === STORAGE_KEYS.CUSTOMER_SESSION ||
        event.key === STORAGE_KEYS.ACTIVE_SESSION
      ) {
        const nextCustomer = readCustomer();
        setCustomer(nextCustomer);
        setOrders(listCustomerOrders(nextCustomer));
      }
    }

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('actionable');
  const [copiedRef, setCopiedRef] = useState('');
  const [profileName, setProfileName] = useState(
    () => customer?.name || customer?.username || ''
  );
  const [profileEmail, setProfileEmail] = useState(() => customer?.email || '');
  const [profilePhone, setProfilePhone] = useState(() => customer?.phone || '');
  const [profileAddress, setProfileAddress] = useState(
    () => customer?.address || ''
  );
  const [profileSaved, setProfileSaved] = useState(false);

  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const [activeOrder, setActiveOrder] = useState(null);
  const [serviceType, setServiceType] = useState('Refilling & Recharging');
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [refillTypeId, setRefillTypeId] = useState(REFILLING_PRICELIST[0].id);
  const [refillSizeLbs, setRefillSizeLbs] = useState(
    REFILLING_PRICELIST[0].sizes[3].lbs
  );
  const [serviceQty, setServiceQty] = useState(1);
  const [serviceReason, setServiceReason] = useState(
    SERVICE_REASON_PRESETS['Refilling & Recharging'][0]
  );
  const [serviceMode, setServiceMode] = useState('Pickup & Delivery');
  const [preferredDate, setPreferredDate] = useState(minScheduleDate);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [showOptionalNote, setShowOptionalNote] = useState(false);
  const [serviceNotes, setServiceNotes] = useState('');
  const [followUpInquiry, setFollowUpInquiry] = useState(
    FOLLOW_UP_INQUIRY_TYPES[0]
  );
  const [followUpContact, setFollowUpContact] = useState(FOLLOW_UP_CONTACTS[0]);
  const [submittingService, setSubmittingService] = useState(false);
  const [notice, setNotice] = useState('');

  const activeRefillInfo = useMemo(
    () => getRefillingRate(refillTypeId, refillSizeLbs),
    [refillTypeId, refillSizeLbs]
  );
  const estimatedRefillTotal = activeRefillInfo.unitPrice * serviceQty;

  function openServiceForm(order) {
    const initialType = 'Refilling & Recharging';
    const firstItem = order.items?.[0];
    const detected = detectExtinguisherFromName(firstItem?.name || '');
    setActiveOrder(order);
    setServiceType(initialType);
    setSelectedItemIndex(0);
    setRefillTypeId(detected.typeId);
    setRefillSizeLbs(detected.sizeLbs);
    setServiceQty(Math.max(1, Number(firstItem?.qty || 1)));
    setServiceReason(SERVICE_REASON_PRESETS[initialType][0]);
    setServiceMode(getDefaultServiceMode(initialType));
    setPreferredDate(minScheduleDate);
    setTimeSlot(TIME_SLOTS[0]);
    setFollowUpInquiry(FOLLOW_UP_INQUIRY_TYPES[0]);
    setFollowUpContact(FOLLOW_UP_CONTACTS[0]);
    setShowOptionalNote(false);
    setServiceNotes('');
  }

  function buildFollowUpSummary() {
    const parts = [
      `Inquiry: ${followUpInquiry}`,
      `Contact via: ${followUpContact}`,
    ];
    if (serviceNotes.trim()) {
      parts.push(`Note: ${serviceNotes.trim()}`);
    }
    return parts.join(' | ');
  }

  function handleRefillTypeChange(nextTypeId) {
    setRefillTypeId(nextTypeId);
    const nextObj =
      REFILLING_PRICELIST.find((t) => t.id === nextTypeId) ||
      REFILLING_PRICELIST[0];
    const keepCurrent = nextObj.sizes.some((s) => s.lbs === refillSizeLbs);
    if (!keepCurrent) {
      setRefillSizeLbs(nextObj.sizes[0].lbs);
    }
  }

  function handleServiceTypeChange(nextType) {
    setServiceType(nextType);
    const presets = SERVICE_REASON_PRESETS[nextType] || [];
    setServiceReason(presets[0] || '');
    setServiceMode(getDefaultServiceMode(nextType));
  }

  function buildStructuredServiceSummary(order) {
    const items = order?.items || [];
    const chosenItem = items[selectedItemIndex] || items[0];
    const parts = [];
    if (serviceType === 'Refilling & Recharging') {
      parts.push(
        `Refill: ${serviceQty}× ${activeRefillInfo.type.shortLabel} (${activeRefillInfo.size.lbs}) — ${formatPhp(estimatedRefillTotal)}`
      );
    } else if (chosenItem) {
      parts.push(`Item: ${serviceQty}× ${chosenItem.name}`);
    }
    if (serviceReason) {
      parts.push(`Reason: ${serviceReason}`);
    }
    if (serviceMode) {
      parts.push(`Mode: ${serviceMode}`);
    }
    if (preferredDate) {
      parts.push(`Schedule: ${preferredDate} (${timeSlot})`);
    }
    if (serviceNotes.trim()) {
      parts.push(`Note: ${serviceNotes.trim()}`);
    }
    return parts.join(' | ');
  }

  function handleLogout() {
    const currentUser = getCurrentUser();
    if (currentUser) {
      recordAuthEvent('LOGOUT', currentUser);
    }
    clearCurrentUser();
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
    } catch {
      // Ignore storage errors
    }
    navigate('/login', { replace: true });
  }

  function handleSaveAccountProfile(e) {
    e.preventDefault();
    const updatedCustomer = {
      ...(customer || {}),
      name: profileName.trim() || customer?.username || 'LGChem Customer',
      email: profileEmail.trim(),
      phone: profilePhone.trim(),
      address: profileAddress.trim(),
    };
    setCustomer(updatedCustomer);
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_SESSION,
        JSON.stringify(updatedCustomer)
      );
    } catch {
      // Ignore storage errors
    }
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2200);
  }

  function handleCopyOrderRef(refNo) {
    navigator.clipboard?.writeText(refNo).catch(() => {});
    setCopiedRef(refNo);
    window.setTimeout(() => {
      setCopiedRef((prev) => (prev === refNo ? '' : prev));
    }, 1800);
  }

  function handleExportOrdersCsv() {
    const headers = [
      'Order Ref #',
      'Items',
      'Order Date',
      'Warranty Until',
      'Warranty Term',
      'Total (PHP)',
      'Status',
      'After-Sales Ticket',
    ];
    const rows = filteredOrders.map((order) => {
      const itemsText = (order.items || [])
        .map((i) => `${i.qty}x ${i.name}`)
        .join('; ');
      const ticketText = order.serviceRequest
        ? `AS-${order.referenceNo} (${order.serviceRequest.type})`
        : order.followUpRequest
          ? `HD-${order.referenceNo} (${order.followUpRequest.type})`
          : 'None';
      return [
        order.referenceNo,
        itemsText,
        order.orderDate || '',
        order.warrantyUntil || '',
        order.warrantyLabel || '',
        Number(order.total || 0).toFixed(2),
        order.status || '',
        ticketText,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lgchem-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setNotice('Exported filtered transactions to CSV.');
  }

  function handleExportOrdersPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.setTextColor(143, 7, 31);
    doc.text('LGChem Trading & Manufacturing — Transaction Statement', 14, 16);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    const customerLabel = customer?.name || customer?.username || 'Customer';
    doc.text(
      `Account: ${customerLabel}  |  Generated: ${new Date().toLocaleString('en-PH')}  |  Orders: ${filteredOrders.length}  |  Total Value: ${formatPdfPhp(
        filteredOrders.reduce((sum, o) => sum + Number(o.total || 0), 0)
      )}`,
      14,
      22
    );

    const rows = filteredOrders.map((order) => {
      const itemsText = (order.items || [])
        .map((i) => `${i.qty}x ${i.name}`)
        .join('\n');
      const warrantyText =
        order.status === 'Processing' || order.status === 'Order Placed'
          ? `Starts on delivery\n(${order.warrantyLabel || 'Pending'})`
          : `${order.warrantyUntil || '—'}\n${order.warrantyLabel || ''}`.trim();
      const ticketText = order.serviceRequest
        ? `AS-${order.referenceNo}: ${order.serviceRequest.type}`
        : order.followUpRequest
          ? `HD-${order.referenceNo}: ${order.followUpRequest.type}`
          : '—';
      return [
        order.referenceNo,
        itemsText || '—',
        order.orderDate || '—',
        warrantyText,
        formatPdfPhp(order.total),
        order.status || '—',
        ticketText,
      ];
    });

    autoTable(doc, {
      startY: 28,
      head: [
        [
          'Order Ref #',
          'Items',
          'Order Date',
          'Warranty Coverage',
          'Total',
          'Status',
          'After-Sales',
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [['—', 'No matching transactions found.', '', '', '', '', '']],
      headStyles: { fillColor: [210, 10, 46] },
      styles: { fontSize: 8.5, cellPadding: 2.6, valign: 'top' },
    });

    const stamp = new Date().toISOString().slice(0, 10);
    doc.save(`lgchem-transactions-${stamp}.pdf`);
    setNotice('Saved overall transactions PDF.');
  }

  function handleExportSingleOrderPdf(order) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(17);
    doc.setTextColor(143, 7, 31);
    doc.text('LGChem Trading & Manufacturing', 14, 18);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      'Alabang Corporate Center, Muntinlupa City  |  (02) 8809-4889  |  sales@lgchem.com.ph',
      14,
      24
    );

    doc.setDrawColor(210, 10, 46);
    doc.setLineWidth(0.6);
    doc.line(14, 28, 196, 28);

    doc.setFontSize(13);
    doc.setTextColor(35, 25, 28);
    doc.text(`Order Receipt — ${order.referenceNo}`, 14, 37);

    doc.setFontSize(10);
    doc.setTextColor(70, 70, 70);
    const customerLabel =
      order.customerName || customer?.name || customer?.username || 'Customer';
    doc.text(`Customer: ${customerLabel}`, 14, 44);
    doc.text(`Order Date: ${order.orderDate || '—'}`, 14, 50);
    doc.text(`Order Status: ${order.status || '—'}`, 120, 44);
    const warrantyLine =
      order.status === 'Processing' || order.status === 'Order Placed'
        ? `Starts on delivery (${order.warrantyLabel || 'Pending'})`
        : `${order.warrantyUntil || '—'} (${order.warrantyLabel || 'Standard'})`;
    doc.text(`Warranty: ${warrantyLine}`, 120, 50);

    const itemRows = (order.items || []).map((item) => {
      const unit = Number(item.price || 0);
      const qty = Number(item.qty || 1);
      return [
        item.name,
        String(qty),
        formatPdfPhp(unit),
        formatPdfPhp(unit * qty),
      ];
    });

    autoTable(doc, {
      startY: 58,
      head: [['Item Description', 'Qty', 'Unit Price', 'Subtotal']],
      body:
        itemRows.length > 0
          ? itemRows
          : [['Storefront Order Items', '1', formatPdfPhp(order.total), formatPdfPhp(order.total)]],
      headStyles: { fillColor: [210, 10, 46] },
      styles: { fontSize: 9.5, cellPadding: 3 },
      columnStyles: {
        1: { halign: 'center', cellWidth: 18 },
        2: { halign: 'right', cellWidth: 36 },
        3: { halign: 'right', cellWidth: 36 },
      },
    });

    const finalY = doc.lastAutoTable?.finalY || 95;
    doc.setFontSize(12);
    doc.setTextColor(143, 7, 31);
    doc.text(`Total Amount: ${formatPdfPhp(order.total)}`, 14, finalY + 10);

    let noteY = finalY + 18;
    doc.setFontSize(9.5);
    doc.setTextColor(80, 80, 80);
    if (order.serviceRequest) {
      doc.text(
        `After-Sales Ticket (AS-${order.referenceNo}): ${order.serviceRequest.type} — ${order.serviceRequest.notes || 'Submitted'}`,
        14,
        noteY,
        { maxWidth: 182 }
      );
      noteY += 10;
    }
    if (order.followUpRequest) {
      doc.text(
        `Order Inquiry (HD-${order.referenceNo}): ${order.followUpRequest.type} (${order.followUpRequest.contactMethod})`,
        14,
        noteY,
        { maxWidth: 182 }
      );
      noteY += 8;
    }

    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Generated from LGChem Customer Portal on ${new Date().toLocaleString('en-PH')}`,
      14,
      noteY + 6
    );

    doc.save(`lgchem-receipt-${order.referenceNo}.pdf`);
    setNotice(`Saved receipt PDF for ${order.referenceNo}.`);
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((order) => {
      const itemsText = (order.items || [])
        .map((i) => i.name)
        .join(' ')
        .toLowerCase();
      const matchesSearch =
        !q ||
        order.referenceNo.toLowerCase().includes(q) ||
        itemsText.includes(q);
      const matchesStatus =
        statusFilter === 'all' || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return String(a.orderDate || '').localeCompare(
          String(b.orderDate || '')
        );
      }
      if (sortOrder === 'newest') {
        return String(b.orderDate || '').localeCompare(
          String(a.orderDate || '')
        );
      }
      if (sortOrder === 'warranty') {
        return String(a.warrantyUntil || '9999').localeCompare(
          String(b.warrantyUntil || '9999')
        );
      }
      const rankDiff =
        getStatusSortRank(a.status) - getStatusSortRank(b.status);
      if (rankDiff !== 0) return rankDiff;
      return String(b.orderDate || '').localeCompare(
        String(a.orderDate || '')
      );
    });
  }, [orders, search, statusFilter, sortOrder]);

  const RECENT_LIMIT = 5;
  const recentOrders = useMemo(
    () => filteredOrders.slice(0, RECENT_LIMIT),
    [filteredOrders]
  );

  const activeOrders = useMemo(
    () =>
      recentOrders.filter(
        (o) => o.status === 'Processing' || o.status === 'Order Placed'
      ),
    [recentOrders]
  );

  const pastOrders = useMemo(
    () =>
      recentOrders.filter(
        (o) => o.status !== 'Processing' && o.status !== 'Order Placed'
      ),
    [recentOrders]
  );

  const totalSpent = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  );
  const activeCount = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered').length,
    [orders]
  );

  async function handleSubmitFollowUp(e) {
    e.preventDefault();
    if (!activeOrder) return;
    setSubmittingService(true);
    try {
      const updated = await requestOrderFollowUp({
        order: activeOrder,
        inquiryType: followUpInquiry,
        contactMethod: followUpContact,
        notes: buildFollowUpSummary(),
      });
      if (updated) {
        setOrders((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
      setNotice(
        `Order inquiry HD-${activeOrder.referenceNo} sent to After-Sales Help Desk (${followUpInquiry}).`
      );
      setActiveOrder(null);
      setServiceNotes('');
      setShowOptionalNote(false);
    } finally {
      setSubmittingService(false);
    }
  }

  async function handleSubmitService(e) {
    e.preventDefault();
    if (!activeOrder) return;
    setSubmittingService(true);
    try {
      const structuredNotes = buildStructuredServiceSummary(activeOrder);
      const updated = await requestOrderService({
        order: activeOrder,
        serviceType,
        notes: structuredNotes,
        estimatedAmount:
          serviceType === 'Refilling & Recharging'
            ? estimatedRefillTotal
            : undefined,
      });
      if (updated) {
        setOrders((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
      setNotice(
        `Service ticket AS-${activeOrder.referenceNo} submitted to After-Sales (${serviceType} — ${serviceReason}).`
      );
      setActiveOrder(null);
      setServiceNotes('');
      setShowOptionalNote(false);
    } finally {
      setSubmittingService(false);
    }
  }

  function renderOrderRow(order) {
    const isExpanded = activeOrder?.id === order.id;
    const isPendingOrder =
      order.status === 'Processing' || order.status === 'Order Placed';
    const isCancelled = order.status === 'Cancelled';
    const canRequestService =
      order.status === 'Delivered' || order.status === 'Service Requested';
    const activeTicketBadge = order.serviceRequest
      ? `AS-${order.referenceNo} • Open`
      : order.followUpRequest
        ? `HD-${order.referenceNo} • Open`
        : null;

    return (
      <Fragment key={order.id}>
        <tr className={isPendingOrder ? 'cp-row--active' : undefined}>
          <td>
            <div className="cp-ref-cell">
              <button
                type="button"
                className="cp-ref-copy"
                title="Click to copy order reference"
                onClick={() => handleCopyOrderRef(order.referenceNo)}
              >
                <strong>{order.referenceNo}</strong>
                {copiedRef === order.referenceNo ? (
                  <span className="cp-ref-copied">
                    <Check size={11} aria-hidden="true" /> Copied
                  </span>
                ) : (
                  <Copy size={11} className="cp-ref-icon" aria-hidden="true" />
                )}
              </button>
              {isPendingOrder && <span className="cp-new-badge">Active</span>}
            </div>
          </td>
          <td>
            {(order.items || []).map((item, idx) => (
              <div key={`${order.id}-${idx}`}>
                {item.qty}× {item.name}
              </div>
            ))}
            {order.serviceRequest && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--color-text-muted)',
                  marginTop: 3,
                }}
              >
                Ticket AS-{order.referenceNo}: {order.serviceRequest.type}
              </div>
            )}
            {order.followUpRequest && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--color-text-muted)',
                  marginTop: 3,
                }}
              >
                Inquiry HD-{order.referenceNo}: {order.followUpRequest.type}
              </div>
            )}
          </td>
          <td>{order.orderDate}</td>
          <td>
            {isPendingOrder ? (
              <div>
                <div className="cp-warranty-pending">Starts on delivery</div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--color-text-muted)',
                  }}
                >
                  {order.warrantyLabel || 'Pending'}
                  {order.warrantyUntil ? ` · Est. ${order.warrantyUntil}` : ''}
                </div>
              </div>
            ) : (
              <>
                <div>{order.warrantyUntil || '—'}</div>
                {order.warrantyLabel && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    {order.warrantyLabel}
                  </div>
                )}
              </>
            )}
          </td>
          <td>
            <strong>{formatPhp(order.total)}</strong>
          </td>
          <td>
            <span
              className="cp-status-pill"
              data-tone={getOrderTone(order.status)}
            >
              {order.status}
            </span>
          </td>
          <td>
            <div className="cp-action-stack">
              <div className="cp-action-row">
                <button
                  type="button"
                  className={`cp-btn cp-order-action-btn${isExpanded ? ' cp-btn--active' : ''}`}
                  aria-expanded={isExpanded}
                  disabled={isCancelled}
                  title={isCancelled ? 'Order cancelled' : undefined}
                  onClick={() => {
                    if (isCancelled) return;
                    if (isExpanded) {
                      setActiveOrder(null);
                      return;
                    }
                    openServiceForm(order);
                  }}
                >
                  {canRequestService || isCancelled ? (
                    <>
                      <Wrench size={13} aria-hidden="true" />{' '}
                      {order.serviceRequest ? 'New Ticket' : 'Request Service'}
                    </>
                  ) : (
                    <>
                      <MessageSquare size={13} aria-hidden="true" />{' '}
                      {order.followUpRequest ? 'New Inquiry' : 'Order Inquiry'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="cp-btn cp-receipt-btn"
                  title={`Save Receipt PDF for ${order.referenceNo}`}
                  aria-label={`Save receipt PDF for ${order.referenceNo}`}
                  onClick={() => handleExportSingleOrderPdf(order)}
                >
                  <FileText size={13} aria-hidden="true" />
                </button>
              </div>
              {activeTicketBadge && (
                <span className="cp-ticket-chip">{activeTicketBadge}</span>
              )}
            </div>
          </td>
        </tr>
        {isExpanded && !canRequestService && !isCancelled && (
          <tr className="cp-service-row">
            <td colSpan={7}>
              <form className="cp-service-panel" onSubmit={handleSubmitFollowUp}>
                <div className="cp-service-head">
                  <h4>
                    Order Inquiry for <strong>{order.referenceNo}</strong>
                  </h4>
                  <span className="cp-service-hint">
                    Routes to After-Sales Help Desk — no typing required
                  </span>
                </div>

                <div className="cp-reason-block">
                  <span className="cp-reason-label">Inquiry Type</span>
                  <div className="cp-chip-group">
                    {FOLLOW_UP_INQUIRY_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        className={`cp-chip${followUpInquiry === type ? ' cp-chip--active' : ''}`}
                        onClick={() => setFollowUpInquiry(type)}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="cp-reason-block">
                  <span className="cp-reason-label">
                    Preferred Contact Method
                  </span>
                  <div className="cp-chip-group">
                    {FOLLOW_UP_CONTACTS.map((method) => (
                      <button
                        key={method}
                        type="button"
                        className={`cp-chip${followUpContact === method ? ' cp-chip--active' : ''}`}
                        onClick={() => setFollowUpContact(method)}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {showOptionalNote ? (
                  <div className="cp-optional-note">
                    <input
                      type="text"
                      className="cp-input"
                      placeholder="Optional delivery landmark, contact number, or urgency note..."
                      value={serviceNotes}
                      onChange={(e) => setServiceNotes(e.target.value)}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cp-note-toggle"
                    onClick={() => setShowOptionalNote(true)}
                  >
                    + Add optional landmark or urgency note
                  </button>
                )}

                <div className="cp-service-footer">
                  <div className="cp-service-preview">
                    <strong>Summary:</strong> {buildFollowUpSummary()}
                  </div>
                  <div className="cp-service-actions">
                    <button
                      type="submit"
                      className="cp-btn cp-btn--primary"
                      disabled={submittingService}
                    >
                      {submittingService ? 'Sending...' : 'Send Inquiry'}
                    </button>
                    <button
                      type="button"
                      className="cp-btn"
                      onClick={() => setActiveOrder(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            </td>
          </tr>
        )}
        {isExpanded && canRequestService && (
          <tr className="cp-service-row">
            <td colSpan={7}>
              <form className="cp-service-panel" onSubmit={handleSubmitService}>
                <div className="cp-service-head">
                  <h4>
                    Request After-Sales Service for{' '}
                    <strong>{order.referenceNo}</strong>
                  </h4>
                  <span className="cp-service-hint">
                    Select options below — no typing required
                  </span>
                </div>

                <div className="cp-service-grid">
                  <label className="cp-service-field cp-service-field--primary">
                    <span>Service Type</span>
                    <select
                      className="cp-select"
                      value={serviceType}
                      onChange={(e) => handleServiceTypeChange(e.target.value)}
                    >
                      <option value="Installation & Setup">
                        Installation &amp; Setup
                      </option>
                      <option value="Onboarding & Training">
                        Onboarding &amp; Training
                      </option>
                      <option value="Refilling & Recharging">
                        Refilling &amp; Recharging
                      </option>
                      <option value="Warranty Claim">Warranty Claim</option>
                      <option value="Return / Exchange">
                        Return / Exchange
                      </option>
                    </select>
                  </label>

                  {serviceType === 'Refilling & Recharging' ? (
                    <>
                      <label className="cp-service-field">
                        <span>Extinguisher Type (7)</span>
                        <select
                          className="cp-select"
                          value={refillTypeId}
                          onChange={(e) =>
                            handleRefillTypeChange(e.target.value)
                          }
                        >
                          {REFILLING_PRICELIST.map((ext) => (
                            <option key={ext.id} value={ext.id}>
                              {ext.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="cp-service-field">
                        <span>Capacity &amp; 2026 Rate</span>
                        <select
                          className="cp-select"
                          value={refillSizeLbs}
                          onChange={(e) => setRefillSizeLbs(e.target.value)}
                        >
                          {activeRefillInfo.type.sizes.map((sz) => (
                            <option key={sz.lbs} value={sz.lbs}>
                              {sz.lbs} — {formatPhp(sz.price)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  ) : (
                    <label className="cp-service-field">
                      <span>Order Item</span>
                      <select
                        className="cp-select"
                        value={selectedItemIndex}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          setSelectedItemIndex(idx);
                          const maxQty = Math.max(
                            1,
                            Number(order.items?.[idx]?.qty || 1)
                          );
                          setServiceQty(maxQty);
                        }}
                      >
                        {(order.items || []).map((item, idx) => (
                          <option key={`${order.id}-opt-${idx}`} value={idx}>
                            {item.name} (Ordered: {item.qty})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="cp-service-field">
                    <span>Unit Count</span>
                    <div className="cp-qty-stepper">
                      <button
                        type="button"
                        className="cp-qty-btn"
                        aria-label="Decrease unit count"
                        disabled={serviceQty <= 1}
                        onClick={() =>
                          setServiceQty((q) => Math.max(1, q - 1))
                        }
                      >
                        −
                      </button>
                      <strong>{serviceQty}</strong>
                      <button
                        type="button"
                        className="cp-qty-btn"
                        aria-label="Increase unit count"
                        disabled={
                          serviceType !== 'Refilling & Recharging' &&
                          serviceQty >=
                            Math.max(
                              1,
                              Number(order.items?.[selectedItemIndex]?.qty || 1)
                            )
                        }
                        onClick={() =>
                          setServiceQty((q) =>
                            serviceType === 'Refilling & Recharging'
                              ? Math.min(200, q + 1)
                              : Math.min(
                                  Math.max(
                                    1,
                                    Number(
                                      order.items?.[selectedItemIndex]?.qty || 1
                                    )
                                  ),
                                  q + 1
                                )
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <label className="cp-service-field">
                    <span>Service Mode</span>
                    <select
                      className="cp-select"
                      value={serviceMode}
                      onChange={(e) => setServiceMode(e.target.value)}
                    >
                      {SERVICE_MODE_OPTIONS.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="cp-service-field">
                    <span>Preferred Date</span>
                    <input
                      type="date"
                      className="cp-input"
                      min={minScheduleDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      required
                    />
                  </label>

                  <label className="cp-service-field">
                    <span>Preferred Time</span>
                    <select
                      className="cp-select"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="cp-reason-block">
                  <span className="cp-reason-label">Select Reason / Scope</span>
                  <div className="cp-chip-group">
                    {(SERVICE_REASON_PRESETS[serviceType] || []).map(
                      (preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`cp-chip${serviceReason === preset ? ' cp-chip--active' : ''}`}
                          onClick={() => setServiceReason(preset)}
                        >
                          {preset}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {showOptionalNote ? (
                  <div className="cp-optional-note">
                    <input
                      type="text"
                      className="cp-input"
                      placeholder="Optional landmark, gate pass, or contact person..."
                      value={serviceNotes}
                      onChange={(e) => setServiceNotes(e.target.value)}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cp-note-toggle"
                    onClick={() => setShowOptionalNote(true)}
                  >
                    + Add optional landmark or note
                  </button>
                )}

                <div className="cp-service-footer">
                  <div className="cp-service-preview">
                    {serviceType === 'Refilling & Recharging' && (
                      <div className="cp-refill-estimate">
                        <strong>
                          Estimated Refill Total:{' '}
                          {formatPhp(estimatedRefillTotal)}
                        </strong>{' '}
                        <span>
                          ({serviceQty}× {formatPhp(activeRefillInfo.unitPrice)}{' '}
                          • {activeRefillInfo.type.refilledWarrantyYears}y
                          Refilled Warranty)
                        </span>
                      </div>
                    )}
                    <strong>Summary:</strong>{' '}
                    {buildStructuredServiceSummary(order)}
                  </div>
                  <div className="cp-service-actions">
                    <button
                      type="submit"
                      className="cp-btn cp-btn--primary"
                      disabled={submittingService}
                    >
                      {submittingService ? 'Submitting...' : 'Submit Ticket'}
                    </button>
                    <button
                      type="button"
                      className="cp-btn"
                      onClick={() => setActiveOrder(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            </td>
          </tr>
        )}
      </Fragment>
    );
  }

  return (
    <div className="customer-portal">
      <div className="customer-portal__shell">
        <header className="customer-portal__header">
          <div className="customer-portal__brand">
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Logo"
              className="customer-portal__logo"
            />
            <div>
              <strong className="customer-portal__brand-title">
                LGChem Customer Portal
              </strong>
              <span className="customer-portal__brand-sub">
                {customer
                  ? `Signed in as ${customer.name || customer.username}`
                  : 'Guest Preview'}
              </span>
            </div>
          </div>

          <nav className="customer-portal__nav">
            <Link
              to="/customer"
              className={`cp-btn${!isAccount ? ' cp-btn--active' : ''}`}
            >
              <Package size={14} aria-hidden="true" /> Overview
            </Link>
            <Link
              to="/customer/account"
              className={`cp-btn${isAccount ? ' cp-btn--active' : ''}`}
            >
              <User size={14} aria-hidden="true" /> My Account
            </Link>
            <Link
              to="/"
              className="cp-btn cp-btn--site"
              onClick={(e) => {
                if (
                  activeOrder &&
                  !window.confirm(
                    `You have an open ${activeOrder.referenceNo} form. Leave Customer Portal and go to the Company Site?`
                  )
                ) {
                  e.preventDefault();
                }
              }}
            >
              <Globe size={14} aria-hidden="true" /> Company Site
            </Link>
            <Link
              to="/store"
              target="_blank"
              rel="noopener noreferrer"
              className="cp-btn cp-btn--primary"
            >
              <Store size={14} aria-hidden="true" /> Store ({cartCount}){' '}
              <ExternalLink size={12} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="cp-btn"
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {isDark ? (
                <Sun size={15} aria-hidden="true" />
              ) : (
                <Moon size={15} aria-hidden="true" />
              )}
            </button>
            <button type="button" className="cp-btn" onClick={handleLogout}>
              <LogOut size={14} aria-hidden="true" /> Logout
            </button>
          </nav>
        </header>

        {!isAccount ? (
          <>
            <section className="cp-hero">
              <div>
                <span className="cp-hero__eyebrow">
                  <ShieldCheck size={13} aria-hidden="true" /> Customer
                  Self-Service
                </span>
                <h1 className="cp-hero__title">
                  Welcome back
                  {customer ? `, ${customer.name || customer.username}` : ''}
                </h1>
                <p className="cp-hero__subtitle">
                  Track your LGChem storefront orders, inspect warranty coverage,
                  or request cylinder refilling and technical support in one
                  place.
                </p>
              </div>
              <div className="cp-hero__actions">
                <Link
                  to="/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cp-hero__cta"
                >
                  <ShoppingBag size={15} aria-hidden="true" /> Browse Equipment{' '}
                  <ExternalLink size={13} aria-hidden="true" />
                </Link>
                <Link
                  to="/customer/account"
                  className="cp-hero__cta cp-hero__cta--ghost"
                >
                  <User size={15} aria-hidden="true" /> My Account &amp; History
                </Link>
              </div>
            </section>

            <section className="cp-kpi-grid" aria-label="Customer Summary">
              <div className="cp-kpi-card">
                <small>Total Orders</small>
                <strong>{orders.length}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Active / Service Orders</small>
                <strong>{activeCount}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Total Order Value</small>
                <strong>{formatPhp(totalSpent)}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Items in Store Cart</small>
                <strong>{cartCount} item(s)</strong>
              </div>
            </section>

            <section className="cp-card" aria-label="Recent Storefront Orders">
              <div className="cp-card__header">
                <h2 className="cp-card__title">
                  <Package size={18} aria-hidden="true" /> Recent Orders &amp;
                  Warranty Tracker
                </h2>
                <div className="cp-header-actions">
                  <Link to="/customer/account" className="cp-btn">
                    <User size={13} aria-hidden="true" /> Full History (
                    {orders.length})
                  </Link>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={handleExportOrdersCsv}
                    disabled={filteredOrders.length === 0}
                    title="Export all filtered orders to CSV"
                  >
                    <Download size={13} aria-hidden="true" /> Export CSV
                  </button>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={handleExportOrdersPdf}
                    disabled={filteredOrders.length === 0}
                    title="Save overall transaction statement PDF"
                  >
                    <FileText size={13} aria-hidden="true" /> Save PDF
                  </button>
                  <Link
                    to="/store"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cp-btn"
                  >
                    + New Order in Store{' '}
                    <ExternalLink size={12} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {notice && (
                <div className="cp-notice" role="status" aria-live="polite">
                  <span>{notice}</span>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={() => setNotice('')}
                    aria-label="Dismiss notice"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="cp-toolbar">
                <input
                  type="search"
                  className="cp-input"
                  placeholder="Search order reference # or product..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="cp-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Order Statuses</option>
                  <option value="Order Placed">Order Placed</option>
                  <option value="Processing">Processing</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Service Requested">Service Requested</option>
                </select>
                <select
                  className="cp-select"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  aria-label="Sort orders"
                >
                  <option value="actionable">Sort: Active + Newest</option>
                  <option value="newest">Sort: Newest First</option>
                  <option value="oldest">Sort: Oldest First</option>
                  <option value="warranty">Sort: Warranty Expiring Soon</option>
                </select>
              </div>

              <div className="cp-table-wrap">
                <table className="cp-table">
                  <thead>
                    <tr>
                      <th>Order Ref #</th>
                      <th>Items</th>
                      <th>Order Date</th>
                      <th>Warranty Until</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>After-Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          No orders found. Place an order in the Storefront to
                          track it here.
                        </td>
                      </tr>
                    ) : (
                      <>
                        {activeOrders.length > 0 && (
                          <>
                            <tr className="cp-group-divider cp-group-divider--active">
                              <td colSpan={7}>
                                <span>Active &amp; Processing Orders</span>
                                <span className="cp-group-count">
                                  {activeOrders.length}
                                </span>
                              </td>
                            </tr>
                            {activeOrders.map(renderOrderRow)}
                          </>
                        )}
                        {pastOrders.length > 0 && (
                          <>
                            <tr className="cp-group-divider">
                              <td colSpan={7}>
                                <span>Completed &amp; Past Orders</span>
                                <span className="cp-group-count">
                                  {pastOrders.length}
                                </span>
                              </td>
                            </tr>
                            {pastOrders.map(renderOrderRow)}
                          </>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="cp-card">
              <div className="cp-support-bar">
                <span>
                  <Phone
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: 'middle', marginRight: 6 }}
                  />
                  <strong>LGChem Support Hotline:</strong> (02) 8809-4889 · 0917
                  133 3207 · sales@lgchem.com.ph
                </span>
                <span>Alabang Corporate Center, Muntinlupa City</span>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="cp-card" aria-label="Customer Account Management">
              <div className="cp-card__header">
                <h1 className="cp-card__title">
                  <User size={20} aria-hidden="true" /> Account Management
                </h1>
                <span className="cp-status-pill" data-tone="success">
                  Active Customer
                </span>
              </div>
              <p
                style={{
                  margin: '0 0 16px',
                  fontSize: 13,
                  color: 'var(--color-text-muted)',
                  lineHeight: 1.6,
                }}
              >
                Manage your LGChem customer profile, contact details, and default
                delivery address for storefront orders and scheduled after-sales
                visits.
              </p>

              <form className="cp-account-form" onSubmit={handleSaveAccountProfile}>
                <div className="cp-account-grid">
                  <label className="cp-service-field">
                    <span>Full Name / Company</span>
                    <input
                      type="text"
                      className="cp-input"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="e.g. LGChem Demo Customer"
                      required
                    />
                  </label>
                  <label className="cp-service-field">
                    <span>Username</span>
                    <input
                      type="text"
                      className="cp-input"
                      value={customer?.username || 'customer'}
                      disabled
                    />
                  </label>
                  <label className="cp-service-field">
                    <span>Email Address</span>
                    <input
                      type="email"
                      className="cp-input"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      placeholder="name@gmail.com"
                    />
                  </label>
                  <label className="cp-service-field">
                    <span>Contact Number</span>
                    <input
                      type="tel"
                      className="cp-input"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="0917 000 0000"
                    />
                  </label>
                  <label
                    className="cp-service-field"
                    style={{ gridColumn: '1 / -1' }}
                  >
                    <span>Default Delivery / Service Address</span>
                    <input
                      type="text"
                      className="cp-input"
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      placeholder="Building, street, barangay, city..."
                    />
                  </label>
                </div>
                <div className="cp-account-actions">
                  <button
                    type="submit"
                    className={`cp-btn ${profileSaved ? 'cp-btn--copied' : 'cp-btn--primary'}`}
                  >
                    {profileSaved ? (
                      <>
                        <Check size={14} aria-hidden="true" /> Changes Saved
                      </>
                    ) : (
                      <>
                        <Save size={14} aria-hidden="true" /> Save Account
                        Details
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            <section className="cp-card" aria-label="Transaction History">
              <div className="cp-card__header">
                <h2 className="cp-card__title">
                  <Package size={18} aria-hidden="true" /> Transaction &amp;
                  Service History
                </h2>
                <div className="cp-header-actions">
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={handleExportOrdersCsv}
                    disabled={orders.length === 0}
                  >
                    <Download size={13} aria-hidden="true" /> Export CSV
                  </button>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={handleExportOrdersPdf}
                    disabled={orders.length === 0}
                  >
                    <FileText size={13} aria-hidden="true" /> Save PDF
                  </button>
                </div>
              </div>

              <div className="cp-table-wrap">
                <table className="cp-table">
                  <thead>
                    <tr>
                      <th>Order Ref #</th>
                      <th>Items</th>
                      <th>Date</th>
                      <th>Warranty</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Ticket / Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          No transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      orders.map((order) => {
                        const ticketLabel = order.serviceRequest
                          ? `AS-${order.referenceNo} (${order.serviceRequest.type})`
                          : order.followUpRequest
                            ? `HD-${order.referenceNo} (${order.followUpRequest.type})`
                            : '—';
                        return (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.referenceNo}</strong>
                            </td>
                            <td>
                              {(order.items || []).map((item, idx) => (
                                <div key={`${order.id}-hist-${idx}`}>
                                  {item.qty}× {item.name}
                                </div>
                              ))}
                            </td>
                            <td>{order.orderDate}</td>
                            <td>{order.warrantyLabel || 'Standard'}</td>
                            <td>
                              <strong>{formatPhp(order.total)}</strong>
                            </td>
                            <td>
                              <span
                                className="cp-status-pill"
                                data-tone={getOrderTone(order.status)}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td>
                              <div className="cp-action-row">
                                <span
                                  style={{
                                    fontSize: 12,
                                    color: 'var(--color-text-muted)',
                                  }}
                                >
                                  {ticketLabel}
                                </span>
                                <button
                                  type="button"
                                  className="cp-btn cp-receipt-btn"
                                  title={`Save Receipt PDF for ${order.referenceNo}`}
                                  aria-label={`Save receipt PDF for ${order.referenceNo}`}
                                  onClick={() =>
                                    handleExportSingleOrderPdf(order)
                                  }
                                >
                                  <FileText size={13} aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
