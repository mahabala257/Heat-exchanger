/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { CalculationMetrics, SensorReading } from '../types';
import { 
  Gauge, 
  ToggleLeft, 
  ToggleRight, 
  Sliders, 
  Activity, 
  Flame, 
  Wind, 
  Settings2, 
  ShieldAlert, 
  Grid3X3,
  Heart,
  Droplet,
  Power,
  RotateCcw,
  Zap
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

interface ProcessControlPanelProps {
  reading: SensorReading;
  metrics: CalculationMetrics;
  useManualOverrides: boolean;
  setUseManualOverrides: (v: boolean) => void;
  manualTHotIn: number;
  setManualTHotIn: (v: number) => void;
  manualTColdIn: number;
  setManualTColdIn: (v: number) => void;
  manualMHotFlow: number;
  setManualMHotFlow: (v: number) => void;
  manualMColdFlow: number;
  setManualMColdFlow: (v: number) => void;
  resetAllManualOverrides: () => void;
}

// Fixed dimensions for historical tracking of the PID loop response
const RESP_HISTORY_LIMIT = 25;

export default function ProcessControlPanel({
  reading,
  metrics,
  useManualOverrides,
  setUseManualOverrides,
  manualTHotIn,
  setManualTHotIn,
  manualTColdIn,
  setManualTColdIn,
  manualMHotFlow,
  setManualMHotFlow,
  manualMColdFlow,
  setManualMColdFlow,
  resetAllManualOverrides
}: ProcessControlPanelProps) {
  // Proportional, Integral, Derivative Tuning parameters
  const [kp, setKp] = useState<number>(1.2);
  const [ki, setKi] = useState<number>(0.4);
  const [kd, setKd] = useState<number>(0.1);

  // Target Hot Outlet Temperature Setpoint Target (°C)
  const [tempSetpoint, setTempSetpoint] = useState<number>(55.0);

  // Auto-flow balancing mode (Autopilot)
  const [autoFlowBalancing, setAutoFlowBalancing] = useState<boolean>(false);

  // Regulated System Backpressure Constraint (kPa)
  const [backpressureSetting, setBackpressureSetting] = useState<number>(110);

  // Simulated Valve open percentages: Range (0 - 100%)
  const valveHotOpen = useMemo(() => {
    return Math.min(100, Math.max(0, Math.round((manualMHotFlow / 3.0) * 100)));
  }, [manualMHotFlow]);

  const valveColdOpen = useMemo(() => {
    return Math.min(100, Math.max(0, Math.round((manualMColdFlow / 4.0) * 100)));
  }, [manualMColdFlow]);

  // Keep track of step-response simulation
  const [pidHistory, setPidHistory] = useState<any[]>(() => {
    const arr = [];
    for (let i = 0; i < RESP_HISTORY_LIMIT; i++) {
      arr.push({
        tick: i,
        Setpoint: 55.0,
        'Actual Temp': 55.0,
        'Control Output (%)': 50,
        Error: 0.0
      });
    }
    return arr;
  });

  // Flow Ratio Optimization indicator
  const flowRatio = useMemo(() => {
    if (manualMColdFlow <= 0.01) return 99.9;
    return manualMHotFlow / manualMColdFlow;
  }, [manualMHotFlow, manualMColdFlow]);

  // PID Loop calculations helper (Euler integration approximation)
  const errorSumRef = useRef<number>(0);
  const prevErrorRef = useRef<number>(0);

  // On tick variations or adjustments, update the PID history curve mimicking a real chemical plant feedback
  useEffect(() => {
    // If not using manual override, enable it automatically when they interact with our gorgeous sliders
    if (!useManualOverrides) {
      setUseManualOverrides(true);
    }

    const currentActual = reading.tHotOut;
    const currentError = tempSetpoint - currentActual;
    
    // Euler updates
    errorSumRef.current += currentError * 0.1;
    // Anti-windup
    errorSumRef.current = Math.max(-50, Math.min(50, errorSumRef.current));
    
    const errorDerivative = (currentError - prevErrorRef.current) / 0.1;
    prevErrorRef.current = currentError;

    // Output is the calculated flow compensation required to drive the temperature down or up
    // Valve compensation percentage signal
    const rawOutput = (kp * currentError) + (ki * errorSumRef.current) + (kd * errorDerivative);
    const controlOutputPercent = Math.max(0, Math.min(100, Math.round(50 + rawOutput * 5)));

    setPidHistory((prev) => {
      const nextArr = [...prev.slice(1)];
      nextArr.push({
        tick: prev[prev.length - 1].tick + 1,
        Setpoint: tempSetpoint,
        'Actual Temp': parseFloat(currentActual.toFixed(2)),
        'Control Output (%)': controlOutputPercent,
        Error: parseFloat(currentError.toFixed(2))
      });
      return nextArr;
    });

    // Auto balancing mode: dynamically overrides cold loop rate to stay perfectly synced with hot loop thermal power!
    if (autoFlowBalancing) {
      // Goal logic: cold stream flow should scale with hot stream flow to maintain maximum heat transfer with zero thermal shock
      // Ideal cold flow matches capacity rates: m_cold = m_hot * (Cp_hot / Cp_cold) * 1.15 correction
      // Specific heat water is ~ 4.18 kW/kg·K; we read Cp_hot from calculated metrics or app context
      // Simplified: cold valve follows hot valve load dynamically with high damping
      const targetColdFlow = Math.max(0.5, Math.min(4.0, manualMHotFlow * 1.35));
      if (Math.abs(manualMColdFlow - targetColdFlow) > 0.02) {
        setManualMColdFlow(parseFloat(targetColdFlow.toFixed(3)));
      }
    }
  }, [
    reading.tHotOut, 
    tempSetpoint, 
    kp, 
    ki, 
    kd, 
    autoFlowBalancing, 
    manualMHotFlow, 
    setManualMColdFlow, 
    manualMColdFlow, 
    useManualOverrides, 
    setUseManualOverrides
  ]);

  // Handle manual valve slide inputs
  const handleHotValveChange = (val: number) => {
    setUseManualOverrides(true);
    // 0 to 100% maps to 0.1 to 3.0 kg/s mass flow rate
    const calculatedFlow = Math.max(0.1, (val / 100) * 3.0);
    setManualMHotFlow(parseFloat(calculatedFlow.toFixed(3)));
  };

  const handleColdValveChange = (val: number) => {
    setUseManualOverrides(true);
    // 0 to 100% maps to 0.1 to 4.5 kg/s mass flow rate
    const calculatedFlow = Math.max(0.1, (val / 100) * 4.0);
    setManualMColdFlow(parseFloat(calculatedFlow.toFixed(3)));
  };

  // Stability state classifier
  const stabilityStatus = useMemo(() => {
    const lastError = Math.abs(tempSetpoint - reading.tHotOut);
    const dpHot = reading.pHotIn - reading.pHotOut;
    
    if (dpHot > 80.0) {
      return { 
        text: 'BLOCKAGE HIGH BACKPRESSURE', 
        color: 'text-red-400 bg-red-950/20 border-red-900', 
        desc: 'Excessive fluid friction detected. Vent backpressure immediately.',
        led: 'bg-red-500 animate-pulse'
      };
    }
    if (lastError <= 2.2) {
      return { 
        text: 'STEADY STATE STABILIZED', 
        color: 'text-emerald-400 bg-emerald-950/20 border-emerald-900', 
        desc: 'PID error within ±2.5°C tolerance. System stable.',
        led: 'bg-emerald-500 shadow-[0_0_10px_#10b981]'
      };
    }
    if (lastError > 12.0) {
      return { 
        text: 'THERMAL TRANSIENT SURGE', 
        color: 'text-amber-500 bg-amber-950/20 border-amber-900', 
        desc: 'Large temperature deviation. Actively controlling loop actuators.',
        led: 'bg-amber-500 animate-ping'
      };
    }
    return { 
      text: 'CLOSED-LOOP ATTENUATING', 
      color: 'text-cyan-400 bg-cyan-950/20 border-cyan-900', 
      desc: 'Converging toward target thermodynamic balance.',
      led: 'bg-cyan-500 shadow-[0_0_8px_#22d3ee]'
    };
  }, [tempSetpoint, reading.tHotOut, reading.pHotIn, reading.pHotOut]);

  // Backpressure & flow restrictions safety alert
  const backpressureAcknowledge = useMemo(() => {
    const calculatedPDrop = Math.max(5.0, metrics.pressureDropHot + (backpressureSetting - 110));
    const isCavitationRisk = manualMColdFlow > 3.4 && backpressureSetting < 85;
    return {
      pDrop: calculatedPDrop,
      isCavitationRisk,
      status: calculatedPDrop > 45.0 ? 'Overpressure Risk' : isCavitationRisk ? 'Cavitation Threat' : 'Optimal Path'
    };
  }, [metrics.pressureDropHot, backpressureSetting, manualMColdFlow]);

  return (
    <div id="chemical-process-control-panel" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 shadow-inner flex flex-col h-full">
      
      {/* PANEL TITLE BAR */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2.5">
          <Settings2 size={16} className="text-[#3B82F6]" />
          <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
            Process Control & Actuator mimic Panel
          </h2>
        </div>
        <div className="flex items-center space-x-2">
          {/* Quick status LED */}
          <span className={`w-2.5 h-2.5 rounded-full ${stabilityStatus.led}`}></span>
          <span className="text-[10px] text-[#8E9299] font-mono uppercase tracking-widest hidden sm:inline">
            Status: Active Link
          </span>
        </div>
      </div>

      {/* CORE GRID COMPARTMENTS */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        
        {/* COLUMN 1: INTERACTIVE VALVE ACTUATORS & SOLENOIDS */}
        <div className="xl:col-span-1 space-y-4 flex flex-col justify-between">
          
          {/* ACTUATOR GRAPHIC MIMIC */}
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex-1 flex flex-col justify-between">
            <div>
              <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider mb-2.5">
                1. Actuator Mimic & Flow Solenoids
              </span>

              {/* Solenoid Valve Control loops schema */}
              <div className="space-y-3 font-mono text-2xs">
                
                {/* Hot Inlet Valve CV-101 */}
                <div className="bg-[#111318] p-3 rounded border border-[#2D3139]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-red-400 font-bold flex items-center">
                      <Flame size={12} className="mr-1" />
                      Hot Loop Solenoid
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-[8px] bg-red-950/40 text-red-400 border border-red-950 px-1 py-0.5 rounded uppercase">
                        H-CV-101
                      </span>
                      <span className="text-sm font-bold text-[#E0E2E5] min-w-[2.5rem] text-right">
                        {valveHotOpen}%
                      </span>
                    </div>
                  </div>
                  {/* Slider Control */}
                  <input 
                    type="range"
                    min="10"
                    max="100"
                    value={valveHotOpen}
                    onChange={(e) => handleHotValveChange(parseInt(e.target.value))}
                    className="w-full accent-red-500 h-1 bg-[#1A1D23] rounded cursor-pointer mt-1"
                  />
                  <div className="flex justify-between text-[8px] text-[#8E9299] mt-1.5 leading-none">
                    <span>10% Low Flow</span>
                    <span>Mass Flow: {manualMHotFlow.toFixed(2)} kg/s</span>
                    <span>100% Max</span>
                  </div>
                </div>

                {/* Cold Inlet Valve CV-102 */}
                <div className="bg-[#111318] p-3 rounded border border-[#2D3139]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[#3B82F6] font-bold flex items-center">
                      <Wind size={12} className="mr-1" />
                      Cold Loop Solenoid
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-[8px] bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3b82f6]/20 px-1 py-0.5 rounded uppercase">
                        C-CV-102
                      </span>
                      <span className="text-sm font-bold text-[#E0E2E5] min-w-[2.5rem] text-right">
                        {valveColdOpen}%
                      </span>
                    </div>
                  </div>
                  {/* Slider Control */}
                  <input 
                    type="range"
                    min="10"
                    max="100"
                    disabled={autoFlowBalancing}
                    value={valveColdOpen}
                    onChange={(e) => handleColdValveChange(parseInt(e.target.value))}
                    className={`w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer mt-1 ${autoFlowBalancing ? 'opacity-30 cursor-not-allowed' : ''}`}
                  />
                  <div className="flex justify-between text-[8px] text-[#8E9299] mt-1.5 leading-none">
                    <span>10% Low Cool</span>
                    <span>Mass Flow: {manualMColdFlow.toFixed(2)} kg/s</span>
                    <span>100% Max</span>
                  </div>
                </div>

              </div>
            </div>

            {/* FLOW AUTOMATION TOGGLES */}
            <div className="mt-3 pt-3 border-t border-[#2D3139] flex flex-col sm:flex-row justify-between items-center gap-3">
              <button
                onClick={() => setAutoFlowBalancing(!autoFlowBalancing)}
                className={`py-1.5 px-3 rounded w-full flex items-center justify-between font-mono text-2xs font-bold transition-all border outline-none cursor-pointer ${
                  autoFlowBalancing 
                    ? 'bg-[#3b82f6]/10 text-[#3B82F6] border-[#3b82f6]/50 animate-pulse' 
                    : 'bg-[#111318] text-[#8E9299] border-[#2D3139] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
              >
                <span className="flex items-center">
                  <Zap size={11} className="mr-1.5" />
                  FLOW AUTOPILOT REGULATOR
                </span>
                <span>{autoFlowBalancing ? 'AUTO ON' : 'MANUAL'}</span>
              </button>
            </div>
          </div>

        </div>

        {/* COLUMN 2: PID LOOPS TEMPERATURE SETPOINT INTEGRATOR */}
        <div className="xl:col-span-1 space-y-4 flex flex-col justify-between">
          
          {/* TEMPERATURE TARGET & CONTROLLERS */}
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex-1 flex flex-col justify-between">
            <div>
              <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider mb-2">
                2. PID Temperature Regulator
              </span>

              {/* Setpoint Thermostat slider bar */}
              <div className="bg-[#111318] p-3 rounded border border-[#2D3139] space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#8E9299] font-sans font-bold">Target Hot Outlet Setpoint:</span>
                  <span className="font-mono font-bold text-red-400 text-sm">
                    {tempSetpoint.toFixed(1)}°C
                  </span>
                </div>
                <input 
                  type="range"
                  min="40.0"
                  max="75.0"
                  step="0.5"
                  value={tempSetpoint}
                  onChange={(e) => setTempSetpoint(parseFloat(e.target.value))}
                  className="w-full accent-red-400 h-1 bg-[#1A1D23] rounded cursor-pointer"
                />
                <div className="flex justify-between text-[8px] text-[#8E9299] font-mono leading-none">
                  <span>Min: 40.0°C (Saturated)</span>
                  <span>Max: 75.0°C (Uncontrolled)</span>
                </div>
              </div>

              {/* PID Tuning knobs section */}
              <div className="mt-3.5 space-y-2">
                <span className="block text-[8px] font-bold font-mono text-[#8E9299] uppercase">
                  PID Tuning Parameters:
                </span>
                
                <div className="grid grid-cols-3 gap-2">
                  
                  {/* K_p */}
                  <div className="bg-[#111318] border border-[#2D3139] p-2 rounded">
                    <div className="flex justify-between text-[8px] text-[#8E9299] font-mono mb-0.5">
                      <span>Gain (Kp)</span>
                      <span className="text-amber-400 font-bold">{kp.toFixed(1)}</span>
                    </div>
                    <input 
                      type="range"
                      min="0.1"
                      max="4.0"
                      step="0.1"
                      value={kp}
                      onChange={(e) => setKp(parseFloat(e.target.value))}
                      className="w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer"
                    />
                  </div>

                  {/* K_i */}
                  <div className="bg-[#111318] border border-[#2D3139] p-2 rounded">
                    <div className="flex justify-between text-[8px] text-[#8E9299] font-mono mb-0.5">
                      <span>Rest (Ki)</span>
                      <span className="text-amber-400 font-bold">{ki.toFixed(2)}</span>
                    </div>
                    <input 
                      type="range"
                      min="0.0"
                      max="1.5"
                      step="0.05"
                      value={ki}
                      onChange={(e) => setKi(parseFloat(e.target.value))}
                      className="w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer"
                    />
                  </div>

                  {/* K_d */}
                  <div className="bg-[#111318] border border-[#2D3139] p-2 rounded">
                    <div className="flex justify-between text-[8px] text-[#8E9299] font-mono mb-0.5">
                      <span>Rate (Kd)</span>
                      <span className="text-amber-400 font-bold">{kd.toFixed(2)}</span>
                    </div>
                    <input 
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={kd}
                      onChange={(e) => setKd(parseFloat(e.target.value))}
                      className="w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer"
                    />
                  </div>

                </div>
              </div>
            </div>

            {/* ERROR STATS BAR */}
            <div className="mt-3 pt-3 border-t border-[#2D3139] flex items-center justify-between text-2xs font-mono">
              <span className="text-[#8E9299]">Steady State Error:</span>
              <span className={`font-bold ${Math.abs(reading.tHotOut - tempSetpoint) > 5 ? 'text-red-400' : 'text-emerald-400'}`}>
                {Math.abs(reading.tHotOut - tempSetpoint).toFixed(2)}°C Delta
              </span>
            </div>
          </div>

        </div>

        {/* COLUMN 3: HYDRAULIC PRESSURE & CAVITATION CRITERIA */}
        <div className="xl:col-span-1 space-y-4 flex flex-col justify-between">
          
          {/* PRESSURE DROP THROTTLES */}
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex-1 flex flex-col justify-between">
            <div>
              <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider mb-2">
                3. Backpressure Throttle & Integrity
              </span>

              {/* Hydraulic throttling element */}
              <div className="bg-[#111318] p-3 rounded border border-[#2D3139] space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#8E9299] font-sans font-bold">Backpressure Throttle (P_back):</span>
                  <span className="font-mono font-bold text-cyan-400 text-sm">
                    {backpressureSetting} kPa
                  </span>
                </div>
                <input 
                  type="range"
                  min="60"
                  max="160"
                  step="2"
                  value={backpressureSetting}
                  onChange={(e) => setBackpressureSetting(parseInt(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-[#1A1D23] rounded cursor-pointer"
                />
                <div className="flex justify-between text-[8px] text-[#8E9299] font-mono leading-none">
                  <span>60 kPa (Full Vent)</span>
                  <span>160 kPa (Choked Risk)</span>
                </div>
              </div>

              {/* Diagnostics block */}
              <div className="mt-3.5 space-y-2 text-2xs font-mono">
                <div className="bg-[#111318] p-3 rounded border border-[#2D3139] space-y-2">
                  <div className="flex justify-between border-b border-[#2D3139] pb-1.5 text-[9px] font-bold text-[#8E9299]">
                    <span>HYDRAULIC ANOMALIES</span>
                    <span>TELEMETRY EVAL</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-[#8E9299]">Simulated Loop Pressure:</span>
                    <span className="text-[#E0E2E5] font-bold">{backpressureAcknowledge.pDrop.toFixed(1)} kPa</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-[#8E9299]">Hydraulic Loop Status:</span>
                    <span className={`font-bold ${
                      backpressureAcknowledge.status === 'Optimal Path' 
                        ? 'text-emerald-400' 
                        : backpressureAcknowledge.status === 'Overpressure Risk'
                          ? 'text-red-400'
                          : 'text-amber-400 animate-pulse'
                    }`}>
                      {backpressureAcknowledge.status}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#8E9299]">Optimized Flow Ratio:</span>
                    <span className="text-amber-400 font-bold">{flowRatio.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* EMERGENCY RE-CALIBRATE */}
            <div className="mt-3 pt-3 border-t border-[#2D3139] flex space-x-2">
              <button
                onClick={resetAllManualOverrides}
                className="w-full py-1.5 text-2xs bg-[#111318] hover:bg-[#1A1D23] hover:text-[#E0E2E5] text-[#8E9299] font-bold uppercase rounded border border-[#2D3139] font-mono cursor-pointer transition-all flex items-center justify-center space-x-1 outline-none"
              >
                <RotateCcw size={11} />
                <span>Reset loops baseline</span>
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* CORE GRAPH VISUALIZATION: LIVE FEED PROCESS RESPONSE */}
      <div id="process-control-response-graph" className="mt-5 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
          <div className="flex items-center space-x-1.5">
            <Activity size={12} className="text-[#3B82F6]" />
            <span className="text-[10px] font-bold font-mono text-[#8E9299] uppercase">
              Live PID Response (T_hot,out vs Setpoint)
            </span>
          </div>
          <div className="flex items-center space-x-3 text-[9px] font-mono uppercase">
            <div className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 bg-red-400 rounded-full"></span>
              <span className="text-red-400">Target Setpoint</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span>
              <span className="text-blue-400">Current Actual</span>
            </div>
          </div>
        </div>

        {/* RECHARTS PLOT */}
        <div style={{ width: '100%', height: 140 }} className="font-mono text-2xs">
          <ResponsiveContainer>
            <LineChart data={pidHistory} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="tick" 
                stroke="#475569" 
                fontSize={8} 
                tickLine={false} 
              />
              <YAxis 
                stroke="#94a3b8" 
                fontSize={8} 
                tickLine={false} 
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#020617', border: '1px solid #334155', borderRadius: '4px' }}
                labelStyle={{ fontSize: '9px', fontWeight: 'bold', color: '#94a3b8', fontFamily: 'monospace' }}
                itemStyle={{ fontSize: '10px', padding: '1px 0' }}
              />
              <Line 
                type="monotone" 
                dataKey="Setpoint" 
                stroke="#f87171" 
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line 
                type="monotone" 
                dataKey="Actual Temp" 
                stroke="#60a5fa" 
                strokeWidth={1.75}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* STABILITY FOOTER REMARKS BAR */}
        <div className={`mt-3 p-3 rounded text-[10px] flex flex-col sm:flex-row items-start sm:items-center justify-between border ${stabilityStatus.color} uppercase font-mono`}>
          <div className="flex items-center space-x-2">
            <span className={`w-2 h-2 rounded-full ${stabilityStatus.led}`}></span>
            <strong>{stabilityStatus.text}</strong>
          </div>
          <span className="text-[#8E9299] lowercase mt-1 sm:mt-0 leading-tight">
            {stabilityStatus.desc}
          </span>
        </div>
      </div>

    </div>
  );
}
