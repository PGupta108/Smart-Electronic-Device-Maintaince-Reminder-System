const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { checkAndSendReminders } = require('../controllers/remainderController');

// Manually trigger reminders (for testing)
router.post('/send-test', auth, async (req, res) => {
  try {
    await checkAndSendReminders();
    res.json({ message: 'Reminders sent successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;