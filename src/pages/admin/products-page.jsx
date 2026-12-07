import { useEffect, useMemo, useState } from 'react';
import { Download, Edit3, Package, Plus, Trash2 } from 'lucide-react';
import {
  computeProductPricing,
  createProduct,
  deleteProduct,
  exportProductsCsv,
  listProducts,
  updateProduct,
} from '@/services/products-service';
import { isApiConfigured } from '@/services/api-client';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/admin-modules.css';

function formatPeso(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);

  // Form state
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('pc');
  const [cost, setCost] = useState('');
  const [margin, setMargin] = useState('25');
  const [stock, setStock] = useState('0');
  const [status, setStatus] = useState('active');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');

  useEffect(() => {
    let active = true;
    listProducts()
      .then((data) => {
        if (active && Array.isArray(data)) setProducts(data);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const pricing = useMemo(
    () => computeProductPricing(cost, margin),
    [cost, margin]
  );

  function resetForm() {
    setEditingId(null);
    setName('');
    setSku('');
    setCategory('');
    setUnit('pc');
    setCost('');
    setMargin('25');
    setStock('0');
    setStatus('active');
    setDescription('');
    setImage('');
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImage(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim() || !sku.trim()) return;

    const duplicateSku = products.some(
      (p) =>
        p.id !== editingId &&
        String(p.sku || '').toUpperCase() === sku.trim().toUpperCase()
    );
    if (duplicateSku) {
      window.alert('A product with that SKU already exists.');
      return;
    }

    const payload = {
      name,
      sku,
      category,
      unit,
      cost,
      margin,
      stock,
      status,
      description,
      image,
    };

    if (editingId) {
      const updated = await updateProduct(editingId, payload);
      if (updated) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? updated : p))
        );
      }
      resetForm();
      return;
    }

    const created = await createProduct(payload);
    setProducts((prev) => [created, ...prev]);
    resetForm();
  }

  function handleEdit(product) {
    setEditingId(product.id);
    setName(product.name || '');
    setSku(product.sku || '');
    setCategory(product.category || '');
    setUnit(product.unit || 'pc');
    setCost(String(product.cost ?? ''));
    setMargin(String(product.margin ?? '25'));
    setStock(String(product.stock ?? '0'));
    setStatus(product.status || 'active');
    setDescription(product.description || '');
    setImage(product.image || '');
  }

  async function handleToggleStatus(product) {
    const nextStatus = product.status === 'active' ? 'inactive' : 'active';
    const updated = await updateProduct(product.id, { status: nextStatus });
    if (updated) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? updated : p))
      );
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this product?')) return;
    await deleteProduct(id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) resetForm();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const hay = [p.name, p.sku, p.category, p.description]
        .join(' ')
        .toLowerCase();
      const s = Number(p.stock || 0);
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'low' && s > 0 && s <= 10) ||
        (stockFilter === 'out' && s === 0);
      return (
        (!q || hay.includes(q)) &&
        (statusFilter === 'all' || p.status === statusFilter) &&
        matchesStock
      );
    });
  }, [products, search, statusFilter, stockFilter]);

  const activeCount = products.filter((p) => p.status === 'active').length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const outOfStockCount = products.filter((p) => Number(p.stock) === 0).length;

  return (
    <div className="dashboard-view admin-module">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGChem TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>
              Administration — Product Inventory &amp; Pricing CRUD{' '}
              <span style={{ fontSize: 11, opacity: 0.85 }}>
                ({isApiConfigured() ? 'REST API Connected' : 'Local Demo Store'})
              </span>
            </p>
          </section>

          <div className="am-summary-grid">
            <div className="am-summary-card">
              <small>TOTAL PRODUCTS</small>
              <h2>{products.length}</h2>
            </div>
            <div className="am-summary-card">
              <small>ACTIVE</small>
              <h2>{activeCount}</h2>
            </div>
            <div className="am-summary-card">
              <small>LOW STOCK (1–10)</small>
              <h2>{lowStockCount}</h2>
            </div>
            <div className="am-summary-card">
              <small>OUT OF STOCK</small>
              <h2>{outOfStockCount}</h2>
            </div>
          </div>

          <section className="am-card">
            <h3>
              <Package size={18} aria-hidden="true" />{' '}
              {editingId ? 'Edit Product' : 'Add Product'}
            </h3>
            <p className="am-muted">
              Manage product SKUs, cost/margin pricing, stock levels, and images
              (aligned with <code>09_products.sql</code>).
            </p>
            <form onSubmit={handleSubmit}>
              <div className="am-form-grid">
                <div className="am-field">
                  <label htmlFor="prodName">Product Name</label>
                  <input
                    id="prodName"
                    type="text"
                    placeholder="10lbs Dry Chemical Extinguisher"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodSku">SKU</label>
                  <input
                    id="prodSku"
                    type="text"
                    placeholder="LGC-FE-10ABC"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodCat">Category</label>
                  <input
                    id="prodCat"
                    type="text"
                    placeholder="Fire Extinguishers"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodUnit">Unit</label>
                  <input
                    id="prodUnit"
                    type="text"
                    placeholder="pc / cylinder / set"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodCost">Cost Price (PHP)</label>
                  <input
                    id="prodCost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodMargin">Profit Margin (%)</label>
                  <input
                    id="prodMargin"
                    type="number"
                    min="0"
                    step="0.01"
                    value={margin}
                    onChange={(e) => setMargin(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label>Selling Price / Profit</label>
                  <input
                    type="text"
                    readOnly
                    value={`${formatPeso(pricing.price)} (+${formatPeso(pricing.profit)})`}
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodStock">Stock Quantity</label>
                  <input
                    id="prodStock"
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="prodStatus">Status</label>
                  <select
                    id="prodStatus"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="am-field">
                  <label htmlFor="prodImage">Product Image</label>
                  <input
                    id="prodImage"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </div>
                <div className="am-field full">
                  <label htmlFor="prodDesc">Description</label>
                  <input
                    id="prodDesc"
                    type="text"
                    placeholder="Product specifications or notes..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="am-actions" style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="am-btn">
                  <Plus size={15} aria-hidden="true" />{' '}
                  {editingId ? 'Save Changes' : 'Add Product'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="am-btn am-btn-soft"
                    onClick={resetForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="am-card">
            <h3>
              <Package size={18} aria-hidden="true" /> Product Inventory
            </h3>
            <div className="am-toolbar">
              <input
                type="search"
                placeholder="Search name, SKU, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
              >
                <option value="all">All Stock</option>
                <option value="low">Low Stock (1–10)</option>
                <option value="out">Out of Stock</option>
              </select>
              <button
                type="button"
                className="am-btn am-btn-soft"
                onClick={() => exportProductsCsv(filtered)}
              >
                <Download size={14} aria-hidden="true" /> Export CSV
              </button>
            </div>

            <div className="am-table-wrap">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Pricing</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="am-empty">
                        No products recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {p.image && (
                              <img
                                src={p.image}
                                alt={p.name}
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 6,
                                  objectFit: 'cover',
                                }}
                              />
                            )}
                            <div>
                              <strong>{p.name}</strong>
                              <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                                {p.category || 'Uncategorized'} · {p.unit}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{p.sku}</td>
                        <td>
                          <strong>{formatPeso(p.price)}</strong>
                          <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                            Cost {formatPeso(p.cost)} · {p.margin}%
                          </div>
                        </td>
                        <td>{p.stock}</td>
                        <td>
                          <span
                            className={`am-badge am-badge--${p.status === 'active' ? 'active' : 'deactivated'}`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="am-btn am-btn-soft"
                              onClick={() => handleEdit(p)}
                              aria-label={`Edit ${p.name}`}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="am-btn am-btn-soft"
                              onClick={() => handleToggleStatus(p)}
                            >
                              {p.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              className="am-btn am-btn-danger"
                              onClick={() => handleDelete(p.id)}
                              aria-label={`Delete ${p.name}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
