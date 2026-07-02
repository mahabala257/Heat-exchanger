/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { CalculationMetrics } from '../types';
import { 
  Layers, 
  Sparkles, 
  TrendingUp, 
  Gauge, 
  ShieldAlert, 
  Calendar, 
  CheckCircle2
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface FoulingAnalysisProps {
  metrics: CalculationMetrics;
  daysRemaining: number;
}

// Deposit dynamic specifications
interface DepositType {
  id: string;
  name: string;
  conductivity: number; // W/m·K
  description: string;
  cleaningRecipe: string;
  buildupRate: string;
}

const DEPOSIT_TYPES: DepositType[] = [
  {
    id: 'caco3',
    name: 'Calcium Carbonate (Calcite/Aragonite)',
    conductivity: 2.2,
    description: 'Hard crystalline mineral deposit caused by thermal decomposition of soluble bicarbonate ions at elevated tube wall temperatures.',
    cleaningRecipe: 'Acid Clean-In-Place (CIP) wash using 5–10% Sulphamic or Citric acid with corrosion inhibitors at 55°C. Flush with high velocity (>1.5 m/s) to scour remaining residues.',
    buildupRate: 'High in hard-water zones, highly dependent on skin temperatures > 60°C.'
  },
  {
    id: 'caso4',
    name: 'Calcium Sulfate (Anhydrite)',
    conductivity: 1.6,
    description: 'Insoluble high-temperature scale which precipitates on high heat flux surfaces as water hardness concentrations elevate.',
    cleaningRecipe: 'Initial treatment with sodium carbonate or EDTA chelating builder to soften matrix, followed by a warm sulpham-nitric flush or mild mechanical brushing.',
    buildupRate: 'Moderate, occurs primarily in high steam load applications.'
  },
  {
    id: 'silica',
    name: 'Silicate / Glass Scale',
    conductivity: 1.1,
    description: 'Extremely resistive glass-like glassy silica scale that deposits when soluble silicates exceed saturation limit in water cycles.',
    cleaningRecipe: 'Requires strong alkaline cleaner (caustic soda) wash at high temperatures (80°C) to hydrate and dissolve silicate polymers, or hydro-blast (>1200 bar).',
    buildupRate: 'Very slow growth rate, but has extremely high thermal insulation properties.'
  },
  {
    id: 'bio_slime',
    name: 'Organic Bio-Slime & Fungus',
    conductivity: 0.55,
    description: 'Sticky microbial slime and bacterial colony biofilm that adheres to surfaces. Acts as a highly insulating, sticky thermal cushion.',
    cleaningRecipe: 'Shock chlorination surge of 15-20 ppm followed by non-foaming surfactant scrub. Regularly dose non-oxidizing organic biocides to inhibit regrowth cells.',
    buildupRate: 'Extremely rapid growth in untreated river or open tower cooling loop buffers.'
  },
  {
    id: 'iron_rust',
    name: 'Iron Oxide (Corrosion Scale)',
    conductivity: 2.8,
    description: 'Magnetite/Hematite rust scaling occurring from galvanic or oxidative pipe corrosion of upstream carbon-steel process lines.',
    cleaningRecipe: 'Target with mild phosphoric or oxalic acid chelation scrub with passivating sodium silicate builder to protect base metal boundaries.',
    buildupRate: 'Slow to moderate. Strongly correlated with process fluid pH and dissolved oxygen tiers.'
  }
];

export default function FoulingAnalysis({
  metrics,
  daysRemaining
}: FoulingAnalysisProps) {
  // Scaling simulator inputs
  const [selectedDepositId, setSelectedDepositId] = useState<string>('caco3');
  const [depositThickness, setDepositThickness] = useState<number>(0.8); // in mm

  const selectedDeposit = useMemo(() => {
    return DEPOSIT_TYPES.find(d => d.id === selectedDepositId) || DEPOSIT_TYPES[0];
  }, [selectedDepositId]);

  // Derived real-time fouling parameters from physical sensors:
  // Clean coefficient corresponds to pristine design state
  const UA_clean = 12.5; // kW/K (matches DESIGN_UA in calculations.ts)
  const UA_fouled = metrics.ua; // kW/K (current actual ua)

  // 1/Uf = 1/Uc + Rf => Rf = 1/Uf - 1/Uc
  // To avoid divide-by-zero, clamp UA_fouled to a small positive number
  const calculatedRf = useMemo(() => {
    if (UA_fouled <= 0.01) return 9.99;
    const rf = (1 / UA_fouled) - (1 / UA_clean);
    return Math.max(0, rf); // Clamp to zero if cleaned state somehow exceeds design index
  }, [UA_fouled]);

  // Simulated Scaling Thermal Calculations:
  // thermal resistance r = thickness (m) / thermal conductivity (W/m·K)
  const simulatedThermalResistance = useMemo(() => {
    const thicknessM = depositThickness / 1000; // mm to meters
    return thicknessM / selectedDeposit.conductivity; // in m²·K/W
  }, [depositThickness, selectedDeposit]);

  // Calculate the simulation drop in UA from this thermal resistance:
  // If we assume a baseline area of 1.0 m² for simpler mapping:
  // 1/UA_simulated = 1/UA_clean + R_simulation => UA_simulated = 1 / (1/12.5 + R_simulation_in_kW_equivalent)
  // Converting m²·K/W (which corresponds to resistance per unit area) to K/kW:
  // Standard conversion model for simpler display:
  const simRf_KkW = useMemo(() => {
    // 1 K/W is 1000 K/kW. Let's scale m²·K/W to K/kW for convenient addition to UA
    // Since design area A ~ 1.0 m²:
    // Rf_KkW = (simulatedThermalResistance in m²·K/W) * 1000
    return simulatedThermalResistance * 1000;
  }, [simulatedThermalResistance]);

  // Percent efficiency degradation at simulated level
  const simulatedDegradation = useMemo(() => {
    const UA_simulated = 1 / ((1 / UA_clean) + simRf_KkW);
    return Math.max(0, Math.min(100, (1 - UA_simulated / UA_clean) * 100));
  }, [simRf_KkW]);

  // Determine fouling severity categories for actual sensor readings
  const foulingFactor = metrics.foulingFactor; // percent degradation (0-100)
  
  const severityLevel = useMemo(() => {
    if (foulingFactor <= 12) return { text: 'Nominal Clean', color: 'text-emerald-400 bg-emerald-950/20 border-emerald-900', alert: 'low' };
    if (foulingFactor <= 28) return { text: 'Mild Calcium / Oxide Layer', color: 'text-amber-400 bg-amber-950/20 border-amber-900', alert: 'moderate' };
    if (foulingFactor <= 45) return { text: 'Moderate Silt / Deposit Choke', color: 'text-orange-500 bg-orange-950/20 border-orange-900', alert: 'high' };
    return { text: 'Extreme Scales / Immediate CIP Required', color: 'text-red-500 bg-red-950/20 border-red-900', alert: 'critical' };
  }, [foulingFactor]);

  // Synthetic growth historical curve matching simulated scaling thickness progress
  const trendData = useMemo(() => {
    const points = [];
    const maxDay = 25;
    for (let i = 0; i <= maxDay; i++) {
      // S-curve representing scaling growth rate (characteristic of scale accretion cycles)
      const ratio = i / maxDay;
      const t = ratio * ratio * (3 - 2 * ratio); // cubic ease in/out
      const simulatedDayFouling = t * foulingFactor;
      const simulatedDayRf = t * calculatedRf;
      points.push({
        day: `Day -${maxDay - i}`,
        'Fouling Factor (%)': Math.round(simulatedDayFouling),
        'Thermal Resistance (K/kW)': parseFloat(simulatedDayRf.toFixed(4))
      });
    }
    return points;
  }, [foulingFactor, calculatedRf]);

  // Custom text for maintenance and cleaning suggestions
  const getSimulatedRecipe = () => {
    return selectedDeposit.cleaningRecipe;
  };

  return (
    <div id="fouling-analysis-module" className="bg-[#111318] border border-[#2D3139] rounded-lg p-5 shadow-lg flex flex-col h-full">
      {/* HEADER ROW */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2">
          <Layers size={16} className="text-[#3B82F6]" />
          <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">Fouling & Scaling Analysis</h2>
        </div>
        <span className="text-[10px] bg-[#1A1D23] border border-[#2D3139] text-[#3B82F6] px-2.5 py-0.5 rounded font-mono">
          Chemical Engineering Solver
        </span>
      </div>

      {/* CORE FORMULA METRIC HERO */}
      <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded mb-5 relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-[#1A1D23] px-2 py-0.5 rounded text-[#8E9299] font-mono border border-[#2D3139]">
              GOVERNING THERMAL EQUATION
            </span>
          </div>
          {/* Important Equation */}
          <div className="pt-2 font-mono text-base font-black text-[#E0E2E5] tracking-tight">
            <span className="text-[#3B82F6]">1 / U_f</span> = <span className="text-emerald-400">1 / U_c</span> + <span className="text-orange-400">R_f</span>
          </div>
          <p className="text-[10px] text-[#8E9299] leading-relaxed max-w-lg mt-1 font-sans">
            <span className="text-[#3B82F6] font-bold">U_f ({UA_fouled.toFixed(2)} kW/K)</span> = fouled coefficient, <span className="text-emerald-400 font-bold">U_c ({UA_clean} kW/K)</span> = clean design, <span className="text-orange-400 font-bold">R_f = {calculatedRf.toFixed(4)} K/kW</span>.
          </p>
        </div>
        
        {/* Real-time calculated Resistance gauge block */}
        <div className="mt-4 md:mt-0 bg-[#111318] border border-[#2D3139] p-3 rounded text-center w-full md:w-auto md:min-w-[170px]">
          <span className="block text-[9px] font-bold font-mono text-[#8E9299] uppercase">Fouling Resistance (R_f)</span>
          <div className="text-xl font-bold font-mono text-orange-400 my-0.5">
            {calculatedRf.toFixed(4)} <span className="text-2xs text-[#8E9299] font-sans">K/kW</span>
          </div>
          <div className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold leading-normal text-center border mt-1.5 ${severityLevel.color}`}>
            {severityLevel.text}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        
        {/* LEFT COLUMN: CRITICAL TELEMETRY METRIC DETECTS & GAUGE */}
        <div className="space-y-4 flex flex-col justify-between">
          
          {/* PHYSICAL SENSOR CORE METRICS GAUGE */}
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex-1">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider flex items-center">
                <Gauge size={12} className="text-[#3B82F6] mr-1.5" />
                Degradation Level Gauge
              </span>
              <span className="text-[9px] font-mono text-[#8E9299]">
                Baseline: Clean
              </span>
            </div>

            {/* Simulated circular gauge progress tracking */}
            <div className="flex items-center space-x-5 py-2">
              <div className="relative w-20 h-20 shrink-0">
                {/* SVG Gauge */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background Track */}
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    stroke="#1A1D23" 
                    strokeWidth="8" 
                    fill="transparent"
                  />
                  {/* Active Gauge Arc */}
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    stroke={
                      metrics.foulingFactor < 15 
                        ? '#10B981' 
                        : metrics.foulingFactor < 30 
                          ? '#F59E0B' 
                          : metrics.foulingFactor < 45 
                            ? '#F97316' 
                            : '#EF4444'
                    }
                    strokeWidth="8" 
                    fill="transparent"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * Math.max(0.1, Math.min(100, metrics.foulingFactor))) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                </svg>
                {/* Center label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-base font-bold font-mono text-[#E0E2E5] leading-none">
                    {metrics.foulingFactor.toFixed(1)}%
                  </span>
                  <span className="text-[7px] text-[#8E9299] uppercase font-mono mt-0.5">
                    Fouled
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#8E9299] font-medium font-sans">Clean Design Coeff (U_c):</span>
                  <span className="font-bold font-mono text-[#E0E2E5]">12.50 kW/K</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#8E9299] font-medium font-sans">Current Actual (U_f):</span>
                  <span className="font-bold font-mono text-[#3B82F6]">{metrics.ua.toFixed(2)} kW/K</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#8E9299] font-medium font-sans">Efficiency Loss Rate:</span>
                  <span className={`font-bold font-mono ${metrics.foulingFactor > 30 ? 'text-orange-400' : 'text-emerald-400'}`}>
                    {(metrics.effectiveness * 100).toFixed(1)}% Active
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* DYNAMIC MAINTENANCE TIMELINE RECOMMENDATION ALERT */}
          <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded">
            <div className="flex items-start space-x-3">
              {metrics.foulingFactor > 25 ? (
                <div className="p-1.5 rounded bg-rose-950/30 border border-red-900/60 text-red-400">
                  <ShieldAlert size={16} className="animate-pulse" />
                </div>
              ) : (
                <div className="p-1.5 rounded bg-emerald-950/20 border border-emerald-900/60 text-[#10B981]">
                  <CheckCircle2 size={16} />
                </div>
              )}
              
              <div className="space-y-1.5 flex-1">
                <h4 className="text-xs font-bold font-mono text-[#E0E2E5] uppercase">
                  Automatic Cleansing Predictor
                </h4>
                
                <div className="flex items-center space-x-1 font-mono text-2xs text-[#8E9299]">
                  <Calendar size={11} className="text-[#3B82F6]" />
                  <span>Projected CIP Maintenance Trigger:</span>
                  <strong className="text-[#E0E2E5] ml-1">{daysRemaining} Operating Days</strong>
                </div>

                <p className="text-[10px] text-[#8E9299] leading-relaxed">
                  {metrics.foulingFactor > 40 ? (
                    <span className="text-red-400 font-bold">CRITICAL: </span>
                  ) : metrics.foulingFactor > 20 ? (
                    <span className="text-amber-400 font-bold">ADVISORY: </span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">STABLE: </span>
                  )}{' '}
                  {metrics.foulingFactor > 25 
                    ? `Scale buildup detected. CIP flush recommended to restore performance.`
                    : `Fluid pathways clean. Next check in 120 operating days.`}
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: INTERACTIVE SCALING & CALCIUM EFFECT SIMULATOR */}
        <div className="bg-[#0A0B0D] border border-[#2D3139] p-5 rounded flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5 border-b border-[#2D3139] pb-1.5">
              <span className="text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider flex items-center">
                <Sparkles size={11} className="text-[#3B82F6] mr-1.5" />
                Scaling Deposit Simulator
              </span>
              <span className="text-[9px] bg-[#1A1D23] px-2 py-0.5 rounded text-[#3B82F6] border border-[#2D3139] font-mono uppercase">
                Predictive Model
              </span>
            </div>

            {/* Deposit Type dropdown dropdown */}
            <div className="mb-3.5 space-y-1">
              <label className="block text-[9px] font-bold font-mono text-[#8E9299] uppercase">
                1. SELECT PRECIPITATE (SCALING AGENT)
              </label>
              <select 
                value={selectedDepositId}
                onChange={(e) => setSelectedDepositId(e.target.value)}
                className="w-full bg-[#111318] border border-[#2D3139] rounded px-2 py-1.5 text-xs text-[#E0E2E5] font-sans focus:outline-none focus:border-[#3B82F6]"
              >
                {DEPOSIT_TYPES.map((type) => (
                  <option key={type.id} value={type.id} className="bg-[#111318]">
                    {type.name} (k = {type.conductivity} W/m·K)
                  </option>
                ))}
              </select>
            </div>

            {/* Thickness and slider */}
            <div className="mb-4 space-y-1.5 bg-[#111318] p-3 rounded border border-[#2D3139]">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-[#8E9299] font-bold font-mono uppercase">
                  2. TEST DEPOSIT THICKNESS
                </span>
                <span className="text-orange-400 font-bold font-mono">
                  {depositThickness.toFixed(1)} mm
                </span>
              </div>
              <input 
                type="range"
                min="0.0"
                max="3.0"
                step="0.1"
                value={depositThickness}
                onChange={(e) => setDepositThickness(parseFloat(e.target.value))}
                className="w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer"
              />
              <div className="flex justify-between text-[8px] text-[#8E9299] font-mono leading-none">
                <span>0.0 mm (Pristine)</span>
                <span>1.5 mm</span>
                <span>3.0 mm (Choked)</span>
              </div>
            </div>

            {/* Calculated Simulation output readout */}
            <div className="grid grid-cols-2 gap-3 mb-4 text-left">
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase">
                  Thermal Barrier (R_scale)
                </span>
                <span className="text-xs font-bold font-mono text-orange-400">
                  {simulatedThermalResistance.toExponential(3)}
                  <span className="text-[8px] text-[#8E9299] font-normal font-sans ml-1">m²·K/W</span>
                </span>
              </div>
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase">
                  Simulated UA Loss
                </span>
                <span className="text-xs font-bold font-mono text-red-400">
                  {simulatedDegradation.toFixed(1)}% Drop
                </span>
              </div>
            </div>
          </div>

          {/* Recipe suggestion */}
          <div className="bg-[#111318]/45 border border-[#2D3139]/50 p-3 rounded text-[10px] space-y-1.5 leading-normal">
            <span className="text-[9px] font-bold text-[#3B82F6] font-mono uppercase block">
              TARGETED CHEMICAL CIP PROCEDURE:
            </span>
            <p className="text-[#8E9299] font-sans">
              {getSimulatedRecipe()}
            </p>
          </div>
        </div>

      </div>

      {/* TREND GRAPH ROW: ACCUMULATED THERMAL ACCRETION RATE */}
      <div className="mt-5 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center space-x-1.5">
            <TrendingUp size={12} className="text-[#3B82F6]" />
            <span className="text-[10px] font-bold font-mono text-[#8E9299] uppercase">
              Accumulated Fouling Accretion Model (25-Day Trend)
            </span>
          </div>
          <span className="text-[8px] text-[#8E9299] font-mono uppercase bg-[#111318] border border-[#2D3139] px-2 py-0.5 rounded">
            Simulated Kinetic Plot
          </span>
        </div>

        <div style={{ width: '100%', height: 130 }} className="font-mono text-2xs">
          <ResponsiveContainer>
            <AreaChart data={trendData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="foulingChartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="day" 
                stroke="#475569" 
                fontSize={8} 
                tickLine={false} 
                interval={Math.ceil(trendData.length / 5)}
              />
              <YAxis 
                stroke="#ef4444" 
                fontSize={8} 
                tickLine={false} 
                domain={[0, 100]}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#020617', border: '1px solid #334155', borderRadius: '6px' }}
                labelStyle={{ fontSize: '9px', fontWeight: 'bold', color: '#94a3b8', fontFamily: 'monospace' }}
                itemStyle={{ fontSize: '10px', color: '#f1f5f9', padding: '1px 0' }}
              />
              <Area 
                type="monotone" 
                dataKey="Fouling Factor (%)" 
                stroke="#ef4444" 
                strokeWidth={1.5}
                fillOpacity={1}
                fill="url(#foulingChartGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
