import { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  en: {
    dashboard: 'Dashboard', products: 'Products', customers: 'Customers',
    billing: 'Billing', inventory: 'Inventory', reports: 'Reports',
    settings: 'Settings', users: 'User Management',
    totalSalesToday: 'Sales Today', totalSalesMonth: 'Sales This Month',
    totalCustomers: 'Total Customers', totalProducts: 'Total Products',
    lowStock: 'Low Stock Alerts', recentInvoices: 'Recent Invoices',
    topProducts: 'Top Selling Products',
    addProduct: 'Add Product', editProduct: 'Edit Product', deleteProduct: 'Delete Product',
    productName: 'Product Name', productCode: 'Product Code', category: 'Category',
    description: 'Description', unitPrice: 'Unit Price', gstPercentage: 'GST %',
    currentStock: 'Current Stock', status: 'Status', active: 'Active', inactive: 'Inactive',
    addCustomer: 'Add Customer', editCustomer: 'Edit Customer',
    customerName: 'Customer Name', mobile: 'Mobile Number', address: 'Address',
    gstNumber: 'GST Number', notes: 'Notes',
    createInvoice: 'Create Invoice', invoiceNumber: 'Invoice No.', invoiceDate: 'Date',
    subtotal: 'Subtotal', gstTotal: 'GST Total', discount: 'Discount', grandTotal: 'Grand Total',
    downloadPdf: 'Download PDF', sendWhatsApp: 'Send via WhatsApp',
    supplierBilling: 'Supplier Billing',
    stockIn: 'Stock In', stockOut: 'Stock Out', quantity: 'Quantity',
    save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', search: 'Search',
    loading: 'Loading...', noData: 'No data found',
    login: 'Login', username: 'Username', password: 'Password', logout: 'Logout',
    storeName: 'Store Name', storeAddress: 'Store Address', storeMobile: 'Store Mobile',
    invoicePrefix: 'Invoice Prefix', currency: 'Currency',
  },
  ta: {
    dashboard: 'டாஷ்போர்டு', products: 'பொருட்கள்', customers: 'வாடிக்கையாளர்கள்',
    billing: 'பில்லிங்', inventory: 'சரக்கு', reports: 'அறிக்கைகள்',
    settings: 'அமைப்புகள்', users: 'பயனர் நிர்வாகம்',
    totalSalesToday: 'இன்றைய விற்பனை', totalSalesMonth: 'மாத விற்பனை',
    totalCustomers: 'மொத்த வாடிக்கையாளர்கள்', totalProducts: 'மொத்த பொருட்கள்',
    lowStock: 'குறைந்த சரக்கு எச்சரிக்கை', recentInvoices: 'சமீபத்திய விலைப்பட்டியல்கள்',
    topProducts: 'சிறந்த விற்பனையாளர்கள்',
    addProduct: 'பொருள் சேர்', editProduct: 'பொருள் திருத்து', deleteProduct: 'பொருள் நீக்கு',
    productName: 'பொருளின் பெயர்', productCode: 'பொருள் குறியீடு', category: 'வகை',
    description: 'விவரம்', unitPrice: 'ஒரு யூனிட் விலை', gstPercentage: 'ஜிஎஸ்டி %',
    currentStock: 'தற்போதைய சரக்கு', status: 'நிலை', active: 'செயலில்', inactive: 'செயலற்ற',
    addCustomer: 'வாடிக்கையாளரை சேர்', editCustomer: 'வாடிக்கையாளரை திருத்து',
    customerName: 'வாடிக்கையாளர் பெயர்', mobile: 'கைபேசி எண்', address: 'முகவரி',
    gstNumber: 'ஜிஎஸ்டி எண்', notes: 'குறிப்புகள்',
    createInvoice: 'விலைப்பட்டியல் உருவாக்கு', invoiceNumber: 'விலைப்பட்டியல் எண்', invoiceDate: 'தேதி',
    subtotal: 'உப மொத்தம்', gstTotal: 'ஜிஎஸ்டி மொத்தம்', discount: 'தள்ளுபடி', grandTotal: 'மொத்த தொகை',
    downloadPdf: 'PDF பதிவிறக்கு', sendWhatsApp: 'WhatsApp-ல் அனுப்பு',
    supplierBilling: 'சப்ளையர் பில்லிங்',
    stockIn: 'சரக்கு நிரப்பு', stockOut: 'சரக்கு வெளியே', quantity: 'அளவு',
    save: 'சேமி', cancel: 'ரத்து', delete: 'நீக்கு', edit: 'திருத்து', search: 'தேடு',
    loading: 'ஏற்றுகிறது...', noData: 'தரவு எதுவும் இல்லை',
    login: 'உள்நுழைவு', username: 'பயனர்பெயர்', password: 'கடவுச்சொல்', logout: 'வெளியேறு',
    storeName: 'கடை பெயர்', storeAddress: 'கடை முகவரி', storeMobile: 'கடை கைபேசி',
    invoicePrefix: 'விலைப்பட்டியல் முன்னொட்டு', currency: 'நாணயம்',
  }
};

const LangContext = createContext(null);

export const LangProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'en');

  const toggleLang = () => {
    const next = lang === 'en' ? 'ta' : 'en';
    setLang(next);
    localStorage.setItem('lang', next);
  };

  const t = (key) => translations[lang][key] || key;

  return (
    <LangContext.Provider value={{ lang, toggleLang, t }}>
      {children}
    </LangContext.Provider>
  );
};

export const useLang = () => useContext(LangContext);
