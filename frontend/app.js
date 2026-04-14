const API_BASE = location.origin.includes('file') ? 'http://localhost:5000/api' : '/api';
const ML_BASE = 'http://localhost:5001';
let token = localStorage.getItem('token');
// Handle all pages
document.addEventListener('DOMContentLoaded', initPage);
function initPage() {
  token = localStorage.getItem('token');
  // Home page - no action
  if (document.getElementById('hero')) return;
  // Auth pages
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const logoutBtn = document.getElementById('logoutBtn');
  if (loginForm) loginForm.addEventListener('submit', (e) => handleAuth(e, false));
  if (registerForm) registerForm.addEventListener('submit', (e) => handleAuth(e, true));
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
  // Dashboard
  const dashboardContent = document.getElementById('dashboardContent');
  if (dashboardContent) {
    if (token) {
      dashboardContent.style.display = 'block';
      loadDashboard();
    } else {
      window.location.href = 'login.html';
    }
  }
}
async function handleAuth(e, isRegister) {
  e.preventDefault();
  const name = document.getElementById('name')?.value || '';
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  if (isRegister && !name) {
    alert('Name is required for registration');
    return;
  }
  const endpoint = isRegister ? '/auth/register' : '/auth/login';
  const btn = e.target.querySelector('button[type=submit]');
  btn.textContent = 'Loading...';
  btn.disabled = true;
  try {
    const body = isRegister ? { name, email, password } : { email, password };
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = 'dashboard.html';
    } else {
      alert(data.message || 'Error');
    }
  } catch (err) {
    alert('Network error. Make sure backend is running on port 5000');
  } finally {
    btn.textContent = isRegister ? 'Register' : 'Login';
    btn.disabled = false;
  }
}
async function loadDashboard() {
  try {
    const res = await fetch(`${API_BASE}/dashboard`, {
      headers: {'Authorization': `Bearer ${token}`}
    });
    const data = await res.json();
    if (res.ok) {
      updateStats(data);
      updateAlerts(data.alerts || []);
      updateDevices(data.devices || []);
    } else if (res.status === 401) {
      logout();
    }
  } catch (err) {
    console.error('Dashboard load error', err);
  }
}
let spendChart = null;
function updateStats(data) {
  document.getElementById('totalDevices').textContent = data.totalDevices || 0;
  document.getElementById('activeWarranties').textContent = data.warrantyStats?.active || 0;
  document.getElementById('upcomingServices').textContent = data.serviceStats?.upcoming || 0;
  document.getElementById('totalSpend').textContent = `$${(data.totalSpend || 0).toLocaleString()}`;
  // Advanced Chart.js Spend Trends
  const ctx = document.getElementById('spendChart')?.getContext('2d');
  if (ctx && data.monthlySpend) {
    if (spendChart) spendChart.destroy();
    spendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.monthlySpend.map(m => m.month),
        datasets: [{
          label: 'Maintenance Spend $',
          data: data.monthlySpend.map(m => m.cost),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true } }
      }
    });
  }
}
function updateAlerts(alerts) {
  const list = document.getElementById('alertsList');
  const count = document.getElementById('alertCount');
  list.innerHTML = alerts.map(a => `<div class="alert alert-${a.urgency === 'high' ? 'danger' : 'warning'} alert-dismissible fade show" role="alert">
    ${a.message} <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  </div>`).join('') || '<p class="text-muted">No alerts</p>';
  count.textContent = alerts.length;
}
function updateDevices(devices) {
  const tbody = document.getElementById('devicesTable');
  tbody.innerHTML = devices.map(device => `
    <tr>
      <td>${device.name}</td>
      <td><span class="badge bg-secondary">${device.category}</span></td>
      <td>${new Date(device.purchaseDate).toLocaleDateString()}</td>
      <td>$${device.purchasePrice?.toLocaleString() || 0}</td>
      <td>${device.warrantyStatus || 'No warranty'}</td>
      <td>
        <button class="btn btn-sm btn-primary me-1" onclick="predictForDevice('${device._id}')">Predict</button>
        <button class="btn btn-sm btn-warning" onclick="editDevice('${device._id}')">Edit</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="text-center text-muted">No devices. <button class="btn btn-sm btn-primary" data-bs-toggle="modal" data-bs-target="#deviceModal">Add your first device!</button></td></tr>';
}
document.addEventListener('DOMContentLoaded', function() {
  const deviceForm = document.getElementById('deviceForm');
  if (deviceForm) {
    deviceForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const deviceData = {
        name: document.getElementById('deviceName').value,
        brand: document.getElementById('deviceBrand').value,
        model: document.getElementById('deviceModel').value,
        category: document.getElementById('deviceCategory').value,
        purchaseDate: document.getElementById('purchaseDate').value,
        purchasePrice: parseFloat(document.getElementById('purchasePrice').value) || 0
      };
      try {
        const res = await fetch(`${API_BASE}/devices`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(deviceData)
        });
        if (res.ok) {
          bootstrap.Modal.getInstance(document.getElementById('deviceModal')).hide();
          loadDashboard();
          document.getElementById('deviceForm').reset();
        } else {
          alert('Error adding device');
        }
      } catch (err) {
        alert('Network error');
      }
    });
  }
});
async function predictForDevice(deviceId) {
  const modal = new bootstrap.Modal(document.getElementById('predictModal'));
  document.getElementById('modalDeviceName').textContent = 'Loading prediction...';
  modal.show();

  try {
    const res = await fetch(`${API_BASE}/dashboard/predict/${deviceId}`, {
      method: 'POST',
      headers: {'Authorization': `Bearer ${token}`}
    });
    const data = await res.json();
    if (res.ok) {
      const failureColor = data.data?.failure > 0.5 ? 'danger' : 'success';
      document.getElementById('predictionResults').innerHTML = `
        <h6>Failure Probability: <span class="badge bg-${failureColor}">${(data.data?.failure * 100 || 0).toFixed(1)}%</span></h6>
        <h6>Next Service: <strong>${data.data?.service_date || 'N/A'} days</strong></h6>
        <h6>Recommendation: <span class="badge bg-info">${data.data?.repair_or_replace || 'Monitor'}</span></h6>
        <h6>Cost Forecast: <strong>$${ (data.data?.cost_forecast || 0).toLocaleString()}</strong></h6>
        <small class="text-muted">Powered by ML models</small>
      `;
    } else {
      document.getElementById('predictionResults').innerHTML = `<div class="alert alert-warning">ML service unavailable: ${data.message}</div>`;
    }
  } catch (err) {
    document.getElementById('predictionResults').innerHTML = '<div class="alert alert-warning">ML service not running on port 5001</div>';
  }
}
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}
async function fetchDevices() {
  try {
    const res = await fetch("http://localhost:5000/api/devices");
    const data = await res.json();

    console.log(data); // check in console

    const container = document.getElementById("deviceList");
    container.innerHTML = "";

    data.forEach(device => {
      const div = document.createElement("div");
      div.innerHTML = `
        <h3>${device.name}</h3>
        <p>Service Date: ${device.serviceDate}</p>
      `;
      container.appendChild(div);
    });

  } catch (err) {
    console.error(err);
  }
}