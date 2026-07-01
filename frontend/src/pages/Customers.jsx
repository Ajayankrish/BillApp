import { useState, useEffect } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { Plus, Search, Edit, X, Clock } from 'lucide-react';
import { toast } from 'react-hot-toast';

const emptyForm = { name: '', mobile: '', address: '', gstNumber: '', notes: '' };

function CustomerForm({ customer, onSave, onClose }) {
  const [form, setForm] = useState(customer ? { ...customer } : emptyForm);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (customer?.id) { await api.put(`/customers/${customer.id}`, form); toast.success('Customer updated!'); }
      else { await api.post('/customers', form); toast.success('Customer added!'); }
      onSave();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{customer ? 'Edit Customer' : 'Add Customer'}</h2>
          <button className="btn btn-icon btn-secondary" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Customer Name *</label>
              <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="Full name" />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input className="form-control" value={form.mobile} onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))} required placeholder="+91 XXXXX XXXXX" />
            </div>
            <div className="form-group">
              <label className="form-label">GST Number</label>
              <input className="form-control" value={form.gstNumber} onChange={e => setForm(f => ({ ...f, gstNumber: e.target.value }))} placeholder="Optional" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea className="form-control" rows={2} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Optional" />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." />
          </div>
          <div className="flex gap-3" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Customer'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function HistoryModal({ customer, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/customers/${customer.id}/history`)
      .then(r => setHistory(r.data))
      .catch(() => toast.error('Failed to load history'))
      .finally(() => setLoading(false));
  }, [customer.id]);

  const fmt = (v) => `₹${parseFloat(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  const total = history.reduce((s, inv) => s + parseFloat(inv.grandTotal || 0), 0);

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 700 }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Purchase History</h2>
            <div className="text-muted text-sm">{customer.name} • {customer.mobile}</div>
          </div>
          <button className="btn btn-icon btn-secondary" onClick={onClose}><X size={18} /></button>
        </div>
        {loading ? <div className="skeleton" style={{ height: 100, borderRadius: 12 }} /> : (
          <>
            <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
              <div className="card" style={{ flex: 1, padding: '14px 20px' }}>
                <div className="text-muted text-sm">Total Invoices</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{history.length}</div>
              </div>
              <div className="card" style={{ flex: 1, padding: '14px 20px' }}>
                <div className="text-muted text-sm">Total Purchases</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary-400)' }}>{fmt(total)}</div>
              </div>
            </div>
            {history.length === 0 ? (
              <div className="text-center text-muted" style={{ padding: 32 }}>No purchase history</div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr><th>Invoice</th><th>Date</th><th>Items</th><th style={{ textAlign: 'right' }}>Amount</th></tr>
                  </thead>
                  <tbody>
                    {history.map(inv => (
                      <tr key={inv.id}>
                        <td><span className="badge badge-primary">{inv.invoiceNumber}</span></td>
                        <td style={{ color: 'var(--text-muted)' }}>{inv.date}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{inv.items?.length || 0} items</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary-400)' }}>{fmt(inv.grandTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function Customers() {
  const { t } = useLang();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers', { params: search ? { search } : {} });
      setCustomers(res.data);
    } catch { toast.error('Failed to load customers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('customers')}</div>
          <div className="page-subtitle">{customers.length} customers</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('add')} id="add-customer-btn">
          <Plus size={16} /> {t('addCustomer')}
        </button>
      </div>

      <div className="search-bar" style={{ marginBottom: 20 }}>
        <Search className="search-icon" />
        <input placeholder="Search by name, mobile or GST..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%' }} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 12 }} />)}
        </div>
      ) : customers.length === 0 ? (
        <div className="card flex-center" style={{ height: 200, flexDirection: 'column', gap: 12 }}>
          <div className="text-muted">No customers found.</div>
          <button className="btn btn-primary" onClick={() => setModal('add')}><Plus size={16} /> Add Customer</button>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Name</th><th>Mobile</th><th>GST No.</th><th>Address</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.mobile}</td>
                  <td><code style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.gstNumber || '—'}</code></td>
                  <td style={{ color: 'var(--text-muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.address || '—'}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => setHistoryModal(c)}><Clock size={13} /> History</button>
                      <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setModal(c)}><Edit size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && <CustomerForm customer={modal === 'add' ? null : modal} onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />}
      {historyModal && <HistoryModal customer={historyModal} onClose={() => setHistoryModal(null)} />}
    </div>
  );
}
