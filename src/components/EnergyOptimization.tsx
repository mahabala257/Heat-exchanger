/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { SensorReading, CalculationMetrics } from '../types';
import { 
  Zap, 
  Flame, 
  Droplet, 
  Gauge, 
  TrendingUp, 
  Coins, 
  Activity, 
  LineChart, 
  Percent, 
  Info, 
  Sparkles,
  ArrowRight,
  Maximize2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart as RecLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  AreaChart,
  Area 
} from 'recharts';

interface EnergyOptimizationProps {
  reading: SensorReading;
  metrics: CalculationMetrics;
  cpHot: number;
  cpCold: number;
  hotFluidName: string;
  coldFluidName: string;
}

export default function EnergyOptimization({
  reading,
  metrics,
  cpHot,
  cpCold,
  hotFluidName,
  coldFluidName
}: EnergyOptimizationProps) {
  // Utility configuration bounds
  const [steamCostPerTon, setSteamCostPerTon] = useState<number>(32.0); // USD per Metric Ton
  const [powerCostPerKWh, setPowerCostPerKWh] = useState<number>(0.12); // USD per kWh
  const [coolingWaterOptDeltaT, setCoolingWaterOptDeltaT] = useState<number>(12.0); // Optimum cooling rise (°C)
  const [steamPressureBar, setSteamPressureBar] = useState<number>(6.0); // Saturated steam indicator block

  // Scrolling Trend state: live simulation updates are pushed onto a timeline grid
  const [efficiencyHistory, setEfficiencyHistory] = useState<{ time: number; efficiency: number; loss: number }[]>(() => {
    // Scaffold initial historic baseline points with slight fluctuations
    const initial = [];
    const baseEff = 88.5;
    for (let i = 15; i >= 0; i--) {
      const deviation = Math.sin(i * 0.8) * 1.5 + (Math.random() - 0.5) * 0.4;
      initial.push({
        time: -i,
        efficiency: Math.max(70, Math.min(99.5, baseEff + deviation)),
        loss: Math.max(5, Math.min(30, 15 - deviation * 0.5))
      });
    }
    return initial;
  });

  // Calculate real-time Thermodynamic Energy Discrepancy
  const qInputHot = useMemo(() => {
    // Energy Input rate = m_hot * Cp_hot * (T_hot_in - T_hot_out) in kW
    const rate = reading.mHotFlow * cpHot * (reading.tHotIn - reading.tHotOut);
    return Math.max(0.1, rate);
  }, [reading.mHotFlow, reading.tHotIn, reading.tHotOut, cpHot]);

  const qUsefulCold = useMemo(() => {
    // Useful Energy Output rate absorbed = m_cold * Cp_cold * (T_cold_out - T_cold_in) in kW
    const rate = reading.mColdFlow * cpCold * (reading.tColdOut - reading.tColdIn);
    return Math.max(0.01, rate);
  }, [reading.mColdFlow, reading.tColdIn, reading.tColdOut, cpCold]);

  // Efficiency Equation Evaluation: η = (Useful Energy Output / Energy Input) * 100
  const thermalEfficiency = useMemo(() => {
    let η = (qUsefulCold / qInputHot) * 100;
    // Clamping to standard physical thermodynamic bounds (e.g. up to 100% or very close)
    if (η > 100) {
      η = 100 - (metrics.heatBalanceError * 0.1); // account for sensor cross leaks / noise
    }
    return Math.max(0, Math.min(100, η));
  }, [qUsefulCold, qInputHot, metrics.heatBalanceError]);

  // Heat Loss Rate
  const thermalLosses = useMemo(() => {
    // Heat lost to surroundings = Energy Input - Useful Energy Output
    const diff = qInputHot - qUsefulCold;
    return Math.max(0.0, diff);
  }, [qInputHot, qUsefulCold]);

  // Keep live historical scroll updated
  useEffect(() => {
    setEfficiencyHistory((prev) => {
      // Avoid pushing duplicates too rapidly if time stamps haven't progressed
      if (prev.length > 0 && prev[prev.length - 1].time === reading.timeSec) {
        return prev;
      }
      
      const updated = [
        ...prev,
        {
          time: reading.timeSec,
          efficiency: parseFloat(thermalEfficiency.toFixed(2)),
          loss: parseFloat(thermalLosses.toFixed(2))
        }
      ];
      // Restrict historical size to 30 visible cycles
      if (updated.length > 30) {
        updated.shift();
      }
      return updated;
    });
  }, [reading.timeSec, thermalEfficiency, thermalLosses]);

  // Utility calculation 1: Steam usage substitution & savings
  // Latent heat of vaporization of saturated steam depends slightly on pressure (bar)
  const latentHeatHfg = useMemo(() => {
    // Simple fit: low linear regression map for saturated steam latent heat kJ/kg versus bar
    const baseHfg = 2200; // kJ/kg nominal standard at 5 bar
    const computed = baseHfg - (steamPressureBar * 12.5);
    return Math.max(1800, Math.min(2500, computed));
  }, [steamPressureBar]);

  // Calculate equivalent steam rate needed if heat exchanger was NOT running
  // steam mass flow = Q_avg (kW) / Hfg (kJ/kg) => kg/s
  // converts to kg/hr factor: kg/s * 3600
  const savedSteamRateKgHr = useMemo(() => {
    const kgPerSec = metrics.qAvg / latentHeatHfg;
    return Math.max(0, kgPerSec * 3600);
  }, [metrics.qAvg, latentHeatHfg]);

  // Fiscal calculations
  const monetarySavingsHourly = useMemo(() => {
    // standard steam cost per metric ton translates to kg rate
    const savedTonsPrHr = savedSteamRateKgHr / 1000;
    const steamSavingsDollar = savedTonsPrHr * steamCostPerTon;

    // also account for standard pumping motor efficiency recovery offsets
    const pumpingPowerSavedKW = (metrics.pressureDropCold * reading.mColdFlow) / (1000 * 0.7); // simplified kW mechanical pump power recovery
    const pumpingSavingsDollar = (pumpingPowerSavedKW / 3600) * powerCostPerKWh;

    return Math.max(0.01, steamSavingsDollar + pumpingSavingsDollar);
  }, [savedSteamRateKgHr, steamCostPerTon, metrics.pressureDropCold, reading.mColdFlow, powerCostPerKWh]);

  // Utility calculation 2: Cooling water flow rate optimization (Surplus Pumping Analysis)
  // Optimal flow rate required to absorb the current hot side heat transfer rate
  // m_opt = Q_avg / (Cp_water * Delta_T_optimum)
  const mColdOptimum = useMemo(() => {
    const optCp = 4.184; // Cooling water dedicated Cp
    if (coolingWaterOptDeltaT <= 0.1) return reading.mColdFlow;
    const requiredFlow = metrics.qAvg / (optCp * coolingWaterOptDeltaT);
    return Math.max(0.1, requiredFlow);
  }, [metrics.qAvg, coolingWaterOptDeltaT]);

  // Surplus pumping loss estimation represents energy lost by over-pumping cooling waters and causing early thermal saturation
  const pumpingSurplusWastagePowerW = useMemo(() => {
    const deltaM = reading.mColdFlow - mColdOptimum;
    if (deltaM <= 0) return 0;
    // approximate electrical pumping head losses P = delta_m * g * head / pump_efficiency
    // simplified: 1 kg/s fluid flow at 2.5 bar pressure drop consumes ~350W
    const wattageW = deltaM * metrics.pressureDropCold * 1.5;
    return Math.max(0, wattageW);
  }, [reading.mColdFlow, mColdOptimum, metrics.pressureDropCold]);

  return (
    <div id="energy-optimization-section" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 shadow-lg flex flex-col h-full relative overflow-hidden">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-0 left-0 w-48 h-48 bg-emerald-900/10 rounded-full filter blur-3xl pointer-events-none" />
      
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2.5">
          <Zap size={17} className="text-emerald-400 rotate-12 animate-[pulse_2s_infinite]" />
          <div>
            <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
              Thermodynamic Energy Optimization & Utlities
            </h2>
            <span className="text-[10px] text-emerald-400 font-mono block">Real-Time Heat Reclaiming Core</span>
          </div>
        </div>
        <div className="flex bg-[#0A0B0D] border border-[#2D3139] text-[#E0E2E5] p-0.5 rounded font-mono text-[9px] items-center space-x-1 uppercase">
          <span className="bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded font-bold">
            Live Saving Mode
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* ROW COLUMN 1: FORMULAS & THERMODYNAMIC REAL-TIME BALANCES */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex justify-between items-center text-[10px] font-bold font-mono tracking-wider text-[#8E9299]">
              <span>A. EXCHANGER THERMAL BALANCE</span>
              <span className="text-emerald-400">MATH INTEGRATION</span>
            </div>

            {/* EQUATION DISPLAY BOX */}
            <div className="bg-[#111318] border border-[#2D3139] p-3.5 rounded font-mono text-center">
              <span className="block text-[8px] text-[#8E9299] text-left uppercase mb-1">
                Thermodynamic Balance Formula
              </span>
              <div className="text-[13px] font-black text-emerald-400 my-2">
                &eta; = ( Useful Energy Output / Energy Input ) &times; 100
              </div>
              <div className="h-px bg-[#2D3139] my-2" />
              <div className="flex justify-between items-center text-[10px] text-[#8E9299] text-left">
                <div>
                  <span className="block text-[8px]">Useful Energy (Q_cold):</span>
                  <span className="text-sky-400 font-bold">{qUsefulCold.toFixed(1)} kW</span>
                </div>
                <ArrowRight size={12} className="text-[#8E9299]" />
                <div>
                  <span className="block text-[8px] text-right">Energy Input (Q_hot):</span>
                  <span className="text-red-400 font-bold">{qInputHot.toFixed(1)} kW</span>
                </div>
              </div>
            </div>

            {/* PHYSICAL STATUS GAUGES */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-[#111318] p-2.5 rounded border border-[#2D3139] relative overflow-hidden">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Recovery Efficiency</span>
                <span className="text-lg font-black font-mono text-emerald-400">{thermalEfficiency.toFixed(1)}%</span>
                <div className="h-1 w-full bg-[#1A1D23] rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${thermalEfficiency}%` }}></div>
                </div>
              </div>

              <div className="bg-[#111318] p-2.5 rounded border border-[#2D3139] relative overflow-hidden">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Thermal Air Loss</span>
                <span className={`text-lg font-black font-mono ${thermalLosses > 20 ? 'text-orange-400' : 'text-emerald-400'}`}>
                  {thermalLosses.toFixed(1)} <span className="text-[10px] font-sans">kW</span>
                </span>
                <span className="block text-[8px] text-[#8E9299] font-mono mt-0.5">Surroundings Leakage</span>
              </div>
            </div>
          </div>

          {/* UTILITY CONFIGURATION BLOCK */}
          <div className="mt-4 pt-3 border-t border-[#2D3139] space-y-2">
            <span className="block text-[8px] font-black font-mono text-[#8E9299] uppercase tracking-wider">
              FISCAL UTILITY RATES
            </span>
            <div className="grid grid-cols-2 gap-2 text-2xs font-mono">
              <div className="bg-[#111318] p-1.5 rounded flex flex-col">
                <span className="text-[7px] text-[#8E9299]">Steam Ton Cost</span>
                <div className="flex items-center text-teal-400 font-black mt-0.5">
                  <span>$</span>
                  <input 
                    type="number" 
                    value={steamCostPerTon} 
                    onChange={(e) => setSteamCostPerTon(Math.max(1, parseFloat(e.target.value) || 0))} 
                    className="w-10 bg-transparent text-teal-400 border-none p-0 focus:outline-none font-bold"
                  />
                  <span className="text-[8px] text-[#8E9299] ml-auto">/ ton</span>
                </div>
              </div>
              <div className="bg-[#111318] p-1.5 rounded flex flex-col">
                <span className="text-[7px] text-[#8E9299]">Grid Power Cost</span>
                <div className="flex items-center text-emerald-400 font-black mt-0.5">
                  <span>$</span>
                  <input 
                    type="number" 
                    value={powerCostPerKWh} 
                    onChange={(e) => setPowerCostPerKWh(Math.max(0.01, parseFloat(e.target.value) || 0))} 
                    className="w-10 bg-transparent text-emerald-400 border-none p-0 focus:outline-none font-bold"
                    step="0.01"
                  />
                  <span className="text-[8px] text-[#8E9299] ml-auto">/ kWh</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW COLUMN 2: UTILITY ESTIMATION & OPTIMIZATION TABS */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-bold font-mono tracking-wider text-[#8E9299] mb-3">
              <span>B. INTERACTIVE UTILITY SAVINGS</span>
              <span className="text-blue-400">SAVINGS INDEX</span>
            </div>

            <div className="space-y-3">
              {/* STEAM USAGE ESTIMATION */}
              <div className="bg-[#111318] border border-[#2D3139] p-3 rounded font-mono">
                <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-[#2D3139]/50">
                  <span className="text-[9px] font-bold text-[#E0E2E5] flex items-center">
                    <Flame size={11} className="text-orange-400 mr-1" />
                    Steam Utility Substitution
                  </span>
                  <span className="text-[8px] bg-orange-950/20 text-orange-400 border border-orange-900/40 px-1 py-0.5 rounded leading-none">
                    Saved Boiler duty
                  </span>
                </div>
                
                {/* Steam Pressure Selector slider */}
                <div className="flex justify-between items-center mb-1 bg-[#0A0B0D] px-2 py-1 rounded">
                  <span className="text-[7px] text-[#8E9299]">Steam pressure:</span>
                  <div className="flex items-center space-x-1">
                    <span className="text-[9px] text-[#E0E2E5] font-bold">{steamPressureBar} Bar</span>
                    <input 
                      type="range"
                      min="1"
                      max="15"
                      value={steamPressureBar}
                      onChange={(e) => setSteamPressureBar(parseInt(e.target.value))}
                      className="w-12 h-1 accent-orange-400 rounded bg-[#111318]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="text-left">
                    <span className="block text-[8px] text-[#8E9299]">Equivalent Vaporization:</span>
                    <span className="text-xs font-black text-[#E0E2E5]">{latentHeatHfg.toFixed(0)} kJ/kg</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[8px] text-[#8E9299]">Saved Steam Rate:</span>
                    <span className="text-xs font-black text-orange-400">{savedSteamRateKgHr.toFixed(1)} kg/hr</span>
                  </div>
                </div>
              </div>

              {/* COOLING WATER OPTIMIZATION */}
              <div className="bg-[#111318] border border-[#2D3139] p-3 rounded font-mono">
                <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-[#2D3139]/50">
                  <span className="text-[9px] font-bold text-[#E0E2E5] flex items-center">
                    <Droplet size={11} className="text-sky-400 mr-1" />
                    Pumping Frequency Optimization
                  </span>
                  <span className="text-[8px] bg-sky-950/20 text-sky-400 border border-sky-900/40 px-1 py-0.5 rounded leading-none">
                    Target Rise
                  </span>
                </div>

                <div className="flex justify-between items-center mb-1 bg-[#0A0B0D] px-2 py-1 rounded">
                  <span className="text-[7px] text-[#8E9299]">Target Temp Rise &Delta;T:</span>
                  <div className="flex items-center space-x-1">
                    <span className="text-[9px] text-[#E0E2E5] font-bold">{coolingWaterOptDeltaT.toFixed(0)}°C</span>
                    <input 
                      type="range"
                      min="5"
                      max="25"
                      value={coolingWaterOptDeltaT}
                      onChange={(e) => setCoolingWaterOptDeltaT(parseInt(e.target.value))}
                      className="w-12 h-1 accent-sky-400 rounded bg-[#111318]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2 text-2xs">
                  <div className="text-left">
                    <span className="block text-[8px] text-[#8E9299]">Critical Optimum Flow:</span>
                    <span className="text-xs font-black text-[#E0E2E5]">{mColdOptimum.toFixed(2)} kg/s</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[8px] text-[#8E9299]">Excess Motor Load:</span>
                    <span className={`text-xs font-black ${pumpingSurplusWastagePowerW > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {pumpingSurplusWastagePowerW.toFixed(0)} W
                    </span>
                  </div>
                </div>
                
                {reading.mColdFlow > mColdOptimum ? (
                  <p className="text-[7.5px] text-amber-400 font-bold bg-amber-950/20 px-1.5 py-0.5 rounded border border-amber-900/40 mt-1.5 leading-normal">
                    ⚠️ Excess cooling water detected! Tune down secondary loop pumps to reduce electricity draft.
                  </p>
                ) : (
                  <p className="text-[7.5px] text-emerald-400 font-bold bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-900/40 mt-1.5 leading-normal">
                    ✓ Optimal hydraulic cooling rate. Cooling loop motor load rated highly efficient.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* FISCAL EARNINGS TALL_INDICATOR BOX */}
          <div className="mt-3.5 bg-emerald-950/20 border border-emerald-900/60 p-3 rounded font-mono flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Coins size={14} className="text-emerald-400" />
              <div>
                <span className="block text-[8px] text-[#8E9299] uppercase font-bold">Equivalent Cost Recovery</span>
                <span className="block text-2xs text-[#8E9299] font-sans leading-none mt-0.5">Heat reclaimed vs boilers</span>
              </div>
            </div>
            <div className="text-right">
              <span className="block text-[9px] text-[#8E9299] leading-none">Recovered Savings:</span>
              <span className="text-sm font-black text-emerald-400 block mt-0.5">
                ${(monetarySavingsHourly).toFixed(2)} <span className="text-[9px] font-medium text-emerald-500">/ hr</span>
              </span>
            </div>
          </div>
        </div>

        {/* ROW COLUMN 3: REAL-TIME EFFICIENCY & LOSS PLOTS */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-[10px] font-bold font-mono tracking-wider text-[#8E9299] mb-2.5">
              <span>C. PROCESS EFFICIENCY TRENDS</span>
              <span className="text-emerald-400 flex items-center">
                <LineChart size={12} className="mr-0.5" />
                THERMAL &eta; LIVE
              </span>
            </div>
            
            {/* AREA CHART */}
            <div className="h-32 w-full mt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={efficiencyHistory} margin={{ top: 2, right: 2, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="optEffGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#2D3139" strokeDasharray="3 3" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    tickFormatter={(v) => typeof v === 'number' && v < 0 ? `${v}s` : `${v}s`}
                    stroke="#8E9299" 
                    fontSize={8} 
                    fontFamily="monospace"
                    tickLine={false} 
                  />
                  <YAxis 
                    domain={[60, 100]} 
                    stroke="#8E9299" 
                    fontSize={8} 
                    fontFamily="monospace"
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111318', borderColor: '#2D3139', color: '#E0E2E5', fontFamily: 'monospace', fontSize: '9px' }}
                    labelFormatter={(v) => `Time ticker: ${v}s`}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="efficiency" 
                    name="Efficiency (%)" 
                    stroke="#10B981" 
                    strokeWidth={1.5}
                    fillOpacity={1} 
                    fill="url(#optEffGrad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-3 bg-[#111318] border border-[#2D3139] p-2.5 rounded text-[10px] space-y-1.5 font-sans leading-relaxed text-[#8E9299] font-medium">
            <div className="flex items-center space-x-1.5 text-[#E0E2E5] font-bold font-mono text-[9px] uppercase">
              <Info size={11} className="text-emerald-400" />
              <span>Chemical Stream Heat Transfer note</span>
            </div>
            <p className="text-[10px]">
              Exchanging thermal energy of high enthalpy <span className="font-bold text-[#E0E2E5]">{hotFluidName}</span> onto incoming <span className="font-bold text-[#E0E2E5]">{coldFluidName}</span> saves massive chemical fuel bills. Every decimal increase in &eta; recovers substantial furnace carbon load.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
