// Simple reactive state store
const state = {
  user: null,
  token: localStorage.getItem('fleet_token'),
  currentPage: 'dashboard',
  vehicles: [],
  drivers: [],
  cameras: [],
  users: [],
  dashboardStats: null,
  liveLocations: {},  // vehicleId -> gps data
  notifications: []
};

const subscribers = {};

export const store = {
  get: (key) => state[key],
  set: (key, value) => {
    state[key] = value;
    (subscribers[key] || []).forEach(fn => fn(value));
  },
  subscribe: (key, fn) => {
    if (!subscribers[key]) subscribers[key] = [];
    subscribers[key].push(fn);
    return () => { subscribers[key] = subscribers[key].filter(f => f !== fn); };
  },
  isLoggedIn: () => !!state.token && !!state.user,
  setAuth: (token, user) => {
    localStorage.setItem('fleet_token', token);
    state.token = token;
    state.user = user;
    (subscribers['user'] || []).forEach(fn => fn(user));
  },
  logout: () => {
    localStorage.removeItem('fleet_token');
    state.token = null;
    state.user = null;
    (subscribers['user'] || []).forEach(fn => fn(null));
  },
  updateLocation: (vehicleId, locationData) => {
    state.liveLocations[vehicleId] = locationData;
    (subscribers['liveLocations'] || []).forEach(fn => fn(state.liveLocations));
  }
};
