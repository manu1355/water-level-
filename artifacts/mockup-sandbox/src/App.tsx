import React, { useEffect, useMemo, useRef, useState } from "react";

const MIN_VALUE = 100;
const MAX_VALUE = 598;
const DROPLET_TOP = 8;
const DROPLET_BOTTOM = 232;
const DROPLET_HEIGHT = DROPLET_BOTTOM - DROPLET_TOP;
const WAVE_WIDTH = 400;
const WAVE_AMPLITUDE = 4;

function buildWavePath(surfaceY: number) {
  let d = `M ${-WAVE_WIDTH / 2} ${surfaceY}`;
  const step = 20;
  for (let x = -WAVE_WIDTH / 2; x <= WAVE_WIDTH; x += step) {
    const y = surfaceY + Math.sin(x / 25) * WAVE_AMPLITUDE;
    d += ` L ${x + step} ${y}`;
  }
  d += ` L ${WAVE_WIDTH} 240 L ${-WAVE_WIDTH / 2} 240 Z`;
  return d;
}

function getReading(rawValue: number | null) {
  if (rawValue === null || Number.isNaN(rawValue)) {
    return {
      available: false,
      value: null,
      percentage: 0,
      status: "Not Available",
      statusEmoji: "⚠️",
    };
  }
  const clamped = Math.max(MIN_VALUE, Math.min(MAX_VALUE, Math.round(rawValue)));
  const percentage = Math.max(
    1,
    Math.min(100, Math.round(((clamped - MIN_VALUE) / (MAX_VALUE - MIN_VALUE)) * 99 + 1))
  );

  let status = "High Water";
  let statusEmoji = "💧";
  if (percentage <= 15) {
    status = "Dry";
    statusEmoji = "🏜️";
  } else if (percentage <= 40) {
    status = "Low Water";
    statusEmoji = "🟡";
  } else if (percentage <= 75) {
    status = "Medium Water";
    statusEmoji = "🔵";
  }

  return {
    available: true,
    value: clamped,
    percentage,
    status,
    statusEmoji,
  };
}

