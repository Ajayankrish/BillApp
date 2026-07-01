const express = require('express');
const router = express.Router();
const { InventoryTransaction, Product } = require('../models');
const { authenticateToken } = require('../middleware/auth');
const { Op } = require('sequelize');

// GET / - List inventory transactions
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { productId, type, from, to } = req.query;
    const where = {};
    if (productId) where.productId = productId;
    if (type) where.type = type;
    if (from && to) where.createdAt = { [Op.between]: [new Date(from), new Date(to + ' 23:59:59')] };
    else if (from) where.createdAt = { [Op.gte]: new Date(from) };
    else if (to) where.createdAt = { [Op.lte]: new Date(to + ' 23:59:59') };

    const transactions = await InventoryTransaction.findAll({
      where,
      include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'code', 'currentStock'] }],
      order: [['createdAt', 'DESC']],
      limit: 500
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving inventory', error: error.message });
  }
});

// GET /low-stock - Products with low stock (below 10)
router.get('/low-stock', authenticateToken, async (req, res) => {
  try {
    const threshold = parseInt(req.query.threshold) || 10;
    const products = await Product.findAll({
      where: {
        currentStock: { [Op.lt]: threshold },
        status: 'active'
      },
      order: [['currentStock', 'ASC']]
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving low stock', error: error.message });
  }
});

// POST /stock-in - Add stock manually
router.post('/stock-in', authenticateToken, async (req, res) => {
  const { productId, quantity, notes } = req.body;
  try {
    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Valid product ID and quantity required' });
    }
    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    product.currentStock += parseInt(quantity);
    await product.save();

    const txn = await InventoryTransaction.create({
      productId,
      type: 'stock_in',
      quantity: parseInt(quantity),
      notes: notes || 'Manual stock in',
      createdBy: req.user.id,
    });
    res.status(201).json({ transaction: txn, product });
  } catch (error) {
    res.status(500).json({ message: 'Error adding stock', error: error.message });
  }
});

// POST /stock-out - Remove stock manually
router.post('/stock-out', authenticateToken, async (req, res) => {
  const { productId, quantity, notes } = req.body;
  try {
    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Valid product ID and quantity required' });
    }
    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (product.currentStock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    product.currentStock -= parseInt(quantity);
    await product.save();

    const txn = await InventoryTransaction.create({
      productId,
      type: 'stock_out',
      quantity: parseInt(quantity),
      notes: notes || 'Manual stock out',
      createdBy: req.user.id,
    });
    res.status(201).json({ transaction: txn, product });
  } catch (error) {
    res.status(500).json({ message: 'Error removing stock', error: error.message });
  }
});

module.exports = router;
