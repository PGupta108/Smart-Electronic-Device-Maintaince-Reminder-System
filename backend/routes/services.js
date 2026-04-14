const express = require('express');
const router = express.Router();
const { Service } = require('../models/ServiceRepair');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const services = await Service.find({ user: req.user._id })
      .populate('device', 'name brand model category')
      .sort({ nextServiceDate: 1 });
    res.json(services);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/upcoming', auth, async (req, res) => {
  try {
    const next30 = new Date();
    next30.setDate(next30.getDate() + 30);
    const services = await Service.find({
      user: req.user._id,
      nextServiceDate: { $lte: next30 },
      status: 'pending'
    }).populate('device', 'name brand model');
    res.json(services);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const service = await Service.create({ ...req.body, user: req.user._id });
    res.status(201).json(service);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const s = await Service.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id }, req.body, { new: true }
    );
    res.json(s);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id/complete', auth, async (req, res) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, user: req.user._id });
    if (!service) return res.status(404).json({ message: 'Not found' });

    service.status = 'completed';
    service.lastServiceDate = new Date();
    if (req.body.cost) service.cost = req.body.cost;

    // Auto-schedule next if recurring
    if (service.frequency !== 'None') {
      const freqMap = { Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Yearly: 12 };
      const months = freqMap[service.frequency];
      if (months) {
        const next = new Date();
        next.setMonth(next.getMonth() + months);
        await Service.create({
          device: service.device,
          user: service.user,
          title: service.title,
          type: service.type,
          frequency: service.frequency,
          lastServiceDate: new Date(),
          nextServiceDate: next,
          serviceCenter: service.serviceCenter,
          status: 'pending'
        });
      }
    }
    await service.save();
    res.json(service);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Service.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;