# MAINTHUB – Industrial AI Machine Health & Predictive Maintenance Platform

![Mainthub Industrial Logo](./frontend/assets/logo.jpeg)

**Mainthub** is an Industrial IoT (IIoT) and AI-powered predictive maintenance mobile application and backend service built for **Small and Medium Manufacturing Enterprises (SMEs)**. The system ingests real-time telemetry from physical **ESP32** sensor nodes over **Bluetooth Low Energy (BLE)** (`react-native-ble-plx`), evaluates machine health (0–100 score), classifies mechanical failure modes (Bearing Wear, Motor Imbalance, Misalignment, Loose Coupling, Overheating), and estimates Remaining Useful Life (RUL).

---

## 🏗️ Architecture Overview

```text
mainthub/
├── backend/                        # Node.js, Express, Socket.io, Mongoose & AI Engine
│   ├── src/
│   │   ├── config/                 # MongoDB connection & In-Memory resilient fallback
│   │   ├── middleware/             # JWT auth & 5-role RBAC enforcement
│   │   ├── models/                 # Mongoose schemas (User, Machine, SensorReading, Alert, etc.)
│   │   ├── routes/                 # API routes (/auth, /machines, /sensors, /ai, /alerts, /maintenance)
│   │   ├── services/               # AI diagnostic engine, ISO 10816 vibration & alert engine
│   │   └── server.js               # Express + Socket.io server (bound to 0.0.0.0:5000)
│   ├── seed/                       # Database seeding script (seed.js)
│   ├── firmware/                   # ESP32 Arduino firmware (ADXL345 + DHT11 + 49E Hall + BLE)
│   ├── package.json
│   └── .env                        # Environment variables & MongoDB connection string
│
├── frontend/                       # Expo + React Native Mobile App (with native Android BLE)
│   ├── android/                    # Native Android project (BLE permissions & cleartext HTTP enabled)
│   ├── assets/                     # App logo, icons, and splash assets
│   ├── src/
│   │   ├── api/                    # Dynamic Axios REST client & Socket.io client
│   │   ├── components/             # HealthScoreGauge, LiveGauges, TelemetryCharts, BLETerminal, etc.
│   │   ├── context/                # AuthContext, BLEContext (react-native-ble-plx), MachineContext, AlertContext, ThemeContext
│   │   ├── screens/                # Dashboard, LiveMonitoring, MachineManagement, Bluetooth, AIAnalysis, Alerts, Maintenance, Reports, Settings, Login
│   │   └── theme/                  # Dark & Light industrial theme tokens
│   ├── App.js                      # Root React Native application layout & navigation
│   ├── app.json                    # Expo config + react-native-ble-plx & expo-dev-client plugins
│   └── package.json
│
├── docs/
│   └── ESP32_HARDWARE_WIRING_AND_SETUP.md
├── ml/
│   ├── MaintHub_Machine_Health_Prediction.ipynb
│   ├── sample_dataset.csv
│   ├── requirements.txt
│   ├── models/
│   └── README.md
└── README.md
```

---

## 🚀 Quick Run Guide (Real Android BLE Development Build)

> **Important:** Native BLE (`react-native-ble-plx`) is **not supported in Expo Go**. You must install and run the custom **Expo Development Build** on a physical Android phone.

### Prerequisites
- **Node.js** (v18+)
- **JDK 17** (`Microsoft.OpenJDK.17` or Temurin 17 — required by Gradle 8.8 / React Native 0.74; Java 8 JRE will fail)
- **Android SDK** (`ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk`) and USB Debugging enabled on your Android phone

### 1. Start the Backend API & WebSocket Server (Terminal 1)
```powershell
cd backend
npm install
npm start
```
- Server binds to `http://0.0.0.0:5000`
- Health check: `http://localhost:5000/api/health`
- Real hardware mode is enabled by default (`ENABLE_BACKEND_SIMULATOR` is off unless explicitly set to `'true'`).

### 2. Build & Install the Android Development App (Terminal 2)
```powershell
# Point this terminal to JDK 17 and Android SDK (if not set permanently)
$env:JAVA_HOME = (Get-ChildItem "C:\Program Files\Microsoft\jdk-17*" | Select-Object -First 1).FullName
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

# Forward backend & Metro ports over USB to your phone
adb reverse tcp:5000 tcp:5000
adb reverse tcp:8081 tcp:8081

cd frontend
npm install
npx expo run:android
```
Once installed, open the **Mainthub** app on your phone (not Expo Go). In **ESP32 Bluetooth → Backend API Server URL**, use `http://localhost:5000` (with `adb reverse`) or `http://<YOUR_PC_LAN_IP>:5000` (over Wi-Fi) and tap **Test**.

