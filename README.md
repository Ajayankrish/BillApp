# 🏺 Shunmuga Sand Pottery — Billing & Inventory Management System

A complete, professional **wholesale billing and inventory management application** built for Shunmuga Sand Pottery.

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- npm v9+

### 1. Install All Dependencies
```bash
npm install            # root (concurrently)
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure Environment
Edit `backend/.env` to match your setup:
```env
PORT=5000
DB_DIALECT=sqlite        # or 'mysql'
DB_STORAGE=./database.sqlite
JWT_SECRET=your_secret_here
```

For MySQL, change to:
```env
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_password
DB_NAME=shunmuga_pottery
```

### 3. Run Development Servers
```bash
npm run dev
```
This starts both the backend (port 5000) and frontend (port 3000).

**Default Login:**
- Username: `admin`
- Password: `admin123`

---

## 📁 Project Structure
```
BillApp/
├── backend/
│   ├── config/db.js          # Sequelize config (SQLite/MySQL)
│   ├── middleware/auth.js    # JWT auth + role checks
│   ├── models/               # Sequelize models
│   │   ├── User.js, Product.js, Customer.js
│   │   ├── Invoice.js, InvoiceItem.js
│   │   ├── InventoryTransaction.js, Setting.js
│   │   └── index.js          # Associations
│   ├── routes/               # Express API routes
│   │   ├── auth.js, products.js, customers.js
│   │   ├── invoices.js, inventory.js
│   │   ├── reports.js, settings.js
│   ├── uploads/              # Uploaded product/logo images
│   ├── server.js             # Entry point + DB sync + seed
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── api/client.js     # Axios instance with auth interceptors
│   │   ├── context/
│   │   │   ├── AuthContext.jsx   # JWT session management
│   │   │   └── LangContext.jsx   # English / Tamil translations
│   │   ├── components/
│   │   │   ├── Layout.jsx, Sidebar.jsx, Topbar.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx, Dashboard.jsx, Products.jsx
│   │   │   ├── Customers.jsx, Billing.jsx, Inventory.jsx
│   │   │   ├── Reports.jsx, Settings.jsx, Users.jsx
│   │   ├── App.jsx           # Routes + providers
│   │   ├── main.jsx
│   │   └── index.css         # Complete design system (terracotta theme)
│   └── vite.config.js
└── package.json              # Root scripts (concurrently)
```

---

## 🔌 REST API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login and receive JWT token |
| GET  | /api/auth/me    | Get current user profile |
| POST | /api/auth/register | Create new user (Admin only) |
| GET  | /api/auth/users | List all users (Admin only) |
| PUT  | /api/auth/users/:id | Update user (Admin only) |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/products | List all products (search, category, status filters) |
| GET | /api/products/:id | Get single product |
| POST | /api/products | Create product |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product (Admin only) |
| POST | /api/products/upload | Upload product images |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/customers | List customers (search filter) |
| GET | /api/customers/:id | Get customer |
| GET | /api/customers/:id/history | Purchase history |
| POST | /api/customers | Create customer |
| PUT | /api/customers/:id | Update customer |

### Invoices
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/invoices | List invoices (date/search filters) |
| GET | /api/invoices/:id | Get invoice with items |
| POST | /api/invoices | Create invoice (auto stock deduction) |
| GET | /api/invoices/:id/pdf | Stream PDF invoice |

### Inventory
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/inventory | List transactions |
| GET | /api/inventory/low-stock | Products below threshold |
| POST | /api/inventory/stock-in | Add stock |
| POST | /api/inventory/stock-out | Remove stock |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/reports/dashboard | Dashboard summary stats |
| GET | /api/reports/sales | Sales report by period |
| GET | /api/reports/inventory | Inventory report |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/settings | Get all settings |
| PUT | /api/settings | Update settings (Admin only) |
| POST | /api/settings/logo | Upload store logo (Admin only) |

---

## 🗃️ Database Schema

| Table | Key Fields |
|-------|-----------|
| Users | id, username, password, name, role, status |
| Products | id, name, code, category, unitPrice, gstPercentage, currentStock, images, status |
| Customers | id, name, mobile, address, gstNumber, notes |
| Invoices | id, invoiceNumber, date, customerId, customerName, subtotal, gstTotal, discount, grandTotal |
| InvoiceItems | id, invoiceId, productId, quantity, unitPrice, gstPercentage, amount |
| InventoryTransactions | id, productId, type, quantity, notes |
| Settings | key (PK), value |

---

## ✨ Features

- 🏺 **Dashboard** — Sales stats, low-stock alerts, charts, top products, recent invoices
- 📦 **Products** — Card & table views, drag-and-drop image upload, auto product codes, GST management
- 👥 **Customers** — Purchase history, GST tracking, search
- 🧾 **Billing** — Fast product picker with images, auto calculations, PDF download, WhatsApp sharing
- 📊 **Inventory** — Stock-in/out, auto-deduction on sale, transaction history
- 📈 **Reports** — Bar/line charts, period filters, Excel export
- ⚙️ **Settings** — Store info, logo, invoice prefix
- 🔐 **Auth** — JWT login, Admin/Staff roles
- 🌐 **Bilingual** — English & Tamil language support
- 📱 **Responsive** — Mobile, tablet, and desktop layouts
