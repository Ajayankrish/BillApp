import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, Users, FileText, Warehouse,
  BarChart3, Settings, LogOut, Menu, X, Globe, ShieldCheck, Truck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, key: 'dashboard' },
  { to: '/products', icon: Package, key: 'products' },
  { to: '/customers', icon: Users, key: 'customers' },
  { to: '/billing', icon: FileText, key: 'billing' },
  { to: '/supplier-billing', icon: Truck, key: 'supplierBilling' },
  { to: '/inventory', icon: Warehouse, key: 'inventory' },
  { to: '/reports', icon: BarChart3, key: 'reports' },
];

const adminItems = [
  { to: '/settings', icon: Settings, key: 'settings' },
  { to: '/users', icon: ShieldCheck, key: 'users' },
];

export default function Sidebar({ open, setOpen }) {
  const { user, logout } = useAuth();
  const { t, lang, toggleLang } = useLang();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Overlay */}
      {open && (
        <div
          className="modal-overlay"
          style={{ zIndex: 99, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="flex gap-3" style={{ alignItems: 'center' }}>
            <div className="brand-logo">🏺</div>
            <div>
              <div className="brand-name">Shunmuga</div>
              <div className="brand-tagline">Sand Pottery</div>
            </div>
            <button
              className="btn btn-icon btn-secondary btn-sm"
              style={{ marginLeft: 'auto', display: 'none' }}
              onClick={() => setOpen(false)}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div className="nav-section-title">Menu</div>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <item.icon className="nav-icon" />
              {t(item.key)}
            </NavLink>
          ))}

          {user?.role === 'admin' && (
            <>
              <div className="nav-section-title" style={{ marginTop: 12 }}>Admin</div>
              {adminItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  <item.icon className="nav-icon" />
                  {t(item.key)}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {/* Footer */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--bg-border)' }}>
          <div className="flex gap-2" style={{ marginBottom: 8 }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 14, color: '#fff', flexShrink: 0
            }}>
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {user?.role}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={toggleLang}>
              <Globe size={14} /> {lang === 'en' ? 'தமிழ்' : 'English'}
            </button>
            <button className="btn btn-danger btn-sm btn-icon" onClick={handleLogout} title="Logout">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
