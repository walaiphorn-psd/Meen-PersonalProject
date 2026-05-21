const BASE_URL = '/api';

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('fleet_token') || ''}`
});

const request = async (method, path, body = null) => {
  const opts = { method, headers: getHeaders() };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE_URL}${path}`, opts);
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

export const api = {
  // Auth
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  me: () => request('GET', '/auth/me'),
  changePassword: (currentPassword, newPassword) => request('PUT', '/auth/change-password', { currentPassword, newPassword }),

  // Vehicles
  getVehicles: (params = '') => request('GET', `/vehicles?${params}`),
  getVehicle: (id) => request('GET', `/vehicles/${id}`),
  createVehicle: (data) => request('POST', '/vehicles', data),
  updateVehicle: (id, data) => request('PUT', `/vehicles/${id}`, data),
  deleteVehicle: (id) => request('DELETE', `/vehicles/${id}`),
  getVehicleStats: () => request('GET', '/vehicles/stats/summary'),
  getVehicleHistory: (id, limit = 50) => request('GET', `/vehicles/${id}/location-history?limit=${limit}`),

  // Drivers
  getDrivers: (params = '') => request('GET', `/drivers?${params}`),
  getDriver: (id) => request('GET', `/drivers/${id}`),
  createDriver: (data) => request('POST', '/drivers', data),
  updateDriver: (id, data) => request('PUT', `/drivers/${id}`, data),
  assignDriverVehicle: (driverId, vehicleId) => request('PUT', `/drivers/${driverId}/assign-vehicle`, { vehicleId }),

  // Cameras
  getCameras: (params = '') => request('GET', `/cameras?${params}`),
  registerCamera: (data) => request('POST', '/cameras/register', data),
  assignCamera: (id, vehicleId) => request('PUT', `/cameras/${id}/assign`, { vehicleId }),
  deleteCamera: (id) => request('DELETE', `/cameras/${id}`),

  // Streams
  getStreams: () => request('GET', '/streams'),
  startStream: (cameraId, data) => request('POST', `/streams/${cameraId}/start`, data),
  stopStream: (cameraId) => request('POST', `/streams/${cameraId}/stop`),

  // Users
  getUsers: (params = '') => request('GET', `/users?${params}`),
  updateUser: (id, data) => request('PUT', `/users/${id}`, data),
  toggleUserStatus: (id) => request('PUT', `/users/${id}/toggle-status`),

  // Admin
  getDashboard: () => request('GET', '/admin/dashboard'),

  // GPS
  getAllLocations: () => request('GET', '/gps/all-vehicles'),
  simulateGPS: (vehicleId) => request('POST', `/gps/simulate/${vehicleId}`)
};
