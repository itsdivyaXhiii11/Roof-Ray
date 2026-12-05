# RoofRay

> AI-powered rooftop solar estimation, monitoring, and energy sharing platform.

**Live:** [https://roof-ray.onrender.com](https://roof-ray.onrender.com)

---

## Overview

RoofRay is a full-stack web application that helps homeowners and businesses evaluate solar potential, monitor energy systems in real-time, and share excess electricity. Built with FastAPI + React.

### Key Features

| Feature | Description |
|---|---|
| **Solar Estimation** | Instant rooftop solar potential, cost, savings, and payback analysis |
| **Rooftop Visualiser** | Satellite imagery-based roof drawing with automatic panel layout |
| **Solar Monitor Simulation** | Interactive ESP32-based simulation with live sensor controls, fault detection, and LCD display |
| **Real-Time Monitoring** | Track solar generation, battery status, and energy consumption |
| **Energy Sharing** | Sell surplus solar power to neighbours or export to the grid |
| **Battery Optimizer** | Intelligent charge/discharge scheduling for maximum savings |
| **Fault Detection** | Automated diagnostics with service request integration |
| **AI Assistant** | Voice-enabled chatbot for queries, estimates, and support |
| **Subsidy Lookup** | Local solar schemes and government incentives by region |
| **3D Solar Visualisation** | Interactive 3D view of solar panel installation with hand gesture controls |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, Three.js, Recharts |
| **Backend** | FastAPI (Python 3.12), Uvicorn |
| **Engine** | pvlib, NumPy, Pandas |
| **Database** | File-based (JSON / CSV) |
| **Deployment** | Docker, Render |

---

## Quick Start

### Prerequisites
- Python 3.12+
- Node.js 22+

### Backend
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-api.txt
uvicorn api.main:app --reload --port 8000
```

### Frontend
```bash
cd web
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — the dev server proxies API calls to port 8000.

### Production Build
```bash
cd web && npm ci && npm run build && cd ..
uvicorn api.main:app --host 0.0.0.0 --port 8000
```

Open [http://localhost:8000](http://localhost:8000).

---

## Project Structure

```
Roof-Ray/
├── api/              # FastAPI backend
│   ├── main.py       # App entry point with SPA serving
│   ├── features.py   # Core API endpoints
│   └── chatbot/      # AI chatbot with knowledge base
├── web/              # React frontend
│   └── src/
│       ├── SolarMonitorSim.jsx   # ESP32 simulation
│       ├── RoofVisualiser.jsx    # Satellite roof drawing
│       ├── Solar3DApp.tsx        # 3D visualisation
│       └── solarshare/           # Energy sharing module
├── engine/           # Solar generation & financial engine
├── modules/          # Battery, auditing, bill reading
├── config/           # YAML configuration files
├── Dockerfile        # Multi-stage Docker build
└── render.yaml       # Render deployment config
```

---

## Deployment

The app is deployed on Render via Docker. Every push to `main` triggers an auto-deploy.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

---

## License

MIT
