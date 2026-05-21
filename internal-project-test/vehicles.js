import { api } from '../services/api.js';
import { icons, timeAgo, getFuelColor, showModal, toast } from '../utils/helpers.js';

export const renderVehicles = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `<div class="page" style="color:var(--text-muted);">Loading...</div>`;

  let vehicles = [];

  const load = async (search = '') => {
    try {
      const params = search ? `search=${encodeURIComponent(search)}` : '';
      const res = await api.getVehicles(params);
      vehicles = res.data;
      renderTable(vehicles);
    } catch (err) {
      document.getElementById('vehicle-table-wrap').innerHTML = `<p style="color:var(--red);padding:20px;">${err.message}</p>`;
    }
  };

  content.innerHTML = `
    <div class="page">
      <div class="card">
        <div class="card-header">
          <div class="flex-center gap-12">
            <div class="search-wrapper">
              <span class="search-icon">${icons.search}</span>
              <input id="search-input" class="search-input" placeholder="Search plate, name..." />
            </div>
          </div>
          <div class="flex-center gap-8">
            <button class="btn btn-secondary btn-sm" id="refresh-btn">${icons.refresh} Refresh</button>
            <button class="btn btn-primary btn-sm" id="add-btn">${icons.plus} Add Vehicle</button>
          </div>
        </div>
        <div id="vehicle-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Plate</th><th>Name / Type</th><th>Driver</th><th>Status</th>
                <th>Fuel</th><th>Cameras</th><th>Last Seen</th><th>Actions</th>
              </tr>
            </thead>
            <tbody id="vehicle-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const renderTable = (data) => {
    const tbody = document.getElementById('vehicle-tbody');
    if (!tbody) return;
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);">No vehicles found</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(v => `
      <tr>
        <td><span class="text-mono" style="color:var(--orange);font-weight:600;">${v.plateNumber}</span></td>
        <td>
          <div style="font-weight:500;">${v.name}</div>
          <div style="font-size:11px;color:var(--text-muted);text-transform:capitalize;">${v.brand || ''} ${v.model || ''} • ${v.type}</div>
        </td>
        <td>${v.currentDriver ? `<span style="font-size:13px;">${v.currentDriver.name}</span>` : '<span style="color:var(--text-muted);">Unassigned</span>'}</td>
        <td><span class="badge ${v.status}">${v.status}</span></td>
        <td>
          <div class="flex-center gap-8">
            <div class="fuel-bar"><div class="fuel-fill" style="width:${v.fuelLevel||0}%;background:${getFuelColor(v.fuelLevel||0)}"></div></div>
            <span style="font-size:11px;color:var(--text-muted)">${v.fuelLevel||0}%</span>
          </div>
        </td>
        <td><span style="color:var(--text-secondary)">${v.cameras?.length || 0} camera${v.cameras?.length !== 1 ? 's' : ''}</span></td>
        <td><span style="font-size:12px;color:var(--text-muted)">${timeAgo(v.lastSeen)}</span></td>
        <td>
          <div class="flex-center gap-8">
            <button class="btn btn-secondary btn-sm edit-btn" data-id="${v._id}">${icons.edit}</button>
            <button class="btn btn-danger btn-sm delete-btn" data-id="${v._id}">${icons.trash}</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = vehicles.find(x => x._id === btn.dataset.id);
        openVehicleModal(v, load);
      });
    });

    tbody.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Deactivate this vehicle?')) return;
        try {
          await api.deleteVehicle(btn.dataset.id);
          toast('Vehicle deactivated');
          load();
        } catch (err) { toast(err.message, 'error'); }
      });
    });
  };

  document.getElementById('add-btn').addEventListener('click', () => openVehicleModal(null, load));
  document.getElementById('refresh-btn').addEventListener('click', () => load());

  let searchTimeout;
  document.getElementById('search-input').addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => load(e.target.value), 400);
  });

  load();
};

const openVehicleModal = (vehicle, onSave) => {
  const isEdit = !!vehicle;
  const overlay = showModal(`
    <div class="modal-header">
      <div class="modal-title">${isEdit ? 'Edit Vehicle' : 'Add Vehicle'}</div>
      <button class="btn btn-secondary btn-sm close-modal">✕</button>
    </div>
    <div class="modal-body">
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Plate Number *</label>
          <input class="form-input" id="m-plate" value="${vehicle?.plateNumber || ''}" placeholder="กก-1234" />
        </div>
        <div class="form-group">
          <label class="form-label">Vehicle Name *</label>
          <input class="form-input" id="m-name" value="${vehicle?.name || ''}" placeholder="Delivery Van Alpha" />
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Brand</label>
          <input class="form-input" id="m-brand" value="${vehicle?.brand || ''}" placeholder="Toyota" />
        </div>
        <div class="form-group">
          <label class="form-label">Model</label>
          <input class="form-input" id="m-model" value="${vehicle?.model || ''}" placeholder="HiAce" />
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Type</label>
          <select class="form-select" id="m-type">
            ${['sedan','suv','truck','van','bus','motorcycle'].map(t =>
              `<option value="${t}" ${vehicle?.type === t ? 'selected' : ''}>${t.charAt(0).toUpperCase()+t.slice(1)}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-select" id="m-status">
            ${['active','idle','offline','maintenance'].map(s =>
              `<option value="${s}" ${vehicle?.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Fuel Level (%)</label>
        <input class="form-input" id="m-fuel" type="number" min="0" max="100" value="${vehicle?.fuelLevel || 100}" />
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary close-modal">Cancel</button>
      <button class="btn btn-primary" id="save-btn">${isEdit ? 'Save Changes' : 'Register Vehicle'}</button>
    </div>
  `);

  overlay.querySelectorAll('.close-modal').forEach(b => b.addEventListener('click', () => overlay.remove()));

  overlay.querySelector('#save-btn').addEventListener('click', async () => {
    const data = {
      plateNumber: document.getElementById('m-plate').value.trim(),
      name: document.getElementById('m-name').value.trim(),
      brand: document.getElementById('m-brand').value.trim(),
      model: document.getElementById('m-model').value.trim(),
      type: document.getElementById('m-type').value,
      status: document.getElementById('m-status').value,
      fuelLevel: Number(document.getElementById('m-fuel').value)
    };

    if (!data.plateNumber || !data.name) {
      toast('Plate number and name are required', 'error'); return;
    }

    try {
      if (isEdit) await api.updateVehicle(vehicle._id, data);
      else await api.createVehicle(data);
      toast(isEdit ? 'Vehicle updated!' : 'Vehicle registered!');
      overlay.remove();
      onSave();
    } catch (err) { toast(err.message, 'error'); }
  });
};
