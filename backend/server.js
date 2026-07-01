require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { DataTypes } = require('sequelize');
const sequelize = require('./config/db');
const { User, Setting } = require('./models');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static file serving for uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/settings', require('./routes/settings'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', time: new Date().toISOString() });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') {
    return res.status(400).json({ message: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

// Seed default data
const seedDefaults = async () => {
  // Create admin user
  const existingAdmin = await User.findOne({ where: { username: 'admin' } });
  if (!existingAdmin) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('admin123', salt);
    await User.create({
      username: 'admin',
      password: hash,
      name: 'Administrator',
      role: 'admin',
      status: 'active',
    });
    console.log('✅ Default admin user created (admin / admin123)');
  }

  // Seed default settings
  const defaults = {
    store_name: 'Shunmuga Sand Pottery',
    store_address: 'Tamil Nadu, India',
    store_mobile: '+91 9999999999',
    store_gst: '33AAAAA0000A1Z5',
    invoice_prefix: 'SSP',
    currency: 'INR',
    low_stock_threshold: '10',
    language: 'en',
  };
  for (const [key, value] of Object.entries(defaults)) {
    const existing = await Setting.findByPk(key);
    if (!existing) {
      await Setting.create({ key, value });
    }
  }
  console.log('✅ Default settings seeded');
};

// Drop any partial backup tables left over from a failed alter sync
const cleanupBackupTables = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const tables = await queryInterface.showAllTables();
  const backupTables = tables.filter(table => String(table).endsWith('_backup'));
  for (const table of backupTables) {
    console.log(`🧹 Dropping stale backup table: ${table}`);
    await queryInterface.dropTable(table);
  }
};

const ensureInvoiceSchema = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const tableName = 'Invoices';
  try {
    const columns = await queryInterface.describeTable(tableName);
    if (!columns.invoiceType) {
      console.log('🧱 Adding missing column: invoiceType');
      await queryInterface.addColumn(tableName, 'invoiceType', {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'sale',
      });
    }
    if (!columns.supplierPaid) {
      console.log('🧱 Adding missing column: supplierPaid');
      await queryInterface.addColumn(tableName, 'supplierPaid', {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.00,
      });
    }
  } catch (err) {
    console.warn('⚠️ Could not describe invoice schema for migration changes:', err.message);
  }
};

// Init DB and start server
sequelize.authenticate()
  .then(async () => {
    console.log(`✅ Database connected (${process.env.DB_DIALECT || 'sqlite'})`);
    await cleanupBackupTables();
    await ensureInvoiceSchema();

    if (process.env.DB_DIALECT === 'sqlite' || !process.env.DB_DIALECT) {
      console.log('⚙️ Running SQLite sync without alter to avoid foreign-key backup issues');
      await sequelize.sync();
    } else {
      return sequelize.sync({ alter: true });
    }
  })
  .then(async () => {
    console.log('✅ Database synchronized');
    await seedDefaults();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;
