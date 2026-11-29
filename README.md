<div align="center">

# 🚗 AutoPulse
### Cloud-Based Vehicle Intelligence & Predictive Maintenance System

[![AWS Serverless](https://img.shields.io/badge/AWS-Lambda%20%7C%20DynamoDB%20%7C%20API%20Gateway-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](#architecture)
[![Python](https://img.shields.io/badge/Python-3.x%20%7C%20Scikit--Learn-3776AB?style=for-the-badge&logo=python&logoColor=white)](#machine-learning--rule-engine)
[![React](https://img.shields.io/badge/React-Vite%20Dashboard-61DAFB?style=for-the-badge&logo=react&logoColor=black)](#dashboard-views)
[![Status](https://img.shields.io/badge/Capstone-Batch%2013%20%7C%20KLEF-2EA44F?style=for-the-badge)](#team--project-identity)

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
        A["🐍 Python Simulator\n(13 ECU Parameters)"] --> B["⚡ AWS Lambda\nAutoPulseSimulator"]
        B --> C["🌲 Random Forest\n(150 Trees)"]
        B --> D["📏 Rule Engine\n(Threshold Alerts)"]
        C & D --> E[("🗄️ Amazon DynamoDB\nAutoPulseReadings")]
    end

    subgraph ReadPath["Read Path (User Refresh)"]
        E --> F["⚡ AWS Lambda\nAutoPulseReadAPI"]
        F --> G["🌐 API Gateway\nGET /vehicle/latest"]
        G --> H["📊 React + Vite\n4-View Dashboard"]
    end


    ⚙️ How It Works
Telemetry Simulation (AutoPulseSimulator Lambda): Generates a structured 13-parameter ECU snapshot (rpm, engine_temp_c, battery_v, brake_pressure_bar, brake_status, steering_angle_deg, steering_torque_nm, vehicle_speed_kmph, 4-wheel tyre_pressure_psi, oil_life_percent, brake_fluid_level_percent, coolant_level_percent).

Hybrid ML + Rule Inference:

150-Tree Random Forest (rf_model.json): Evaluates the full 13-feature vector in-memory to predict overall vehicle condition (NORMAL, WARNING, or FAILURE_RISK) with normalized class probabilities.

Deterministic Rule Engine: Evaluates individual subsystem thresholds to produce actionable alerts with severity, reason, recommendedAction, and estimatedServiceWindow.

Cloud Persistence (AutoPulseReadings): Stores each timestamped JSON record in DynamoDB (PK: vehicleId, SK: timestamp).

REST API & Dashboard (AutoPulseReadAPI + React): Converts DynamoDB Decimal values to standard JSON over GET /vehicle/latest?vehicleId=AP-001 and renders four dedicated views on manual refresh.

JSON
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
🖥️ Dashboard Views & Output Screenshots
The AutoPulse Vehicle Intelligence frontend organizes telemetry into four interactive views:

Overview: 8 high-level KPI cards and overall vehicle health banner.

Vehicle Sensors: Live 13-parameter ECU breakdown and 4-wheel tyre pressure grid.

Maintenance: Fluid health bars and prioritized CRITICAL / WARNING / INFO component alerts.

ML Diagnostics: 150-tree Random Forest predicted class and probability distribution bars.

📊 Observed Prototype Metrics
Metric	Observed Value	Notes
Warm Lambda Duration	360.05 ms	Well within < 500 ms target (TC-01)
Cold-Start Init Time	496.70 ms	Total billed duration 857 ms
Peak Memory Usage	105 MB / 128 MB	82% utilization with embedded rf_model.json
Average Record Size	904.17 Bytes	Stored in on-demand DynamoDB (ap-southeast-2)
API Response	HTTP 200 OK	GET /vehicle/latest?vehicleId=AP-001 with CORS
🚀 Local Frontend Setup
Bash
# 1. Navigate to the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Configure your API Gateway endpoint in .env
echo "VITE_API_BASE_URL=[https://1o8hbd9jq1.execute-api.ap-southeast-2.amazonaws.com/prod](https://1o8hbd9jq1.execute-api.ap-southeast-2.amazonaws.com/prod)" > .env

# 4. Start the local development server
npm run dev
📂 Repository Structure
Plaintext
Autopulse/
├── backend/                # AWS Lambda simulator & read-API handler source code
├── frontend/               # React + Vite single-page dashboard application
├── OUTPUT SCREENSHOTS/     # AWS Lambda, DynamoDB, and Dashboard UI verification captures
└── ProjectReport/          # Final B.Tech Capstone Report & documentation
👥 Team & Project Identity (Batch 13)
Institution: Koneru Lakshmaiah Education Foundation (KLEF), Department of CSE

Specialization: AI and Autonomous Systems | Cluster: Cluster A – Software Systems Engineering

Supervisor: Dr. K. RajyaLakshmi, Assistant Professor

Name	Roll Number	Key Contributions
B. Sumanth (Team Lead)	2300030061	System Architecture, AutoPulseSimulator Lambda, 13-Param Telemetry, DynamoDB Schema
S. Sai Datta Kiran	2300030654	Synthetic Dataset, 150-Tree Random Forest (rf_model.json), AutoPulseReadAPI, API Gateway
Ch. Neelakshi Sravya	2300032735	React + Vite UI/UX, Overview KPIs, Vehicle Sensors View, REST Integration
R. Mahima Varshini	2300031837	Maintenance View, Health Indicators, ML Diagnostics Visuals, Testing (TC-01–TC-04)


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

 Dashboard Views & Output ScreenshotsThe AutoPulse Vehicle Intelligence frontend organizes telemetry into four interactive views:Overview: 8 high-level KPI cards and overall vehicle health banner.Vehicle Sensors: Live 13-parameter ECU breakdown and 4-wheel tyre pressure grid.Maintenance: Fluid health bars and prioritized CRITICAL / WARNING / INFO component alerts.ML Diagnostics: 150-tree Random Forest predicted class and probability distribution bars.📊 Observed Prototype MetricsMetricObserved ValueNotesWarm Lambda Duration360.05 msWell within < 500 ms target (TC-01)Cold-Start Init Time496.70 msTotal billed duration 857 msPeak Memory Usage105 MB / 128 MB82% utilization with embedded rf_model.jsonAverage Record Size904.17 BytesStored in on-demand DynamoDB (ap-southeast-2)API ResponseHTTP 200 OKGET /vehicle/latest?vehicleId=AP-001 with CORS

  Team & Project Identity (Batch 13)Institution: Koneru Lakshmaiah Education Foundation (KLEF), Department of CSESpecialization: AI and Autonomous Systems | Cluster: Cluster A – Software Systems EngineeringSupervisor: Dr. K. RajyaLakshmi, Assistant ProfessorNameRoll NumberKey ContributionsB. Sumanth (Team Lead)2300030061System Architecture, AutoPulseSimulator Lambda, 13-Param Telemetry, DynamoDB SchemaS. Sai Datta Kiran2300030654Synthetic Dataset, 150-Tree Random Forest (rf_model.json), AutoPulseReadAPI, API GatewayCh. Neelakshi Sravya2300032735React + Vite UI/UX, Overview KPIs, Vehicle Sensors View, REST IntegrationR. Mahima Varshini2300031837Maintenance View, Health Indicators, ML Diagnostics Visuals, Testing (TC-01–TC-04)
