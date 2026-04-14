# Advanced DeviceCare Enterprise Platform 🚀

Full-stack enterprise solution for electronics warranty tracking, predictive maintenance (ML), and service management.

## 🏗️ Tech Stack
- **Backend**: Node.js/Express, MongoDB, JWT Auth, QR Codes, Email reminders (nodemailer)
- **Frontend**: HTML/CSS/JS (Chart.js dashboards)
- **ML**: Python scikit-learn (failure/cost prediction models)
- **Infra**: Batch starters, MongoDB Atlas/Compass

## 🚀 Quick Start
1. **Backend**: `cd backend && npm i && npm start` (port 5000)
2. **ML Service**: `cd ml && pip install -r requirements.txt && python models/train_models.py && python app.py` (port 5001)
3. **Frontend**: Open `frontend/dashboard.html` (login: admin/admin123)
4. **Seed Data**: `cd backend && npm run seed`
5. **All-in-one**: Run `start-all.bat`

## 📋 Features
- User/Device/Warranty management
- ML Predictions (failure risk, repair cost)
- Dashboard charts (trends, alerts)
- QR Codes for devices
- Email reminders
- Services/Repairs tracking

## 🔮 Roadmap
See [TODO.md](./TODO.md)

## 📊 ML Models
Trained on sample/industrial data. Predicts failure probability & costs.
