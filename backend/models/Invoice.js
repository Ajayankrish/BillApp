const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Invoice = sequelize.define('Invoice', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  invoiceNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  customerName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  customerMobile: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  supplierName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  supplierMobile: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  supplierAddress: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  supplierGstNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  supplierPaid: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  supplierBalance: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  invoiceType: {
    type: DataTypes.ENUM('sale', 'purchase'),
    allowNull: false,
    defaultValue: 'sale',
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  gstTotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  grandTotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  sendWhatsApp: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  timestamps: true,
});

module.exports = Invoice;
