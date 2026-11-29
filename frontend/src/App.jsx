
import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_AUTOPULSE_API_URL;

function formatValue(value, digits = 1) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : String(value);
}

function formatTimestamp(value) {
  if (!value) return "No timestamp available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function normalizeResponse(payload) {
  let data = payload;

  // Some integrations return the Lambda proxy response as an outer object.
  if (data && typeof data.body === "string") {
    try {
      data = JSON.parse(data.body);
    } catch {
      throw new Error("The API returned an unreadable response body.");
    }
  } else if (data && data.body && typeof data.body === "object") {
    data = data.body;
  }

  const reading = data?.reading ?? data?.Item ?? data;

  if (!reading || typeof reading !== "object") {
    throw new Error("The API response did not contain a vehicle reading.");
  }

  return reading;
}

function getSeverityClass(severity) {
  const value = String(severity ?? "INFO").toUpperCase();

  if (value === "CRITICAL") return "critical";
  if (value === "WARNING") return "warning";
  return "info";
}

function getPredictionClass(prediction) {
  const value = String(prediction ?? "").toUpperCase();

  if (value.includes("FAILURE") || value.includes("CRITICAL")) {
    return "danger";
  }

  if (value.includes("WARNING") || value.includes("RISK")) {
    return "caution";
  }

  if (value.includes("NORMAL") || value.includes("HEALTHY")) {
    return "healthy";
  }

  return "neutral";
}

function getReadingStatus(reading) {
  const alerts = Array.isArray(reading?.maintenanceAlerts)
    ? reading.maintenanceAlerts
    : [];

  if (alerts.some((alert) => String(alert.severity).toUpperCase() === "CRITICAL")) {
    return {
      label: "Critical attention required",
      className: "critical",
      description: "One or more simulated readings crossed a critical threshold.",
    };
  }

  if (alerts.some((alert) => String(alert.severity).toUpperCase() === "WARNING")) {
    return {
      label: "Maintenance attention required",
      className: "warning",
      description: "Review the warning alerts and recommended actions.",
    };
  }

  return {
    label: "No active threshold alerts",
    className: "healthy",
    description: "No critical or warning maintenance alerts were reported for this reading.",
  };
}

function MetricCard({ icon, label, value, unit, note, accent = "" }) {
  return (
    <article className={`metric-card ${accent}`}>
      <div className="metric-top">
        <span className="metric-icon" aria-hidden="true">{icon}</span>
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </div>
      <div className="metric-note">{note}</div>
    </article>
  );
}

