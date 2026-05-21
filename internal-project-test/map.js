import { api } from '../services/api.js';
import { store } from '../utils/store.js';
import { socketOn } from '../services/socket.js';

let map = null;
const markers = {};

export const renderMapPage = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page">
      <div style="display:flex;gap:16px;height:calc(100vh - 120px);">
        <!-- Map -->
        <div style="flex:1;display:flex;flex-direction:column;gap:16px;">
          <div class="card" style="padding:0;overflow:hidden;flex:1;">
            <div id="fleet-map" style="width:100%;height:100%;min-height:500px;"></div>
          </div>
        </div>

        <!-- Sidebar panel -->
        <div style="width:280px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;">
          <div class="card" style="padding:14px;">
            <div class="card-title" style="margin-bottom:12px;">Active Vehicles</div>
            <div id="vehicle-list" style="display:flex;flex-direction:column;gap:8px;">
              <div style="color:var(--text-muted);font-size:13px;">Loading...</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Initialize Leaflet map
  await initMap();

  // Load vehicles
  const { data: vehicles } = await api.getAllLocations();
  renderVehiclePanel(vehicles);
  vehicles.forEach(v => { if (v.currentLocation) addOrUpdateMarker(v); });

  // Real-time updates
  const off = socketOn('gps:update', (data) => {
    if (data.location) updateMarker(data);
    updateVehicleListItem(data);
  });

  store.subscribe('currentPage', () => {
    off();
    if (map) { map.remove(); map = null; }
  });
};

const initMap = async () => {
  if (map) { map.remove(); map = null; }

  await new Promise(r => setTimeout(r, 50));  // let DOM settle

  map = L.map('fleet-map', {
    center: [13.7563, 100.5018],  // Bangkok
    zoom: 11,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
  }).addTo(map);

  return map;
};

const createVehicleIcon = (status) => {
  const color = { active: '#FF6B00', idle: '#F59E0B', offline: '#666', maintenance: '#3B82F6', emergency: '#EF4444' }[status] || '#FF6B00';
  return L.divIcon({
    html: `<div style="width:14px;height:14px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 0 8px ${color}55;"></div>`,
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

const addOrUpdateMarker = (vehicle) => {
  const { _id, currentLocation, plateNumber, name, status, currentDriver } = vehicle;
  if (!currentLocation?.latitude) return;

  const lat = currentLocation.latitude;
  const lng = currentLocation.longitude;
  const popup = `
    <div style="font-family:var(--font-body,sans-serif);min-width:160px;">
      <div style="font-weight:700;color:#FF6B00;font-size:14px;">${plateNumber}</div>
      <div style="font-size:12px;color:#888;margin-bottom:6px;">${name}</div>
      <div style="font-size:12px;color:#aaa;">Driver: ${currentDriver?.name || '—'}</div>
      <div style="font-size:12px;color:#aaa;">Speed: ${currentLocation.speed || 0} km/h</div>
      <div style="font-size:12px;color:#aaa;">Status: <b>${status}</b></div>
    </div>
  `;

  if (markers[_id]) {
    markers[_id].setLatLng([lat, lng]).setIcon(createVehicleIcon(status)).setPopupContent(popup);
  } else {
    markers[_id] = L.marker([lat, lng], { icon: createVehicleIcon(status) })
      .bindPopup(popup)
      .addTo(map);
  }
};

const updateMarker = (data) => {
  const { vehicleId, location, status, plateNumber, name } = data;
  if (!location || !map) return;

  const popup = `
    <div style="font-family:sans-serif;min-width:140px;">
      <div style="font-weight:700;color:#FF6B00;">${plateNumber || ''}</div>
      <div style="font-size:12px;color:#888;">${name || ''}</div>
      <div style="font-size:12px;color:#aaa;">Speed: ${location.speed || 0} km/h</div>
      <div style="font-size:12px;color:#aaa;">Heading: ${location.heading || 0}°</div>
    </div>
  `;

  if (markers[vehicleId]) {
    markers[vehicleId].setLatLng([location.latitude, location.longitude])
      .setIcon(createVehicleIcon(status))
      .setPopupContent(popup);
  } else {
    markers[vehicleId] = L.marker([location.latitude, location.longitude], { icon: createVehicleIcon(status) })
      .bindPopup(popup).addTo(map);
  }
};

const renderVehiclePanel = (vehicles) => {
  const list = document.getElementById('vehicle-list');
  if (!list) return;

  list.innerHTML = vehicles.map(v => `
    <div class="vehicle-list-item" data-id="${v._id}" style="padding:10px;background:var(--bg-card-2);border-radius:8px;cursor:pointer;border:1px solid transparent;transition:border-color 0.15s;"
      onmouseenter="this.style.borderColor='var(--border-orange)'" onmouseleave="this.style.borderColor='transparent'">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
        <span style="font-weight:600;font-size:13px;">${v.plateNumber}</span>
        <span class="badge ${v.status}" style="font-size:10px;padding:2px 7px;">${v.status}</span>
      </div>
      <div style="font-size:11px;color:var(--text-muted);">${v.name}</div>
      ${v.currentLocation ? `
        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px;font-family:var(--font-mono);">
          🚀 ${v.currentLocation.speed || 0} km/h &nbsp; ⛽ ${v.fuelLevel || 0}%
        </div>
      ` : '<div style="font-size:11px;color:var(--text-muted);">No GPS data</div>'}
    </div>
  `).join('');

  // Click to center map on vehicle
  list.querySelectorAll('.vehicle-list-item').forEach(el => {
    el.addEventListener('click', () => {
      const vehicle = vehicles.find(v => v._id === el.dataset.id);
      if (vehicle?.currentLocation && map) {
        map.flyTo([vehicle.currentLocation.latitude, vehicle.currentLocation.longitude], 15, { duration: 1 });
        if (markers[vehicle._id]) markers[vehicle._id].openPopup();
      }
    });
  });
};

const updateVehicleListItem = (data) => {
  const el = document.querySelector(`.vehicle-list-item[data-id="${data.vehicleId}"]`);
  if (!el) return;

  const speedEl = el.querySelector('[style*="font-mono"]');
  if (speedEl && data.location) {
    speedEl.textContent = `🚀 ${data.location.speed || 0} km/h`;
  }
};
