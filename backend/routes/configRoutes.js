const router = require('express').Router();

// Public and intentionally so — this is the number customers are meant to call.
router.get('/', (req, res) => {
  res.json({
    adminCallNumber: process.env.ADMIN_CALL_NUMBER || process.env.ADMIN_PHONE || null,
    whatsappVendorNumber: process.env.WHATSAPP_VENDOR_NUMBER || null,
    // False until Daraja keys are set — the checkout then offers cash on delivery only.
    mpesaEnabled: Boolean(process.env.DARAJA_CONSUMER_KEY && process.env.DARAJA_CONSUMER_SECRET),
  });
});

module.exports = router;