const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Device = require('../models/Device');
const { auth } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/documents');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

router.get('/', auth, async (req, res) => {
  try {
    const { category, search } = req.query;
    let q = { user: req.user._id, isActive: true };
    if (category) q.category = category;
    if (search) q.$or = [{ name: new RegExp(search,'i') }, { brand: new RegExp(search,'i') }];
    res.json(await Device.find(q).sort({ createdAt: -1 }));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const device = await Device.findOne({ _id: req.params.id, user: req.user._id });
    if (!device) return res.status(404).json({ message: 'Not found' });
    res.json(device);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const device = await Device.create({ ...req.body, user: req.user._id });
    const qrDir = path.join(__dirname, '../uploads/qrcodes');
    if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });
    await QRCode.toFile(path.join(qrDir, `${device._id}.png`), JSON.stringify({ id: device._id, name: device.name }), { width: 300 });
    device.qrCode = `/uploads/qrcodes/${device._id}.png`;
    await device.save();
    res.status(201).json(device);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const d = await Device.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, { new: true });
    res.json(d);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Device.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isActive: false });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/documents', auth, upload.single('document'), async (req, res) => {
  try {
    const device = await Device.findOne({ _id: req.params.id, user: req.user._id });
    device.documents.push({ name: req.file.originalname, url: `/uploads/documents/${req.file.filename}` });
    await device.save();
    res.json(device);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id/health-score', auth, async (req, res) => {
  try {
    const device = await Device.findOne({ _id: req.params.id, user: req.user._id });
    const { Repair } = require('../models/ServiceRepair');
    const Warranty = require('../models/Warranty');
    const repairs = await Repair.find({ device: device._id });
    const warranty = await Warranty.findOne({ device: device._id });
    const ageMonths = Math.floor((Date.now() - device.purchaseDate) / (1000 * 60 * 60 * 24 * 30));
    let score = 100;
    score -= Math.min(30, ageMonths * 0.5);
    score -= Math.min(30, repairs.length * 8);
    score -= Math.min(20, repairs.reduce((s,r) => s+r.cost, 0) / 1000);
    if (!warranty || new Date(warranty.endDate) < new Date()) score -= 10;
    score = Math.max(0, Math.round(score));
    res.json({ score, status: score >= 70 ? 'Healthy' : score >= 40 ? 'Needs Attention' : 'Replace Soon', ageMonths, repairCount: repairs.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;