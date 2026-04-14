const express = require('express');
const router = express.Router();
const Warranty = require('../models/Warranty');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const { status } = req.query;
    let warranties = await Warranty.find({ user: req.user._id }).populate('device', 'name brand model category');
    if (status === 'expiring') warranties = warranties.filter(w => w.daysRemaining >= 0 && w.daysRemaining <= 30);
    if (status === 'expired') warranties = warranties.filter(w => w.daysRemaining < 0);
    if (status === 'active') warranties = warranties.filter(w => w.daysRemaining > 30);
    res.json(warranties);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const w = await Warranty.findOne({ _id: req.params.id, user: req.user._id }).populate('device');
    if (!w) return res.status(404).json({ message: 'Not found' });
    res.json(w);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const warranty = await Warranty.create({ ...req.body, user: req.user._id });
    res.status(201).json(warranty);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const w = await Warranty.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id }, req.body, { new: true }
    );
    res.json(w);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Warranty.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;