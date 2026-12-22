const router = require('express').Router();
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { readTable, getPool } = require('../config/db');

// Public and intentionally so — this is the number customers are meant to call.
router.get('/', (req, res) => {
  res.json({
    adminCallNumber: process.env.ADMIN_CALL_NUMBER || process.env.ADMIN_PHONE || null,
    whatsappVendorNumber: process.env.WHATSAPP_VENDOR_NUMBER || null,
    // False until Daraja keys are set — the checkout then offers cash on delivery only.
    mpesaEnabled: Boolean(process.env.DARAJA_CONSUMER_KEY && process.env.DARAJA_CONSUMER_SECRET),
  });
});

// Admin only: record counts, so the owner can check data without opening Neon.
router.get('/admin/summary', requireAuth, requireAdmin, (req, res, next) => {
  try {
    const tables = ['menu', 'orders', 'users', 'premiumPayments', 'refundRequests'];
    res.json({
      storage: getPool() ? 'database' : 'files',
      tables: tables.map((name) => ({ name, records: readTable(name).length })),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;