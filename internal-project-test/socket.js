import { io } from 'socket.io-client';

let socket = null;
const listeners = {};

export const initSocket = () => {
  if (socket?.connected) return socket;

  socket = io('/', {
    auth: { token: localStorage.getItem('fleet_token') },
    transports: ['websocket', 'polling']
  });

  socket.on('connect', () => {
    console.log('🔌 Socket connected');
    socket.emit('request:all-locations');
    trigger('connect');
  });

  socket.on('disconnect', () => {
    console.log('🔌 Socket disconnected');
    trigger('disconnect');
  });

  socket.on('gps:update', (data) => trigger('gps:update', data));
  socket.on('locations:all', (data) => trigger('locations:all', data));
  socket.on('stream:started', (data) => trigger('stream:started', data));
  socket.on('stream:stopped', (data) => trigger('stream:stopped', data));

  return socket;
};

const trigger = (event, data) => {
  (listeners[event] || []).forEach(fn => fn(data));
};

export const socketOn = (event, fn) => {
  if (!listeners[event]) listeners[event] = [];
  listeners[event].push(fn);
  return () => { listeners[event] = listeners[event].filter(f => f !== fn); };
};

export const disconnectSocket = () => {
  if (socket) { socket.disconnect(); socket = null; }
};
