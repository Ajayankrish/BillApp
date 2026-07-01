import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Search, Trash2, FileDown, MessageCircle, Image, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

function ProductPicker({ onSelect, onClose }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/products', { params: { status: 'active', ...(search ? { search } : {}) } })
      .then(r => setProducts(r.data))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="modal-overlay" style={{ zIndex: 1100 }}>
      <div className="modal" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h2 className="modal-title">Select Product</h2>
          <button className="btn btn-icon btn-secondary" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="search-bar" style={{ marginBottom: 16 }}>
          <Search className="search-icon" />
          <input autoFocus placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%' }} />
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {loading ? [...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 64, borderRadius: 12 }} />) :
            products.length === 0 ? <div className="text-center text-muted" style={{ padding: 32 }}>No products found</div> :
            products.map(p => (
              <div key={p.id} className="flex gap-3 cursor-pointer"
                style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid var(--bg-border)', background: 'var(--bg-card-2)', alignItems: 'center', transition: 'var(--transition)' }}
                onClick={() => onSelect(p)}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary-500)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--bg-border)'}
              >
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }} />
                ) : (
                  <div style={{ width: 48, height: 48, background: 'var(--bg-card)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Image size={20} color="var(--text-muted)" />
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.code} • Stock: {p.currentStock}</div>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--primary-400)' }}>₹{parseFloat(p.unitPrice).toLocaleString('en-IN')}</div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

export default function Billing() {
  const { t } = useLang();
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [showPicker, setShowPicker] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchInvoice, setSearchInvoice] = useState('');

  const [form, setForm] = useState({
    customerId: '', customerName: '', customerMobile: '',
    supplierName: '', supplierMobile: '', supplierAddress: '', supplierGstNumber: '', supplierBalance: '0',
    date: new Date().toISOString().split('T')[0],
    items: [], discount: '0', sendWhatsApp: false
  });

  useEffect(() => {
    api.get('/customers').then(r => setCustomers(r.data)).catch(() => {});
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    setLoadingInvoices(true);
    try {
      const r = await api.get('/invoices', { params: searchInvoice ? { search: searchInvoice } : {} });
      setInvoices(r.data);
    } catch { toast.error('Failed to load invoices'); }
    finally { setLoadingInvoices(false); }
  };

  useEffect(() => { loadInvoices(); }, [searchInvoice]);

  const addProduct = (product) => {
    setShowPicker(false);
    const exists = form.items.find(i => i.productId === product.id);
    if (exists) {
      setForm(f => ({ ...f, items: f.items.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i) }));
    } else {
      setForm(f => ({
        ...f, items: [...f.items, {
          productId: product.id, productName: product.name, productCode: product.code,
          image: product.images?.[0] || null, unitPrice: parseFloat(product.unitPrice),
          gstPercentage: parseFloat(product.gstPercentage), quantity: 1
        }]
      }));
    }
  };

  const removeItem = (idx) => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  const updateQty = (idx, qty) => {
    if (qty < 1) return;
    setForm(f => ({ ...f, items: f.items.map((item, i) => i === idx ? { ...item, quantity: parseInt(qty) } : item) }));
  };

  const calcTotals = useCallback(() => {
    let subtotal = 0, gstTotal = 0;
    form.items.forEach(item => {
      const base = item.unitPrice * item.quantity;
      const gst = (base * item.gstPercentage) / 100;
      subtotal += base;
      gstTotal += gst;
    });
    const discount = parseFloat(form.discount || 0);
    const grandTotal = subtotal + gstTotal - discount;
    return { subtotal, gstTotal, discount, grandTotal };
  }, [form.items, form.discount]);

  const totals = calcTotals();
  const fmt = v => `₹${parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleCustomerSelect = (e) => {
    const c = customers.find(c => String(c.id) === e.target.value);
    if (c) setForm(f => ({ ...f, customerId: c.id, customerName: c.name, customerMobile: c.mobile }));
    else setForm(f => ({ ...f, customerId: '', customerName: '', customerMobile: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.items.length === 0) { toast.error('Add at least one product'); return; }
    setSending(true);
    try {
      const payload = {
        customerId: form.customerId || null,
        customerName: form.customerName,
        customerMobile: form.customerMobile,
        supplierName: form.supplierName || null,
        supplierMobile: form.supplierMobile || null,
        supplierAddress: form.supplierAddress || null,
        supplierGstNumber: form.supplierGstNumber || null,
        supplierBalance: parseFloat(form.supplierBalance || 0),
        date: form.date,
        items: form.items,
        discount: parseFloat(form.discount || 0),
        sendWhatsApp: form.sendWhatsApp,
      };
      const res = await api.post('/invoices', payload);
      toast.success(`Invoice ${res.data.invoiceNumber} created!`);
      setForm({
        customerId: '',
        customerName: '',
        customerMobile: '',
        supplierName: '',
        supplierMobile: '',
        supplierAddress: '',
        supplierGstNumber: '',
        supplierBalance: '0',
        date: new Date().toISOString().split('T')[0],
        items: [],
        discount: '0',
        sendWhatsApp: false
      });
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invoice');
    } finally {
      setSending(false);
    }
  };

  const downloadPdf = async (invoice) => {
    try {
      const res = await api.get(`/invoices/${invoice.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url; a.download = `Invoice-${invoice.invoiceNumber}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
    } catch { toast.error('PDF generation failed'); }
  };

  const shareWhatsApp = (invoice) => {
    const msg = encodeURIComponent(
      `Dear ${invoice.customerName},\n\nThank you for purchasing from Shunmuga Sand Pottery.\n\nInvoice Number: ${invoice.invoiceNumber}\nDate: ${invoice.date}\nTotal Amount: ₹${parseFloat(invoice.grandTotal).toFixed(2)}\n\nThank you for your business!`
    );
    window.open(`https://wa.me/${invoice.customerMobile.replace(/[^0-9]/g, '')}?text=${msg}`, '_blank');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('billing')}</div>
          <div className="page-subtitle">Create and manage invoices</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 24, alignItems: 'start' }}>
        {/* Create Invoice Form */}
        <div>
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>New Invoice</h3>
            <form onSubmit={handleSubmit}>
              {/* Customer */}
              <div className="grid grid-2">
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Select Customer (Optional)</label>
                  <select className="form-control" value={form.customerId} onChange={handleCustomerSelect}>
                    <option value="">Walk-in Customer</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} - {c.mobile}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input className="form-control" value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} required placeholder="Name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile *</label>
                  <input className="form-control" value={form.customerMobile} onChange={e => setForm(f => ({ ...f, customerMobile: e.target.value }))} required placeholder="+91 XXXXX" />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Supplier Name</label>
                  <input className="form-control" value={form.supplierName} onChange={e => setForm(f => ({ ...f, supplierName: e.target.value }))} placeholder="Supplier or vendor name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier Mobile</label>
                  <input className="form-control" value={form.supplierMobile} onChange={e => setForm(f => ({ ...f, supplierMobile: e.target.value }))} placeholder="Supplier mobile" />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier GST Number</label>
                  <input className="form-control" value={form.supplierGstNumber} onChange={e => setForm(f => ({ ...f, supplierGstNumber: e.target.value }))} placeholder="GSTIN" />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Supplier Address</label>
                  <input className="form-control" value={form.supplierAddress} onChange={e => setForm(f => ({ ...f, supplierAddress: e.target.value }))} placeholder="Supplier address" />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier Balance</label>
                  <input className="form-control" type="number" min="0" step="0.01" value={form.supplierBalance} onChange={e => setForm(f => ({ ...f, supplierBalance: e.target.value }))} placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Invoice Date</label>
                  <input className="form-control" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                </div>
              </div>

              {/* Products */}
              <div style={{ marginBottom: 16 }}>
                <div className="flex gap-3" style={{ alignItems: 'center', marginBottom: 12 }}>
                  <label className="form-label" style={{ margin: 0 }}>Products</label>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPicker(true)}>
                    <Plus size={14} /> Add Product
                  </button>
                </div>

                {form.items.length === 0 ? (
                  <div style={{ border: '2px dashed var(--bg-border)', borderRadius: 12, padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                    Click "Add Product" to select items
                  </div>
                ) : (
                  <div>
                    {/* Header */}
                    <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 80px 90px 50px 90px 30px', gap: 6, padding: '0 4px', marginBottom: 6 }}>
                      {['', 'Product', 'Qty', 'Price', 'GST', 'Amount', ''].map((h, i) => (
                        <div key={i} style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h}</div>
                      ))}
                    </div>
                    {form.items.map((item, idx) => {
                      const base = item.unitPrice * item.quantity;
                      const amount = base + (base * item.gstPercentage / 100);
                      return (
                        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '40px 1fr 80px 90px 50px 90px 30px', gap: 6, alignItems: 'center', padding: '8px 4px', background: idx % 2 === 0 ? 'var(--bg-card-2)' : 'transparent', borderRadius: 8, marginBottom: 4 }}>
                          {item.image ? <img src={item.image} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} /> : <div style={{ width: 36, height: 36, background: 'var(--bg-card)', borderRadius: 6 }} />}
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{item.productName}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.productCode}</div>
                          </div>
                          <input type="number" min="1" value={item.quantity} onChange={e => updateQty(idx, e.target.value)}
                            style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border)', borderRadius: 6, padding: '4px 8px', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>₹{item.unitPrice.toFixed(2)}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.gstPercentage}%</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary-400)' }}>₹{amount.toFixed(2)}</div>
                          <button type="button" onClick={() => removeItem(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', padding: 4 }}>
                            <X size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Totals */}
              {form.items.length > 0 && (
                <div style={{ background: 'var(--bg-card-2)', borderRadius: 12, padding: '16px 20px', marginBottom: 16 }}>
                  <div className="flex" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="text-muted">Subtotal</span>
                    <span style={{ fontWeight: 600 }}>{fmt(totals.subtotal)}</span>
                  </div>
                  <div className="flex" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="text-muted">GST Total</span>
                    <span style={{ fontWeight: 600 }}>{fmt(totals.gstTotal)}</span>
                  </div>
                  <div className="flex gap-3" style={{ justifyContent: 'space-between', marginBottom: 12, alignItems: 'center' }}>
                    <span className="text-muted">Discount (₹)</span>
                    <input type="number" min="0" step="0.01" value={form.discount}
                      onChange={e => setForm(f => ({ ...f, discount: e.target.value }))}
                      style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border)', borderRadius: 6, padding: '4px 10px', color: 'var(--text-primary)', fontSize: 13, width: 120, textAlign: 'right' }} />
                  </div>
                  <hr className="divider" style={{ margin: '12px 0' }} />
                  <div className="flex" style={{ justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>Grand Total</span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--primary-400)' }}>{fmt(totals.grandTotal)}</span>
                  </div>
                </div>
              )}

              {/* WhatsApp option */}
              <label className="flex gap-2 cursor-pointer" style={{ alignItems: 'center', marginBottom: 20, padding: '12px 16px', background: 'rgba(37,211,102,0.05)', border: '1px solid rgba(37,211,102,0.2)', borderRadius: 10 }}>
                <input type="checkbox" checked={form.sendWhatsApp} onChange={e => setForm(f => ({ ...f, sendWhatsApp: e.target.checked }))} />
                <MessageCircle size={16} color="#25D366" />
                <span style={{ fontSize: 14, fontWeight: 500 }}>Send Invoice via WhatsApp</span>
              </label>

              <button type="submit" className="btn btn-primary w-full btn-lg" disabled={sending || form.items.length === 0} id="create-invoice-btn">
                {sending ? 'Creating Invoice...' : '✓ Create Invoice'}
              </button>
            </form>
          </div>
        </div>

        {/* Invoice List */}
        <div>
          <div className="card">
            <div className="flex gap-3" style={{ alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Invoices</h3>
            </div>
            <div className="search-bar" style={{ marginBottom: 16 }}>
              <Search className="search-icon" />
              <input placeholder="Search invoices..." value={searchInvoice} onChange={e => setSearchInvoice(e.target.value)} style={{ width: '100%' }} />
            </div>
            <div style={{ maxHeight: 600, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {loadingInvoices ? [...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 84, borderRadius: 12 }} />) :
                invoices.length === 0 ? <div className="text-center text-muted" style={{ padding: 32 }}>No invoices yet</div> :
                invoices.map(inv => (
                  <div key={inv.id} style={{ padding: '14px 16px', background: 'var(--bg-card-2)', borderRadius: 12, border: '1px solid var(--bg-border)' }}>
                    <div className="flex gap-3" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>
                          <span className="badge badge-primary" style={{ marginRight: 8 }}>{inv.invoiceNumber}</span>
                          {inv.customerName}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                          {inv.date} • {inv.items?.length || 0} items
                        </div>
                        {(inv.supplierName || inv.supplierMobile || inv.supplierAddress || inv.supplierGstNumber || inv.supplierBalance) && (
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.5 }}>
                            {inv.supplierName && <><strong>Supplier:</strong> {inv.supplierName}</>}
                            {inv.supplierMobile && <> • {inv.supplierMobile}</>}
                            {inv.supplierGstNumber && <> • {inv.supplierGstNumber}</>}
                            {inv.supplierAddress && <><br />{inv.supplierAddress}</>}
                            {(inv.supplierBalance !== undefined && inv.supplierBalance !== null) && (
                              <div style={{ marginTop: 4, fontWeight: 600 }}>Balance: ₹{parseFloat(inv.supplierBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                            )}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary-400)', fontSize: 15 }}>
                          ₹{parseFloat(inv.grandTotal).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </div>
                        <div className="flex gap-2" style={{ marginTop: 6 }}>
                          <button className="btn btn-sm btn-secondary" onClick={() => downloadPdf(inv)} title="Download PDF">
                            <FileDown size={13} />
                          </button>
                          <button className="btn btn-sm btn-secondary" onClick={() => shareWhatsApp(inv)} title="Share WhatsApp" style={{ color: '#25D366' }}>
                            <MessageCircle size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {showPicker && <ProductPicker onSelect={addProduct} onClose={() => setShowPicker(false)} />}
    </div>
  );
}
