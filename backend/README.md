# MAINTHUB Backend — Industrial IoT & AI Predictive Maintenance Server

The **Mainthub Backend** provides a REST API and Socket.io real-time telemetry engine for ESP32 sensor ingestion, ISO 10816 vibration analysis, machine health scoring, alert generation, and maintenance work order dispatching.

---

## 🛠️ Tech Stack
- **Runtime**: Node.js (v18+) & Express
- **Real-Time Layer**: Socket.io (`telemetry:stream`, `sensor:<machineId>`, `alert:new`)
- **Database**: MongoDB & Mongoose (`^9.13.5`) with automatic In-Memory fallback store
- **Security**: JWT Authentication, 5-role RBAC, sanitized updates, and bounded JSON payloads
- **AI/ML Prognostics**: Multi-parameter Health Score, ISO 10816-3 Vibration Severity & RUL engine

---

## 🚀 Running the Backend

```powershell
cd backend
npm install
npm start
```
- Listens on `http://0.0.0.0:5000` (accessible from USB `adb reverse` and LAN Android devices)
- Health endpoint: `http://localhost:5000/api/health`
- Optional database seed: `npm run seed`

---

## ⚙️ Environment Variables (`backend/.env`)

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/mainthub
JWT_SECRET=mainthub_industrial_iot_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
TELEMETRY_INTERVAL_MS=1000
# Set to 'true' only if you want simulated backend ticks when no hardware is connected:
ENABLE_BACKEND_SIMULATOR=false
```

---

## 📡 Key REST Endpoints

### 🔐 Authentication
- `POST /api/auth/login` — Sign in and obtain a signed JWT.
- `GET /api/auth/me` — Retrieve authenticated user profile.

### 🏭 Machine Management
- `GET /api/machines` & `GET /api/machines/stats` — Fleet list, live readings, and KPIs.
- `GET /api/machines/:id`, `POST /api/machines`, `PUT /api/machines/:id`, `DELETE /api/machines/:id`

### 📡 Sensors & Ingestion
- `POST /api/sensors/ingest` — Validates `machine_id`, numeric sensor fields (allowing `null` on DHT11/ADXL345 hardware read faults without fabricating values), and ISO-8601 `timestamp`; runs AI diagnostics & alert evaluation; persists to MongoDB when connected (returning HTTP 500 on DB write errors rather than swallowing them); emits `telemetry:stream` over Socket.io:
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
- `GET /api/sensors/:machineId/latest` & `GET /api/sensors/:machineId/history`

### 🧠 AI Diagnostics, Alerts & Maintenance
- `GET /api/ai/diagnostics/:machineId` & `POST /api/ai/what-if-simulate`
- `GET /api/alerts`, `PUT /api/alerts/:id/acknowledge`, `PUT /api/alerts/:id/resolve`
- `GET /api/maintenance`, `POST /api/maintenance`, `PUT /api/maintenance/:id`

---

## ⚡ Real-Time WebSocket Events (Socket.io)

| Event Name | Direction | Payload Description |
| :--- | :--- | :--- |
| `telemetry:stream` | Server -> Client | Broadcast on every ingested ESP32 reading with AI diagnostics |
| `sensor:<machineId>` | Server -> Client | Machine-specific live reading channel |
| `telemetry:broadcast` | Server -> Client | Legacy telemetry broadcast alias |
| `alert:new` | Server -> Client | Immediate notification when a warning/critical threshold is crossed |
| `subscribe:machine` | Client -> Server | Join a machine-specific Socket.io room |

© 2026 MAINTHUB Industrial Technologies. All rights reserved.
