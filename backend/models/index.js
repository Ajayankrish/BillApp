const User = require('./User');
const Product = require('./Product');
const Customer = require('./Customer');
const Invoice = require('./Invoice');
const InvoiceItem = require('./InvoiceItem');
const InventoryTransaction = require('./InventoryTransaction');
const Setting = require('./Setting');

// Associations
Invoice.hasMany(InvoiceItem, { as: 'items', foreignKey: 'invoiceId', onDelete: 'CASCADE' });
InvoiceItem.belongsTo(Invoice, { foreignKey: 'invoiceId' });

Customer.hasMany(Invoice, { foreignKey: 'customerId' });
Invoice.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

Product.hasMany(InvoiceItem, { foreignKey: 'productId' });
InvoiceItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Product.hasMany(InventoryTransaction, { as: 'transactions', foreignKey: 'productId', onDelete: 'CASCADE' });
InventoryTransaction.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(Invoice, { foreignKey: 'createdBy' });
Invoice.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

User.hasMany(InventoryTransaction, { foreignKey: 'createdBy' });
InventoryTransaction.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

module.exports = {
  User,
  Product,
  Customer,
  Invoice,
  InvoiceItem,
  InventoryTransaction,
  Setting,
};
