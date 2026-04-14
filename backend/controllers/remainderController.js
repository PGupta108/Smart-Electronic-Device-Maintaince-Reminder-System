const nodemailer = require('nodemailer');
const Warranty = require('../models/Warranty');
const { Service } = require('../models/ServiceRepair');
const User = require('../models/User');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendEmail = async (to, subject, html) => {
  if (!process.env.EMAIL_USER) return; // skip if email not configured
  await transporter.sendMail({
    from: `DeviceCare <${process.env.EMAIL_USER}>`,
    to, subject, html
  });
};

const checkAndSendReminders = async () => {
  try {
    const users = await User.find({ emailNotifications: true });

    for (const user of users) {
      const days = user.reminderDaysBefore || 30;

      // Check warranties
      const warranties = await Warranty.find({ user: user._id }).populate('device', 'name brand');
      for (const w of warranties) {
        const remaining = Math.floor((w.endDate - Date.now()) / (1000 * 60 * 60 * 24));
        if (remaining > 0 && remaining <= days) {
          await sendEmail(
            user.email,
            `⚠️ Warranty Expiring Soon: ${w.device?.name}`,
            `<h2>Warranty Reminder</h2>
             <p>Your <b>${w.device?.brand} ${w.device?.name}</b> warranty expires in <b>${remaining} days</b>.</p>
             <p>Expiry date: <b>${new Date(w.endDate).toDateString()}</b></p>
             <p>Log in to DeviceCare to take action.</p>`
          );
        }
      }

      // Check services
      const services = await Service.find({ user: user._id, status: 'pending' }).populate('device', 'name brand');
      for (const s of services) {
        const remaining = Math.floor((s.nextServiceDate - Date.now()) / (1000 * 60 * 60 * 24));
        if (remaining >= 0 && remaining <= 7) {
          await sendEmail(
            user.email,
            `🔧 Service Due Soon: ${s.device?.name}`,
            `<h2>Service Reminder</h2>
             <p>Service "<b>${s.title}</b>" for <b>${s.device?.brand} ${s.device?.name}</b> is due in <b>${remaining} days</b>.</p>`
          );
        }
      }
    }
    console.log('✅ Reminders checked');
  } catch (err) {
    console.error('Reminder error:', err.message);
  }
};

module.exports = { checkAndSendReminders, sendEmail };