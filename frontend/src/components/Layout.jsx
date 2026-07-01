import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useLang } from '../context/LangContext';

const pageTitles = {
  '/': 'Dashboard', '/products': 'Products', '/customers': 'Customers',
  '/billing': 'Billing', '/supplier-billing': 'Supplier Billing', '/inventory': 'Inventory', '/reports': 'Reports',
  '/settings': 'Settings', '/users': 'User Management',
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { t } = useLang();

  const titleKey = Object.keys(pageTitles).find(k =>
    location.pathname === k || location.pathname.startsWith(k + '/')
  ) || '/';

  return (
    <div className="app-layout">
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      <div className="main-content">
        <Topbar onMenuClick={() => setSidebarOpen(o => !o)} title={pageTitles[titleKey]} />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
