# MaintHub — Maintelligence AI Machine Health Prediction ML Pipeline

This folder contains the executable Machine Learning and Predictive Maintenance notebook for **MaintHub (Maintelligence AI)**, designed for ESP32 sensor telemetry (`ADXL345`, `DHT11`, and `49E` analog Hall effect sensor + magnet).

---

## 📁 Deliverables

- [`MaintHub_Machine_Health_Prediction.ipynb`](./MaintHub_Machine_Health_Prediction.ipynb) — Complete 22-section executable Jupyter Notebook (EDA, cleaning, causal feature engineering, rule-based health index, supervised classification, unsupervised anomaly detection, evaluation, interactive `ipywidgets` UI, `predict_machine_health(sensor_data)` API, and model export).
- [`sample_dataset.csv`](./sample_dataset.csv) — **Illustrative sample dataset** (603 rows across `Lathe Machine`, `Belt Disc Sander`, `Radial Drilling Machine`, `Vertical Milling Machine`, and `Other`) used for testing when no real factory CSV/Excel dataset is supplied.
- [`requirements.txt`](./requirements.txt) — Python dependencies.
- [`models/`](./models/) — Exported production artifacts:
  - `machine_health_classifier.pkl`
  - `anomaly_detection_model.pkl`
  - `preprocessing_pipeline.pkl`
  - `health_score_config.json`
  - `feature_columns.json`
  - `model_metrics.json`

---

## 🚀 Quick Start

```powershell
cd C:\Users\khush\Desktop\mainthub\ml
pip install -r requirements.txt
jupyter notebook MaintHub_Machine_Health_Prediction.ipynb
```

To train on **real ESP32 sensor data** (exported from MongoDB or CSV/Excel), open Section 6 (**Dataset Loading**) in the notebook and set:

```python
DATASET_PATH = "path/to/your_real_esp32_telemetry.csv"  # or .xlsx
```

When `DATASET_PATH` is `None` or missing, the notebook falls back to `sample_dataset.csv` and explicitly tags `DATA_SOURCE = "ILLUSTRATIVE_SAMPLE"`.

---

## 📊 Executed Results Summary (on `ILLUSTRATIVE_SAMPLE`)

> **Transparency Notice:** The metrics recorded in `models/model_metrics.json` were measured on `sample_dataset.csv` (`train_rows = 445`, `test_rows = 155`, `data_source = "ILLUSTRATIVE_SAMPLE"`). They validate pipeline execution and leakage-free preprocessing rather than real-world factory failure prediction.

- **Supervised Classifiers (`Healthy`, `Warning`, `Critical`):**
  - `Logistic Regression`: Accuracy `1.000`, F1-macro `1.000`, Critical recall `1.000`, 5-fold CV F1 `1.000`, ROC-AUC `1.000`
  - `Random Forest`: Accuracy `1.000`, F1-macro `1.000`, Critical recall `1.000`, 5-fold CV F1 `1.000`, ROC-AUC `1.000`
  - `Gradient Boosting`: Accuracy `1.000`, F1-macro `1.000`, Critical recall `1.000`, 5-fold CV F1 `0.9978`, ROC-AUC `1.000`
  - `Decision Tree`: Accuracy `0.9484`, F1-macro `0.9170`, Critical recall `1.000`, 5-fold CV F1 `0.9963`, ROC-AUC `0.9564`
  - *(Note: `RandomForestRegressor` was skipped because `sample_dataset.csv` has no genuine continuous ground-truth health target; the 0–100 score is a rule-based estimated health index.)*
- **Unsupervised Anomaly Detection (fit on `Healthy` baseline training rows only):**
  - `Isolation Forest`: Test anomaly rate `43.87%` (vs non-healthy sample flags: Precision `0.9559`, Recall `1.000`, F1 `0.9774`)
  - `Local Outlier Factor` (`novelty=True`): Test anomaly rate `45.16%` (Precision `0.9286`, Recall `1.000`, F1 `0.9630`)

---

## 🔌 Backend Integration (`MaintHub`)

The exported models are independent of the React Native frontend and BLE transport. To serve real-time ML predictions from `backend/src/routes/sensor.routes.js` (`POST /api/sensors/ingest`):

1. Load `models/machine_health_classifier.pkl`, `models/anomaly_detection_model.pkl`, `models/preprocessing_pipeline.pkl`, `models/health_score_config.json`, and `models/feature_columns.json` in a Python microservice (e.g., FastAPI `/predict`) using the `predict_machine_health(sensor_data)` function from Section 17.
2. Call that service from `POST /api/sensors/ingest` after validating the incoming ESP32 JSON packet and before saving to MongoDB / broadcasting over Socket.IO (`telemetry:stream`).
3. Collect longitudinal labeled sensor + maintenance work-order logs from real factory runs in MongoDB, export to CSV/Excel, and re-run `MaintHub_Machine_Health_Prediction.ipynb` with `DATASET_PATH` set to your real dataset.
