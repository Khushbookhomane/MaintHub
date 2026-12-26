/**
 * ===============================================================================
 * MAINTHUB - ESP32 Industrial IoT Predictive Maintenance Node Firmware
 * ===============================================================================
 * Target Board: ESP32 Dev Module
 *
 * Actual Hardware Setup & Wiring:
 * 1. ADXL345 3-Axis Digital Accelerometer (I2C):
 *    - VCC -> 3.3V
 *    - GND -> GND
 *    - SDA -> GPIO 21
 *    - SCL -> GPIO 22
 *    - CS  -> 3.3V (Selects I2C mode instead of SPI)
 *    - SDO -> GND  (Sets I2C address to 0x53)
 *
 * 2. DHT11 Temperature & Humidity Sensor:
 *    - VCC  -> 3.3V
 *    - GND  -> GND
 *    - DATA -> GPIO 4 (4.7k-10k pull-up to 3.3V if using bare 4-pin sensor)
 *
 * 3. 49E Linear Analog Hall Effect Sensor + Magnet:
 *    - VCC -> 3.3V (CRITICAL: Use 3.3V so output stays within ESP32 ADC1 0-3.3V range)
 *    - GND -> GND
 *    - OUT -> GPIO 34 (ADC1_CH6, input-only, safe while BLE is active)
 *    - Magnet mounted on rotating shaft/pulley passing 2-8 mm from sensor face
 *
 * BLE GATT Configuration (must match Android BLEContext.js):
 * - Device Name Prefix: ESP32-MAINTHUB-<MACHINE_ID>
 * - Service UUID:        4fafc201-1fb5-459e-8fcc-c5c9c331914b
 * - Characteristic UUID: beb5483e-36e1-4688-b7f5-ea07361b26a8
 *
 * Required Arduino Libraries (install via Arduino Library Manager):
 * - Adafruit ADXL345 (Adafruit_ADXL345_U)
 * - Adafruit Unified Sensor (Adafruit_Sensor)
 * - DHT sensor library by Adafruit (DHT)
 * - ArduinoJson by Benoit Blanchon (v6.x or v7.x)
 * - ESP32 BLE Arduino (included in Espressif ESP32 Board Package)
 * ===============================================================================
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_ADXL345_U.h>
#include <DHT.h>
#include <ArduinoJson.h>
#include <math.h>
#include <time.h>

// ===============================================================================
// Node & BLE Identity Configuration
// ===============================================================================
#define MACHINE_ID          "LATHE_001"
#define DEVICE_ID           "ESP32_MAINTHUB_01"
#define BLE_DEVICE_NAME     "ESP32-MAINTHUB-LATHE_001"
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

// Safe BLE notification chunk size (fits within 185/247/512 negotiated MTU)
#define BLE_CHUNK_SIZE      180

// ===============================================================================
// Pin & Sensor Configuration
// ===============================================================================
#define I2C_SDA_PIN         21
#define I2C_SCL_PIN         22
#define ADXL345_I2C_ADDR    0x53

#define DHTPIN              4
#define DHTTYPE             DHT11
#define DHT_READ_INTERVAL_MS 2000   // DHT11 minimum safe sampling period (>= 2s)
#define DHT_STALE_TIMEOUT_MS 6000   // Mark unavailable if no valid read within 6s

#define HALL_PIN            34      // ADC1_CH6 (input-only; safe with BLE enabled)
#define MAGNETS_PER_REV     1       // Number of magnets triggering per shaft revolution
#define HALL_TRIGGER_DELTA  350.0f  // ADC counts away from baseline to trigger detection
#define HALL_RELEASE_DELTA  180.0f  // Hysteresis release threshold (prevents chatter)
#define HALL_DEBOUNCE_MS    10      // Min ms between magnet passes (supports up to 6000 RPM @ 1 magnet/rev)
#define RPM_ZERO_TIMEOUT_MS 2500    // Drop RPM to 0 if no pass seen within 2.5s

#define ADXL_SAMPLE_INTERVAL_MS 10  // 100 Hz accelerometer sampling
#define TELEMETRY_INTERVAL_MS   1000 // 1 Hz BLE notification interval

// ===============================================================================
// Globals & Sensor Instances
// ===============================================================================
Adafruit_ADXL345_Unified accel = Adafruit_ADXL345_Unified(12345);
DHT dht(DHTPIN, DHTTYPE);

BLEServer* pServer = NULL;
BLECharacteristic* pCharacteristic = NULL;
volatile bool deviceConnected = false;
bool oldDeviceConnected = false;

bool adxlReady = false;
bool dhtInitialized = false;

// DHT11 state (never fabricated on failure)
float lastValidTemp = NAN;
float lastValidHumidity = NAN;
bool dhtHasValidReading = false;
unsigned long lastDhtAttemptMs = 0;
unsigned long lastDhtSuccessMs = 0;

// ADXL345 1-second sampling window accumulators (units: m/s^2)
unsigned long lastAdxlSampleMs = 0;
unsigned long adxlSampleCount = 0;
double adxlSumX = 0.0;
double adxlSumY = 0.0;
double adxlSumZ = 0.0;
// Welford online variance over acceleration magnitude |a| to remove static gravity DC offset
double magMean = 0.0;
double magM2 = 0.0;
float latestAx = 0.0f;
float latestAy = 0.0f;
float latestAz = 0.0f;

// 49E Analog Hall Effect state
float hallBaseline = 2048.0f;
float filteredHall = 2048.0f;
bool magnetDetected = false;
unsigned int magnetPassCount = 0;
unsigned long lastMagnetPassMs = 0;
int currentRpm = 0;

unsigned long lastTelemetryMs = 0;

// ===============================================================================
// BLE Server Connection Callbacks
// ===============================================================================
class MainthubServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* server) override {
    deviceConnected = true;
    Serial.println("[BLE] Android client connected to MAINTHUB ESP32.");
  }

  void onDisconnect(BLEServer* server) override {
    deviceConnected = false;
    Serial.println("[BLE] Android client disconnected from MAINTHUB ESP32.");
  }
};

// ===============================================================================
// Diagnostics Helpers
// ===============================================================================
void scanI2CBus() {
  Serial.println("[DIAG] Scanning I2C bus (SDA=21, SCL=22)...");
  byte count = 0;
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.printf("[DIAG]   Found I2C device at 0x%02X\n", addr);
      count++;
    }
  }
  if (count == 0) {
    Serial.println("[WARN]   No I2C devices detected! Check ADXL345 wiring (VCC=3.3V, CS=3.3V, SDA=21, SCL=22).");
  }
}

void calibrateHallBaseline() {
  const int samples = 200;
  long total = 0;
  for (int i = 0; i < samples; i++) {
    total += analogRead(HALL_PIN);
    delay(2);
  }
  float avg = (float)total / (float)samples;

  // At 3.3V with no strong magnet, 49E rests around mid-supply (~1800-2300 on 12-bit ADC)
  if (avg >= 1200.0f && avg <= 2900.0f) {
    hallBaseline = avg;
    Serial.printf("[+] 49E Hall baseline calibrated: %.1f ADC (trigger delta: +/-%.0f)\n",
                  hallBaseline, HALL_TRIGGER_DELTA);
  } else {
    hallBaseline = 2048.0f;
    Serial.printf("[WARN] 49E startup reading %.1f outside resting range [1200..2900]. "
                  "Using nominal 2048.0 center (magnet may be parked near sensor or check VCC=3.3V).\n",
                  avg);
  }
  filteredHall = avg;
}

String buildIsoTimestamp(unsigned long nowMs) {
  time_t nowSec = time(nullptr);
  if (nowSec > 1700000000) { // Real wall-clock synced (after Nov 2023)
    struct tm timeinfo;
    gmtime_r(&nowSec, &timeinfo);
    char buf[28];
    strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
    return String(buf);
  }

  // Fallback valid ISO-8601 uptime marker when ESP32 has no RTC/NTP;
  // Android BLEContext stamps accurate UTC wall-clock ISO-8601 on receipt.
  unsigned long totalSec = nowMs / 1000UL;
  unsigned long hrs = (totalSec / 3600UL) % 24UL;
  unsigned long mins = (totalSec / 60UL) % 60UL;
  unsigned long secs = totalSec % 60UL;
  char buf[28];
  snprintf(buf, sizeof(buf), "1970-01-01T%02lu:%02lu:%02luZ", hrs, mins, secs);
  return String(buf);
}

void resetAdxlWindow() {
  adxlSampleCount = 0;
  adxlSumX = 0.0;
  adxlSumY = 0.0;
  adxlSumZ = 0.0;
  magMean = 0.0;
  magM2 = 0.0;
}

// ===============================================================================
// Sensor Sampling Functions
// ===============================================================================
void pollHallSensor(unsigned long nowMs) {
  // Average 4 rapid ADC reads to suppress high-frequency switching noise
  int adcSum = 0;
  for (int i = 0; i < 4; i++) {
    adcSum += analogRead(HALL_PIN);
  }
  float raw = (float)adcSum / 4.0f;

  // Fast EMA filter preserves narrow magnet pulses while smoothing jitter
  filteredHall = (0.65f * filteredHall) + (0.35f * raw);
  float delta = fabsf(filteredHall - hallBaseline);

  if (!magnetDetected && delta >= HALL_TRIGGER_DELTA) {
    if ((nowMs - lastMagnetPassMs) >= HALL_DEBOUNCE_MS) {
      magnetDetected = true;
      magnetPassCount++;
      lastMagnetPassMs = nowMs;
    }
  } else if (magnetDetected && delta <= HALL_RELEASE_DELTA) {
    magnetDetected = false;
  }
}

void sampleAdxl345() {
  if (!adxlReady) return;

  sensors_event_t event;
  accel.getEvent(&event); // Acceleration in m/s^2

  float ax = event.acceleration.x;
  float ay = event.acceleration.y;
  float az = event.acceleration.z;

  latestAx = ax;
  latestAy = ay;
  latestAz = az;

  adxlSumX += ax;
  adxlSumY += ay;
  adxlSumZ += az;

  // Acceleration magnitude |a| = sqrt(x^2 + y^2 + z^2) in m/s^2
  double mag = sqrt((double)ax * ax + (double)ay * ay + (double)az * az);

  // Welford online variance over |a| removes static gravity (~9.81 m/s^2) in any orientation
  adxlSampleCount++;
  double diff = mag - magMean;
  magMean += diff / (double)adxlSampleCount;
  double diff2 = mag - magMean;
  magM2 += diff * diff2;
}

void pollDht11(unsigned long nowMs) {
  if ((nowMs - lastDhtAttemptMs) < DHT_READ_INTERVAL_MS) {
    return;
  }
  lastDhtAttemptMs = nowMs;

  float t = dht.readTemperature();
  float h = dht.readHumidity();

  if (isnan(t) || isnan(h)) {
    Serial.println("[WARN] DHT11 read failed (NaN). No replacement value fabricated.");
    if ((nowMs - lastDhtSuccessMs) > DHT_STALE_TIMEOUT_MS) {
      dhtHasValidReading = false;
      lastValidTemp = NAN;
      lastValidHumidity = NAN;
    }
    return;
  }

  // Sanity check against DHT11 physical datasheet bounds (0..50C typical, allow -10..60C; 5..95% RH)
  if (t < -20.0f || t > 80.0f || h < 0.0f || h > 100.0f) {
    Serial.printf("[WARN] DHT11 reading out of physical range (T=%.2f, H=%.1f). Discarded.\n", t, h);
    return;
  }

  lastValidTemp = t;
  lastValidHumidity = h;
  dhtHasValidReading = true;
  lastDhtSuccessMs = nowMs;
}

void sendBleNotificationFrame(const String& payload) {
  String frame = payload + "\n";
  size_t totalLen = frame.length();

  for (size_t offset = 0; offset < totalLen; offset += BLE_CHUNK_SIZE) {
    size_t chunkLen = min((size_t)BLE_CHUNK_SIZE, totalLen - offset);
    String chunk = frame.substring(offset, offset + chunkLen);
    pCharacteristic->setValue((uint8_t*)chunk.c_str(), chunk.length());
    pCharacteristic->notify();
    if (offset + chunkLen < totalLen) {
      delay(15); // Brief pacing between fragmented GATT notifications
    }
  }
}

// ===============================================================================
// Setup
// ===============================================================================
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("=================================================");
  Serial.println("  MAINTHUB ESP32 Predictive Maintenance Node");
  Serial.println("  Sensors: ADXL345 + DHT11 + 49E Analog Hall");
  Serial.println("=================================================");

  // 1. Initialize I2C & ADXL345
  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  Wire.setClock(400000);
  scanI2CBus();

  if (!accel.begin(ADXL345_I2C_ADDR)) {
    Serial.println("[-] ERROR: ADXL345 initialization failed at 0x53! Check SDA=21, SCL=22, CS=3.3V, SDO=GND.");
    adxlReady = false;
  } else {
    adxlReady = true;
    accel.setRange(ADXL345_RANGE_8_G);
    accel.setDataRate(ADXL345_DATARATE_200_HZ);
    Serial.println("[+] ADXL345 3-Axis Accelerometer initialized (+/-8G, 200Hz, units: m/s^2).");
  }

  // 2. Initialize DHT11
  dht.begin();
  dhtInitialized = true;
  Serial.printf("[+] DHT11 initialized on GPIO %d (min read interval: %d ms).\n",
                DHTPIN, DHT_READ_INTERVAL_MS);

  // 3. Initialize 49E Analog Hall Sensor on ADC1
  pinMode(HALL_PIN, INPUT);
  analogReadResolution(12);
  analogSetPinAttenuation(HALL_PIN, ADC_11db);
  calibrateHallBaseline();
  Serial.printf("[+] 49E Analog Hall Sensor initialized on GPIO %d (MAGNETS_PER_REV=%d).\n",
                HALL_PIN, MAGNETS_PER_REV);

  // 4. Initialize BLE Server
  BLEDevice::init(BLE_DEVICE_NAME);
  BLEDevice::setMTU(517);

  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MainthubServerCallbacks());

  BLEService* pService = pServer->createService(SERVICE_UUID);
  pCharacteristic = pService->createCharacteristic(
    CHARACTERISTIC_UUID,
    BLECharacteristic::PROPERTY_READ |
    BLECharacteristic::PROPERTY_NOTIFY
  );
  pCharacteristic->addDescriptor(new BLE2902());
  pService->start();

  BLEAdvertising* pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06);
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();

  Serial.printf("[+] BLE Server advertising as: %s\n", BLE_DEVICE_NAME);
  Serial.printf("[+] Service UUID: %s\n", SERVICE_UUID);
  Serial.printf("[+] Characteristic UUID: %s\n", CHARACTERISTIC_UUID);

  lastTelemetryMs = millis();
  lastAdxlSampleMs = millis();
  lastDhtAttemptMs = 0; // Allow immediate first DHT11 read
}

// ===============================================================================
// Non-Blocking Main Loop
// ===============================================================================
void loop() {
  unsigned long nowMs = millis();

  // 1. Poll 49E Hall sensor rapidly (~1 kHz) so fast shaft pulses are not missed
  pollHallSensor(nowMs);

  // 2. Sample ADXL345 at 100 Hz across the 1-second window
  if ((nowMs - lastAdxlSampleMs) >= ADXL_SAMPLE_INTERVAL_MS) {
    lastAdxlSampleMs = nowMs;
    sampleAdxl345();
  }

  // 3. Poll DHT11 respecting >= 2000ms hardware sampling interval
  pollDht11(nowMs);

  // 4. Every 1000ms: compute RPM + vibration RMS, build JSON, and transmit via BLE
  if ((nowMs - lastTelemetryMs) >= TELEMETRY_INTERVAL_MS) {
    unsigned long elapsedMs = nowMs - lastTelemetryMs;
    lastTelemetryMs = nowMs;

    // Compute real RPM from magnet passes (never substitute rated RPM when idle)
    if (magnetPassCount > 0 && elapsedMs > 0) {
      float revolutions = (float)magnetPassCount / (float)MAGNETS_PER_REV;
      currentRpm = (int)roundf((revolutions * 60000.0f) / (float)elapsedMs);
      magnetPassCount = 0;
    } else if ((nowMs - lastMagnetPassMs) >= RPM_ZERO_TIMEOUT_MS) {
      currentRpm = 0;
    }

    // Build structured JSON payload matching MAINTHUB protocol
    StaticJsonDocument<384> doc;
    doc["machine_id"] = MACHINE_ID;
    doc["device_id"] = DEVICE_ID;

    if (dhtHasValidReading && !isnan(lastValidTemp) && !isnan(lastValidHumidity)) {
      doc["temperature"] = serialized(String(lastValidTemp, 2));
      doc["humidity"] = serialized(String(lastValidHumidity, 1));
    } else {
      doc["temperature"] = (const char*)nullptr;
      doc["humidity"] = (const char*)nullptr;
    }

    if (adxlReady && adxlSampleCount > 0) {
      float meanX = (float)(adxlSumX / (double)adxlSampleCount);
      float meanY = (float)(adxlSumY / (double)adxlSampleCount);
      float meanZ = (float)(adxlSumZ / (double)adxlSampleCount);
      float vibRms = (float)sqrt(magM2 / (double)adxlSampleCount);

      doc["vibration_x"] = serialized(String(meanX, 3));
      doc["vibration_y"] = serialized(String(meanY, 3));
      doc["vibration_z"] = serialized(String(meanZ, 3));
      doc["vibration_rms"] = serialized(String(vibRms, 3));
    } else {
      doc["vibration_x"] = (const char*)nullptr;
      doc["vibration_y"] = (const char*)nullptr;
      doc["vibration_z"] = (const char*)nullptr;
      doc["vibration_rms"] = (const char*)nullptr;
    }

    doc["hall_value"] = (int)roundf(filteredHall);
    doc["magnet_detected"] = magnetDetected;
    doc["rpm"] = currentRpm;
    doc["timestamp"] = buildIsoTimestamp(nowMs);

    String jsonOutput;
    serializeJson(doc, jsonOutput);

    if (deviceConnected) {
      sendBleNotificationFrame(jsonOutput);
      Serial.printf("[BLE TX] %s\n", jsonOutput.c_str());
    } else {
      Serial.printf("[STANDALONE] %s (ADXL_N=%lu, |a|=%.2f m/s^2)\n",
                    jsonOutput.c_str(), adxlSampleCount, magMean);
    }

    resetAdxlWindow();
  }

  // 5. Handle BLE disconnect -> restart advertising cleanly
  if (!deviceConnected && oldDeviceConnected) {
    delay(300);
    pServer->startAdvertising();
    Serial.println("[BLE] Restarted GATT advertising.");
    oldDeviceConnected = deviceConnected;
  }
  if (deviceConnected && !oldDeviceConnected) {
    oldDeviceConnected = deviceConnected;
  }

  delayMicroseconds(500);
}
