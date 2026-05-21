import { api } from './services/api.js';
import { store } from './utils/store.js';
import { initSocket, socketOn } from './services/socket.js';
import { renderLogin } from './pages/login.js';
import { renderApp } from './pages/app.js';

const init = async () => {
  const token = localStorage.getItem('fleet_token');

  if (token) {
    try {
      const { user } = await api.me();
      store.setAuth(token, user);
      renderApp();
      initSocket();

      // Handle real-time GPS
      socketOn('gps:update', (data) => {
        store.updateLocation(data.vehicleId, data);
      });

      socketOn('locations:all', (vehicles) => {
        vehicles.forEach(v => {
          if (v.currentLocation) {
            store.updateLocation(v._id, { vehicleId: v._id, ...v });
          }
        });
      });
    } catch {
      localStorage.removeItem('fleet_token');
      renderLogin();
    }
  } else {
    renderLogin();
  }
};

init();
