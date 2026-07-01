import { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Search, Edit, Trash2, LayoutGrid, List, Upload, X, Image, Package } from 'lucide-react';
import { toast } from 'react-hot-toast';

const CATEGORIES = ['Clay Pots', 'Sand Art', 'Decorative', 'Utility', 'Garden', 'Custom', 'Other'];

const emptyForm = {
  name: '', code: '', category: 'Clay Pots', description: '',
  unitPrice: '', gstPercentage: '18', currentStock: '0',
  images: [], status: 'active'
};

function ProductForm({ product, onSave, onClose }) {
  const [form, setForm] = useState(product ? { ...product, images: product.images || [] } : emptyForm);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();
  const { isAdmin } = useAuth();

  const uploadImages = async (files) => {
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach(f => fd.append('images', f));
      const res = await api.post('/products/upload', fd);
      setForm(f => ({ ...f, images: [...f.images, ...res.data.urls] }));
    } catch {
      toast.error('Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragging(false);
    const files = [...e.dataTransfer.files].filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f.name));
    if (files.length) uploadImages(files);
  };

  const removeImage = (idx) => {
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, unitPrice: parseFloat(form.unitPrice), gstPercentage: parseFloat(form.gstPercentage), currentStock: parseInt(form.currentStock) };
      if (product?.id) {
        await api.put(`/products/${product.id}`, payload);
        toast.success('Product updated!');
      } else {
        await api.post('/products', payload);
        toast.success('Product created!');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 680 }}>
        <div className="modal-header">
          <h2 className="modal-title">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button className="btn btn-icon btn-secondary" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          {/* Image Upload */}
          <div
            className={`upload-zone ${dragging ? 'drag-over' : ''}`}
            style={{ marginBottom: 20 }}
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={28} color="var(--text-muted)" style={{ marginBottom: 8 }} />
            <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              {uploading ? 'Uploading...' : 'Drag & drop images or click to upload'}
            </div>
            <div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>JPG, PNG, WEBP up to 5MB</div>
            <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp" multiple hidden
              onChange={e => uploadImages([...e.target.files])} />
          </div>

          {form.images.length > 0 && (
            <div className="flex gap-2" style={{ flexWrap: 'wrap', marginBottom: 16 }}>
              {form.images.map((img, i) => (
                <div key={i} style={{ position: 'relative' }}>
                  <img src={img} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10, border: '2px solid var(--bg-border)' }} />
                  <button type="button" onClick={() => removeImage(i)}
                    style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', background: 'var(--danger)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Clay Water Pot" />
            </div>
            <div className="form-group">
              <label className="form-label">Product Code (auto if blank)</label>
              <input className="form-control" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="Auto-generated" />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Unit Price (₹) *</label>
              <input className="form-control" type="number" min="0" step="0.01" value={form.unitPrice} onChange={e => setForm(f => ({ ...f, unitPrice: e.target.value }))} required placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">GST %</label>
              <input className="form-control" type="number" min="0" max="100" step="0.5" value={form.gstPercentage} onChange={e => setForm(f => ({ ...f, gstPercentage: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Current Stock</label>
              <input className="form-control" type="number" min="0" value={form.currentStock} onChange={e => setForm(f => ({ ...f, currentStock: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description..." />
          </div>

          <div className="flex gap-3" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProductCard({ product, onEdit, onDelete }) {
  const img = product.images?.[0];
  return (
    <div className="product-card">
      <div style={{ position: 'relative', height: 160, background: 'var(--bg-card-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {img ? (
          <img src={img} alt={product.name} className="product-card-img" style={{ height: 160 }} />
        ) : (
          <Image size={40} color="var(--text-muted)" />
        )}
        <div style={{ position: 'absolute', top: 8, right: 8 }}>
          <span className={`badge ${product.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
            {product.status}
          </span>
        </div>
        {product.currentStock < 10 && (
          <div style={{ position: 'absolute', top: 8, left: 8 }}>
            <span className="badge badge-warning">Low Stock</span>
          </div>
        )}
      </div>
      <div className="product-card-body">
        <div className="product-card-name">{product.name}</div>
        <div className="product-card-code">{product.code}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{product.category}</div>
        <div className="product-card-price">₹{parseFloat(product.unitPrice).toLocaleString('en-IN')}</div>
        <div className="flex gap-2" style={{ marginTop: 4 }}>
          <span className="text-muted text-sm">Stock: {product.currentStock}</span>
          <span className="text-muted text-sm">•</span>
          <span className="text-muted text-sm">GST: {product.gstPercentage}%</span>
        </div>
        <div className="flex gap-2" style={{ marginTop: 12 }}>
          <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => onEdit(product)}>
            <Edit size={13} /> Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(product)}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Products() {
  const { t } = useLang();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [view, setView] = useState('card');
  const [modal, setModal] = useState(null); // null | 'add' | productObj

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (catFilter) params.category = catFilter;
      const res = await api.get('/products', { params });
      setProducts(res.data);
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, catFilter]);

  const handleDelete = async (p) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${p.id}`);
      toast.success('Product deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('products')}</div>
          <div className="page-subtitle">{products.length} products found</div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={() => setModal('add')} id="add-product-btn">
            <Plus size={16} /> {t('addProduct')}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <Search className="search-icon" />
          <input placeholder={`${t('search')} products...`} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 180 }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <div className="flex gap-1">
          <button className={`btn btn-sm ${view === 'card' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setView('card')}><LayoutGrid size={14} /></button>
          <button className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setView('list')}><List size={14} /></button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-4">
          {[...Array(8)].map((_, i) => <div key={i} className="skeleton" style={{ height: 280, borderRadius: 16 }} />)}
        </div>
      ) : products.length === 0 ? (
        <div className="card flex-center" style={{ height: 200, flexDirection: 'column', gap: 12 }}>
          <Package size={40} color="var(--text-muted)" />
          <div className="text-muted">No products found. Add your first product!</div>
          <button className="btn btn-primary" onClick={() => setModal('add')}><Plus size={16} /> Add Product</button>
        </div>
      ) : view === 'card' ? (
        <div className="grid grid-4">
          {products.map(p => (
            <ProductCard key={p.id} product={p} onEdit={p => setModal(p)} onDelete={handleDelete} />
          ))}
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Code</th>
                <th>Category</th>
                <th>Price</th>
                <th>GST%</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 40, height: 40, background: 'var(--bg-card-2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Image size={16} color="var(--text-muted)" />
                      </div>
                    )}
                  </td>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td><code style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.code}</code></td>
                  <td>{p.category}</td>
                  <td style={{ fontWeight: 600 }}>₹{parseFloat(p.unitPrice).toLocaleString('en-IN')}</td>
                  <td>{p.gstPercentage}%</td>
                  <td>
                    <span className={`badge ${p.currentStock < 10 ? 'badge-warning' : 'badge-success'}`}>
                      {p.currentStock}
                    </span>
                  </td>
                  <td><span className={`badge ${p.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setModal(p)}><Edit size={13} /></button>
                      <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(p)}><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <ProductForm
          product={modal === 'add' ? null : modal}
          onSave={() => { setModal(null); load(); }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
