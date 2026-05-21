import { api } from '../services/api.js';
import { store } from '../utils/store.js';
import { initSocket, socketOn } from '../services/socket.js';

export const renderLogin = () => {
  document.getElementById('app').innerHTML = `
    <div class="login-page">
      <div class="login-bg"></div>
      <div class="login-card">
        <div class="login-logo">
          <div class="login-logo-icon">🚛</div>
          <div class="login-title">FLEET<span style="color:var(--orange)">VISION</span></div>
          <div class="login-subtitle">Company Vehicle Tracking System</div>
        </div>
        <div id="login-error" class="login-error hidden"></div>
        <div class="form-group">
          <label class="form-label">Email Address</label>
          <input id="email" type="email" class="form-input" placeholder="admin@fleet.com" value="admin@fleet.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input id="password" type="password" class="form-input" placeholder="••••••••" value="admin123" />
        </div>
        <button id="login-btn" class="btn btn-primary w-full" style="justify-content:center;padding:11px;font-size:14px;letter-spacing:0.5px;">
          SIGN IN
        </button>
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);font-size:12px;color:var(--text-muted);text-align:center;">
          Demo: admin@fleet.com / admin123
        </div>
      </div>
    </div>
  `;

  const btn = document.getElementById('login-btn');
  const errorEl = document.getElementById('login-error');

  const doLogin = async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    errorEl.classList.add('hidden');
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const { token, user } = await api.login(email, password);
      store.setAuth(token, user);
      const { renderApp } = await import('./app.js');
      renderApp();
      initSocket();
      socketOn('gps:update', (data) => store.updateLocation(data.vehicleId, data));
      socketOn('locations:all', (vehicles) => {
        vehicles.forEach(v => { if (v.currentLocation) store.updateLocation(v._id, { vehicleId: v._id, ...v }); });
      });
    } catch (err) {
      errorEl.textContent = err.message || 'Invalid credentials';
      errorEl.classList.remove('hidden');
      btn.textContent = 'SIGN IN';
      btn.disabled = false;
    }
  };

  btn.addEventListener('click', doLogin);
  document.getElementById('password').addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
};
