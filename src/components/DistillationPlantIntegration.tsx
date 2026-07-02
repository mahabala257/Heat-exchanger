/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { SensorReading, CalculationMetrics, SimulationMode } from '../types';
import { 
  ShieldAlert, 
  Flame, 
  RotateCcw, 
  Compass, 
  Layers, 
  Gauge, 
  Power, 
  Activity, 
  Grid3X3, 
  ChevronRight, 
  Info,
  Server,
  Zap,
  Thermometer,
  AlertOctagon
} from 'lucide-react';

interface DistillationPlantIntegrationProps {
  reading: SensorReading;
  metrics: CalculationMetrics;
  mode: SimulationMode;
  setMode: (mode: SimulationMode) => void;
  hotFluid: string;
  setHotFluid: (f: string) => void;
  coldFluid: string;
  setColdFluid: (f: string) => void;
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

type PlantRole = 'preheater' | 'condenser' | 'reboiler';

export default function DistillationPlantIntegration({
  reading,
  metrics,
  mode,
  setMode,
  hotFluid,
  setHotFluid,
  coldFluid,
  setColdFluid,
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
}: DistillationPlantIntegrationProps) {
  const [activeRole, setActiveRole] = useState<PlantRole>('preheater');
  const [esdActive, setEsdActive] = useState<boolean>(false);
  const [reliefValveOpen, setReliefValveOpen] = useState<boolean>(false);

  // Auto configure presets when a distillation role is selected
  const applyRolePreset = (role: PlantRole) => {
    setActiveRole(role);
    setUseManualOverrides(true);
    setEsdActive(false);

    if (role === 'preheater') {
      setHotFluid('ethanol');
      setColdFluid('oil');
      setManualTHotIn(135.0);
      setManualTColdIn(45.0);
      setManualMHotFlow(2.1);
      setManualMColdFlow(2.4);
    } else if (role === 'condenser') {
      setHotFluid('steam');
      setColdFluid('water');
      setManualTHotIn(90.0);
      setManualTColdIn(22.0);
      setManualMHotFlow(1.6);
      setManualMColdFlow(3.2);
    } else if (role === 'reboiler') {
      setHotFluid('steam');
      setColdFluid('chemicals');
      setManualTHotIn(185.0);
      setManualTColdIn(115.0);
      setManualMHotFlow(2.8);
      setManualMColdFlow(1.5);
    }
  };

  // Trigger Emergency Shutdown
  const triggerEmergencyShutdown = () => {
    setEsdActive(true);
    setUseManualOverrides(true);
    setManualMHotFlow(0.1); // Safely restricted to minimum scavenger flows
    setManualMColdFlow(0.1); 
    setManualTHotIn(25.0);  // Quick depressurization & cooling down
    setManualTColdIn(20.0);
    setReliefValveOpen(true); // Open pressure relief system instantly
  };

  // Reset Shutdown System
  const resetEmergencyShutdown = () => {
    setEsdActive(false);
    setReliefValveOpen(false);
    applyRolePreset(activeRole); // Restore current role presets
  };

  // Dynamic Runaway Index Calculation
  // In exothermic chemical engineering lines, runaway is highly sensitive to hot inlet temp,
  // cooling water flows, and critical scale resistance.
  const runawayIndex = useMemo(() => {
    if (esdActive) return 0;
    
    // Scale calculations
    const tempImpact = Math.max(0, (reading.tHotIn - 70) * 0.7);
    const quotientFlow = reading.mColdFlow > 0.1 ? (reading.mHotFlow / reading.mColdFlow) * 12 : 60;
    const foulingImpact = metrics.foulingFactor * 0.4;
    const modeMultiplier = mode === 'overheating' ? 25 : mode === 'blockage' ? 35 : 0;

    const computed = Math.round(tempImpact + quotientFlow + foulingImpact + modeMultiplier);
    return Math.max(0, Math.min(100, computed));
  }, [reading.tHotIn, reading.mHotFlow, reading.mColdFlow, metrics.foulingFactor, mode, esdActive]);

  // Runaway levels
  const runawaySeverity = useMemo(() => {
    if (esdActive) {
      return { text: 'ESD CONTROL LAUNCHED', color: 'text-emerald-400 border-emerald-950/40 bg-emerald-950/10' };
    }
    if (runawayIndex < 35) {
      return { text: 'THERMAL EQUILIBRIUM STABLE', color: 'text-emerald-400 border-emerald-950/40 bg-emerald-950/10' };
    }
    if (runawayIndex < 70) {
      return { text: 'ELEVATED REACTION DISSIPATION', color: 'text-amber-400 border-amber-950/40 bg-amber-950/10' };
    }
    return { text: 'HIGH RISK: RUNAWAY IMMINENT', color: 'text-red-400 border-red-950 bg-red-950/20 shadow-[0_0_10px_rgba(239,68,68,0.25)]' };
  }, [runawayIndex, esdActive]);

  // Overpressure warnings evaluation
  const pressLimit = 350; // kPa threshold limit
  const hotPressureDrop = reading.pHotIn;
  const coldPressureDrop = reading.pColdIn;

  const overpressureAlert = useMemo(() => {
    if (esdActive) return { active: false, msg: 'Normal Vent Mode' };
    if (hotPressureDrop > pressLimit || coldPressureDrop > pressLimit) {
      return { 
        active: true, 
        msg: `OVERPRESSURE DETECTED (${Math.max(hotPressureDrop, coldPressureDrop).toFixed(1)} kPa) - ACTUATING BYPASS VALVE`
      };
    }
    return { active: false, msg: 'All internal bounds rated safe' };
  }, [hotPressureDrop, coldPressureDrop, esdActive]);

  // Specific role descriptions to present
  const roleDetails = useMemo(() => {
    switch (activeRole) {
      case 'preheater':
        return {
          title: 'Reactor Feed Preheating Unit',
          location: 'Upstream Furnace Feed Loop',
          desc: 'Utilizes high-temperature liquid product of the downstream Hydrotreater reactor to warm raw cold crude oils entering the processing unit, thereby reclaiming substantial thermal recovery and minimizing carbon fuel burnt in gas-fired furnace heaters.',
          hotStream: 'Hot Reactor Chemical Effluent',
          coldStream: 'Raw Hydrocarbon Hydrocracker Feed',
          warningZone: '115°C - 145°C (Flash point danger limits)'
        };
      case 'condenser':
        return {
          title: 'Overhead Column Vapor Condenser',
          location: 'Fractionating Tower Dome Overhead',
          desc: 'Rapidly cools high-velocity overhead vapor compounds escaping the column top. Exchanges heat with recirculated utility sea/cooling water loop to condense light distillates (kerosene/naphthas) into high-purity liquid buffer storage.',
          hotStream: 'Column Overhead Refined Vapors',
          coldStream: 'Recirculated Chilled Cooling Loop Water',
          warningZone: '85°C - 105°C (Vapor flashing boundary)'
        };
      case 'reboiler':
        return {
          title: 'Distillation Bottoms Reboiler Heating',
          location: 'Fractionating Column Base Re-boiler',
          desc: 'Supplies continuous fractional vapor energy returning to the tower. Partially boils bottom atmospheric residue liquids through mechanical exchange with superheated refinery dry steam or thermal heat transfer media carriers.',
          hotStream: 'Superheated Utility Process Steam',
          coldStream: 'Heavy Column Bottom Petrochemicals',
          warningZone: '160°C - 200°C (Mechanical fatigue bounds)'
        };
    }
  }, [activeRole]);

  return (
    <div id="distillation-plant-integration-panel" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 shadow-lg flex flex-col h-full relative overflow-hidden">
      
      {/* BACKGROUND GRAPHIC HAZARD STRIPES DURING ESD */}
      {esdActive && (
        <div className="absolute top-0 inset-x-0 h-1.5 bg-stripes bg-red-600 animate-[pulse_1.5s_infinite]"></div>
      )}

      {/* HEADER SECTION */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2.5">
          <Server size={17} className="text-blue-500" />
          <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
            Distillation Plant & Process Safety Console
          </h2>
        </div>
        <span className="text-[9px] bg-blue-950/20 border border-blue-900/60 text-blue-400 px-2 py-0.5 rounded font-mono font-bold tracking-wider">
          Facility mimic
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* PANEL SECTION 1: COLUMN SETUP ROLE SELECTOR & MIMIC SCHEMA */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div>
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider mb-2">
              A. Distillation Setup Configuration
            </span>
            <p className="text-[10px] text-[#8E9299] leading-relaxed mb-4">
              Select the active role of the heat exchanger in the refinery circuit. Presets apply automatically.
            </p>

            {/* BUTTON GROUP SELECTION tabs */}
            <div className="space-y-2">
              <button
                onClick={() => applyRolePreset('preheater')}
                className={`w-full text-left p-2.5 rounded border transition-all cursor-pointer flex items-center justify-between font-mono ${
                  activeRole === 'preheater' && !esdActive
                    ? 'bg-blue-950/20 border-blue-600 text-blue-400 font-bold'
                    : 'bg-[#111318] border-[#2D3139] text-[#8E9299] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${activeRole === 'preheater' && !esdActive ? 'bg-blue-400 animate-ping' : 'bg-[#2D3139]'}`}></span>
                  <span className="text-2xs">1. REACTOR FEED PREHEATER</span>
                </div>
                <ChevronRight size={12} />
              </button>

              <button
                onClick={() => applyRolePreset('condenser')}
                className={`w-full text-left p-2.5 rounded border transition-all cursor-pointer flex items-center justify-between font-mono ${
                  activeRole === 'condenser' && !esdActive
                    ? 'bg-blue-950/20 border-blue-600 text-blue-400 font-bold'
                    : 'bg-[#111318] border-[#2D3139] text-[#8E9299] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${activeRole === 'condenser' && !esdActive ? 'bg-blue-400 animate-ping' : 'bg-[#2D3139]'}`}></span>
                  <span className="text-2xs">2. COLUMN OVERHEAD CONDENSER</span>
                </div>
                <ChevronRight size={12} />
              </button>

              <button
                onClick={() => applyRolePreset('reboiler')}
                className={`w-full text-left p-2.5 rounded border transition-all cursor-pointer flex items-center justify-between font-mono ${
                  activeRole === 'reboiler' && !esdActive
                    ? 'bg-blue-950/20 border-blue-600 text-blue-400 font-bold'
                    : 'bg-[#111318] border-[#2D3139] text-[#8E9299] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${activeRole === 'reboiler' && !esdActive ? 'bg-blue-400 animate-ping' : 'bg-[#2D3139]'}`}></span>
                  <span className="text-2xs">3. COLUMN BOTTOMS REBOILER</span>
                </div>
                <ChevronRight size={12} />
              </button>
            </div>
          </div>

          {/* DYNAMIC METRIC READINGS FOR PRESET DESIGN */}
          <div className="mt-4 pt-3 border-t border-[#2D3139] grid grid-cols-2 gap-2 text-2xs font-mono">
            <div className="bg-[#111318] p-2 rounded">
              <span className="block text-[8px] text-[#8E9299]">Selected Loop Fluid:</span>
              <span className="text-blue-400 font-bold overflow-hidden text-ellipsis whitespace-nowrap block">
                {hotFluid.toUpperCase().replace('_', ' ')} / {coldFluid.toUpperCase().replace('_', ' ')}
              </span>
            </div>
            <div className="bg-[#111318] p-2 rounded">
              <span className="block text-[8px] text-[#8E9299]">Heat Load:</span>
              <span className="text-amber-400 font-bold block">{metrics.qAvg.toFixed(1)} kW</span>
            </div>
          </div>
        </div>

        {/* PANEL SECTION 2: PHYSICAL COLUMN DIAGRAM MIMIC DETAIL */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div>
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider mb-2">
              B. Mimic Loop Specifications
            </span>

            <div className="bg-[#111318] border border-[#2D3139] p-3 rounded font-mono text-2xs space-y-2">
              <div className="flex justify-between border-b border-[#2D3139] pb-1.5 items-center">
                <span className="text-blue-400 font-bold uppercase">{roleDetails?.title}</span>
                <span className="text-[8px] bg-blue-950/30 text-blue-300 border border-blue-900 px-1 py-0.5 rounded leading-none">{roleDetails?.location}</span>
              </div>
              <p className="text-[10px] text-[#8E9299] font-sans leading-normal">
                {roleDetails?.desc}
              </p>
              
              <div className="pt-1.5 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-[#8E9299]">Tube Side (Hot):</span>
                  <span className="text-[#E0E2E5] font-semibold">{roleDetails?.hotStream}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E9299]">Shell Side (Cold):</span>
                  <span className="text-[#E0E2E5] font-semibold">{roleDetails?.coldStream}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E9299]">Hazardous Zone Boundary:</span>
                  <span className="text-red-400 font-semibold">{roleDetails?.warningZone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* DYNAMIC SAFETY INDICATOR GAUGE THERMOMETER */}
          <div className="space-y-1.5 mt-3.5">
            <div className="flex justify-between items-center text-2xs font-mono">
              <span className="text-[#8E9299] flex items-center">
                <Thermometer size={12} className="text-red-400 mr-1" />
                Physical Temperature Zone Profile
              </span>
              <span className="text-red-400 font-bold">{reading.tHotIn.toFixed(1)}°C Inlet</span>
            </div>
            
            <div className="h-2 w-full bg-[#1A1D23] rounded-full overflow-hidden flex border border-[#2D3139]">
              {/* Normal green zone */}
              <div className="h-full bg-emerald-500" style={{ width: '40%' }}></div>
              {/* Saturated warning */}
              <div className="h-full bg-amber-500" style={{ width: '30%' }}></div>
              {/* Critical Runaway red zone */}
              <div className="h-full bg-red-500" style={{ width: '30%' }}></div>
            </div>
            <div className="flex justify-between text-[8px] text-[#8E9299] font-mono leading-none">
              <span>Stable (0-80°C)</span>
              <span>Warning (81-120°C)</span>
              <span>Critical Risk (120°C+)</span>
            </div>
          </div>
        </div>

        {/* PANEL SECTION 3: REFINERY PROCESS SAFETY CONTROLS, RUNAWAY WATCH & ESD */}
        <div className="lg:col-span-1 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-3.5">
            <span className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase tracking-wider">
              C. Refinery Runaway & Safety Alarms
            </span>

            {/* Overpressure Safety indicator */}
            <div className={`p-3 rounded border text-2xs font-mono flex items-center space-x-2.5 transition-all ${
              overpressureAlert.active 
                ? 'bg-rose-950/20 border-red-500 text-red-400 animate-pulse' 
                : 'bg-[#111318] border-[#2D3139] text-[#8E9299]'
            }`}>
              <AlertOctagon size={14} className={overpressureAlert.active ? 'text-red-400' : 'text-[#8E9299]'} />
              <div>
                <span className="block font-bold">REFINERY OVERPRESSURE WATCH</span>
                <span>{overpressureAlert.msg}</span>
              </div>
            </div>

            {/* RUNAWAY DIAL INDEX */}
            <div className="bg-[#111318] border border-[#2D3139] p-3 rounded space-y-1.5">
              <div className="flex justify-between items-center text-2xs font-mono">
                <span className="text-[#8E9299]">Exothermic Runaway Risk Matrix:</span>
                <span className={`font-bold ${runawayIndex > 70 ? 'text-red-500' : runawayIndex > 35 ? 'text-amber-500' : 'text-emerald-500'}`}>
                  {runawayIndex}% Index
                </span>
              </div>
              <div className="h-1.5 bg-[#1A1D23] rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${runawayIndex > 70 ? 'bg-red-500' : runawayIndex > 35 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                  style={{ width: `${runawayIndex}%` }}
                ></div>
              </div>
              <div className={`text-[9px] border px-2 py-0.5 rounded leading-normal text-center font-mono font-bold ${runawaySeverity.color}`}>
                {runawaySeverity.text}
              </div>
            </div>
          </div>

          {/* EMERGENCY SHUTDOWN ACTUATOR BUTTON (ESD) */}
          <div className="mt-4 pt-3 border-t border-[#2D3139] space-y-2">
            {!esdActive ? (
              <button
                onClick={triggerEmergencyShutdown}
                className="w-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-mono text-[10px] font-black tracking-widest py-2.5 px-4 rounded shadow-[0_4px_15px_rgba(220,38,38,0.4)] transition-all flex items-center justify-center space-x-1 border border-red-500 cursor-pointer animate-[pulse_2s_infinite]"
              >
                <Power size={12} className="animate-spin" />
                <span>ACTUATE ESD: SHUT DOWN PROCESS LOOP</span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="bg-red-950/20 border border-red-900 rounded p-2 text-center text-red-400 font-mono text-[9px] font-bold animate-[pulse_1s_infinite]">
                  ⚠️ ESD SAFETY ISOLATION ENFORCED (SOLENOIDS LATCHED @ 0% FLOW)
                </div>
                <button
                  onClick={resetEmergencyShutdown}
                  className="w-full bg-[#111318] hover:bg-[#1A1D23] text-emerald-400 hover:text-emerald-300 font-mono text-[10px] font-bold tracking-wider py-2 px-4 rounded border border-emerald-900/60 flex items-center justify-center space-x-1.5 cursor-pointer transition-all"
                >
                  <RotateCcw size={11} />
                  <span>RESET EMERGENCY SOLENOIDS (NORMAL RETRIEVAL)</span>
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
