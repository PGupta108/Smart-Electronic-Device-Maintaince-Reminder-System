const API_BASE = location.origin.includes('file') ? 'http://localhost:5000/api' : '/api';
const ML_BASE = 'http://localhost:5001';
let token = localStorage.getItem('token');
// Handle all pages
document.addEventListener('DOMContentLoaded', initPage);

// Auto-refresh dashboard every 5 minutes to check for 1-day-before alerts
let dashboardRefreshInterval = null;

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
      
      // Set up auto-refresh for alerts (every 5 minutes)
      dashboardRefreshInterval = setInterval(() => {
        loadDashboard();
      }, 5 * 60 * 1000);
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
      // Display user email
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const userEmailEl = document.getElementById('userEmail');
      if (userEmailEl) {
        userEmailEl.textContent = user.email || 'User';
      }
      
      updateStats(data);
      updateAlerts(data.alerts || []);
      updateDevices(data.devices || []);
      updateProgressBars(data);
      updateLastUpdated();
    } else if (res.status === 401) {
      logout();
    }
  } catch (err) {
    console.error('Dashboard load error', err);
  }
}

function updateProgressBars(data) {
  // Device progress
  const totalDevices = data.totalDevices || 0;
  const activeDevices = totalDevices > 0 ? Math.min(totalDevices, 10) : 0;
  const devicePercent = totalDevices > 0 ? Math.min((activeDevices / 10) * 100, 100) : 0;
  const deviceProgress = document.getElementById('deviceProgress');
  if (deviceProgress) {
    deviceProgress.style.width = devicePercent + '%';
  }

  // Warranty progress
  const activeWarranties = data.warrantyStats?.active || 0;
  const totalWarranties = data.warrantyStats?.total || 0;
  const warrantyPercent = totalWarranties > 0 ? (activeWarranties / totalWarranties) * 100 : 0;
  const warrantyProgress = document.getElementById('warrantyProgress');
  if (warrantyProgress) {
    warrantyProgress.style.width = warrantyPercent + '%';
  }
}

function updateLastUpdated() {
  const lastUpdateEl = document.getElementById('lastUpdate');
  if (lastUpdateEl) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    lastUpdateEl.textContent = timeStr;
  }
}
let spendChart = null;
function updateStats(data) {
  document.getElementById('totalDevices').textContent = data.totalDevices || 0;
  document.getElementById('activeWarranties').textContent = data.warrantyStats?.active || 0;
  document.getElementById('upcomingServices').textContent = data.serviceStats?.upcoming || 0;
  document.getElementById('totalSpend').textContent = `$${(data.totalSpend || 0).toLocaleString()}`;
  
  // Advanced Chart.js Spend Trends with fallback
  const ctx = document.getElementById('spendChart')?.getContext('2d');
  if (ctx) {
    if (spendChart) spendChart.destroy();
    
    const monthlyData = data.monthlySpend && data.monthlySpend.length > 0 
      ? data.monthlySpend 
      : generateSampleMonths();
    
    const labels = monthlyData.map(m => formatMonthLabel(m.month));
    const values = monthlyData.map(m => m.cost || 0);
    const hasData = values.some(v => v > 0);
    
    spendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Maintenance Spend ($)',
          data: values,
          borderColor: '#0d6efd',
          backgroundColor: 'rgba(13, 110, 253, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: '#0d6efd',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointHoverRadius: 7
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
            labels: { font: { size: 12 } }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Amount ($)' }
          }
        }
      }
    });
    
    if (!hasData) {
      console.log('No spending data yet - your maintenance costs will appear here');
    }
  }
}

function generateSampleMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push({ month, cost: 0 });
  }
  return months;
}

