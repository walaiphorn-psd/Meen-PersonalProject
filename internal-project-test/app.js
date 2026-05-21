import { store } from '../utils/store.js';
import { disconnectSocket } from '../services/socket.js';
import { icons, initials } from '../utils/helpers.js';
import { renderDashboard } from './dashboard.js';
import { renderMapPage } from './map.js';
import { renderVehicles } from './vehicles.js';
import { renderDrivers } from './drivers.js';
import { renderCameras } from './cameras.js';
import { renderStreams } from './streams.js';
import { renderUsers } from './users.js';
import { renderAdmin } from './admin.js';

const pages = {
  dashboard: renderDashboard,
  map: renderMapPage,
  vehicles: renderVehicles,
  drivers: renderDrivers,
  cameras: renderCameras,
  streams: renderStreams,
  users: renderUsers,
  admin: renderAdmin
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', section: 'Overview' },
  { id: 'map', label: 'Live Map', icon: 'map', section: 'Tracking' },
  { id: 'vehicles', label: 'Vehicles', icon: 'vehicle', section: 'Tracking' },
  { id: 'drivers', label: 'Drivers', icon: 'driver', section: 'Tracking' },
  { id: 'cameras', label: 'Cameras', icon: 'camera', section: 'Monitoring' },
  { id: 'streams', label: 'Live Streams', icon: 'stream', section: 'Monitoring' },
  { id: 'users', label: 'Users', icon: 'users', section: 'Management' },
  { id: 'admin', label: 'Admin', icon: 'admin', section: 'Management' }
];

export const renderApp = () => {
  const user = store.get('user');

  // Build sidebar nav groups
  const sections = {};
  navItems.forEach(item => {
    if (!sections[item.section]) sections[item.section] = [];
    sections[item.section].push(item);
  });

  const navHTML = Object.entries(sections).map(([section, items]) => `
    <div class="nav-section">
      <div class="nav-section-title">${section}</div>
      ${items.map(item => `
        <div class="nav-item" data-page="${item.id}">
          <span class="nav-icon">${icons[item.icon]}</span>
          <span>${item.label}</span>
        </div>
      `).join('')}
    </div>
  `).join('');

  document.getElementById('app').innerHTML = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="sidebar-logo">
          <div class="logo-icon">🚛</div>
          <div class="logo-text">FLEET<span>VISION</span></div>
        </div>
        <nav class="sidebar-nav" id="sidebar-nav">${navHTML}</nav>
        <div class="sidebar-footer">
          <div class="user-card" id="user-card">
            <div class="user-avatar">${initials(user?.name)}</div>
            <div class="user-info">
              <div class="user-name">${user?.name || 'User'}</div>
              <div class="user-role">${user?.role || 'viewer'}</div>
            </div>
            <span style="margin-left:auto;color:var(--text-muted);cursor:pointer;" id="logout-btn" title="Logout">${icons.logout}</span>
          </div>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div id="topbar-title" class="topbar-title">DASHBOARD</div>
          <div class="status-pill">
            <span class="status-dot"></span>
            Live
          </div>
          <div class="topbar-right" id="topbar-actions"></div>
        </header>
        <main class="page-content" id="page-content">
          <div style="display:flex;align-items:center;justify-content:center;height:200px;color:var(--text-muted);">Loading...</div>
        </main>
      </div>
    </div>
  `;

  // Navigation
  const navigate = (pageId) => {
    store.set('currentPage', pageId);
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === pageId);
    });
    const item = navItems.find(n => n.id === pageId);
    document.getElementById('topbar-title').textContent = item?.label?.toUpperCase() || pageId.toUpperCase();
    document.getElementById('topbar-actions').innerHTML = '';
    const fn = pages[pageId];
    if (fn) fn();
  };

  document.getElementById('sidebar-nav').addEventListener('click', (e) => {
    const item = e.target.closest('.nav-item');
    if (item) navigate(item.dataset.page);
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Sign out?')) {
      store.logout();
      disconnectSocket();
      import('./login.js').then(m => m.renderLogin());
    }
  });

  // Initial page
  navigate('dashboard');
};
