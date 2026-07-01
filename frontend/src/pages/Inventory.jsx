import { useState, useEffect } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { Plus, Minus, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

function StockModal({ type, products, onSave, onClose }) {
  const [form, setForm] = useState({ productId: '', quantity: '1', notes: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.productId) { toast.error('Select a product'); return; }
    setSaving(true);
    try {
      await api.post(`/inventory/stock-${type}`, { productId: parseInt(form.productId), quantity: parseInt(form.quantity), notes: form.notes });
      toast.success(`Stock ${type === 'in' ? 'added' : 'removed'} successfully`);
      onSave();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="modal-title" style={{ color: type === 'in' ? 'var(--success)' : 'var(--danger)' }}>
            {type === 'in' ? '+ Stock In' : '- Stock Out'}
          </h2>
          <button className="btn btn-icon btn-secondary" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Product *</label>
            <select className="form-control" value={form.productId} onChange={e => setForm(f => ({ ...f, productId: e.target.value }))} required>
              <option value="">Select product...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Quantity *</label>
            <input className="form-control" type="number" min="1" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <input className="form-control" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Reason / reference..." />
          </div>
          <div className="flex gap-3" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className={`btn ${type === 'in' ? 'btn-success' : 'btn-danger'}`} disabled={saving}>
              {saving ? 'Saving...' : `Confirm ${type === 'in' ? 'Stock In' : 'Stock Out'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Inventory() {
  const { t } = useLang();
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('stock');

  const load = async () => {
    setLoading(true);
    try {
      const [prods, txns, low] = await Promise.all([
        api.get('/products'),
        api.get('/inventory'),
        api.get('/inventory/low-stock'),
      ]);
      setProducts(prods.data);
      setTransactions(txns.data);
      setLowStock(low.data);
    } catch { toast.error('Failed to load inventory'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const typeColor = { stock_in: 'var(--success)', stock_out: 'var(--danger)', sale: 'var(--info)', adjustment: 'var(--warning)' };
  const typeLabel = { stock_in: '↑ Stock In', stock_out: '↓ Stock Out', sale: '🧾 Sale', adjustment: '⚡ Adjustment' };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('inventory')}</div>
          <div className="page-subtitle">Monitor and manage stock levels</div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-success" onClick={() => setModal('in')}><Plus size={16} /> {t('stockIn')}</button>
          <button className="btn btn-danger" onClick={() => setModal('out')}><Minus size={16} /> {t('stockOut')}</button>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 20 }}>
          <AlertTriangle size={18} />
          <strong>{lowStock.length} products low on stock:</strong>&nbsp;
          {lowStock.slice(0, 3).map(p => `${p.name} (${p.currentStock})`).join(', ')}
          {lowStock.length > 3 && ` +${lowStock.length - 3} more`}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2" style={{ marginBottom: 20 }}>
        {[['stock', 'Stock Levels'], ['history', 'Transaction History']].map(([key, label]) => (
          <button key={key} className={`btn ${tab === key ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'stock' ? (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th><th>Code</th><th>Category</th><th>Stock</th><th>Unit Price</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(6)].map((_, i) => <tr key={i}><td colSpan={6}><div className="skeleton" style={{ height: 36, borderRadius: 6 }} /></td></tr>)
              ) : products.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td><code style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.code}</code></td>
                  <td style={{ color: 'var(--text-muted)' }}>{p.category}</td>
                  <td>
                    <span className={`badge ${p.currentStock === 0 ? 'badge-danger' : p.currentStock < 10 ? 'badge-warning' : 'badge-success'}`}>
                      {p.currentStock}
                    </span>
                  </td>
                  <td>₹{parseFloat(p.unitPrice).toLocaleString('en-IN')}</td>
                  <td><span className={`badge ${p.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Date & Time</th><th>Product</th><th>Type</th><th>Qty</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(6)].map((_, i) => <tr key={i}><td colSpan={5}><div className="skeleton" style={{ height: 36, borderRadius: 6 }} /></td></tr>)
              ) : transactions.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 32 }}>No transactions yet</td></tr>
              ) : transactions.map(txn => (
                <tr key={txn.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    {format(new Date(txn.createdAt), 'dd MMM yyyy HH:mm')}
                  </td>
                  <td style={{ fontWeight: 600 }}>{txn.product?.name || '—'}</td>
                  <td>
                    <span style={{ fontSize: 12, fontWeight: 600, color: typeColor[txn.type] }}>
                      {typeLabel[txn.type]}
                    </span>
                  </td>
                  <td style={{ fontWeight: 700 }}>{txn.quantity}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{txn.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <StockModal
          type={modal}
          products={products.filter(p => p.status === 'active')}
          onSave={() => { setModal(null); load(); }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
