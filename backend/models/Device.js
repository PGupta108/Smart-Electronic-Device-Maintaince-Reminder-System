const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  brand: { type: String, required: true },
  model: { type: String, required: true },
  category: { type: String, enum: ['Smartphone','Laptop','TV','AC','Refrigerator','Washing Machine','Camera','Tablet','Printer','Other'], required: true },
  serialNumber: { type: String, default: '' },
  purchaseDate: { type: Date, required: true },
  purchasePrice: { type: Number, default: 0 },
  purchasePlace: { type: String, default: '' },
  documents: [{ name: String, url: String, uploadedAt: { type: Date, default: Date.now } }],
  qrCode: { type: String, default: '' },
  notes: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  serviceDate: { type: Date },
  cost: { type: Number }
});

module.exports = mongoose.model('Device', deviceSchema);