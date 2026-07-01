const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { Invoice, InvoiceItem, Product, Customer, Setting } = require('../models');
const { authenticateToken } = require('../middleware/auth');
const { Op } = require('sequelize');

// Helper: get setting
const getSetting = async (key, def = '') => {
  const s = await Setting.findByPk(key);
  return s ? s.value : def;
};

// Helper: auto-generate invoice number
const generateInvoiceNumber = async () => {
  const prefix = await getSetting('invoice_prefix', 'SSP');
  const count = await Invoice.count();
  const num = (count + 1).toString().padStart(5, '0');
  const date = new Date();
  const yy = date.getFullYear().toString().slice(2);
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${prefix}/${yy}-${mm}/${num}`;
};

// GET / - List invoices with optional date/search filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { from, to, search, type } = req.query;
    const where = {};

    if (from && to) {
      where.date = { [Op.between]: [from, to] };
    } else if (from) {
      where.date = { [Op.gte]: from };
    } else if (to) {
      where.date = { [Op.lte]: to };
    }

    if (type) {
      where.invoiceType = type;
    }

    if (search) {
      where[Op.or] = [
        { invoiceNumber: { [Op.like]: `%${search}%` } },
        { customerName: { [Op.like]: `%${search}%` } },
        { customerMobile: { [Op.like]: `%${search}%` } },
        { supplierName: { [Op.like]: `%${search}%` } },
        { supplierMobile: { [Op.like]: `%${search}%` } }
      ];
    }

    const invoices = await Invoice.findAll({
      where,
      include: [{ model: InvoiceItem, as: 'items' }],
      order: [['date', 'DESC'], ['createdAt', 'DESC']]
    });
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving invoices', error: error.message });
  }
});

// GET /:id - Single invoice with items
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id, {
      include: [
        { model: InvoiceItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['images'] }] },
        { model: Customer, as: 'customer' }
      ]
    });
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving invoice', error: error.message });
  }
});

// POST / - Create Invoice
router.post('/', authenticateToken, async (req, res) => {
  const {
    invoiceType = 'sale',
    customerId, customerName, customerMobile, date,
    supplierName, supplierMobile, supplierAddress, supplierGstNumber,
    supplierPaid, supplierBalance, items, discount, sendWhatsApp
  } = req.body;
  const isPurchase = invoiceType === 'purchase';
  const t = await require('../config/db').transaction();
  try {
    if (isPurchase) {
      if (!supplierName || !supplierMobile || !items || items.length === 0) {
        await t.rollback();
        return res.status(400).json({ message: 'Supplier info and at least one item are required' });
      }
    } else {
      if (!customerName || !customerMobile || !items || items.length === 0) {
        await t.rollback();
        return res.status(400).json({ message: 'Customer info and at least one item are required' });
      }
    }

    const effectiveCustomerName = customerName || supplierName;
    const effectiveCustomerMobile = customerMobile || supplierMobile;

    // Calculate totals
    let subtotal = 0;
    let gstTotal = 0;

    for (const item of items) {
      const baseAmount = item.unitPrice * item.quantity;
      const gstAmount = (baseAmount * item.gstPercentage) / 100;
      subtotal += baseAmount;
      gstTotal += gstAmount;
    }

    const discountAmount = parseFloat(discount || 0);
    const grandTotal = subtotal + gstTotal - discountAmount;

    const invoiceNumber = await generateInvoiceNumber();

    const invoice = await Invoice.create({
      invoiceType,
      invoiceNumber,
      date: date || new Date().toISOString().split('T')[0],
      customerId: customerId || null,
      customerName: effectiveCustomerName,
      customerMobile: effectiveCustomerMobile,
      supplierName: supplierName || null,
      supplierMobile: supplierMobile || null,
      supplierAddress: supplierAddress || null,
      supplierGstNumber: supplierGstNumber || null,
      supplierPaid: parseFloat(supplierPaid || 0),
      supplierBalance: parseFloat(supplierBalance || 0),
      subtotal,
      gstTotal,
      discount: discountAmount,
      grandTotal,
      createdBy: req.user.id,
      sendWhatsApp: !!sendWhatsApp,
    }, { transaction: t });

    // Create invoice items and auto-deduct stock
    const { InventoryTransaction } = require('../models');
    for (const item of items) {
      const product = await Product.findByPk(item.productId, { transaction: t });
      if (!product) {
        await t.rollback();
        return res.status(400).json({ message: `Product ID ${item.productId} not found` });
      }

      const baseAmount = item.unitPrice * item.quantity;
      const gstAmount = (baseAmount * item.gstPercentage) / 100;

      await InvoiceItem.create({
        invoiceId: invoice.id,
        productId: product.id,
        productName: product.name,
        productCode: product.code,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        gstPercentage: item.gstPercentage,
        amount: baseAmount + gstAmount,
      }, { transaction: t });

      if (isPurchase) {
        product.currentStock += item.quantity;
      } else {
        if (product.currentStock < item.quantity) {
          await t.rollback();
          return res.status(400).json({ message: `Insufficient stock for "${product.name}". Available: ${product.currentStock}` });
        }
        product.currentStock -= item.quantity;
      }

      await product.save({ transaction: t });

      await InventoryTransaction.create({
        productId: product.id,
        type: isPurchase ? 'purchase' : 'sale',
        quantity: item.quantity,
        notes: isPurchase ? `Purchase - Invoice ${invoiceNumber}` : `Sale - Invoice ${invoiceNumber}`,
        createdBy: req.user.id,
      }, { transaction: t });
    }

    await t.commit();

    // Simulate WhatsApp message logging
    if (sendWhatsApp) {
      const whatsappMsg = `Dear ${customerName},\n\nThank you for purchasing from Shunmuga Sand Pottery.\n\nInvoice Number: ${invoiceNumber}\nInvoice Date: ${invoice.date}\nTotal Amount: ₹${grandTotal.toFixed(2)}\n\nPlease find the attached invoice PDF.\n\nThank you for your business.`;
      console.log(`[WhatsApp] To: ${customerMobile}\n${whatsappMsg}`);
    }

    // Return the newly created invoice with items
    const fullInvoice = await Invoice.findByPk(invoice.id, {
      include: [{ model: InvoiceItem, as: 'items' }]
    });
    res.status(201).json(fullInvoice);
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: 'Error creating invoice', error: error.message });
  }
});

// GET /:id/pdf - Generate and stream PDF invoice
router.get('/:id/pdf', authenticateToken, async (req, res) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id, {
      include: [
        { model: InvoiceItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['images'] }] },
        { model: Customer, as: 'customer' }
      ]
    });
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const storeName = await getSetting('store_name', 'Shunmuga Sand Pottery');
    const storeAddress = await getSetting('store_address', '');
    const storeMobile = await getSetting('store_mobile', '');
    const storeGst = await getSetting('store_gst', '');

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice-${invoice.invoiceNumber}.pdf"`);
    doc.pipe(res);

    // Header
    doc.fontSize(22).font('Helvetica-Bold').fillColor('#C0392B').text(storeName, { align: 'center' });
    doc.fontSize(10).font('Helvetica').fillColor('#555').text(storeAddress, { align: 'center' });
    doc.text(`Mobile: ${storeMobile} | GST: ${storeGst}`, { align: 'center' });
    doc.moveDown(0.5);

    // Divider
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#C0392B').lineWidth(2).stroke();
    doc.moveDown(0.5);

    // Invoice Details
    const invoiceTitle = invoice.invoiceType === 'purchase' ? 'PURCHASE BILL' : 'TAX INVOICE';
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#222').text(invoiceTitle, { align: 'center' });
    doc.moveDown(0.5);

    const invoiceTop = doc.y;
    doc.font('Helvetica').fontSize(10).fillColor('#333');
    doc.text(`Invoice No: `, 50, invoiceTop, { continued: true })
      .font('Helvetica-Bold').text(invoice.invoiceNumber);
    doc.font('Helvetica').text(`Date: `, 50, invoiceTop + 18, { continued: true })
      .font('Helvetica-Bold').text(invoice.date);

    doc.font('Helvetica').text(`Customer: `, 310, invoiceTop, { continued: true })
      .font('Helvetica-Bold').text(invoice.customerName);
    doc.font('Helvetica').text(`Mobile: `, 310, invoiceTop + 18, { continued: true })
      .font('Helvetica-Bold').text(invoice.customerMobile);

    if (invoice.customer && invoice.customer.address) {
      doc.font('Helvetica').text(`Address: `, 310, invoiceTop + 36, { continued: true })
        .font('Helvetica-Bold').text(invoice.customer.address, { width: 220 });
    }
    if (invoice.customer && invoice.customer.gstNumber) {
      doc.font('Helvetica').text(`Customer GST: `, 310, invoiceTop + 72, { continued: true })
        .font('Helvetica-Bold').text(invoice.customer.gstNumber);
    }

    if (invoice.supplierName || invoice.supplierMobile || invoice.supplierAddress || invoice.supplierGstNumber || invoice.supplierBalance) {
      const supplierTop = invoice.customer && (invoice.customer.address || invoice.customer.gstNumber) ? invoiceTop + 110 : invoiceTop + 54;
      doc.moveDown(2);
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#222').text('Supplier Details', 50, supplierTop);
      doc.font('Helvetica').fontSize(10).fillColor('#333');
      if (invoice.supplierName) {
        doc.text(`Name: `, 50, supplierTop + 16, { continued: true }).font('Helvetica-Bold').text(invoice.supplierName);
      }
      if (invoice.supplierMobile) {
        doc.font('Helvetica').font('Helvetica').text(`Mobile: `, 50, supplierTop + 34, { continued: true }).font('Helvetica-Bold').text(invoice.supplierMobile);
      }
      if (invoice.supplierAddress) {
        const addressY = invoice.supplierMobile ? supplierTop + 52 : supplierTop + 34;
        doc.font('Helvetica').font('Helvetica').text(`Address: `, 50, addressY, { continued: true }).font('Helvetica-Bold').text(invoice.supplierAddress, { width: 230 });
      }
      if (invoice.supplierGstNumber) {
        const gstY = invoice.supplierAddress ? (invoice.supplierMobile ? supplierTop + 86 : supplierTop + 52) : (invoice.supplierMobile ? supplierTop + 52 : supplierTop + 34);
        doc.font('Helvetica').font('Helvetica').text(`GST Number: `, 50, gstY, { continued: true }).font('Helvetica-Bold').text(invoice.supplierGstNumber);
      }
      const hasSupplierGst = Boolean(invoice.supplierGstNumber);
      const hasSupplierAddress = Boolean(invoice.supplierAddress);
      const hasSupplierMobile = Boolean(invoice.supplierMobile);

      if (invoice.supplierPaid !== null && invoice.supplierPaid !== undefined) {
        let paidY = supplierTop + 34;
        if (hasSupplierMobile) paidY += 18;
        if (hasSupplierAddress) paidY += 18;
        if (hasSupplierGst) paidY += 18;
        doc.font('Helvetica').font('Helvetica').text(`Paid: `, 310, paidY, { continued: true }).font('Helvetica-Bold').text(`₹${parseFloat(invoice.supplierPaid).toFixed(2)}`);
      }
      if (invoice.supplierBalance !== null && invoice.supplierBalance !== undefined) {
        let balanceY = supplierTop + 34;
        if (hasSupplierMobile) balanceY += 18;
        if (hasSupplierAddress) balanceY += 18;
        if (hasSupplierGst) balanceY += 18;
        if (invoice.supplierPaid !== null && invoice.supplierPaid !== undefined) balanceY += 18;
        doc.font('Helvetica').font('Helvetica').text(`Outstanding Balance: `, 310, balanceY, { continued: true }).font('Helvetica-Bold').text(`₹${parseFloat(invoice.supplierBalance).toFixed(2)}`);
      }
    }

    doc.moveDown(3);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#ddd').lineWidth(1).stroke();
    doc.moveDown(0.5);

    // Table headers
    const tableTop = doc.y;
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#C0392B');
    doc.text('#', 50, tableTop);
    doc.text('Product', 70, tableTop);
    doc.text('Qty', 310, tableTop, { width: 50, align: 'right' });
    doc.text('Rate (₹)', 365, tableTop, { width: 70, align: 'right' });
    doc.text('GST%', 435, tableTop, { width: 45, align: 'right' });
    doc.text('Amount (₹)', 480, tableTop, { width: 65, align: 'right' });

    doc.moveTo(50, tableTop + 14).lineTo(545, tableTop + 14).strokeColor('#ddd').lineWidth(0.5).stroke();

    // Table rows
    let y = tableTop + 20;
    invoice.items.forEach((item, i) => {
      doc.font('Helvetica').fontSize(9).fillColor('#333');
      doc.text(String(i + 1), 50, y);
      doc.text(`${item.productName}\n(${item.productCode})`, 70, y, { width: 230 });
      doc.text(String(item.quantity), 310, y, { width: 50, align: 'right' });
      doc.text(`₹${parseFloat(item.unitPrice).toFixed(2)}`, 365, y, { width: 70, align: 'right' });
      doc.text(`${parseFloat(item.gstPercentage).toFixed(0)}%`, 435, y, { width: 45, align: 'right' });
      doc.text(`₹${parseFloat(item.amount).toFixed(2)}`, 480, y, { width: 65, align: 'right' });
      y += 28;
    });

    doc.moveTo(50, y).lineTo(545, y).strokeColor('#ddd').lineWidth(0.5).stroke();
    y += 10;

    // Totals
    doc.font('Helvetica').fontSize(10).fillColor('#333');
    doc.text('Subtotal:', 380, y, { continued: true, width: 100 });
    doc.font('Helvetica-Bold').text(`  ₹${parseFloat(invoice.subtotal).toFixed(2)}`, { align: 'right' });
    y += 18;
    doc.font('Helvetica').text('GST Total:', 380, y, { continued: true, width: 100 });
    doc.font('Helvetica-Bold').text(`  ₹${parseFloat(invoice.gstTotal).toFixed(2)}`, { align: 'right' });
    y += 18;
    if (parseFloat(invoice.discount) > 0) {
      doc.font('Helvetica').text('Discount:', 380, y, { continued: true, width: 100 });
      doc.font('Helvetica-Bold').fillColor('#E74C3C').text(`  -₹${parseFloat(invoice.discount).toFixed(2)}`, { align: 'right' });
      y += 18;
    }
    doc.fillColor('#C0392B').rect(340, y, 205, 25).fill();
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#fff').text('GRAND TOTAL:', 345, y + 6, { continued: true, width: 110 });
    doc.text(`  ₹${parseFloat(invoice.grandTotal).toFixed(2)}`, { align: 'right' });
    y += 40;

    // Footer
    doc.moveTo(50, y + 30).lineTo(545, y + 30).strokeColor('#C0392B').lineWidth(1.5).stroke();
    doc.fontSize(9).font('Helvetica').fillColor('#666').text('Thank you for your business!', 50, y + 40, { align: 'center' });
    doc.text('For Shunmuga Sand Pottery', 420, y + 60);
    doc.text('Authorized Signature', 420, y + 100);
    doc.moveTo(400, y + 98).lineTo(545, y + 98).strokeColor('#333').lineWidth(0.5).stroke();

    doc.end();
  } catch (error) {
    res.status(500).json({ message: 'Error generating PDF', error: error.message });
  }
});

module.exports = router;
