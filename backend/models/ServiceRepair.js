const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['Scheduled','One-time','Recurring'], default: 'Scheduled' },
  frequency: { type: String, enum: ['Monthly','Quarterly','Half-yearly','Yearly','None'], default: 'None' },
  lastServiceDate: { type: Date },
  nextServiceDate: { type: Date, required: true },
  serviceCenter: { type: String, default: '' },
  cost: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','completed','overdue','cancelled'], default: 'pending' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const repairSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issueDescription: { type: String, required: true },
  repairDate: { type: Date, required: true },
  serviceCenter: { type: String, default: '' },
  cost: { type: Number, default: 0 },
  partsReplaced: [{ partName: String, partCost: Number }],
  status: { type: String, enum: ['completed','in-progress','pending'], default: 'completed' },
  isUnderWarranty: { type: Boolean, default: false },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = {
  Service: mongoose.model('Service', serviceSchema),
  Repair: mongoose.model('Repair', repairSchema)
};