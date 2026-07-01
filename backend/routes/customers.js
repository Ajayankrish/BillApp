const express = require('express');
const router = express.Router();
const { Customer, Invoice, InvoiceItem } = require('../models');
const { authenticateToken } = require('../middleware/auth');
const { Op } = require('sequelize');

// GET / - List customers with search
router.get('/', authenticateToken, async (req, res) => {
  const { search } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { mobile: { [Op.like]: `%${search}%` } },
      { gstNumber: { [Op.like]: `%${search}%` } }
    ];
  }

  try {
    const customers = await Customer.findAll({
      where,
      order: [['name', 'ASC']]
    });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving customers', error: error.message });
  }
});

// GET /:id - Single customer detail
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving customer', error: error.message });
  }
});

// GET /:id/history - Get customer purchase history (Invoices)
router.get('/:id/history', authenticateToken, async (req, res) => {
  try {
    const invoices = await Invoice.findAll({
      where: { customerId: req.params.id },
      include: [{ model: InvoiceItem, as: 'items' }],
      order: [['date', 'DESC'], ['createdAt', 'DESC']]
    });
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving customer history', error: error.message });
  }
});

// POST / - Create Customer
router.post('/', authenticateToken, async (req, res) => {
  const { name, mobile, address, gstNumber, notes } = req.body;

  try {
    if (!name || !mobile) {
      return res.status(400).json({ message: 'Customer name and mobile number are required' });
    }

    const customer = await Customer.create({
      name,
      mobile,
      address,
      gstNumber,
      notes
    });

    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Error creating customer', error: error.message });
  }
});

// PUT /:id - Update Customer
router.put('/:id', authenticateToken, async (req, res) => {
  const { name, mobile, address, gstNumber, notes } = req.body;

  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    if (name !== undefined) customer.name = name;
    if (mobile !== undefined) customer.mobile = mobile;
    if (address !== undefined) customer.address = address;
    if (gstNumber !== undefined) customer.gstNumber = gstNumber;
    if (notes !== undefined) customer.notes = notes;

    await customer.save();
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Error updating customer', error: error.message });
  }
});

module.exports = router;
