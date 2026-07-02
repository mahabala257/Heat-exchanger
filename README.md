# Smart Heat Exchanger Performance Monitoring & Predictive Analysis System

A professional-grade industrial dashboard built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS** that simulates real-time heat exchanger monitoring and predictive maintenance analytics.

## Features

- **Real-Time Sensor Telemetry** — Live simulation of temperature, flow rate, and pressure readings for hot and cold streams
- **Thermodynamic Calculations** — LMTD, UA, thermal effectiveness (ε), heat balance error, and fouling factor computed on every tick
- **Multiple Fault Modes** — Simulate normal operation, fouling, tube blockage, overheating, and gasket leaks
- **Predictive Maintenance** — Linear regression forecasting engine projects 30-day degradation curves and estimates days to critical threshold
- **Fouling Analysis** — Detailed deposit type library with cleaning recommendations
- **Process Control Panel** — Manual override sliders for inlet temperatures and flow rates
- **Distillation Plant Integration** — Role-based presets (preheater / condenser / reboiler) with ESD controls
- **Energy Optimization** — Utility reconciliation and heat duty analysis
- **Environmental Monitoring** — Carbon displacement and emissions tracking
- **Chemical Properties Database** — Physical properties of common process fluids
- **Audit Report** — Export telemetry snapshot as JSON or CSV; print-friendly HTML report
- **Dark / Light Theme** — Toggle between industrial dark and light interface modes

## Run Locally

**Prerequisites:** Node.js ≥ 18

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build for Production

```bash
npm run build
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 + TypeScript |
| Bundler | Vite 6 |
| Styling | Tailwind CSS 4 |
| Charts | Recharts |
| Icons | Lucide React |

## Engineering Equations

| Metric | Formula |
|--------|---------|
| Heat Transfer Rate | Q = ṁ × Cₚ × ΔT |
| LMTD (counter-flow) | ΔTₗₘ = (ΔT₁ − ΔT₂) / ln(ΔT₁/ΔT₂) |
| Overall Coefficient | UA = Q_avg / LMTD |
| Effectiveness | ε = Q_avg / Q_max |
| Fouling Index | f = (1 − UA/UA_design) × 100% |

