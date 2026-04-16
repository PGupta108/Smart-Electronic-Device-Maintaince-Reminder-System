const express = require('express');
const router = express.Router();
const Device = require('../models/Device');
const Warranty = require('../models/Warranty');
const { Service, Repair } = require('../models/ServiceRepair');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const [devices, warranties, services, repairs] = await Promise.all([
      Device.find({ user: userId, isActive: true }),
      Warranty.find({ user: userId }).populate('device', 'name brand model'),
      Service.find({ user: userId }).populate('device', 'name brand model'),
      Repair.find({ user: userId }).populate('device', 'name brand model')
    ]);

    const now = new Date();
    const next30 = new Date(); next30.setDate(next30.getDate() + 30);
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);

    const warrantyStats = {
      total: warranties.length,
      active: warranties.filter(w => w.daysRemaining > 30).length,
      expiringSoon: warranties.filter(w => w.daysRemaining >= 0 && w.daysRemaining <= 30).length,
      expired: warranties.filter(w => w.daysRemaining < 0).length
    };

    const serviceStats = {
      total: services.length,
      upcoming: services.filter(s => s.nextServiceDate <= next30 && s.status === 'pending').length,
      overdue: services.filter(s => s.nextServiceDate < now && s.status === 'pending').length,
      completed: services.filter(s => s.status === 'completed').length
    };

    const totalRepairCost = repairs.reduce((s, r) => s + r.cost, 0);
    const totalServiceCost = services
      .filter(s => s.status === 'completed')
      .reduce((s, sv) => s + sv.cost, 0);

    // Alerts: warranties expiring + services overdue/due soon/1 day before
    const alerts = [
      ...warranties
        .filter(w => w.daysRemaining >= 0 && w.daysRemaining <= 30)
        .map(w => ({
          type: 'warranty',
          icon: '⚠️',
          message: `${w.device?.name} warranty expires in ${w.daysRemaining} days`,
          urgency: w.daysRemaining <= 7 ? 'high' : 'medium',
          days: w.daysRemaining,
          date: w.expiryDate
        })),
      ...services
        .filter(s => {
          const days = Math.floor((s.nextServiceDate - now) / (1000 * 60 * 60 * 24));
          return days <= 7 && s.status === 'pending';
        })
        .map(s => {
          const days = Math.floor((s.nextServiceDate - now) / (1000 * 60 * 60 * 24));
          let icon = '🔔';
          if (days <= 0) icon = '🚨';
          else if (days === 1) icon = '⏰';
          return {
            type: 'service',
            icon,
            message: `${s.device?.name} service due ${days < 0 ? `${Math.abs(days)} days ago` : days === 0 ? 'TODAY' : `in ${days} day${days > 1 ? 's' : ''}`}`,
            urgency: days <= 0 ? 'high' : days === 1 ? 'medium' : 'low',
            days,
            date: s.nextServiceDate,
            serviceId: s._id
          };
        })
    ].sort((a, b) => a.days - b.days);

    // Recent activity
    const recentActivity = [
      ...repairs.slice(-5).map(r => ({
        type: 'repair', title: r.issueDescription,
        device: r.device?.name, cost: r.cost, date: r.repairDate
      })),
      ...services.filter(s => s.status === 'completed').slice(-5).map(s => ({
        type: 'service', title: s.title,
        device: s.device?.name, cost: s.cost, date: s.lastServiceDate
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

    // Category breakdown
    const categoryCount = {};
    devices.forEach(d => { categoryCount[d.category] = (categoryCount[d.category] || 0) + 1; });

    // Monthly spend (last 6 months)
    const monthlySpend = {};
    [...repairs, ...services.filter(s => s.status === 'completed')].forEach(item => {
      const date = item.repairDate || item.lastServiceDate;
      if (!date) return;
      const key = `${new Date(date).getFullYear()}-${String(new Date(date).getMonth() + 1).padStart(2, '0')}`;
      monthlySpend[key] = (monthlySpend[key] || 0) + item.cost;
    });
    const monthlySpendArray = Object.entries(monthlySpend)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, cost]) => ({ month, cost }));

    res.json({
      totalDevices: devices.length,
      warrantyStats,
      serviceStats,
      totalRepairCost,
      totalServiceCost,
      totalSpend: totalRepairCost + totalServiceCost,
      recentActivity,
      categoryCount,
      alerts,
      monthlySpend: monthlySpendArray
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/predict/:deviceId', auth, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const userId = req.user._id;
    
    // Device
    const device = await Device.findOne({ _id: deviceId, user: userId });
    if (!device) return res.status(404).json({ message: 'Device not found' });
    
    const now = new Date();
    const ageMonths = Math.floor((now - device.purchaseDate) / (1000 * 60 * 60 * 24 * 30));
    
    // Repairs
    const repairCount = await Repair.countDocuments({ device: deviceId });
    const repairAgg = await Repair.aggregate([
      { $match: { device: deviceId } },
      { $group: { _id: null, totalCost: { $sum: '$cost' } } }
    ]);
    const repairCostTotal = repairAgg[0] ? repairAgg[0].totalCost : 0;
    
    // Services
    const serviceCount = await Service.countDocuments({ device: deviceId });
    const lastService = await Service.findOne({ device: deviceId }).sort({ lastServiceDate: -1 });
    const daysSinceLastService = lastService ? Math.floor((now - new Date(lastService.lastServiceDate)) / (1000 * 60 * 60 * 24)) : 0;
    
    // Warranty
    const warrantyCount = await Warranty.countDocuments({ device: deviceId, daysRemaining: { $gt: 0 } });
    const warrantyActive = warrantyCount > 0 ? 1 : 0;
    
    const features = {
      age_months: ageMonths,
      purchase_price: device.purchasePrice || 10000,
      repair_count: repairCount,
      repair_cost_total: repairCostTotal,
      service_count: serviceCount,
      days_since_last_service: daysSinceLastService,
      warranty_active: warrantyActive,
      category: device.category || 'Other'
    };
    
    // ML API call (Node fetch requires node-fetch or use https)
    const fetch = (await import('node-fetch')).default;
    const mlRes = await fetch('http://localhost:5001/predict/all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(features)
    });
    
    const mlData = await mlRes.json();
    res.json({ success: true, data: mlData.data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
