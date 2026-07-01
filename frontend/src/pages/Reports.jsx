import { useState, useEffect } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { FileDown } from 'lucide-react';
import { toast } from 'react-hot-toast';
import * as XLSX from 'xlsx';

const COLORS = ['#D35400', '#E67E22', '#F39C12', '#27AE60', '#2980B9', '#8E44AD'];

export default function Reports() {
  const { t } = useLang();
  const [period, setPeriod] = useState('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [salesData, setSalesData] = useState([]);
  const [inventoryData, setInventoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [sales, inv] = await Promise.all([
          api.get(`/reports/sales?period=${period}&year=${year}`),
          api.get('/reports/inventory'),
        ]);

        const mapped = (sales.data || []).map(r => {
          let label = r.period;
          if (period === 'monthly') label = months[parseInt(r.period) - 1] || r.period;
          return {
            period: label,
            sales: parseFloat(r.totalSales || 0),
            invoices: parseInt(r.invoiceCount || 0),
            gst: parseFloat(r.gstCollected || 0),
          };
        });
        setSalesData(mapped);
        setInventoryData(inv.data || []);
      } catch { toast.error('Failed to load reports'); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [period, year]);

  const fmt = v => `₹${parseFloat(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  const totalSales = salesData.reduce((s, r) => s + r.sales, 0);
  const totalInvoices = salesData.reduce((s, r) => s + r.invoices, 0);

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(salesData.map(r => ({
      Period: r.period, 'Total Sales (₹)': r.sales, 'Invoices': r.invoices, 'GST Collected (₹)': r.gst
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sales Report');
    const ws2 = XLSX.utils.json_to_sheet(inventoryData.map(p => ({
      Name: p.name, Code: p.code, Category: p.category, Stock: p.currentStock, 'Unit Price (₹)': p.unitPrice, Status: p.status
    })));
    XLSX.utils.book_append_sheet(wb, ws2, 'Inventory');
    XLSX.writeFile(wb, `Report_${period}_${year}.xlsx`);
    toast.success('Excel report downloaded!');
  };

  const lowStockProducts = inventoryData.filter(p => p.currentStock < 10);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('reports')}</div>
          <div className="page-subtitle">Sales and inventory analytics</div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={exportExcel}><FileDown size={15} /> Export Excel</button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3" style={{ marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="flex gap-1">
          {[['daily','Daily'], ['weekly','Weekly'], ['monthly','Monthly'], ['yearly','Yearly']].map(([k, l]) => (
            <button key={k} className={`btn btn-sm ${period === k ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPeriod(k)}>{l}</button>
          ))}
        </div>
        {period !== 'yearly' && (
          <select className="form-control" style={{ width: 120 }} value={year} onChange={e => setYear(Number(e.target.value))}>
            {[...Array(5)].map((_, i) => {
              const y = new Date().getFullYear() - i;
              return <option key={y} value={y}>{y}</option>;
            })}
          </select>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(211,84,0,0.15)' }}>💰</div>
          <div>
            <div className="stat-value" style={{ fontSize: 20 }}>{fmt(totalSales)}</div>
            <div className="stat-label">Total Sales</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)' }}>🧾</div>
          <div>
            <div className="stat-value" style={{ fontSize: 20 }}>{totalInvoices}</div>
            <div className="stat-label">Total Invoices</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>📦</div>
          <div>
            <div className="stat-value" style={{ fontSize: 20 }}>{inventoryData.length}</div>
            <div className="stat-label">Total Products</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}>⚠️</div>
          <div>
            <div className="stat-value" style={{ fontSize: 20 }}>{lowStockProducts.length}</div>
            <div className="stat-label">Low Stock</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-2" style={{ gap: 20 }}>
          <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
          <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
        </div>
      ) : (
        <>
          <div className="grid grid-2" style={{ gap: 20, marginBottom: 20 }}>
            {/* Bar Chart */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>Sales by Period</h3>
              {salesData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                    <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false}
                      tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-card-2)', border: '1px solid var(--bg-border)', borderRadius: 10, color: 'var(--text-primary)' }}
                      formatter={v => [fmt(v), 'Sales']}
                    />
                    <Bar dataKey="sales" fill="var(--primary-500)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="flex-center" style={{ height: 250, color: 'var(--text-muted)' }}>No data for this period</div>}
            </div>

            {/* Invoice Count Line Chart */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>Invoice Count</h3>
              {salesData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                    <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card-2)', border: '1px solid var(--bg-border)', borderRadius: 10, color: 'var(--text-primary)' }} />
                    <Line type="monotone" dataKey="invoices" stroke="var(--accent-400)" strokeWidth={2.5} dot={{ fill: 'var(--accent-400)', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <div className="flex-center" style={{ height: 250, color: 'var(--text-muted)' }}>No data</div>}
            </div>
          </div>

          {/* Inventory Table */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 16 }}>Inventory Status</h3>
            <div className="table-container" style={{ border: 'none' }}>
              <table>
                <thead>
                  <tr><th>Product</th><th>Code</th><th>Category</th><th>Stock</th><th>Unit Price</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {inventoryData.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td><code style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.code}</code></td>
                      <td>{p.category}</td>
                      <td><span className={`badge ${p.currentStock === 0 ? 'badge-danger' : p.currentStock < 10 ? 'badge-warning' : 'badge-success'}`}>{p.currentStock}</span></td>
                      <td>₹{parseFloat(p.unitPrice).toLocaleString('en-IN')}</td>
                      <td><span className={`badge ${p.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