export function App() {
  const initialParam = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const val = params.get("value");
    return val !== null && val !== "" ? Number(val) : 420;
  }, []);

  const [sensorInput, setSensorInput] = useState<number | null>(initialParam);
  const [autoSimulate, setAutoSimulate] = useState(false);
  const bubblesRef = useRef<SVGGElement | null>(null);

  const reading = useMemo(() => getReading(sensorInput), [sensorInput]);
  const surfaceY = DROPLET_BOTTOM - (reading.percentage / 100) * DROPLET_HEIGHT;

  useEffect(() => {
    if (!autoSimulate) return;
    let direction = 1;
    const timer = setInterval(() => {
      setSensorInput((prev) => {
        const current = prev ?? 300;
        let next = current + direction * 18;
        if (next >= MAX_VALUE) {
          next = MAX_VALUE;
          direction = -1;
        } else if (next <= MIN_VALUE) {
          next = MIN_VALUE;
          direction = 1;
        }
        return next;
      });
    }, 600);
    return () => clearInterval(timer);
  }, [autoSimulate]);

  useEffect(() => {
    if (!reading.available || reading.percentage <= 5 || !bubblesRef.current) return;
    const group = bubblesRef.current;
    const interval = setInterval(() => {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      const x = 60 + Math.random() * 80;
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", "220");
      circle.setAttribute("r", String(2 + Math.random() * 3));
      group.appendChild(circle);
      setTimeout(() => circle.remove(), 3200);
    }, 550);
    return () => clearInterval(interval);
  }, [reading.available, reading.percentage]);

  return (
    <div className="page">
      <header className="header">
        <span className="header-badge">IoT · Live</span>
        <h1>Water Level Monitor</h1>
        <p className="subtitle">Real-time tank readings from your ESP8266 sensor</p>
      </header>

      <main className="card">
        <div className="droplet-wrap" id="dropletWrap">
          <svg className="droplet-svg" viewBox="0 0 200 240" aria-hidden="true">
            <defs>
              <clipPath id="dropletClip">
                <path d="M100 8 C100 8 24 108 24 162 C24 205.2 57.8 232 100 232 C142.2 232 176 205.2 176 162 C176 108 100 8 100 8 Z" />
              </clipPath>
              <linearGradient id="waterGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5ec8f8" />
                <stop offset="100%" stopColor="#1565c0" />
              </linearGradient>
            </defs>

            <g clipPath="url(#dropletClip)">
              <rect
                id="waterFill"
                x="0"
                width="200"
                y={surfaceY}
                height="240"
                fill="url(#waterGradient)"
              />
              <path
                id="waveBack"
                className="wave wave-back"
                d={buildWavePath(surfaceY - 3)}
                fill="rgba(255,255,255,0.35)"
              />
              <path
                id="waveFront"
                className="wave wave-front"
                d={buildWavePath(surfaceY)}
                fill="rgba(255,255,255,0.55)"
              />
              <g ref={bubblesRef} id="bubbles" className="bubbles" />
            </g>

            <path
              className="droplet-outline"
              d="M100 8 C100 8 24 108 24 162 C24 205.2 57.8 232 100 232 C142.2 232 176 205.2 176 162 C176 108 100 8 100 8 Z"
            />
          </svg>

          <div className="droplet-readout">
            <span id="percentageValue" className="percentage">
              {reading.available ? `${reading.percentage}%` : "N/A"}
            </span>
            <span className="percentage-label">Water Level</span>
          </div>
        </div>

        <div className="stats">
          <div className="stat">
            <span className="stat-label">Sensor Value</span>
            <span id="sensorValue" className="stat-value">
              {reading.available ? reading.value : "N/A"}
            </span>
            <span className="stat-hint">100–598 range</span>
          </div>
          <div className="stat">
            <span className="stat-label">Water Level</span>
            <span id="statValue" className="stat-value">
              {reading.available ? `${reading.percentage}%` : "N/A"}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">Status</span>
            <span id="statusValue" className="stat-value status-value">
              {reading.statusEmoji} {reading.status}
            </span>
          </div>
        </div>

        <div className="progress-track">
          <div
            id="progressFill"
            className="progress-fill"
            style={{ width: `${reading.available ? reading.percentage : 0}%` }}
          />
        </div>

        <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid rgba(148,163,184,0.2)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem", fontSize: "0.85rem" }}>
            <span>ESP8266 Sensor Simulator</span>
            <button
              type="button"
              onClick={() => setAutoSimulate((v) => !v)}
              style={{
                padding: "0.25rem 0.65rem",
                borderRadius: "999px",
                border: "1px solid #38bdf8",
                background: autoSimulate ? "#0284c7" : "transparent",
                color: autoSimulate ? "#fff" : "#0284c7",
                cursor: "pointer",
                fontSize: "0.78rem",
                fontWeight: 600,
              }}
            >
              {autoSimulate ? "Stop Auto-Feed" : "Auto-Simulate"}
            </button>
          </div>
          <input
            type="range"
            min={MIN_VALUE}
            max={MAX_VALUE}
            value={sensorInput ?? MIN_VALUE}
            onChange={(e) => {
              setAutoSimulate(false);
              setSensorInput(Number(e.target.value));
            }}
            style={{ width: "100%", cursor: "pointer" }}
          />
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", justifyContent: "center", marginTop: "0.6rem" }}>
            {[
              { label: "Dry (120)", val: 120 },
              { label: "Low (240)", val: 240 },
              { label: "Medium (400)", val: 400 },
              { label: "Full (598)", val: 598 },
              { label: "Offline", val: null },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setAutoSimulate(false);
                  setSensorInput(preset.val);
                }}
                style={{
                  padding: "0.25rem 0.6rem",
                  borderRadius: "6px",
                  border: "1px solid rgba(148,163,184,0.35)",
                  background: "rgba(255,255,255,0.6)",
                  cursor: "pointer",
                  fontSize: "0.75rem",
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <p className="connection" id="connectionState">
          {autoSimulate
            ? "Live simulation active · Updating every 0.6s"
            : reading.available
            ? "Interactive mode · Drag slider or pass ?value=100-598 in URL"
            : "Sensor offline · Showing fallback state"}
        </p>
      </main>

      <footer className="footer">
        <p>ESP8266 Tank Telemetry · Range: <code>100–598</code></p>
      </footer>
    </div>
  );
}

export default App;
