const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Device = require('./models/Device');
const Warranty = require('./models/Warranty');
const { Service, Repair } = require('./models/ServiceRepair');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/devicecare')
  .then(async () => {
    console.log('🌱 Seeding demo data...');

    // Clear existing
    await Promise.all([User.deleteMany({}), Device.deleteMany({}), Warranty.deleteMany({}), Service.deleteMany({}), Repair.deleteMany({})]);

    // Test user
    const password = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Demo User',
      email: 'demo@devicecare.com',
      password,
      emailNotifications: true,
      reminderDaysBefore: 30
    });
    console.log('👤 User created:', user.email, 'Pass: password123');

    const now = new Date();
    const devices = await Promise.all([
      Device.create({ user: user._id, name: 'iPhone 15', brand: 'Apple', model: 'A3092', category: 'Smartphone', purchaseDate: new Date(now - 365*3*24*60*60*1000), purchasePrice: 999 }),
      Device.create({ user: user._id, name: 'MacBook Pro', brand: 'Apple', model: 'M2', category: 'Laptop', purchaseDate: new Date(now - 365*6*24*60*60*1000), purchasePrice: 1999 }),
      Device.create({ user: user._id, name: 'Samsung TV', brand: 'Samsung', model: 'QLED 65"', category: 'TV', purchaseDate: new Date(now - 365*2*24*60*60*1000), purchasePrice: 1499 }),
      Device.create({ user: user._id, name: 'LG AC', brand: 'LG', model: 'Inverter', category: 'AC', purchaseDate: new Date(now - 365*4*24*60*60*1000), purchasePrice: 799 }),
      Device.create({ user: user._id, name: 'Canon Camera', brand: 'Canon', model: 'EOS R5', category: 'Camera', purchaseDate: new Date(now - 365*1*24*60*60*1000), purchasePrice: 3899 })
    ]);
    console.log('📱 5 Devices created');

    // Warranties (1 expiring soon, 1 expired)
    await Promise.all([
      Warranty.create({ 
        user: user._id, 
        device: devices[0]._id, 
        startDate: new Date(now - 365*2*24*60*60*1000), 
        durationMonths: 24, 
        endDate: new Date(now + 30*24*60*60*1000), // Expiring soon
        provider: 'AppleCare' 
      }),
      Warranty.create({ 
        user: user._id, 
        device: devices[1]._id, 
        startDate: new Date(now - 365*12*24*60*60*1000), 
        durationMonths: 12, 
        endDate: new Date(now - 365*6*24*60*60*1000), // Expired
        provider: 'Apple' 
      })
    ]);

    console.log('🛡️ Warranties (expiring/expired)');

    // Services (upcoming/overdue)
    await Promise.all([
      Service.create({ user: user._id, device: devices[2]._id, title: 'Annual Service', type: 'Scheduled', frequency: 'Yearly', nextServiceDate: new Date(now + 10*24*60*60*1000), status: 'pending' }),
      Service.create({ user: user._id, device: devices[3]._id, title: 'Gas Refill', type: 'Scheduled', frequency: 'Half-yearly', nextServiceDate: new Date(now - 5*24*60*60*1000), status: 'pending' }) // Overdue
    ]);


    // Repairs history
    await Repair.create({ user: user._id, device: devices[0]._id, issueDescription: 'Screen damage', cost: 299, repairDate: new Date(now - 30*24*60*60*1000) });

    console.log('✅ Demo data seeded! Login: demo@devicecare.com / password123');
    console.log('🌐 Test: Open frontend/dashboard.html → See devices/alerts');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  });

