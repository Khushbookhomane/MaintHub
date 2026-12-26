import { io } from 'socket.io-client';
import { getBackendOrigin } from './client';

let socket = null;
let currentSocketUrl = null;
const reconnectListeners = new Set();

export const initSocket = (forceReconnect = false) => {
  const targetUrl = getBackendOrigin();

  if (socket && (forceReconnect || currentSocketUrl !== targetUrl)) {
    try {
      socket.removeAllListeners();
      socket.disconnect();
    } catch (_) {}
    socket = null;
  }

  if (!socket) {
    currentSocketUrl = targetUrl;
    socket = io(targetUrl, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log(`[MAINTHUB Socket] Connected to ${targetUrl}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[MAINTHUB Socket] Disconnected (${reason})`);
    });

    socket.on('connect_error', (err) => {
      console.warn(`[MAINTHUB Socket] Connection error (${targetUrl}): ${err.message}`);
    });

    reconnectListeners.forEach((cb) => {
      try {
        cb(socket);
      } catch (_) {}
    });
  }
  return socket;
};

export const getSocket = () => socket || initSocket();

export const reconnectSocket = () => initSocket(true);

export const onSocketInstanceChange = (cb) => {
  reconnectListeners.add(cb);
  return () => reconnectListeners.delete(cb);
};
