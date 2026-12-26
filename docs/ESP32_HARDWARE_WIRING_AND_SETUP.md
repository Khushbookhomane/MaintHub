# MAINTHUB – ESP32 Real BLE Hardware Wiring, Build & Testing Guide

## 1. Hardware Wiring (ESP32 + ADXL345 + DHT11 + 49E Hall Sensor)

> **CRITICAL:** Power all three sensors from the ESP32 **3.3V** pin (`3V3`). Do **not** feed 5V into the 49E analog output or ADXL345 I2C lines — ESP32 GPIO/ADC pins are **3.3V max**.

### 1.1 ADXL345 3-Axis Accelerometer (I2C)
| ADXL345 Pin | ESP32 Pin | Notes |
|---|---|---|
| `VCC` | `3V3` | Regulated 3.3V supply |
| `GND` | `GND` | Common ground |
| `SDA` | `GPIO 21` | I2C Data |
| `SCL` | `GPIO 22` | I2C Clock |
| `CS` | `3V3` | Pull high to enable I2C mode (instead of SPI) |
| `SDO / ALT` | `GND` | Sets I2C address to `0x53` |

### 1.2 DHT11 Temperature & Humidity Sensor
| DHT11 Pin | ESP32 Pin | Notes |
|---|---|---|
| `VCC` (+) | `3V3` | 3.3V supply |
| `GND` (-) | `GND` | Common ground |
| `DATA` (OUT) | `GPIO 4` | If using a bare 4-pin DHT11 (not a 3-pin module), add a 4.7kΩ–10kΩ pull-up resistor between `DATA` and `3V3` |

### 1.3 49E Linear Analog Hall Effect Sensor + Magnet
| 49E Pin (flat marked face toward you, pins down) | ESP32 Pin | Notes |
|---|---|---|
| Pin 1 (Left): `VCC` | `3V3` | 3.3V keeps analog output within ADC1 range (0–3.3V) |
| Pin 2 (Middle): `GND` | `GND` | Common ground |
| Pin 3 (Right): `OUT` (AO) | `GPIO 34` | `ADC1_CH6` (input-only ADC1 pin; ADC2 conflicts with BLE/Wi-Fi) |

**Magnet placement:** Mount a neodymium or ferrite magnet on the rotating shaft/pulley so it passes **2–8 mm** from the marked face of the 49E sensor once per revolution (`MAGNETS_PER_REV = 1` in firmware). At rest (no magnet nearby), 49E outputs ~1.65V (`~1950–2100` on 12-bit ADC).

---

## 2. Arduino IDE Setup & Required Libraries

1. Install **ESP32 Board Support** (`esp32` by Espressif Systems) in Arduino IDE Board Manager.
2. Select Board: **ESP32 Dev Module** (Upload Speed: `115200` or `921600`).
3. Install these libraries via **Arduino Library Manager**:
   - **Adafruit ADXL345** (`Adafruit_ADXL345_U`)
   - **Adafruit Unified Sensor** (`Adafruit_Sensor`)
   - **DHT sensor library** by Adafruit (`DHT`)
   - **ArduinoJson** by Benoit Blanchon (v6.x or v7.x)
4. Flash `backend/firmware/ESP32_MAINTHUB_BLE.ino` (or `ESP32_MEINTHUB_BLE.ino`).
5. Open Serial Monitor at **115200 baud** and verify:
   - `[DIAG] Found I2C device at 0x53`
   - `[+] ADXL345 3-Axis Accelerometer initialized`
   - `[+] DHT11 initialized on GPIO 4`
   - `[+] 49E Hall baseline calibrated: ~2000 ADC`
   - `[+] BLE Server advertising as: ESP32-MAINTHUB-LATHE_001`

---

## 3. BLE UUID & Protocol Reference

- **Service UUID:** `4fafc201-1fb5-459e-8fcc-c5c9c331914b`
- **Characteristic UUID:** `beb5483e-36e1-4688-b7f5-ea07361b26a8`
- **Advertised Name Prefixes:** `ESP32-MAINTHUB` or `ESP32-MEINTHUB`
- **Packet Framing:** UTF-8 JSON terminated by `\n` (chunked at 180 bytes if larger than MTU; Android `BLEContext.js` requests MTU 512 and reassembles fragmented notifications).

