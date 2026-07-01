import { useEffect, useState } from 'react';
import api from '../api/client';
import { useLang } from '../context/LangContext';
import { TrendingUp, Users, Package, AlertTriangle, FileText, IndianRupee } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <div className="stat-card">
    <div className="stat-icon" style={{ background: bg }}>
      <Icon size={22} color={color} />
    </div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  </div>
);

export default function Dashboard() {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [dash, sales] = await Promise.all([
          api.get('/reports/dashboard'),
          api.get('/reports/sales?period=monthly'),
        ]);
        setData(dash.data);
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const mapped = (sales.data || []).map(r => ({
          name: months[parseInt(r.period) - 1] || r.period,
          sales: parseFloat(r.totalSales || 0),
          invoices: parseInt(r.invoiceCount || 0),
        }));
        setSalesData(mapped);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const fmt = (v) => `₹${parseFloat(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  if (loading) {
    return (
      <div>
        <div className="grid grid-4" style={{ marginBottom: 24 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 96, borderRadius: 16 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Welcome back! Here's your business overview.</div>
        </div>
        <div className="text-muted text-sm">{format(new Date(), 'EEEE, dd MMMM yyyy')}</div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard icon={IndianRupee} label={t('totalSalesToday')} value={fmt(data?.totalSalesToday)}
          color="var(--primary-400)" bg="rgba(211,84,0,0.15)" />
        <StatCard icon={TrendingUp} label={t('totalSalesMonth')} value={fmt(data?.totalSalesMonth)}
          color="var(--success)" bg="rgba(16,185,129,0.15)" />
        <StatCard icon={Users} label={t('totalCustomers')} value={data?.totalCustomers || 0}
          color="var(--info)" bg="rgba(59,130,246,0.15)" />
        <StatCard icon={Package} label={t('totalProducts')} value={data?.totalProducts || 0}
          color="var(--accent-400)" bg="rgba(245,158,11,0.15)" />
      </div>

      {/* Low Stock Alert */}
      {data?.lowStockCount > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 24 }}>
          <AlertTriangle size={18} />
          <span>
            <strong>{data.lowStockCount} products</strong> are running low on stock.{' '}
            <a href="/inventory" style={{ color: 'var(--warning)', textDecoration: 'underline' }}>View Inventory →</a>
          </span>
        </div>
      )}

      <div className="grid grid-2" style={{ gap: 20 }}>
        {/* Sales Chart */}
        <div className="card" style={{ gridColumn: salesData.length > 0 ? 'span 1' : 'span 2' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 20 }}>
            Monthly Sales — {new Date().getFullYear()}
          </h3>
          {salesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary-500)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--primary-500)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `₹${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card-2)', border: '1px solid var(--bg-border)', borderRadius: 10, color: 'var(--text-primary)' }}
                  formatter={v => [`₹${parseFloat(v).toLocaleString('en-IN')}`, 'Sales']}
                />
                <Area type="monotone" dataKey="sales" stroke="var(--primary-500)" strokeWidth={2} fill="url(#salesGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex-center" style={{ height: 220, color: 'var(--text-muted)' }}>
              No sales data yet. Create your first invoice!
            </div>
          )}
        </div>

        {/* Top Products */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 16 }}>
            {t('topProducts')}
          </h3>
          {(data?.topProducts || []).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.topProducts.map((p, i) => (
                <div key={p.productId} className="flex gap-3" style={{ alignItems: 'center' }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                    background: i === 0 ? 'rgba(245,158,11,0.2)' : 'var(--bg-card-2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 700, color: i === 0 ? 'var(--warning)' : 'var(--text-muted)'
                  }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{p.productName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.totalQty} units • {fmt(p.totalRevenue)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-muted text-center" style={{ paddingTop: 40 }}>No data yet</div>
          )}
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="flex gap-3" style={{ alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{t('recentInvoices')}</h3>
          <a href="/billing" style={{ fontSize: 13, color: 'var(--primary-400)', textDecoration: 'none' }}>View All →</a>
        </div>
        {(data?.recentInvoices || []).length > 0 ? (
          <div className="table-container" style={{ border: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Invoice No.</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.recentInvoices.map(inv => (
                  <tr key={inv.id}>
                    <td><span className="badge badge-primary">{inv.invoiceNumber}</span></td>
                    <td>{inv.customerName}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{inv.date}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{inv.items?.length || 0} items</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary-400)' }}>
                      {fmt(inv.grandTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-muted text-center" style={{ padding: 32 }}>No invoices yet</div>
        )}
      </div>
    </div>
  );
}
