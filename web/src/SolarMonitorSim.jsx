import { useCallback, useEffect, useRef, useState } from "react";
import "./SolarMonitorSim.css";

/* ── Sensor Slider Component ── */
function SensorSlider({ label, unit, value, onChange, min, max, step, icon, color, faultThreshold, faultDirection }) {
  const isFault = faultDirection === "below" ? value < faultThreshold : value > faultThreshold;
  return (
    <div className={`sms-sensor ${isFault ? "sms-fault" : ""}`}>
      <div className="sms-sensor-header">
        <span className="sms-sensor-icon">{icon}</span>
        <div className="sms-sensor-info">
          <span className="sms-sensor-label">{label}</span>
          <span className="sms-sensor-value" style={{ color: isFault ? "#ef4444" : color }}>
            {value.toFixed(1)} <small>{unit}</small>
          </span>
        </div>
        {isFault && <span className="sms-fault-badge">FAULT</span>}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="sms-slider"
        style={{ accentColor: isFault ? "#ef4444" : color }}
      />
      <div className="sms-slider-labels">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

/* ── LCD Display Component ── */
function LCDDisplay({ lines }) {
  return (
    <div className="sms-lcd">
      <div className="sms-lcd-header">16×2 I2C LCD</div>
      <div className="sms-lcd-screen">
        <div className="sms-lcd-row">
          {lines[0].padEnd(16).split("").map((ch, i) => (
            <span key={i} className={`sms-lcd-char ${ch !== " " ? "on" : ""}`}>{ch === " " ? "\u00A0" : ch}</span>
          ))}
        </div>
        <div className="sms-lcd-row">
          {lines[1].padEnd(16).split("").map((ch, i) => (
            <span key={i} className={`sms-lcd-char ${ch !== " " ? "on" : ""}`}>{ch === " " ? "\u00A0" : ch}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Traffic Light Component ── */
function TrafficLight({ green, red, buzzer }) {
  return (
    <div className="sms-traffic">
      <div className="sms-traffic-label">Indicators</div>
      <div className="sms-traffic-light">
        <div className={`sms-led ${green ? "sms-led-green on" : "sms-led-green"}`}>
          <span className="sms-led-text">OK</span>
        </div>
        <div className={`sms-led ${red ? "sms-led-red on" : "sms-led-red"}`}>
          <span className="sms-led-text">!</span>
        </div>
      </div>
      <div className={`sms-buzzer ${buzzer ? "active" : ""}`}>
        <span className="sms-buzzer-icon">{buzzer ? "■" : "□"}</span>
        <span>{buzzer ? "BUZZER ON" : "BUZZER OFF"}</span>
      </div>
    </div>
  );
}

/* ── ESP32 Chip Visual ── */
function ESP32Chip({ pins }) {
  return (
    <div className="sms-esp32">
      <div className="sms-esp32-body">
        <div className="sms-esp32-text">ESP32</div>
        <div className="sms-esp32-text-sub">DevKitC</div>
        <div className="sms-esp32-pins-left">
          {pins.filter(p => p.side === "left").map(p => (
            <div key={p.name} className={`sms-pin ${p.active ? "active" : ""}`} title={`${p.name}: ${p.value}`}>
              <span className="sms-pin-label">{p.name}</span>
              <span className="sms-pin-dot" />
            </div>
          ))}
        </div>
        <div className="sms-esp32-pins-right">
          {pins.filter(p => p.side === "right").map(p => (
            <div key={p.name} className={`sms-pin ${p.active ? "active" : ""}`} title={`${p.name}: ${p.value}`}>
              <span className="sms-pin-dot" />
              <span className="sms-pin-label">{p.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Main Simulation Component ── */
export default function SolarMonitorSim() {
  const [solarV, setSolarV] = useState(18.5);
  const [solarI, setSolarI] = useState(3.2);
  const [batteryV, setBatteryV] = useState(12.8);
  const [chargeI, setChargeI] = useState(2.1);
  const [rain, setRain] = useState(5);
  const [temperature, setTemperature] = useState(32);
  const [autoSim, setAutoSim] = useState(false);
  const [lcdPage, setLcdPage] = useState(0);
  const [time, setTime] = useState(0);
  const simRef = useRef(null);

  // Auto-simulation
  useEffect(() => {
    if (!autoSim) return;
    const interval = setInterval(() => {
      setSolarV(prev => Math.max(0, Math.min(30, prev + (Math.random() - 0.5) * 2)));
      setSolarI(prev => Math.max(0, Math.min(10, prev + (Math.random() - 0.5) * 0.5)));
      setBatteryV(prev => Math.max(10, Math.min(16, prev + (Math.random() - 0.5) * 0.3)));
      setChargeI(prev => Math.max(0, Math.min(5, prev + (Math.random() - 0.5) * 0.3)));
      setRain(prev => Math.max(0, Math.min(100, prev + (Math.random() - 0.5) * 3)));
      setTemperature(prev => Math.max(15, Math.min(80, prev + (Math.random() - 0.5) * 1.5)));
      setTime(t => t + 1);
    }, 800);
    return () => clearInterval(interval);
  }, [autoSim]);

  // LCD page cycling
  const powerW = solarV * solarI;
  const SOLAR_V_FAULT = 15.0;
  const SOLAR_I_FAULT = 1.0;
  const MIN_BATTERY_V = 10.0;
  const CHARGE_I_FAULT = 0.30;
  const RAIN_FAULT = 20.0;
  const TEMP_FAULT = 60.0;

  const lowSolar = solarV < SOLAR_V_FAULT || solarI < SOLAR_I_FAULT;
  const chargeContext = batteryV >= MIN_BATTERY_V && solarV >= SOLAR_V_FAULT;
  const chargeFailure = chargeContext && chargeI < CHARGE_I_FAULT;
  const rainDetected = rain >= RAIN_FAULT;
  const overheating = temperature > TEMP_FAULT;
  const operationalFault = lowSolar || chargeFailure || rainDetected || overheating;
  const anyCritical = chargeFailure || overheating;

  const faults = [];
  if (lowSolar) faults.push({ msg: "LOW SOLAR OUTPUT", rec: "Check shade or panel condition", critical: false });
  if (chargeFailure) faults.push({ msg: "BATTERY CHARGE FAILURE", rec: "Inspect charge controller and wiring", critical: true });
  if (rainDetected) faults.push({ msg: "RAIN DETECTED", rec: "Cover panel or check enclosure", critical: false });
  if (overheating) faults.push({ msg: "OVER TEMPERATURE", rec: "Improve ventilation or reduce load", critical: true });

  const LCD_BASE_PAGES = 8;
  const totalPages = LCD_BASE_PAGES + faults.length * 2;

  const getLCDLines = () => {
    const page = lcdPage % totalPages;
    let l1 = "", l2 = "";
    if (page === 0) { l1 = "Solar voltage"; l2 = `${solarV.toFixed(1)} V`; }
    else if (page === 1) { l1 = "Solar current"; l2 = `${solarI.toFixed(2)} A`; }
    else if (page === 2) { l1 = "Power = V x I"; l2 = `= ${powerW.toFixed(1)} W`; }
    else if (page === 3) { l1 = "Battery voltage"; l2 = `${batteryV.toFixed(2)} V`; }
    else if (page === 4) { l1 = "Charging current"; l2 = `${chargeI.toFixed(2)} A`; }
    else if (page === 5) { l1 = "Temperature"; l2 = `${temperature.toFixed(1)} C`; }
    else if (page === 6) { l1 = "Rain wetness"; l2 = `${rain.toFixed(1)} %`; }
    else if (page === 7) {
      if (operationalFault) l1 = anyCritical ? "SYSTEM: CRITICAL" : "SYSTEM: WARNING";
      else l1 = "NORMAL OPERATION";
      l2 = `Faults: ${faults.length}`;
    } else {
      const fIdx = Math.floor((page - LCD_BASE_PAGES) / 2);
      const isAction = (page - LCD_BASE_PAGES) % 2 !== 0;
      const f = faults[fIdx];
      if (f) {
        if (!isAction) { l1 = f.msg.substring(0, 16); l2 = f.msg.length > 16 ? f.msg.substring(16, 32) : ""; }
        else { l1 = f.critical ? "SEVERITY: CRIT" : "SEVERITY: WARN"; l2 = f.rec; }
      }
    }
    return [l1, l2];
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLcdPage(p => (p + 1) % totalPages);
    }, 2200);
    return () => clearInterval(interval);
  }, [totalPages]);

  // ESP32 Pin states
  const espPins = [
    { name: "IO34", side: "left", value: `${solarV.toFixed(1)}V`, active: true },
    { name: "IO35", side: "left", value: `${solarI.toFixed(2)}A`, active: true },
    { name: "IO32", side: "left", value: `${batteryV.toFixed(1)}V`, active: true },
    { name: "IO33", side: "left", value: `${chargeI.toFixed(2)}A`, active: true },
    { name: "IO25", side: "right", value: `${rain.toFixed(0)}%`, active: true },
    { name: "IO26", side: "right", value: `${temperature.toFixed(0)}C`, active: true },
    { name: "IO27", side: "right", value: `Green ${operationalFault ? "OFF" : "ON"}`, active: !operationalFault },
    { name: "IO14", side: "right", value: `Red ${operationalFault ? "ON" : "OFF"}`, active: operationalFault },
    { name: "IO13", side: "right", value: `Buzzer ${operationalFault ? "ON" : "OFF"}`, active: operationalFault },
  ];

  const presetScenarios = [
    { label: "Normal", vals: { solarV: 22, solarI: 4.5, batteryV: 13.2, chargeI: 3.0, rain: 2, temperature: 35 } },
    { label: "Cloudy", vals: { solarV: 12, solarI: 0.8, batteryV: 12.0, chargeI: 0.2, rain: 5, temperature: 28 } },
    { label: "Rain", vals: { solarV: 8, solarI: 0.3, batteryV: 11.5, chargeI: 0.1, rain: 65, temperature: 22 } },
    { label: "Overheat", vals: { solarV: 24, solarI: 7.0, batteryV: 14.5, chargeI: 4.5, rain: 0, temperature: 72 } },
    { label: "Charging", vals: { solarV: 20, solarI: 5.0, batteryV: 11.0, chargeI: 3.8, rain: 0, temperature: 40 } },
  ];

  const applyScenario = (scenario) => {
    setSolarV(scenario.vals.solarV);
    setSolarI(scenario.vals.solarI);
    setBatteryV(scenario.vals.batteryV);
    setChargeI(scenario.vals.chargeI);
    setRain(scenario.vals.rain);
    setTemperature(scenario.vals.temperature);
  };

  return (
    <div className="sms-page">
      <div className="sms-header">
        <h1 className="sms-title">Solar Monitor Simulation</h1>
        <p className="sms-subtitle">
          ESP32-based real-time solar monitoring system with live sensor controls, fault detection, and LCD display.
          Adjust the sliders to simulate different operating conditions.
        </p>
      </div>

      {/* Scenario Presets */}
      <div className="sms-scenarios">
        <span className="sms-scenarios-label">Quick Scenarios:</span>
        <div className="sms-scenario-buttons">
          {presetScenarios.map(s => (
            <button key={s.label} className="sms-scenario-btn" onClick={() => applyScenario(s)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Auto Sim Toggle */}
      <div className="sms-autosim">
        <button
          className={`sms-autosim-btn ${autoSim ? "active" : ""}`}
          onClick={() => setAutoSim(!autoSim)}
        >
          {autoSim ? "Pause Simulation" : "Auto Simulate"}
        </button>
        <span className="sms-autosim-time">Elapsed: {time}s</span>
      </div>

      <div className="sms-main-grid">
        {/* Left: Sensors */}
        <div className="sms-sensors-panel">
          <h3 className="sms-panel-title">Sensor Inputs</h3>
          <SensorSlider label="Solar Voltage" unit="V" value={solarV} onChange={setSolarV} min={0} max={30} step={0.1} icon="SV" color="#f59e0b" faultThreshold={15} faultDirection="below" />
          <SensorSlider label="Solar Current" unit="A" value={solarI} onChange={setSolarI} min={0} max={10} step={0.1} icon="SI" color="#f59e0b" faultThreshold={1} faultDirection="below" />
          <SensorSlider label="Battery Voltage" unit="V" value={batteryV} onChange={setBatteryV} min={10} max={16} step={0.1} icon="BV" color="#22c55e" faultThreshold={10.5} faultDirection="below" />
          <SensorSlider label="Charge Current" unit="A" value={chargeI} onChange={setChargeI} min={0} max={5} step={0.05} icon="CC" color="#3b82f6" faultThreshold={0.3} faultDirection="below" />
          <SensorSlider label="Rain Wetness" unit="%" value={rain} onChange={setRain} min={0} max={100} step={1} icon="RN" color="#60a5fa" faultThreshold={20} faultDirection="above" />
          <SensorSlider label="Temperature" unit="°C" value={temperature} onChange={setTemperature} min={15} max={80} step={0.5} icon="TP" color="#ef4444" faultThreshold={60} faultDirection="above" />
        </div>

        {/* Center: ESP32 + LCD + Traffic Light */}
        <div className="sms-center-panel">
          <h3 className="sms-panel-title">System Status</h3>
          
          <ESP32Chip pins={espPins} />

          <div className="sms-center-row">
            <LCDDisplay lines={getLCDLines()} />
            <TrafficLight green={!operationalFault} red={operationalFault} buzzer={operationalFault} />
          </div>

          {/* Power Display */}
          <div className="sms-power-display">
            <div className="sms-power-card">
              <span className="sms-power-value">{powerW.toFixed(1)} <small>W</small></span>
              <span className="sms-power-label">Solar Power</span>
            </div>
            <div className="sms-power-card">
              <span className="sms-power-value">{(powerW * 5.5).toFixed(0)} <small>Wh</small></span>
              <span className="sms-power-label">Daily Estimate</span>
            </div>
            <div className="sms-power-card">
              <span className="sms-power-value">{(powerW * 0.82 / 1000).toFixed(3)} <small>t</small></span>
              <span className="sms-power-label">CO₂ Saved / hr</span>
            </div>
          </div>
        </div>

        {/* Right: Fault Status */}
        <div className="sms-faults-panel">
          <h3 className="sms-panel-title">Fault Status</h3>
          <div className={`sms-status-banner ${operationalFault ? anyCritical ? "critical" : "warning" : "normal"}`}>
            {operationalFault
              ? anyCritical ? "SYSTEM: CRITICAL" : "SYSTEM: WARNING"
              : "NORMAL OPERATION"}
          </div>

          <div className="sms-fault-list">
            {faults.length === 0 ? (
              <div className="sms-no-faults">
                <span className="sms-no-faults-icon">✓</span>
                <span>All systems normal</span>
                <small>No faults detected</small>
              </div>
            ) : (
              faults.map((f, i) => (
                <div key={i} className={`sms-fault-item ${f.critical ? "critical" : "warning"}`}>
                  <div className="sms-fault-item-header">
                    <span className="sms-fault-icon">{f.critical ? "!" : "!"}</span>
                    <span className="sms-fault-msg">{f.msg}</span>
                    <span className="sms-fault-severity">{f.critical ? "CRITICAL" : "WARNING"}</span>
                  </div>
                  <div className="sms-fault-rec">{f.rec}</div>
                </div>
              ))
            )}
          </div>

          {/* Serial Monitor */}
          <div className="sms-serial">
            <div className="sms-serial-header">Serial Monitor (115200 baud)</div>
            <div className="sms-serial-output">
              <div className="sms-serial-line">
                [{time}s] Solar {solarV.toFixed(2)}V × {solarI.toFixed(2)}A = {powerW.toFixed(2)}W | Battery {batteryV.toFixed(2)}V | Charge {chargeI.toFixed(2)}A | Temp {temperature.toFixed(1)}°C | Rain {rain.toFixed(1)}%
              </div>
              {faults.length > 0 ? (
                faults.map((f, i) => (
                  <div key={i} className="sms-serial-line sms-serial-fault">
                    FAULT: {f.msg} | SEVERITY: {f.critical ? "CRITICAL" : "WARNING"} | RECOMMENDED ACTION: {f.rec}
                  </div>
                ))
              ) : (
                <div className="sms-serial-line sms-serial-ok">
                  STATUS: NORMAL — no detected faults; recommendation: continue monitoring.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Circuit Info */}
      <div className="sms-circuit-info">
        <h3>Circuit Connections</h3>
        <div className="sms-circuit-grid">
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO34</span> Solar Voltage Sensor (0-30V)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO35</span> Solar Current Sensor (0-10A)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO32</span> Battery Voltage Sensor (10-16V)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO33</span> Charge Current Sensor (0-5A)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO25</span> Rain / Wetness Sensor (0-100%)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO26</span> Temperature Sensor (15-80°C)</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO27</span> Green LED — Normal Operation</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO14</span> Red LED — Fault Indicator</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">IO13</span> Buzzer — Fault Alert</div>
          <div className="sms-circuit-item"><span className="sms-ci-pin">I2C</span> 16×2 LCD Display (address 0x27)</div>
        </div>
      </div>
    </div>
  );
}