---

## 4. Android Expo Development Build Instructions

`react-native-ble-plx` uses native Android Bluetooth APIs and **does not work in Expo Go**. Build and install an Expo Development Build:

```powershell
# 1. Install BLE & Dev Client packages (already added to frontend/package.json)
cd frontend
npm install

# 2. (If regenerating native android/ folder from app.json)
npx expo prebuild --platform android

# 3. Connect physical Android phone via USB (USB Debugging ON) and build/install dev build
npx expo run:android
```

Or build an installable preview APK via EAS:

```powershell
cd frontend
npx eas build -p android --profile preview
```

### Connecting the Android Phone to Your Local Backend
1. Start the backend (`cd backend; npm start`). Make sure `backend/.env` has your real `MONGO_URI` (replace `<db_password>` if using MongoDB Atlas, or use local MongoDB).
2. Allow TCP port `5000` through Windows Firewall, **or** run via USB:
   ```powershell
   adb reverse tcp:5000 tcp:5000
   ```
3. In the app's **ESP32 Bluetooth** screen → **Backend API Server URL**:
   - Over Wi-Fi LAN: enter `http://<YOUR_PC_LAN_IP>:5000` and tap **Test**.
   - Over USB (`adb reverse`): enter `http://localhost:5000` and tap **Test**.

---

## 5. Physical Hardware Testing Checklist

- [ ] **1. Install Dev Build:** `npx expo run:android` installs on physical Android phone without crashing.
- [ ] **2. Enable Bluetooth:** Verify `Adapter: PoweredOn` in `BluetoothScreen`; toggle Bluetooth OFF/ON to verify adapter state banner updates.
- [ ] **3. Scan for ESP32:** Tap **Scan ESP32**, grant Android `BLUETOOTH_SCAN` / `BLUETOOTH_CONNECT` (or `ACCESS_FINE_LOCATION` on Android ≤ 11), verify only real `ESP32-MAINTHUB-*` / `ESP32-MEINTHUB-*` devices appear.
- [ ] **4. Connect to ESP32:** Tap **Connect**; verify GATT service & characteristic discovery succeeds and ESP32 Serial Monitor logs `[BLE] Android client connected`.
- [ ] **5. Receive Real Notifications:** Verify `BLETerminal` logs incoming `[BLE_RX]` packets every ~1 second.
- [ ] **6. Verify Temperature & Humidity:** Touch/warm DHT11 gently and confirm temperature/humidity change in `BluetoothScreen` and `LiveMonitoringScreen`; unplug DHT11 data wire temporarily and confirm `null` / `N/A` is reported without fake numbers.
- [ ] **7. Verify Vibration (ADXL345):** Leave ESP32 stationary (check `vibration_z ≈ 9.81 m/s²`, `vibration_rms < 0.3 m/s²`), then tap/shake board and confirm `vibration_rms` spikes accordingly.
- [ ] **8. Verify RPM (49E + Magnet):** Hold magnet stationary away from 49E (`rpm: 0`, `magnet_detected: false`). Pass magnet near 49E (`magnet_detected: true`, `hall_value` shifts) and spin shaft/magnet repeatedly to verify live `rpm > 0`, then stop and confirm `rpm` returns to `0`.
- [ ] **9. Verify Packet Count:** Confirm `Packets` counter and `Last Packet` timestamp increment on every valid notification.
- [ ] **10. Verify MongoDB Insertion:** Verify `BACKEND SYNC: SYNCED` in app and check `sensorreadings` & `machines` collections in MongoDB for `LATHE_001`.
- [ ] **11. Verify Dashboard Updates:** Navigate to **Dashboard** and **Live Monitor** and confirm live KPIs, Health Score gauge, and waveform charts update via Socket.IO `telemetry:stream`.
- [ ] **12. Disconnect ESP32:** Tap **Disconnect** (or power off ESP32) and verify app header/screen displays **OFFLINE** and stops receiving packets.
- [ ] **13. Reconnect ESP32:** Power ESP32 back on and tap **Reconnect** (or let Auto-Retry reconnect) and verify telemetry ingestion resumes.