function formatMonthLabel(monthStr) {
  const [year, month] = monthStr.split('-');
  const date = new Date(year, month - 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}
function updateAlerts(alerts) {
  const list = document.getElementById('alertsList');
  const count = document.getElementById('alertCount');
  
  if (alerts.length === 0) {
    list.innerHTML = '<div class="text-center py-3"><p class="text-success">✓ All systems normal</p></div>';
    count.textContent = '0';
    return;
  }
  
  list.innerHTML = alerts.map(a => {
    let bgColor = 'alert-light';
    let borderColor = 'border-info';
    let icon = a.icon || '📌';
    
    if (a.urgency === 'high') {
      bgColor = 'alert-danger';
      borderColor = 'border-danger';
    } else if (a.urgency === 'medium') {
      bgColor = 'alert-warning';
      borderColor = 'border-warning';
    }
    
    const dateStr = a.date ? new Date(a.date).toLocaleDateString() : '';
    
    return `<div class="alert ${bgColor} alert-dismissible fade show border-2 ${borderColor} d-flex align-items-start" role="alert">
      <span class="me-3 fs-5">${icon}</span>
      <div class="flex-grow-1">
        <strong>${a.type === 'warranty' ? '💳 Warranty' : '🔧 Service'}</strong>
        <p class="mb-1">${a.message}</p>
        <small class="text-muted">${dateStr}</small>
      </div>
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>`;
  }).join('');
  
  count.textContent = alerts.length;
}
function updateDevices(devices) {
  const tbody = document.getElementById('devicesTable');
  
  if (!devices || devices.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">
      <i class="fas fa-inbox fa-2x mb-2"></i>
      <div>No devices added yet.</div>
      <button class="btn btn-sm btn-primary mt-2" data-bs-toggle="modal" data-bs-target="#deviceModal">
        <i class="fas fa-plus me-1"></i>Add your first device
      </button>
    </td></tr>`;
    return;
  }
  
  tbody.innerHTML = devices.map(device => {
    const purchaseDate = new Date(device.purchaseDate).toLocaleDateString();
    const warrantyStatus = device.warrantyStatus || 'No warranty';
    const warrantyBadgeClass = warrantyStatus.includes('Active') ? 'bg-success' : 'bg-secondary';
    
    return `
    <tr>
      <td>
        <div class="d-flex align-items-center">
          <div class="me-3">
            <i class="fas fa-microchip text-primary fs-5"></i>
          </div>
          <div>
            <strong>${device.name}</strong>
            <br>
            <small class="text-muted">${device.brand} - ${device.model}</small>
          </div>
        </div>
      </td>
      <td>
        <span class="badge bg-info">${device.category}</span>
      </td>
      <td>
        <i class="fas fa-calendar-alt me-1"></i>${purchaseDate}
      </td>
      <td>
        <strong>$${device.purchasePrice?.toLocaleString() || '0'}</strong>
      </td>
      <td>
        <span class="badge ${warrantyBadgeClass}">
          <i class="fas fa-shield-alt me-1"></i>${warrantyStatus}
        </span>
      </td>
      <td class="text-center">
        <button class="btn btn-sm btn-outline-primary me-1" onclick="predictForDevice('${device._id}')" title="Get ML Prediction">
          <i class="fas fa-brain"></i>
        </button>
        <button class="btn btn-sm btn-outline-warning" onclick="editDevice('${device._id}')" title="Edit Device">
          <i class="fas fa-edit"></i>
        </button>
      </td>
    </tr>
  `;
  }).join('');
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
  document.getElementById('modalDeviceName').textContent = 'Loading...';
  modal.show();

  try {
    const res = await fetch(`${API_BASE}/dashboard/predict/${deviceId}`, {
      method: 'POST',
      headers: {'Authorization': `Bearer ${token}`}
    });
    const data = await res.json();
    if (res.ok) {
      const failureProb = data.data?.failure || 0;
      const failurePercent = (failureProb * 100).toFixed(1);
      const failureClass = failureProb > 0.5 ? 'danger' : failureProb > 0.3 ? 'warning' : 'success';
      const failureEmoji = failureProb > 0.5 ? '🚨' : failureProb > 0.3 ? '⚠️' : '✅';
      
      const serviceDate = data.data?.service_date || 'N/A';
      const recommendation = data.data?.repair_or_replace || 'Monitor';
      const costForecast = data.data?.cost_forecast || 0;
      
      document.getElementById('predictionResults').innerHTML = `
        <div class="row">
          <div class="col-md-6 mb-3">
            <div class="text-center p-3 bg-light rounded">
              <small class="text-muted d-block mb-2">Failure Probability</small>
              <h4 class="mb-0">
                <span class="badge bg-${failureClass} p-2">
                  ${failureEmoji} ${failurePercent}%
                </span>
              </h4>
            </div>
          </div>
          <div class="col-md-6 mb-3">
            <div class="text-center p-3 bg-light rounded">
              <small class="text-muted d-block mb-2">Next Service</small>
              <h4 class="mb-0"><strong>${serviceDate}</strong> days</h4>
            </div>
          </div>
        </div>
        <hr>
        <div class="row">
          <div class="col-md-6 mb-3">
            <div class="p-3 bg-light rounded">
              <small class="text-muted d-block mb-2"><i class="fas fa-lightbulb me-1"></i>Recommendation</small>
              <span class="badge bg-info p-2">${recommendation}</span>
            </div>
          </div>
          <div class="col-md-6 mb-3">
            <div class="p-3 bg-light rounded">
              <small class="text-muted d-block mb-2"><i class="fas fa-calculator me-1"></i>Cost Forecast</small>
              <h5 class="mb-0 text-primary">$${costForecast.toLocaleString()}</h5>
            </div>
          </div>
        </div>
        <div class="mt-3 pt-3 border-top">
          <small class="text-muted"><i class="fas fa-robot me-1"></i>Powered by Machine Learning Models</small>
        </div>
      `;
      document.getElementById('modalDeviceName').textContent = '';
    } else {
      document.getElementById('predictionResults').innerHTML = `
        <div class="alert alert-warning">
          <i class="fas fa-exclamation-triangle me-2"></i>
          ML service unavailable: ${data.message}
        </div>
      `;
    }
  } catch (err) {
    document.getElementById('predictionResults').innerHTML = `
      <div class="alert alert-warning">
        <i class="fas fa-exclamation-triangle me-2"></i>
        ML service not running on port 5001. Please ensure the ML service is started.
      </div>
    `;
  }
}
function logout() {
  if (dashboardRefreshInterval) {
    clearInterval(dashboardRefreshInterval);
  }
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