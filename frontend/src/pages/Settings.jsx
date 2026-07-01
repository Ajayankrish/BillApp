import { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import { Save, Upload } from 'lucide-react';

export default function Settings() {
  const { t } = useLang();
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState({
    store_name: 'Shunmuga Sand Pottery', store_address: '', store_mobile: '',
    store_gst: '', invoice_prefix: 'SSP', currency: 'INR', low_stock_threshold: '10',
  });
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const fileRef = useRef();

  useEffect(() => {
    api.get('/settings').then(r => {
      setSettings(prev => ({ ...prev, ...r.data }));
      if (r.data.store_logo) setLogoUrl(r.data.store_logo);
    }).catch(() => toast.error('Failed to load settings'));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.put('/settings', settings);
      toast.success('Settings saved!');
    } catch (err) { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await api.post('/settings/logo', fd);
      setLogoUrl(res.data.url);
      toast.success('Logo uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setLogoUploading(false); }
  };

  const set = (key) => (e) => setSettings(prev => ({ ...prev, [key]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('settings')}</div>
          <div className="page-subtitle">Configure your store preferences</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 24, alignItems: 'start' }}>
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>Store Information</h3>
            <form onSubmit={handleSave}>
              {/* Logo Upload */}
              <div className="form-group">
                <label className="form-label">Store Logo</label>
                <div className="flex gap-3" style={{ alignItems: 'center' }}>
                  <div style={{ width: 72, height: 72, borderRadius: 12, background: 'var(--bg-card-2)', border: '2px solid var(--bg-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {logoUrl ? <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 28 }}>🏺</span>}
                  </div>
                  <div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={logoUploading}>
                      <Upload size={13} /> {logoUploading ? 'Uploading...' : 'Upload Logo'}
                    </button>
                    <div className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>JPG, PNG, WEBP up to 2MB</div>
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleLogoUpload} />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('storeName')}</label>
                <input className="form-control" value={settings.store_name} onChange={set('store_name')} />
              </div>
              <div className="form-group">
                <label className="form-label">{t('storeAddress')}</label>
                <textarea className="form-control" rows={3} value={settings.store_address} onChange={set('store_address')} placeholder="Full store address" />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">{t('storeMobile')}</label>
                  <input className="form-control" value={settings.store_mobile} onChange={set('store_mobile')} placeholder="+91 XXXXX XXXXX" />
                </div>
                <div className="form-group">
                  <label className="form-label">GST Number</label>
                  <input className="form-control" value={settings.store_gst} onChange={set('store_gst')} placeholder="GST registration no." />
                </div>
              </div>

              <hr className="divider" />
              <h4 style={{ fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)' }}>Invoice Settings</h4>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">{t('invoicePrefix')}</label>
                  <input className="form-control" value={settings.invoice_prefix} onChange={set('invoice_prefix')} placeholder="SSP" maxLength={10} />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('currency')}</label>
                  <select className="form-control" value={settings.currency} onChange={set('currency')}>
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Low Stock Alert Threshold</label>
                  <input className="form-control" type="number" min="1" value={settings.low_stock_threshold} onChange={set('low_stock_threshold')} />
                </div>
              </div>

              {isAdmin && (
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Preview */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>Invoice Header Preview</h3>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, color: '#222' }}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              {logoUrl && <img src={logoUrl} alt="" style={{ width: 64, height: 64, objectFit: 'contain', marginBottom: 8 }} />}
              <div style={{ fontSize: 22, fontWeight: 800, color: '#C0392B', fontFamily: 'Georgia, serif' }}>
                {settings.store_name}
              </div>
              <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>{settings.store_address}</div>
              <div style={{ fontSize: 12, color: '#666' }}>
                {settings.store_mobile && `📞 ${settings.store_mobile}`}
                {settings.store_gst && ` | GST: ${settings.store_gst}`}
              </div>
            </div>
            <div style={{ borderTop: '2px solid #C0392B', paddingTop: 12, fontSize: 12, color: '#444' }}>
              <div><strong>Invoice No:</strong> {settings.invoice_prefix}/26-06/00001</div>
              <div><strong>Date:</strong> {new Date().toLocaleDateString('en-IN')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