function LevelBar({ label, value, unit = "%", inverse = false }) {
  const parsed = Number(value);
  const valid = value !== undefined && value !== null && Number.isFinite(parsed);
  const width = valid ? Math.min(100, Math.max(0, parsed)) : 0;

  let state = "normal";

  if (valid) {
    if (inverse ? parsed >= 90 : parsed < 25) state = "low";
    else if (inverse ? parsed >= 75 : parsed < 40) state = "medium";
  }

  return (
    <div className="level-item">
      <div className="level-heading">
        <span>{label}</span>
        <strong>{valid ? `${formatValue(parsed, 0)}${unit}` : "--"}</strong>
      </div>
      <div
        className="level-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valid ? width : undefined}
      >
        <div className={`level-fill ${state}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function App() {
  const [reading, setReading] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastFetched, setLastFetched] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");

  const fetchLatestReading = useCallback(async () => {
    if (!API_URL) {
      setError(
        "API URL is missing. Add VITE_AUTOPULSE_API_URL to frontend/.env.local and restart Vite."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      const rawText = await response.text();
      let payload;

      try {
        payload = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          `The API returned a non-JSON response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        const message =
          payload?.message ||
          payload?.error ||
          `API request failed with HTTP ${response.status}.`;
        throw new Error(message);
      }

      const latestReading = normalizeResponse(payload);

      if (
        latestReading?.message &&
        !latestReading?.vehicleId &&
        !latestReading?.rpm
      ) {
        throw new Error(
          latestReading.message || "No vehicle reading was found in the API response."
        );
      }

      setReading(latestReading);
      setLastFetched(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the latest vehicle reading."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLatestReading();
  }, [fetchLatestReading]);

  const alerts = useMemo(() => {
    return Array.isArray(reading?.maintenanceAlerts)
      ? reading.maintenanceAlerts
      : [];
  }, [reading]);

  const prediction = reading?.prediction ?? "NOT AVAILABLE";
  const probabilities = reading?.predictionProbabilities ?? {};
  const vehicleStatus = getReadingStatus(reading);
  const tyrePressures = reading?.tyre_pressure_psi ?? {};

  const criticalCount = alerts.filter(
    (alert) => String(alert.severity).toUpperCase() === "CRITICAL"
  ).length;

  const warningCount = alerts.filter(
    (alert) => String(alert.severity).toUpperCase() === "WARNING"
  ).length;

  const infoCount = alerts.filter(
    (alert) => String(alert.severity).toUpperCase() === "INFO"
  ).length;

  const navigation = [
    { id: "overview", icon: "▦", label: "Overview" },
    { id: "sensors", icon: "⌁", label: "Vehicle sensors" },
    { id: "maintenance", icon: "⚙", label: "Maintenance" },
    { id: "ml", icon: "◈", label: "ML diagnostics" },
  ];

  function navigateTo(section) {
    setActiveSection(section);

    const element = document.getElementById(section);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <div className="brand-name">AutoPulse</div>
            <div className="brand-caption">VEHICLE INTELLIGENCE</div>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? "active" : ""}`}
              onClick={() => navigateTo(item.id)}
              type="button"
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {item.id === "maintenance" && alerts.length > 0 && (
                <span className="nav-count">{alerts.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="connection-card">
          <span className="connection-dot" />
          <div>
            <strong>AWS connection</strong>
            <span>Fetches latest stored reading</span>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="footer-mark">AP</div>
          <div>
            <strong>AutoPulse Demo</strong>
            <span>Cloud diagnostics prototype</span>
          </div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Vehicle overview</strong>
          </div>

          <div className="topbar-right">
            <span className="environment-tag">
              <span className="environment-dot" />
              AWS CLOUD
            </span>
            <button
              className="refresh-button"
              type="button"
              onClick={fetchLatestReading}
              disabled={loading}
            >
              <span className={loading ? "refresh-icon spinning" : "refresh-icon"}>
                ↻
              </span>
              {loading ? "Refreshing..." : "Refresh data"}
            </button>
          </div>
        </header>

        <div className="page-container">
          <section className="page-heading">
            <div>
              <div className="eyebrow">REAL-TIME VEHICLE HEALTH MONITORING</div>
              <h1>Vehicle overview</h1>
              <p className="page-subtitle">
                Monitor simulated ECU readings, model output, and maintenance alerts.
              </p>
            </div>

            <div className="vehicle-chip">
              <div className="vehicle-chip-icon">▰</div>
              <div>
                <span>ACTIVE VEHICLE</span>
                <strong>{reading?.vehicleId ?? "AP-001"}</strong>
              </div>
            </div>
          </section>

          {error && (
            <div className="error-banner" role="alert">
              <span className="error-icon">!</span>
              <div>
                <strong>Unable to load vehicle data</strong>
                <p>{error}</p>
                <span>
                  Check the API URL, API Gateway CORS settings, and whether a
                  reading has been saved to DynamoDB.
                </span>
              </div>
              <button type="button" onClick={fetchLatestReading}>
                Try again
              </button>
            </div>
          )}

          <section className={`health-banner ${vehicleStatus.className}`}>
            <div className="health-status-icon">
              {vehicleStatus.className === "healthy"
                ? "✓"
                : vehicleStatus.className === "critical"
                  ? "!"
                  : "⚠"}
            </div>
            <div className="health-banner-copy">
              <span className="health-overline">LATEST READING STATUS</span>
              <h2>{vehicleStatus.label}</h2>
              <p>{vehicleStatus.description}</p>
            </div>
            <div className="health-banner-meta">
              <span>VEHICLE ID</span>
              <strong>{reading?.vehicleId ?? "AP-001"}</strong>
              <span className="health-meta-divider" />
              <span>READING TIMESTAMP</span>
              <strong>{formatTimestamp(reading?.timestamp)}</strong>
            </div>
          </section>

          <section className="section-block" id="sensors">
            <div className="section-heading">
              <div>
                <h2>Vehicle telemetry</h2>
                <p>Latest values returned by the AWS vehicle-reading API</p>
              </div>
              <span className="section-tag">SIMULATED DATA</span>
            </div>

            <div className="metrics-grid">
              <MetricCard
                icon="↗"
                label="Engine RPM"
                value={reading ? formatValue(reading.rpm, 0) : "--"}
                unit="rpm"
                note="Engine speed"
                accent="accent-blue"
              />
              <MetricCard
                icon="♨"
                label="Engine temperature"
                value={reading ? formatValue(reading.engine_temp_c) : "--"}
                unit="°C"
                note="Thermal reading"
                accent="accent-orange"
              />
              <MetricCard
                icon="ϟ"
                label="Battery voltage"
                value={reading ? formatValue(reading.battery_v, 2) : "--"}
                unit="V"
                note="Electrical system"
                accent="accent-purple"
              />
              <MetricCard
                icon="◉"
                label="Brake pressure"
                value={reading ? formatValue(reading.brake_pressure_bar) : "--"}
                unit="bar"
                note={`Brake status: ${reading?.brake_status ?? "--"}`}
                accent="accent-green"
              />
              <MetricCard
                icon="↔"
                label="Steering angle"
                value={reading ? formatValue(reading.steering_angle_deg) : "--"}
                unit="°"
                note="Steering position"
                accent="accent-blue"
              />
              <MetricCard
                icon="⟳"
                label="Steering torque"
                value={reading ? formatValue(reading.steering_torque_nm) : "--"}
                unit="Nm"
                note="Steering effort"
                accent="accent-purple"
              />
              <MetricCard
                icon="➤"
                label="Vehicle speed"
                value={reading ? formatValue(reading.vehicle_speed_kmph) : "--"}
                unit="km/h"
                note="Simulated vehicle speed"
                accent="accent-green"
              />
              <MetricCard
                icon="◷"
                label="Maintenance alerts"
                value={reading ? String(reading.maintenanceAlertCount ?? alerts.length) : "--"}
                unit=""
                note={`${criticalCount} critical · ${warningCount} warning`}
                accent="accent-orange"
              />
            </div>
          </section>

          <div className="content-grid">
            <section className="panel maintenance-panel" id="maintenance">
              <div className="panel-heading">
                <div>
                  <div className="panel-kicker">PREVENTIVE MAINTENANCE</div>
                  <h2>Component health</h2>
                  <p>Simulated maintenance indicators from the latest reading</p>
                </div>
                <span className="panel-icon">⚙</span>
              </div>

              <div className="levels-list">
                <LevelBar
                  label="Engine oil life"
                  value={reading?.oil_life_percent}
                />
                <LevelBar
                  label="Brake-fluid level"
                  value={reading?.brake_fluid_level_percent}
                />
                <LevelBar
                  label="Coolant level"
                  value={reading?.coolant_level_percent}
                />
              </div>

              <div className="subsection-heading">
                <h3>Tyre pressure</h3>
                <span>PSI</span>
              </div>

              <div className="tyre-grid">
                {[
                  ["front_left", "Front left"],
                  ["front_right", "Front right"],
                  ["rear_left", "Rear left"],
                  ["rear_right", "Rear right"],
                ].map(([key, label]) => {
                  const pressure = tyrePressures[key];
                  const valid = pressure !== undefined && pressure !== null;
                  const numericPressure = Number(pressure);
                  let pressureClass = "pressure-normal";

                  if (valid && numericPressure < 25) {
                    pressureClass = "pressure-critical";
                  } else if (
                    valid &&
                    (numericPressure < 28 || numericPressure > 36)
                  ) {
                    pressureClass = "pressure-warning";
                  }

                  return (
                    <div className="tyre-card" key={key}>
                      <div className="tyre-symbol">◉</div>
                      <div>
                        <span>{label}</span>
                        <strong className={pressureClass}>
                          {valid ? `${formatValue(pressure, 1)} PSI` : "--"}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="prototype-note">
                <span>ⓘ</span>
                <p>
                  These are synthetic prototype values. Confirm actual vehicle
                  specifications and sensor data before using thresholds on a real vehicle.
                </p>
              </div>
            </section>

            <section className="panel ml-panel" id="ml">
              <div className="panel-heading">
                <div>
                  <div className="panel-kicker">MACHINE LEARNING</div>
                  <h2>Predictive diagnostics</h2>
                  <p>Output from the existing exported Random Forest model</p>
                </div>
                <span className="panel-icon">◈</span>
              </div>

              <div className={`prediction-card ${getPredictionClass(prediction)}`}>
                <div className="prediction-card-top">
                  <span>MODEL CLASSIFICATION</span>
                  <span className="model-status-dot" />
                </div>
                <div className="prediction-result">{String(prediction).replaceAll("_", " ")}</div>
                <div className="prediction-model">
                  {reading?.mlModel ?? "Random Forest model"}
                </div>
              </div>

              <div className="subsection-heading probability-heading">
                <h3>Class probabilities</h3>
                <span>MODEL OUTPUT</span>
              </div>

              {Object.keys(probabilities).length > 0 ? (
                <div className="probability-list">
                  {Object.entries(probabilities).map(([name, rawValue]) => {
                    const numeric = Number(rawValue);
                    const percent = numeric <= 1 ? numeric * 100 : numeric;

                    return (
                      <div className="probability-item" key={name}>
                        <div className="probability-label">
                          <span>{String(name).replaceAll("_", " ")}</span>
                          <strong>{formatValue(percent, 1)}%</strong>
                        </div>
                        <div className="probability-track">
                          <div
                            className="probability-fill"
                            style={{
                              width: `${Math.min(100, Math.max(0, percent))}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state compact-empty">
                  <span className="empty-state-icon">◈</span>
                  <p>Model probabilities will appear when included in the API response.</p>
                </div>
              )}

              <div className="model-footer">
                <div>
                  <span className="model-footer-label">PROCESSING STATUS</span>
                  <strong>{reading?.processingStatus ?? "--"}</strong>
                </div>
                <div>
                  <span className="model-footer-label">MODEL</span>
                  <strong>Random Forest</strong>
                </div>
              </div>

              <div className="prototype-note">
                <span>ⓘ</span>
                <p>
                  Model output is a prototype classification, not a confirmed
                  fault or a validated forecast of when a component will fail.
                </p>
              </div>
            </section>
          </div>

          <section className="panel alerts-panel">
            <div className="panel-heading alerts-heading">
              <div>
                <div className="panel-kicker">DIAGNOSTIC EVENTS</div>
                <h2>Maintenance alerts</h2>
                <p>Recommended actions generated for the latest saved reading</p>
              </div>
              <span className="alert-total">
                {reading ? alerts.length : "--"}{" "}
                {alerts.length === 1 ? "ALERT" : "ALERTS"}
              </span>
            </div>

            <div className="alert-summary">
              <div className="alert-summary-item">
                <span className="summary-dot critical-dot" />
                <span>Critical</span>
                <strong>{reading ? criticalCount : "--"}</strong>
              </div>
              <div className="alert-summary-item">
                <span className="summary-dot warning-dot" />
                <span>Warning</span>
                <strong>{reading ? warningCount : "--"}</strong>
              </div>
              <div className="alert-summary-item">
                <span className="summary-dot info-dot" />
                <span>Info</span>
                <strong>{reading ? infoCount : "--"}</strong>
              </div>
            </div>

            {!reading && loading ? (
              <div className="empty-state">
                <div className="loading-spinner" />
                <p>Loading the latest vehicle reading...</p>
              </div>
            ) : alerts.length > 0 ? (
              <div className="alerts-list">
                {alerts.map((alert, index) => (
                  <article
                    className="alert-item"
                    key={`${alert.component ?? "component"}-${alert.title ?? "alert"}-${index}`}
                  >
                    <div className={`alert-severity-icon ${getSeverityClass(alert.severity)}`}>
                      {String(alert.severity).toUpperCase() === "CRITICAL"
                        ? "!"
                        : String(alert.severity).toUpperCase() === "WARNING"
                          ? "⚠"
                          : "i"}
                    </div>

                    <div className="alert-main">
                      <div className="alert-title-row">
                        <h3>{alert.title ?? "Maintenance notification"}</h3>
                        <span className={`severity-pill ${getSeverityClass(alert.severity)}`}>
                          {alert.severity ?? "INFO"}
                        </span>
                      </div>
                      <div className="alert-component">{alert.component ?? "Vehicle"}</div>
                      <p className="alert-reason">
                        {alert.reason ?? "Review the latest simulated vehicle reading."}
                      </p>

                      {alert.recommendedAction && (
                        <div className="recommended-action">
                          <strong>Recommended action</strong>
                          <p>{alert.recommendedAction}</p>
                        </div>
                      )}

                      {alert.estimatedServiceWindow && (
                        <div className="service-window">
                          <span>◷</span>
                          Suggested response: {alert.estimatedServiceWindow}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">✓</div>
                <h3>{reading ? "No maintenance alerts" : "No reading loaded"}</h3>
                <p>
                  {reading
                    ? "No alerts were returned for this simulated vehicle reading. This does not guarantee that a real vehicle is fault-free."
                    : "Refresh the dashboard after confirming that a reading exists in DynamoDB."}
                </p>
              </div>
            )}
          </section>

          <footer className="page-footer">
            <div>
              <span className="footer-pulse" />
              <span>AutoPulse cloud diagnostics</span>
            </div>
            <span>
              {lastFetched
                ? `Last fetched ${lastFetched.toLocaleTimeString()}`
                : "Waiting for API response"}
            </span>
            <span>Prototype · Synthetic vehicle data</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
