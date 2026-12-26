const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV !== 'production';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1024,
    minHeight: 700,
    title: 'MaintHub – Industrial AI Predictive Maintenance Platform',
    backgroundColor: '#070b14',
    icon: path.join(__dirname, '../public/favicon.ico'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    }
  });

  // Enable Web Bluetooth in Electron
  mainWindow.webContents.on('select-bluetooth-device', (event, deviceList, callback) => {
    event.preventDefault();
    const result = deviceList.find((device) => {
      return device.deviceName.includes('ESP32') || device.deviceName.includes('MAINTHUB') || device.deviceName.includes('MEINTHUB');
    });
    if (result) {
      callback(result.deviceId);
    } else if (deviceList.length > 0) {
      callback(deviceList[0].deviceId);
    }
  });

  // Load built app or dev server
  const startUrl = isDev 
    ? (process.env.ELECTRON_START_URL || `file://${path.join(__dirname, '../dist/index.html')}`)
    : `file://${path.join(__dirname, '../dist/index.html')}`;

  mainWindow.loadURL(startUrl);

  // Remove default menu for sleek industrial look
  Menu.setApplicationMenu(null);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
