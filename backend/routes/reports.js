const express = require('express');
const router = express.Router();
const { Invoice, InvoiceItem, Product, Customer } = require('../models');
const { authenticateToken } = require('../middleware/auth');
const sequelize = require('../config/db');
const { Op, fn, col, literal } = require('sequelize');

// GET /dashboard - Summary stats for dashboard
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const LOW_STOCK_THRESHOLD = 10;

    const [
      totalSalesToday,
      totalSalesMonth,
      totalCustomers,
      totalProducts,
      lowStockCount,
      recentInvoices,
    ] = await Promise.all([
      Invoice.sum('grandTotal', { where: { date: today } }),
      Invoice.sum('grandTotal', { where: { date: { [Op.gte]: firstOfMonth } } }),
      Customer.count(),
      Product.count({ where: { status: 'active' } }),
      Product.count({ where: { currentStock: { [Op.lt]: LOW_STOCK_THRESHOLD }, status: 'active' } }),
      Invoice.findAll({
        include: [{ model: InvoiceItem, as: 'items' }],
        order: [['createdAt', 'DESC']],
        limit: 10
      }),
    ]);

    // Top selling products (by total quantity sold)
    const topProducts = await InvoiceItem.findAll({
      attributes: [
        'productId',
        'productName',
        [fn('SUM', col('quantity')), 'totalQty'],
        [fn('SUM', col('amount')), 'totalRevenue'],
      ],
      group: ['productId', 'productName'],
      order: [[literal('totalQty'), 'DESC']],
      limit: 5,
    });

    res.json({
      totalSalesToday: totalSalesToday || 0,
      totalSalesMonth: totalSalesMonth || 0,
      totalCustomers,
      totalProducts,
      lowStockCount,
      recentInvoices,
      topProducts,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard data', error: error.message });
  }
});

// GET /sales - Sales summary by period
router.get('/sales', authenticateToken, async (req, res) => {
  try {
    const { period = 'monthly', year, month } = req.query;
    const currentYear = year || new Date().getFullYear();

    let groupExpr, where = {};

    const dialect = sequelize.getDialect();

    if (period === 'daily') {
      const m = month || (new Date().getMonth() + 1);
      const startDate = `${currentYear}-${String(m).padStart(2, '0')}-01`;
      const endDate = new Date(currentYear, m, 0).toISOString().split('T')[0];
      where.date = { [Op.between]: [startDate, endDate] };
      groupExpr = dialect === 'sqlite' ? "strftime('%d', date)" : "DAY(date)";
    } else if (period === 'weekly') {
      where.date = { [Op.gte]: `${currentYear}-01-01` };
      groupExpr = dialect === 'sqlite' ? "strftime('%W', date)" : "WEEK(date)";
    } else if (period === 'monthly') {
      where.date = { [Op.between]: [`${currentYear}-01-01`, `${currentYear}-12-31`] };
      groupExpr = dialect === 'sqlite' ? "strftime('%m', date)" : "MONTH(date)";
    } else if (period === 'yearly') {
      groupExpr = dialect === 'sqlite' ? "strftime('%Y', date)" : "YEAR(date)";
    }

    const results = await Invoice.findAll({
      attributes: [
        [literal(groupExpr), 'period'],
        [fn('COUNT', col('id')), 'invoiceCount'],
        [fn('SUM', col('grandTotal')), 'totalSales'],
        [fn('SUM', col('gstTotal')), 'gstCollected'],
      ],
      where,
      group: [literal(groupExpr)],
      order: [[literal('period'), 'ASC']],
      raw: true,
    });

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Error generating sales report', error: error.message });
  }
});

// GET /inventory - Inventory report
router.get('/inventory', authenticateToken, async (req, res) => {
  try {
    const products = await Product.findAll({
      attributes: ['id', 'name', 'code', 'category', 'currentStock', 'unitPrice', 'status'],
      order: [['currentStock', 'ASC']]
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error generating inventory report', error: error.message });
  }
});

module.exports = router;