---

## 🗄️ Database URL (MongoDB) Setup

Mainthub supports both **Local MongoDB** and **MongoDB Atlas**. Configure `backend/.env`:

```env
# Option A: Local MongoDB
MONGO_URI=mongodb://localhost:27017/mainthub

# Option B: MongoDB Atlas Cloud Cluster (replace <db_password> with your real password)
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/mainthub?retryWrites=true&w=majority
```

> **Fallback behavior:** If MongoDB is unreachable, Mainthub switches to its **In-Memory Store** and flags `persistedToMongo: false` in ingestion logs/responses so no DB failures are hidden.

---

## 🔌 Hardware Setup (ESP32 + ADXL345 + DHT11 + 49E Hall Sensor)

Ready-to-flash Arduino firmware: [`backend/firmware/ESP32_MAINTHUB_BLE.ino`](./backend/firmware/ESP32_MAINTHUB_BLE.ino) (and alias [`ESP32_MEINTHUB_BLE.ino`](./backend/firmware/ESP32_MEINTHUB_BLE.ino)). See [`docs/ESP32_HARDWARE_WIRING_AND_SETUP.md`](./docs/ESP32_HARDWARE_WIRING_AND_SETUP.md) for full instructions.

| Component | ESP32 Pin | Notes |
| :--- | :--- | :--- |
| **ADXL345 VCC / GND** | `3V3` / `GND` | 3.3V power |
| **ADXL345 SDA / SCL** | `GPIO 21` / `GPIO 22` | I2C (`0x53`); tie `CS -> 3V3`, `SDO -> GND` |
| **DHT11 DATA** | `GPIO 4` | `VCC -> 3V3`, `GND -> GND` (2s min sample interval) |
| **49E Analog Hall OUT** | `GPIO 34` (`ADC1_CH6`) | `VCC -> 3V3` (max 3.3V!), `GND -> GND`, magnet on shaft |

### BLE GATT Configuration & 1 Hz JSON Protocol
- **Advertised Name Prefix:** `ESP32-MAINTHUB-<MACHINE_ID>` (or `ESP32-MEINTHUB-<MACHINE_ID>`)
- **Service UUID:** `4fafc201-1fb5-459e-8fcc-c5c9c331914b`
- **Characteristic UUID:** `beb5483e-36e1-4688-b7f5-ea07361b26a8`

```json
{
  "machine_id": "LATHE_001",
  "device_id": "ESP32_MAINTHUB_01",
  "temperature": 34.5,
  "humidity": 46.0,
  "vibration_x": 0.12,
  "vibration_y": 0.18,
  "vibration_z": 9.81,
  "vibration_rms": 0.15,
  "hall_value": 2048,
  "magnet_detected": false,
  "rpm": 1450,
  "timestamp": "2026-12-15T10:15:00Z"
}
```

---

## 🧠 AI Diagnostic Engine & Health Scoring

$$\text{Health Score} = (\text{Score}_{vib} \times 0.40) + (\text{Score}_{temp} \times 0.25) + (\text{Score}_{rpm} \times 0.25) + (\text{Score}_{hum} \times 0.10)$$

- **Zone A (<= 1.8 mm/s or m/s² RMS)**: Optimal operation
- **Zone B (1.8 – 4.5)**: Acceptable long-term industrial operation
- **Zone C (4.5 – 7.1)**: Warning / schedule maintenance
- **Zone D (> 7.1)**: Critical hazard

---

## 👥 Role-Based Access Control (RBAC)

| Role | Permissions |
| :--- | :--- |
| **Owner** | Full unrestricted platform administration & audit generation |
| **Administrator** | User management, machine configuration, alert threshold tuning |
| **Maintenance Manager** | Work order dispatch, technician assignment, compliance reporting |
| **Technician** | Live telemetry monitoring, task completion, diagnostic inspection |
| **Machine Operator** | Real-time overview, emergency alert reporting, alert acknowledgement |

© 2026 MAINTHUB Industrial Technologies. All rights reserved.
