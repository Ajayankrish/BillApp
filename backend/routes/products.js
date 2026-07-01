const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Product } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { Op } = require('sequelize');

// Set up Multer for product image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mime = allowedTypes.test(file.mimetype);
  if (ext && mime) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, JPEG, PNG, and WEBP image files are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// GET / - List products (with search, category, status filters)
router.get('/', authenticateToken, async (req, res) => {
  const { search, category, status } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { code: { [Op.like]: `%${search}%` } },
      { description: { [Op.like]: `%${search}%` } }
    ];
  }

  if (category) {
    where.category = category;
  }

  if (status) {
    where.status = status;
  }

  try {
    const products = await Product.findAll({
      where,
      order: [['name', 'ASC']]
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving products', error: error.message });
  }
});

// GET /:id - Single product
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving product', error: error.message });
  }
});

// POST /upload - Upload multiple product images
router.post('/upload', authenticateToken, upload.array('images', 5), (req, res) => {
  try {
    const files = req.files || [];
    const urls = files.map(file => `/uploads/${file.filename}`);
    res.json({ urls });
  } catch (error) {
    res.status(400).json({ message: 'Image upload failed', error: error.message });
  }
});

// POST / - Add Product
router.post('/', authenticateToken, async (req, res) => {
  const { name, category, description, unitPrice, gstPercentage, currentStock, images, status } = req.body;

  try {
    if (!name || !category || unitPrice === undefined) {
      return res.status(400).json({ message: 'Product name, category, and unit price are required' });
    }

    // Auto-generate product code if not provided
    let code = req.body.code;
    if (!code) {
      const catCode = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'POT');
      const count = await Product.count();
      code = `SSP-${catCode}-${(count + 1).toString().padStart(4, '0')}`;
    }

    // Check code uniqueness
    const existing = await Product.findOne({ where: { code } });
    if (existing) {
      return res.status(400).json({ message: `Product code ${code} already exists` });
    }

    const product = await Product.create({
      name,
      code,
      category,
      description,
      unitPrice,
      gstPercentage: gstPercentage !== undefined ? gstPercentage : 18.00,
      currentStock: currentStock !== undefined ? currentStock : 0,
      images: images || [],
      status: status || 'active'
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error creating product', error: error.message });
  }
});

// PUT /:id - Edit Product
router.put('/:id', authenticateToken, async (req, res) => {
  const { name, code, category, description, unitPrice, gstPercentage, currentStock, images, status } = req.body;

  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (code && code !== product.code) {
      const existing = await Product.findOne({ where: { code } });
      if (existing) {
        return res.status(400).json({ message: `Product code ${code} already exists` });
      }
      product.code = code;
    }

    if (name !== undefined) product.name = name;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (unitPrice !== undefined) product.unitPrice = unitPrice;
    if (gstPercentage !== undefined) product.gstPercentage = gstPercentage;
    if (currentStock !== undefined) product.currentStock = currentStock;
    if (images !== undefined) product.images = images;
    if (status !== undefined) product.status = status;

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error updating product', error: error.message });
  }
});

// DELETE /:id - Delete Product
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    // Instead of deleting from DB and breaking old invoices, we can set status to inactive,
    // or if the user wants hard deletion we can do that. Let's do a soft deactivate or hard delete if there are no sales.
    // Let's perform a hard delete but wrap in try-catch (foreign keys will fail if used in invoices).
    await product.destroy();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(400).json({ 
      message: 'Cannot delete product because it is linked to existing invoices. We suggest setting it to Inactive instead.', 
      error: error.message 
    });
  }
});

module.exports = router;
