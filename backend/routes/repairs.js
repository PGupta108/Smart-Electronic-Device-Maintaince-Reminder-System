const express = require('express');
const router = express.Router();
const { Repair } = require('../models/ServiceRepair');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const repairs = await Repair.find({ user: req.user._id })
      .populate('device', 'name brand model category')
      .sort({ repairDate: -1 });
    res.json(repairs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/stats', auth, async (req, res) => {
  try {
    const repairs = await Repair.find({ user: req.user._id });
    const totalCost = repairs.reduce((s, r) => s + r.cost, 0);
    res.json({ totalRepairs: repairs.length, totalCost });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const repair = await Repair.create({ ...req.body, user: req.user._id });
    res.status(201).json(repair);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const r = await Repair.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id }, req.body, { new: true }
    );
    res.json(r);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Repair.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;