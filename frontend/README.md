# MAINTHUB Frontend — Industrial AI Mobile Application

The **Mainthub Frontend** is a React Native (Expo SDK 51) mobile application built with native Android **Bluetooth Low Energy (`react-native-ble-plx`)** to stream real sensor packets from ESP32 hardware into the MAINTHUB predictive maintenance platform.

---

## 📱 Features

- **Real ESP32 BLE Gateway (`BluetoothScreen` & `BLEContext`)**:
  - Scans and filters peripherals matching `ESP32-MAINTHUB` / `ESP32-MEINTHUB`.
  - Requests Android 12+ (`BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`) and legacy (`ACCESS_FINE_LOCATION`) runtime permissions.
  - Negotiates MTU, discovers GATT service (`4fafc201-1fb5-459e-8fcc-c5c9c331914b`) & characteristic (`beb5483e-36e1-4688-b7f5-ea07361b26a8`), reassembles `\n`-delimited fragmented notifications, and forwards validated packets to `/api/sensors/ingest`.
  - Controlled exponential-backoff auto-reconnection, manual disconnect/reconnect, live packet counter, and raw GATT terminal.
  - Separate **Demo Simulation Mode** (OFF by default) for offline demos without hardware.
- **Executive Plant Dashboard & Live Monitoring**: Real-time gauges, 3-axis ADXL345 vibration (`m/s²`) & dynamic `vibration_rms`, DHT11 temp/humidity, 49E Hall RPM, and SVG live waveforms.
- **AI Prognostics, Alerts & Maintenance**: Failure classification, RUL estimator, emergency alerts, and work order management.

---

## 🚀 Running on a Physical Android Phone (Expo Development Build)

> **Note:** `react-native-ble-plx` requires native Android code and **cannot run inside Expo Go**.

### 1. Install Dependencies
```powershell
cd frontend
npm install
```

### 2. Build & Install the Android Development Build (USB)
Make sure **JDK 17** and **Android SDK** (`ANDROID_HOME`) are configured and **USB Debugging** is authorized on your Android phone:

```powershell
$env:JAVA_HOME = (Get-ChildItem "C:\Program Files\Microsoft\jdk-17*" | Select-Object -First 1).FullName
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

# Forward backend & Metro ports to the USB-connected phone
adb reverse tcp:5000 tcp:5000
adb reverse tcp:8081 tcp:8081

npx expo run:android
```

### 3. Subsequent JS Launches (Once Dev Build APK Is Installed)
```powershell
cd frontend
npx expo start --dev-client
```
Open the **Mainthub** app directly on your phone (not Expo Go).

### 4. Standalone Preview APK via EAS (Optional)
```powershell
cd frontend
npx eas-cli build:configure
npx eas-cli build -p android --profile preview
```

---

## 📂 Project Structure

```text
frontend/
├── android/                    # Native Android Gradle project, AndroidManifest.xml (BLE + cleartext HTTP)
├── assets/                     # App logo (logo.jpeg), icons, and splash screen
├── src/
│   ├── api/                    # Dynamic Axios REST client & Socket.io client
│   ├── components/             # AppSplashScreen, HealthScoreGauge, LiveGauges, TelemetryCharts, BLETerminal, SimulateModal, etc.
│   ├── context/                # AuthContext, BLEContext, MachineContext, AlertContext, ThemeContext
│   ├── screens/                # Dashboard, LiveMonitoring, MachineManagement, BluetoothScreen, AIAnalysis, Alerts, Maintenance, Reports, Settings, Login
│   └── theme/                  # Dark & Light industrial theme tokens
├── App.js                      # Root application entry & screen routing
├── app.json                    # Expo config + react-native-ble-plx & expo-dev-client plugins
└── package.json
```

© 2026 MAINTHUB Industrial Technologies. All rights reserved.
