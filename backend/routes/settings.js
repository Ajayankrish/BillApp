const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Setting } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, 'logo' + path.extname(file.originalname));
  }
});
const logoUpload = multer({ storage: logoStorage, limits: { fileSize: 2 * 1024 * 1024 } });

// GET / - Get all settings
router.get('/', authenticateToken, async (req, res) => {
  try {
    const settings = await Setting.findAll();
    const obj = {};
    settings.forEach(s => { obj[s.key] = s.value; });
    res.json(obj);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving settings', error: error.message });
  }
});

// PUT / - Update settings (batch upsert)
router.put('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const entries = Object.entries(req.body);
    for (const [key, value] of entries) {
      await Setting.upsert({ key, value: String(value) });
    }
    res.json({ message: 'Settings saved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error saving settings', error: error.message });
  }
});

// POST /logo - Upload store logo
router.post('/logo', authenticateToken, requireAdmin, logoUpload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const logoUrl = `/uploads/${req.file.filename}`;
    await Setting.upsert({ key: 'store_logo', value: logoUrl });
    res.json({ url: logoUrl });
  } catch (error) {
    res.status(500).json({ message: 'Logo upload failed', error: error.message });
  }
});

module.exports = router;
