<div align="center">

# 🚗 AutoPulse
### Cloud-Based Vehicle Intelligence & Predictive Maintenance System

[![AWS Serverless](https://img.shields.io/badge/AWS-Lambda%20%7C%20DynamoDB%20%7C%20API%20Gateway-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](#system-architecture)
[![Python](https://img.shields.io/badge/Python-3.x%20%7C%20Scikit--Learn-3776AB?style=for-the-badge&logo=python&logoColor=white)](#how-it-works)
[![React](https://img.shields.io/badge/React-Vite%20Dashboard-61DAFB?style=for-the-badge&logo=react&logoColor=black)](#dashboard-views--output-screenshots)
[![Status](https://img.shields.io/badge/Capstone-Batch%2013%20%7C%20KLEF-2EA44F?style=for-the-badge)](#team--project-identity-batch-13)

*Moving from reactive breakdown repairs to proactive, cloud-connected vehicle health monitoring.*

</div>

---

## 📌 Overview

Traditional vehicle diagnostics rely on reactive warning lights or manual workshop inspections after a fault has already escalated. **AutoPulse** demonstrates an end-to-end, zero-idle-cost serverless prototype that simulates **13 ECU telemetry parameters**, evaluates overall vehicle risk using an embedded **150-tree Random Forest classifier**, generates human-readable **component maintenance alerts**, persists records in **Amazon DynamoDB**, and visualizes real-time diagnostics on a **React + Vite** dashboard.

> **Scope Note:** All telemetry in this prototype is synthetically generated for test vehicle `AP-001` in AWS region `ap-southeast-2` (Sydney). No physical OBD-II hardware or live road telemetry is connected in the current release.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph WritePath["Write Path (Manual Trigger)"]
        A["Python Simulator<br/>(13 ECU Parameters)"] --> B["AWS Lambda<br/>AutoPulseSimulator"]
        B --> C["Random Forest<br/>(150 Trees)"]
        B --> D["Rule Engine<br/>(Threshold Alerts)"]
        C --> E[("Amazon DynamoDB<br/>AutoPulseReadings")]
        D --> E
    end

    subgraph ReadPath["Read Path (User Refresh)"]
        E --> F["AWS Lambda<br/>AutoPulseReadAPI"]
        F --> G["API Gateway<br/>GET /vehicle/latest"]
        G --> H["React + Vite<br/>4-View Dashboard"]
    end
```

---

## ⚙️ How It Works

### 1️⃣ Write Path: Simulation, ML Inference & Persistence
```mermaid
sequenceDiagram
    autonumber
    actor Op as Operator
    participant Sim as AutoPulseSimulator<br/>(AWS Lambda)
    participant RF as Random Forest<br/>(150 Trees)
    participant Rule as Rule Engine
    participant DB as DynamoDB<br/>(AutoPulseReadings)

    Op->>Sim: Invoke ManualVehicleTest (AP-001)
    Sim->>Sim: Generate 13 ECU telemetry parameters
    Sim->>RF: Pass 13-feature vector
    RF-->>Sim: Overall condition (NORMAL / WARNING / FAILURE_RISK) + probabilities
    Sim->>Rule: Check component thresholds
    Rule-->>Sim: Structured alerts (severity, reason, action, window)
    Sim->>DB: PutItem (PK: vehicleId, SK: ISO-8601 timestamp)
    DB-->>Sim: Stored (HTTP 200)
```

### 2️⃣ Read Path: API Retrieval & Dashboard Refresh
```mermaid
sequenceDiagram
    autonumber
    actor User as Dashboard User
    participant UI as React + Vite<br/>(4-View Dashboard)
    participant API as API Gateway<br/>(AutoPulseAPI)
    participant Read as AutoPulseReadAPI<br/>(AWS Lambda)
    participant DB as DynamoDB<br/>(AutoPulseReadings)

    User->>UI: Click "Refresh"
    UI->>API: GET /vehicle/latest?vehicleId=AP-001
    API->>Read: Forward proxy request
    Read->>DB: Query latest timestamp for AP-001
    DB-->>Read: Return newest CDR v2 item
    Read->>Read: Convert Decimal values to JSON numbers
    Read-->>API: JSON payload + CORS headers (HTTP 200)
    API-->>UI: Return telemetry & alerts
    UI-->>User: Render Overview, Sensors, Maintenance & ML Diagnostics
```

<details>
<summary><b>🔍 Click to inspect a sample CDR v2 JSON telemetry payload (Test Case TC-01)</b></summary>

```json
{
  "vehicleId": "AP-001",
  "timestamp": "2026-11-22T10:29:30.964933+00:00",
  "rpm": 1937,
  "engine_temp_c": 112.95,
  "battery_v": 13.82,
  "brake_pressure_bar": 77.1,
  "brake_status": "NORMAL",
  "steering_angle_deg": -6.14,
  "steering_torque_nm": 6.86,
  "vehicle_speed_kmph": 58.29,
  "tyre_pressure_psi": {
    "front_left": 25.0,
    "front_right": 33.6,
    "rear_left": 26.2,
    "rear_right": 24.5
  },
  "oil_life_percent": 42,
  "brake_fluid_level_percent": 54,
  "coolant_level_percent": 49,
  "predictionProbabilities": {
    "WARNING": 87.04,
    "NORMAL": 7.95,
    "FAILURE_RISK": 5.0
  },
  "maintenanceAlertCount": 5,
  "processingStatus": "READY_FOR_CLOUD"
}
```

</details>

---

## 🖥️ Dashboard Views & Output Screenshots

The **AutoPulse Vehicle Intelligence** frontend organizes telemetry into four interactive views:
* **Overview:** 8 high-level KPI cards and overall vehicle health banner.
* **Vehicle Sensors:** Live 13-parameter ECU breakdown and 4-wheel tyre pressure grid.
* **Maintenance:** Fluid health bars and prioritized `CRITICAL` / `WARNING` / `INFO` component alerts.
* **ML Diagnostics:** 150-tree Random Forest predicted class and probability distribution bars.

<div align="center">
  <img src="OUTPUT%20SCREENSHOTS/Screenshot%202026-10-19%20101841.png" alt="AutoPulse Vehicle Overview Dashboard" width="48%" />
  <img src="OUTPUT%20SCREENSHOTS/Screenshot%202026-10-19%20101849.png" alt="AutoPulse Sensors and Maintenance View" width="48%" />
  <br/><br/>
  <img src="OUTPUT%20SCREENSHOTS/Screenshot%202026-10-19%20110330.png" alt="DynamoDB Persistence Verification" width="48%" />
  <img src="OUTPUT%20SCREENSHOTS/Screenshot%202026-10-29%20140222.png" alt="AWS Lambda Execution Verification" width="48%" />
</div>

---

## 📊 Observed Prototype Metrics

| Metric | Observed Value | Notes |
| :--- | :--- | :--- |
| **Warm Lambda Duration** | `360.05 ms` | Well within `< 500 ms` target (`TC-01`) |
| **Cold-Start Init Time** | `496.70 ms` | Total billed duration `857 ms` |
| **Peak Memory Usage** | `105 MB / 128 MB` | `82%` utilization with embedded `rf_model.json` |
| **Average Record Size** | `904.17 Bytes` | Stored in on-demand DynamoDB (`ap-southeast-2`) |
| **API Response** | `HTTP 200 OK` | `GET /vehicle/latest?vehicleId=AP-001` with CORS |

---

## 🚀 Local Frontend Setup

```bash
# 1. Navigate to the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Configure your API Gateway endpoint in .env
echo "VITE_API_BASE_URL=[https://1o8hbd9jq1.execute-api.ap-southeast-2.amazonaws.com/prod](https://1o8hbd9jq1.execute-api.ap-southeast-2.amazonaws.com/prod)" > .env

# 4. Start the local development server
npm run dev
```

---

## 📂 Repository Structure

```text
Autopulse/
├── backend/                # AWS Lambda simulator & read-API handler source code
├── frontend/               # React + Vite single-page dashboard application
├── OUTPUT SCREENSHOTS/     # AWS Lambda, DynamoDB, and Dashboard UI verification captures
└── ProjectReport/          # Final B.Tech Capstone Report & documentation
```

---

## 👥 Team & Project Identity (Batch 13)

* **Institution:** Koneru Lakshmaiah Education Foundation (KLEF), Department of CSE
* **Specialization:** AI and Autonomous Systems | **Cluster:** Cluster A – Software Systems Engineering
* **Supervisor:** Dr. K. RajyaLakshmi, Assistant Professor

| Name | Roll Number | Key Contributions |
| :--- | :--- | :--- |
| **B. Sumanth** *(Team Lead)* | `2300030061` | System Architecture, `AutoPulseSimulator` Lambda, 13-Param Telemetry, DynamoDB Schema |
| **S. Sai Datta Kiran** | `2300030654` | Synthetic Dataset, 150-Tree Random Forest (`rf_model.json`), `AutoPulseReadAPI`, API Gateway |
| **Ch. Neelakshi Sravya** | `2300032735` | React + Vite UI/UX, Overview KPIs, Vehicle Sensors View, REST Integration |
| **R. Mahima Varshini** | `2300031837` | Maintenance View, Health Indicators, ML Diagnostics Visuals, Testing (`TC-01`–`TC-04`) |
