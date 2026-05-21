import { api } from '../services/api.js';
import { store } from '../utils/store.js';
import { socketOn } from '../services/socket.js';
import { timeAgo, getFuelColor } from '../utils/helpers.js';

export const renderDashboard = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `<div class="page" style="color:var(--text-muted);padding:20px;">Loading dashboard...</div>`;

  try {
    const [{ data: stats }, { data: vehicles }] = await Promise.all([
      api.getDashboard(),
      api.getVehicles('limit=8')
    ]);

    store.set('dashboardStats', stats);

    const v = stats.vehicles || {};
    const d = stats.drivers || {};
    const c = stats.cameras || {};

    content.innerHTML = `
      <div class="page">
        <div class="stats-grid">
          <div class="stat-card orange">
            <div class="stat-label">Total Fleet</div>
            <div class="stat-value">${v.total || 0}</div>
            <div class="stat-sub">${v.active || 0} active now</div>
          </div>
          <div class="stat-card green">
            <div class="stat-label">Active Vehicles</div>
            <div class="stat-value">${v.active || 0}</div>
            <div class="stat-sub">On the road</div>
          </div>
          <div class="stat-card yellow">
            <div class="stat-label">Idle Vehicles</div>
            <div class="stat-value">${v.idle || 0}</div>
            <div class="stat-sub">Parked / waiting</div>
          </div>
          <div class="stat-card blue">
            <div class="stat-label">Drivers On Duty</div>
            <div class="stat-value">${d.on_duty || 0}</div>
            <div class="stat-sub">of ${d.total || 0} total</div>
          </div>
          <div class="stat-card red">
            <div class="stat-label">Maintenance</div>
            <div class="stat-value">${v.maintenance || 0}</div>
            <div class="stat-sub">Offline: ${v.offline || 0}</div>
          </div>
          <div class="stat-card orange">
            <div class="stat-label">Active Cameras</div>
            <div class="stat-value">${(c.online || 0) + (c.recording || 0)}</div>
            <div class="stat-sub">${c.recording || 0} recording</div>
          </div>
        </div>

        <div class="grid-2 mt-16">
          <div class="card">
            <div class="card-header">
              <span class="card-title">Fleet Status</span>
              <span style="font-size:12px;color:var(--text-muted)" id="last-update">Live</span>
            </div>
            <table class="data-table" id="fleet-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>Fuel</th>
                  <th>Last Seen</th>
                </tr>
              </thead>
              <tbody id="fleet-tbody">
                ${renderFleetRows(vehicles)}
              </tbody>
            </table>
          </div>

          <div class="card">
            <div class="card-header">
              <span class="card-title">Live Updates</span>
              <span style="font-size:11px;color:var(--green)">● Receiving</span>
            </div>
            <div id="live-feed" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
              <div style="color:var(--text-muted);font-size:13px;text-align:center;padding:40px 0;">Waiting for GPS data...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Listen for live GPS updates
    const off = socketOn('gps:update', (data) => {
      addLiveFeedItem(data);
      updateFleetRow(data);
    });

    // Clean up on page change
    store.subscribe('currentPage', () => off());

  } catch (err) {
    content.innerHTML = `<div class="page"><div style="color:var(--red);padding:20px;">Error loading dashboard: ${err.message}</div></div>`;
  }
};

const renderFleetRows = (vehicles) => {
  if (!vehicles?.length) return '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No vehicles found</td></tr>';

  return vehicles.map(v => `
    <tr data-vehicle-id="${v._id}">
      <td>
        <div style="font-weight:500">${v.plateNumber}</div>
        <div style="font-size:11px;color:var(--text-muted)">${v.name}</div>
      </td>
      <td>${v.currentDriver ? `<span style="font-size:13px">${v.currentDriver.name}</span>` : '<span style="color:var(--text-muted)">—</span>'}</td>
      <td><span class="badge ${v.status}">${v.status}</span></td>
      <td>
        <div class="flex-center gap-8">
          <div class="fuel-bar"><div class="fuel-fill" style="width:${v.fuelLevel || 0}%;background:${getFuelColor(v.fuelLevel || 0)}"></div></div>
          <span style="font-size:11px;color:var(--text-muted)">${v.fuelLevel || 0}%</span>
        </div>
      </td>
      <td><span style="font-size:12px;color:var(--text-muted)">${timeAgo(v.lastSeen)}</span></td>
    </tr>
  `).join('');
};

const addLiveFeedItem = (data) => {
  const feed = document.getElementById('live-feed');
  if (!feed) return;

  const placeholder = feed.querySelector('[style*="Waiting"]');
  if (placeholder) placeholder.remove();

  const item = document.createElement('div');
  item.style.cssText = 'padding:10px 12px;background:var(--bg-card-2);border-radius:8px;border-left:3px solid var(--orange);animation:fadeIn 0.2s ease;';
  item.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
      <span style="font-weight:500;font-size:13px">${data.plateNumber || 'Unknown'}</span>
      <span style="font-size:10px;color:var(--text-muted)">${new Date().toLocaleTimeString()}</span>
    </div>
    <div style="display:flex;gap:14px;font-size:12px;color:var(--text-secondary);">
      <span>📍 ${data.location?.latitude?.toFixed(4) || '—'}, ${data.location?.longitude?.toFixed(4) || '—'}</span>
      <span>🚀 ${data.location?.speed || 0} km/h</span>
      <span class="badge ${data.status}" style="padding:1px 6px;font-size:10px;">${data.status || 'active'}</span>
    </div>
  `;
  feed.prepend(item);

  // Keep max 20 items
  while (feed.children.length > 20) feed.lastElementChild.remove();
};

const updateFleetRow = (data) => {
  const row = document.querySelector(`[data-vehicle-id="${data.vehicleId}"]`);
  if (!row) return;

  const badge = row.querySelector('.badge');
  if (badge) { badge.className = `badge ${data.status}`; badge.textContent = data.status; }

  const lastSeen = row.cells[4];
  if (lastSeen) lastSeen.innerHTML = `<span style="font-size:12px;color:var(--text-muted)">Just now</span>`;
};
