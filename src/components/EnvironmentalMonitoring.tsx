/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { SensorReading, CalculationMetrics } from '../types';
import { 
  Leaf, 
  TrendingDown, 
  HelpCircle, 
  Info, 
  TrendingUp, 
  Zap, 
  Globe, 
  Sparkles 
} from 'lucide-react';

interface EnvironmentalMonitoringProps {
  reading: SensorReading;
  metrics: CalculationMetrics;
}

export default function EnvironmentalMonitoring({
  reading,
  metrics
}: EnvironmentalMonitoringProps) {
  
  // Thermodynamic CO₂ offset calculations
  // Burning fuel (gas/heavy oils) in industrial preheaters/furnaces emits CO₂.
  // Standard natural gas furnace: 0.181 kg CO₂ per kW-hr of raw thermal energy.
  // Standard heavy bunker fuel oils: 0.268 kg CO₂ per kW-hr.
  const naturalGasEmissionFactor = 0.181; // kg CO₂ / kWh
  const furnaceEfficiency = 0.82; // 82% typ. combustion eff

  // Live average thermal recovery rate
  const heatSavedKW = metrics.qAvg;

  // CO₂ saved per hour = (Q_avg kW * 1 hr / Efficiency) * Emission Factor
  const co2SavedKgPerHour = useMemo(() => {
    const energySavedKWh = heatSavedKW / furnaceEfficiency;
    return Math.max(0, energySavedKWh * naturalGasEmissionFactor);
  }, [heatSavedKW]);

  // Annual projection (assuming continuously active 300 days a year/7200 hrs)
  const co2SavedTonsYearly = useMemo(() => {
    const kgSavedYear = co2SavedKgPerHour * 7200;
    return Math.max(0, kgSavedYear / 1000); // 1 Ton = 1000 kg
  }, [co2SavedKgPerHour]);

  // Tree offset index: A mature forest tree absorbs approx 22.0 kg CO₂ per year
  const treeAbsorptionCapacityKgYear = 22.0;
  const equivalentTreesSaved = useMemo(() => {
    const annualKg = co2SavedKgPerHour * 7200;
    const computedTrees = annualKg / treeAbsorptionCapacityKgYear;
    return Math.max(0, Math.round(computedTrees));
  }, [co2SavedKgPerHour]);

  // Financial Carbon Credit offsets: 1 carbon permit = 1 Ton of CO₂ reduction
  // European Union/compliance global carbon cost approx $65.00 per Ton
  const carbonCreditsEarningHourly = useMemo(() => {
    const tonsPerHour = co2SavedKgPerHour / 1000;
    const rateDollarPerTon = 65.00;
    return Math.max(0, tonsPerHour * rateDollarPerTon);
  }, [co2SavedKgPerHour]);

  // Scope sustainability index score
  const carbonFootprintGrade = useMemo(() => {
    if (co2SavedTonsYearly > 500) {
      return { grade: 'A+ THERMAL RECLAIM', desc: 'Outstanding carbon retention loop setup.' };
    }
    if (co2SavedTonsYearly > 250) {
      return { grade: 'A INDUSTRIAL RECLAIM', desc: 'Excellent loop performance margins.' };
    }
    return { grade: 'B ECO SATURATION', desc: 'Acceptable sustainability loop density.' };
  }, [co2SavedTonsYearly]);

  return (
    <div id="environmental-sustainability-monitoring-panel" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 shadow-lg flex flex-col h-full relative overflow-hidden">
      
      {/* DECORATIVE LIGHT GREEN GLOW FOR ECOLOGICAL MODE */}
      <div className="absolute top-0 right-0 w-44 h-44 bg-emerald-950/20 rounded-full filter blur-3xl pointer-events-none" />

      {/* HEADER SECTION */}
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2.5">
          <Leaf size={17} className="text-emerald-400 animate-[bounce_3s_infinite]" />
          <div>
            <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
              Refinery CO₂ & Sustainability Monitor
            </h2>
            <span className="text-[10px] text-emerald-400 font-mono block">Scope 1 Greenhouse Gas Carbon Accounts</span>
          </div>
        </div>
        <span className="text-[9px] bg-emerald-950/30 text-emerald-400 border border-emerald-900/40 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
          Enviro rating check
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* COL 1: CO2 EMISSIONS MITIGATION OVERVIEW */}
        <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-3.5">
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider">
              A. Carbon Displacement Indices
            </span>

            <div className="bg-[#111318] p-3 rounded.5 border border-[#2D3139]/50">
              <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">
                CO₂ Emissions Dispelled
              </span>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-xl font-black font-mono text-emerald-400">
                  {co2SavedKgPerHour.toFixed(2)}
                </span>
                <span className="text-2xs text-[#8E9299] font-mono">kg CO₂ / hr</span>
              </div>
              <p className="text-[10px] text-[#8E9299] mt-2 leading-tight">
                Emissions averted by recycling steam and preheating processes, bypassing traditional boiler grids.
              </p>
            </div>

            <div className="bg-[#111318] p-3 rounded.5 border border-[#2D3139]/50">
              <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">
                Annual Equivalent Mitigation
              </span>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-xl font-black font-mono text-emerald-400">
                  {co2SavedTonsYearly.toFixed(1)}
                </span>
                <span className="text-2xs text-[#8E9299] font-mono">Metric Tons / yr</span>
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-3.5 border-t border-[#2D3139] text-[9px] font-mono text-[#8E9299] leading-tight">
            <span>Combustion footprint: </span>
            <span className="text-emerald-400 font-bold">Natural Gas fuel model</span>
          </div>
        </div>

        {/* COL 2: BIOSPHERE EQUIVALENTS & RECYCLING METRICS */}
        <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-4">
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider">
              B. Biosphere Offsets & Permitting
            </span>

            {/* Trees Card */}
            <div className="flex items-center space-x-3 bg-[#111318] p-3 rounded.5 border border-[#2D3139]/50">
              <div className="p-1.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 flex-shrink-0">
                <Globe size={18} />
              </div>
              <div>
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase">Mature Trees Equivalent</span>
                <span className="text-lg font-black font-mono text-emerald-400">
                  {equivalentTreesSaved.toLocaleString()}
                </span>
                <span className="block text-[8px] text-[#8E9299] leading-none mt-0.5">Trees absorbing CO₂ over one crop-yr</span>
              </div>
            </div>

            {/* Carbon Credits Card */}
            <div className="flex items-center space-x-3 bg-[#111318] p-3 rounded.5 border border-[#2D3139]/50">
              <div className="p-1.5 rounded bg-teal-950/40 text-teal-400 border border-teal-900/60 flex-shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase font-bold">Carbon Offset Permits</span>
                <span className="text-lg font-black font-mono text-[#E0E2E5]">
                  ${carbonCreditsEarningHourly.toFixed(3)}
                </span>
                <span className="block text-[8px] text-[#8E9299] leading-none mt-0.5">Earning value per operational hour</span>
              </div>
            </div>
          </div>

          <p className="text-[8.5px] italic text-[#8E9299] mt-3 leading-none text-right font-mono">
            Compliance offset rate: $65.00/tCO₂
          </p>
        </div>

        {/* COL 3: ENVIRONMENTAL RATING INDEX CARDS */}
        <div className="bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-3.5">
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider">
              C. Sustainability Performance Class
            </span>

            {/* Scoring Box */}
            <div className="bg-emerald-950/20 border border-emerald-900/60 p-3.5 rounded text-center my-0.5">
              <span className="block text-[8px] font-mono text-[#8E9299] uppercase tracking-wider">Combustion Loop Rating</span>
              <div className="text-base font-black text-emerald-400 font-mono my-1">
                {carbonFootprintGrade.grade}
              </div>
              <span className="block text-[9px] text-[#8E9299] font-sans leading-tight mt-1 bg-emerald-950/10 p-1 rounded">
                {carbonFootprintGrade.desc}
              </span>
            </div>
          </div>

          <div className="bg-[#111318] p-2.5 rounded border border-[#2D3139] text-[9.5px] leading-relaxed text-[#8E9299] font-sans">
            <div className="flex items-center space-x-1 mb-1 font-mono font-bold text-[#E0E2E5] text-[8px] uppercase">
              <Info size={11} className="text-emerald-400" />
              <span>ASTM E2725 GREEN STANDARDS</span>
            </div>
            <p className="text-[10px]">
              Every metric megawatt recovered in the heat exchanger bypassed equivalent atmospheric heat rejection loops, reducing secondary thermal water plume hazards.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
