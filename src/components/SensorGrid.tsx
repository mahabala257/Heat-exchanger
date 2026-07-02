/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SensorReading, CalculationMetrics } from '../types';
import { 
  Thermometer, 
  Activity, 
  Gauge, 
  ArrowRight, 
  Flame, 
  Droplet,
  Zap
} from 'lucide-react';

interface SensorGridProps {
  reading: SensorReading;
  metrics: CalculationMetrics;
  hotFluidName: string;
  coldFluidName: string;
}

export default function SensorGrid({ reading, metrics, hotFluidName, coldFluidName }: SensorGridProps) {
  const { 
    tHotIn, tHotOut, mHotFlow, pHotIn, pHotOut,
    tColdIn, tColdOut, mColdFlow, pColdIn, pColdOut 
  } = reading;

  const dtHot = Math.max(0, tHotIn - tHotOut);
  const dtCold = Math.max(0, tColdOut - tColdIn);

  return (
    <div id="sensor-grid-container" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* HOT PROCESS STREAM INSTRUMENTS */}
      <div id="hot-stream-card" className="bg-[#111318] border border-[#2D3139] rounded-lg p-5 shadow-lg relative overflow-hidden">
        {/* Soft glowing accent background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-950/15 rounded-full filter blur-2xl pointer-events-none" />
        
        <div className="flex items-center space-x-2.5 mb-4 border-b border-[#2D3139] pb-3">
          <div className="p-1.5 rounded bg-[#1A1D23] border border-[#2D3139] text-red-400">
            <Flame size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
              Loop A ({hotFluidName})
            </h3>
            <span className="text-[10px] text-red-400 font-semibold uppercase tracking-widest leading-none">Process stream feed</span>
          </div>
        </div>

        {/* Temperature Block */}
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs text-[#8E9299] mb-1 font-medium font-mono">
            <span>TEMPERATURE IN / OUT</span>
            <span className="text-red-400 font-semibold font-sans">ΔT: {dtHot.toFixed(1)}°C</span>
          </div>
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded flex items-center justify-between">
            <div className="text-center flex-1">
              <span className="block text-[10px] font-mono text-[#8E9299] mb-0.5">T_inlet</span>
              <span className="text-lg font-bold font-mono text-red-500">{tHotIn.toFixed(1)}°C</span>
            </div>
            <ArrowRight size={14} className="text-[#8E9299] mx-2" />
            <div className="text-center flex-1">
              <span className="block text-[10px] font-mono text-[#8E9299] mb-0.5">T_outlet</span>
              <span className="text-lg font-bold font-mono text-orange-400">{tHotOut.toFixed(1)}°C</span>
            </div>
          </div>
        </div>

        {/* Flow & Pressure Row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded">
            <div className="flex items-center space-x-1.5 text-[#8E9299] mb-1">
              <Activity size={12} className="text-[#8E9299]" />
              <span className="text-[9px] font-bold font-mono uppercase">Mass Flow Rate</span>
            </div>
            <span className="text-base font-bold font-mono text-[#E0E2E5]">
              {mHotFlow.toFixed(2)} <span className="text-[10px] text-[#8E9299] font-sans">kg/s</span>
            </span>
          </div>

          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded">
            <div className="flex items-center space-x-1.5 text-[#8E9299] mb-1">
              <Gauge size={12} className="text-[#8E9299]" />
              <span className="text-[9px] font-bold font-mono uppercase">Pressure Drop</span>
            </div>
            <span className="text-base font-bold font-mono text-[#E0E2E5]">
              {metrics.pressureDropHot.toFixed(1)} <span className="text-[10px] text-[#8E9299] font-sans">kPa</span>
            </span>
            <div className="text-[8px] text-[#8E9299] font-mono mt-0">
              {pHotIn.toFixed(0)} → {pHotOut.toFixed(0)} kPa
            </div>
          </div>
        </div>
      </div>

      {/* COLD COOLING LOOP INSTRUMENTS */}
      <div id="cold-stream-card" className="bg-[#111318] border border-[#2D3139] rounded-lg p-5 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-sky-950/10 rounded-full filter blur-2xl pointer-events-none" />

        <div className="flex items-center space-x-2.5 mb-4 border-b border-[#2D3139] pb-3">
          <div className="p-1.5 rounded bg-[#1A1D23] border border-[#2D3139] text-sky-400">
            <Droplet size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
              Loop B ({coldFluidName})
            </h3>
            <span className="text-[10px] text-sky-400 font-semibold uppercase tracking-widest leading-none">Coolant / Process Fluid</span>
          </div>
        </div>

        {/* Temperature Block */}
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs text-[#8E9299] mb-1 font-medium font-mono">
            <span>TEMPERATURE IN / OUT</span>
            <span className="text-sky-400 font-semibold font-sans">ΔT: {dtCold.toFixed(1)}°C</span>
          </div>
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded flex items-center justify-between">
            <div className="text-center flex-1">
              <span className="block text-[10px] font-mono text-[#8E9299] mb-0.5">T_inlet</span>
              <span className="text-lg font-bold font-mono text-sky-500">{tColdIn.toFixed(1)}°C</span>
            </div>
            <ArrowRight size={14} className="text-[#8E9299] mx-2" />
            <div className="text-center flex-1">
              <span className="block text-[10px] font-mono text-[#8E9299] mb-0.5">T_outlet</span>
              <span className="text-lg font-bold font-mono text-cyan-400">{tColdOut.toFixed(1)}°C</span>
            </div>
          </div>
        </div>

        {/* Flow & Pressure Row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded">
            <div className="flex items-center space-x-1.5 text-[#8E9299] mb-1">
              <Activity size={12} className="text-[#8E9299]" />
              <span className="text-[9px] font-bold font-mono uppercase">Mass Flow Rate</span>
            </div>
            <span className="text-base font-bold font-mono text-[#E0E2E5]">
              {mColdFlow.toFixed(2)} <span className="text-[10px] text-[#8E9299] font-sans">kg/s</span>
            </span>
          </div>

          <div className="bg-[#0A0B0D] border border-[#2D3139] p-3 rounded">
            <div className="flex items-center space-x-1.5 text-[#8E9299] mb-1">
              <Gauge size={12} className="text-[#8E9299]" />
              <span className="text-[9px] font-bold font-mono uppercase">Pressure Drop</span>
            </div>
            <span className="text-base font-bold font-mono text-[#E0E2E5]">
              {metrics.pressureDropCold.toFixed(1)} <span className="text-[10px] text-[#8E9299] font-sans">kPa</span>
            </span>
            <div className="text-[8px] text-[#8E9299] font-mono mt-0">
              {pColdIn.toFixed(0)} → {pColdOut.toFixed(0)} kPa
            </div>
          </div>
        </div>
      </div>

      {/* CALCULATED THERMAL CALCULATOR STATUS CARD */}
      <div id="transfer-calculations-card" className="bg-[#111318] border border-[#2D3139] rounded-lg p-5 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#3B82F6]/5 rounded-full filter blur-2xl pointer-events-none" />

        <div className="flex items-center space-x-2.5 mb-4 border-b border-[#2D3139] pb-3">
          <div className="p-1.5 rounded bg-[#1A1D23] border border-[#2D3139] text-[#3B82F6]">
            <Zap size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">Thermodynamic Solvers</h3>
            <span className="text-[10px] text-[#3B82F6] font-semibold uppercase tracking-widest leading-none">Instantaneous calculations</span>
          </div>
        </div>

        {/* Primary Heat rate Q */}
        <div className="mb-4 bg-[#0A0B0D] border border-[#2D3139] p-3 rounded flex items-center justify-between">
          <div>
            <span className="block text-[9px] font-bold font-mono text-[#8E9299] uppercase tracking-wider">
              Heat Transfer Rate (Q_avg)
            </span>
            <span className="text-2xl font-bold font-mono text-[#3B82F6]">
              {metrics.qAvg.toFixed(1)} <span className="text-xs text-[#8E9299] font-sans">kW</span>
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[8px] font-mono text-[#8E9299]">Q_hot: {metrics.qHot.toFixed(1)} kW</span>
            <span className="block text-[8px] font-mono text-[#8E9299]">Q_cold: {metrics.qCold.toFixed(1)} kW</span>
          </div>
        </div>

        {/* LMTD and Heat balance discrepancies */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-2.5 rounded">
            <span className="block text-[9px] font-bold font-mono text-[#8E9299] uppercase">LMTD (ΔT_lm)</span>
            <span className="text-sm font-bold font-mono text-[#E0E2E5]">
              {metrics.lmtd.toFixed(1)}°C
            </span>
            <p className="text-[8px] text-[#8E9299] font-mono leading-tight mt-0.5">
              Log Mean Temp Diff
            </p>
          </div>

          <div className="bg-[#0A0B0D] border border-[#2D3139] p-2.5 rounded">
            <span className="block text-[9px] font-bold font-mono text-[#8E9299] uppercase">Mass Balance Error</span>
            <span className={`text-sm font-bold font-mono ${metrics.heatBalanceError > 12.0 ? 'text-amber-400' : 'text-[#E0E2E5]'}`}>
              {metrics.heatBalanceError.toFixed(2)}%
            </span>
            <p className="text-[8px] text-[#8E9299] font-mono leading-tight mt-0.5">
              System losses
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
