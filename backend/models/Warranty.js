const mongoose = require('mongoose');

const warrantySchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['Manufacturer','Extended','AMC','Insurance'], default: 'Manufacturer' },
  provider: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  warrantyNumber: { type: String, default: '' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

warrantySchema.virtual('daysRemaining').get(function() {
  return Math.floor((this.endDate - Date.now()) / (1000 * 60 * 60 * 24));
});
warrantySchema.virtual('status').get(function() {
  const d = this.daysRemaining;
  if (d < 0) return 'expired';
  if (d <= 30) return 'expiring-soon';
  return 'active';
});
warrantySchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Warranty', warrantySchema);