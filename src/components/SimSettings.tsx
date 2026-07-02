/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExchangerType, DesignType, SimulationMode, FluidProperties } from '../types';
import { 
  Wrench, 
  Settings, 
  Play, 
  Pause, 
  FlaskConical, 
  Tv2
} from 'lucide-react';

interface SimSettingsProps {
  flowType: ExchangerType;
  setFlowType: (type: ExchangerType) => void;
  designType: DesignType;
  setDesignType: (type: DesignType) => void;
  mode: SimulationMode;
  setMode: (mode: SimulationMode) => void;
  simSpeed: number;
  setSimSpeed: (speed: number) => void;
  hotFluid: string;
  setHotFluid: (pair: string) => void;
  coldFluid: string;
  setColdFluid: (pair: string) => void;
  
  // Custom manual overrides
  useManualOverrides: boolean;
  setUseManualOverrides: (val: boolean) => void;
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

export default function SimSettings({
  flowType, setFlowType,
  designType, setDesignType,
  mode, setMode,
  simSpeed, setSimSpeed,
  hotFluid, setHotFluid,
  coldFluid, setColdFluid,
  useManualOverrides, setUseManualOverrides,
  manualTHotIn, setManualTHotIn,
  manualTColdIn, setManualTColdIn,
  manualMHotFlow, setManualMHotFlow,
  manualMColdFlow, setManualMColdFlow,
  resetAllManualOverrides
}: SimSettingsProps) {

  const getScenarioClass = (val: SimulationMode) => {
    if (mode === val) {
      switch (val) {
        case 'normal': return 'bg-[#0A0B0D] text-[#10B981] border border-[#10B981]/60 font-semibold';
        case 'fouling': return 'bg-[#0A0B0D] text-[#F59E0B] border border-[#F59E0B]/60 font-semibold';
        case 'blockage': return 'bg-[#0A0B0D] text-[#EF4444] border border-[#EF4444]/60 font-semibold';
        case 'overheating': return 'bg-[#0A0B0D] text-[#F97316] border border-[#F97316]/60 font-semibold';
        case 'leak': return 'bg-[#0A0B0D] text-[#3B82F6] border border-[#3B82F6]/60 font-semibold';
      }
    }
    return 'bg-[#0A0B0D] text-[#8E9299] border border-[#2D3139] hover:bg-[#1A1D23] hover:text-[#E0E2E5]';
  };

  return (
    <div id="sim-settings-panel" className="bg-[#111318] border border-[#2D3139] rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2">
          <Settings size={16} className="text-[#8E9299]" />
          <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">Control Desk</h2>
        </div>
        <span className="text-[10px] bg-[#0A0B0D] border border-[#2D3139] text-[#8E9299] px-2 py-0.5 rounded font-mono">
          Interactive Solvers
        </span>
      </div>

      {/* EXCHANGER CORE SPECS */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase mb-1">FLOW TYPE</label>
          <div className="flex rounded border border-[#2D3139] overflow-hidden">
            <button
              onClick={() => setFlowType('counter_flow')}
              className={`flex-1 py-1.5 text-2xs font-bold uppercase transition-all ${
                flowType === 'counter_flow'
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-[#0A0B0D] text-[#8E9299] hover:text-[#E0E2E5] hover:bg-[#1A1D23]'
              }`}
            >
              Counter
            </button>
            <button
              onClick={() => setFlowType('parallel_flow')}
              className={`flex-1 py-1.5 text-2xs font-bold uppercase transition-all border-l border-[#2D3139] ${
                flowType === 'parallel_flow'
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-[#0A0B0D] text-[#8E9299] hover:text-[#E0E2E5] hover:bg-[#1A1D23]'
              }`}
            >
              Parallel
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase mb-1">CONSTRUCTION</label>
          <div className="flex rounded border border-[#2D3139] overflow-hidden">
            <button
              onClick={() => setDesignType('shell_and_tube')}
              className={`flex-1 py-1.5 text-2xs font-bold uppercase transition-all ${
                designType === 'shell_and_tube'
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-[#0A0B0D] text-[#8E9299] hover:text-[#E0E2E5] hover:bg-[#1A1D23]'
              }`}
            >
              Shell/Tube
            </button>
            <button
              onClick={() => setDesignType('plate_and_frame')}
              className={`flex-1 py-1.5 text-2xs font-bold uppercase transition-all border-l border-[#2D3139] ${
                designType === 'plate_and_frame'
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-[#0A0B0D] text-[#8E9299] hover:text-[#E0E2E5] hover:bg-[#1A1D23]'
              }`}
            >
              Plate/Frame
            </button>
          </div>
        </div>
      </div>

      {/* CHEMICAL FLUIDS SELECTOR */}
      <div className="mb-4 bg-[#0A0B0D] p-3 rounded border border-[#2D3139]">
        <label className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase mb-2">
          CHEMICAL PROCESS SIMULATION FLUIDS
        </label>
        
        {/* TUBE SIDE FLUID */}
        <div className="mb-2.5">
          <span className="block text-[8px] font-mono font-bold text-[#8E9299] uppercase mb-1">TUBE SIDE (HOT MEDIUM)</span>
          <div className="grid grid-cols-5 gap-1">
            {['steam', 'water', 'oil', 'ethanol', 'chemicals'].map((f) => (
              <button
                key={f}
                onClick={() => setHotFluid(f)}
                className={`py-1.5 text-[8.5px] font-mono leading-none tracking-tighter truncate rounded transition-all border ${
                  hotFluid === f 
                    ? 'bg-red-950/20 text-red-400 border-red-900/60 font-bold' 
                    : 'bg-[#111318] text-[#8E9299] border-[#2D3139] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
                title={f}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* SHELL SIDE FLUID */}
        <div>
          <span className="block text-[8px] font-mono font-bold text-[#8E9299] uppercase mb-1">SHELL SIDE (COLD MEDIUM)</span>
          <div className="grid grid-cols-5 gap-1">
            {['steam', 'water', 'oil', 'ethanol', 'chemicals'].map((f) => (
              <button
                key={f}
                onClick={() => setColdFluid(f)}
                className={`py-1.5 text-[8.5px] font-mono leading-none tracking-tighter truncate rounded transition-all border ${
                  coldFluid === f 
                    ? 'bg-sky-950/20 text-sky-400 border-sky-900/60 font-bold' 
                    : 'bg-[#111318] text-[#8E9299] border-[#2D3139] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                }`}
                title={f}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* DETAILED SIMULATION SCENARIO SELECTOR */}
      <div className="mb-4 flex-1">
        <label className="block text-[10px] font-bold font-mono text-[#8E9299] uppercase mb-1.5">
          SIMULATED SCENARIO INJECTION
        </label>
        <div className="flex flex-col space-y-2">
          <button
            onClick={() => { setMode('normal'); setUseManualOverrides(false); }}
            className={`flex items-center justify-between p-2 rounded text-xs transition-all ${getScenarioClass('normal')}`}
          >
            <span className="font-semibold font-mono">Normal Baseline</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0A0B0D] text-[#10B981] border border-[#2D3139]">Optimal Operation</span>
          </button>
          <button
            onClick={() => { setMode('fouling'); setUseManualOverrides(false); }}
            className={`flex items-center justify-between p-2 rounded text-xs transition-all ${getScenarioClass('fouling')}`}
          >
            <span className="font-semibold font-mono">Continuous Fouling</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0A0B0D] text-[#F59E0B] border border-[#2D3139]">Reduced Effectiveness</span>
          </button>
          <button
            onClick={() => { setMode('blockage'); setUseManualOverrides(false); }}
            className={`flex items-center justify-between p-2 rounded text-xs transition-all ${getScenarioClass('blockage')}`}
          >
            <span className="font-semibold font-mono">Channel Blockage</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0A0B0D] text-[#EF4444] border border-[#2D3139]">Differential Pressure Jump</span>
          </button>
          <button
            onClick={() => { setMode('overheating'); setUseManualOverrides(false); }}
            className={`flex items-center justify-between p-2 rounded text-xs transition-all ${getScenarioClass('overheating')}`}
          >
            <span className="font-semibold font-mono">Thermal Surge</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0A0B0D] text-[#F97316] border border-[#2D3139]">Inlet Spike</span>
          </button>
          <button
            onClick={() => { setMode('leak'); setUseManualOverrides(false); }}
            className={`flex items-center justify-between p-2 rounded text-xs transition-all ${getScenarioClass('leak')}`}
          >
            <span className="font-semibold font-mono">Cross-Contamination Leak</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0A0B0D] text-[#3B82F6] border border-[#2D3139]">Heat-Balance Drop</span>
          </button>
        </div>
      </div>

      {/* SPEED RATE SLIDER */}
      <div className="mb-4 bg-[#0A0B0D] p-3 rounded border border-[#2D3139]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold font-mono text-[#8E9299]">SIMULATED REFRESH CLOCK</span>
          <span className="text-xs font-bold text-[#E0E2E5] font-mono">
            {simSpeed === 0 ? 'Paused' : `${simSpeed}x Turbo`}
          </span>
        </div>
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setSimSpeed(simSpeed === 0 ? 1 : 0)}
            className={`p-1.5 rounded transition-all border ${
              simSpeed === 0 
                ? 'bg-rose-950/40 text-rose-400 border-rose-900' 
                : 'bg-[#1A1D23] text-[#8E9299] border-[#2D3139]'
            }`}
          >
            {simSpeed === 0 ? <Play size={12} /> : <Pause size={12} />}
          </button>
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={simSpeed}
            onChange={(e) => setSimSpeed(parseInt(e.target.value))}
            className="flex-1 accent-[#3B82F6] h-1 bg-[#1A1D23] rounded-lg cursor-pointer animate-none"
          />
        </div>
        <p className="text-[8px] text-[#8E9299] font-mono mt-1">
          Slide up to accelerate aging calculations for long-term forecasting displays.
        </p>
      </div>

      {/* MANUAL OVERRIDES CAPABILITY */}
      <div className="bg-[#0A0B0D] p-3 rounded border border-[#2D3139]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-1.5">
            <Tv2 size={12} className="text-[#8E9299]" />
            <span className="text-[10px] font-bold font-mono text-[#8E9299] uppercase">Interactive Calibration</span>
          </div>
          <label className="inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              checked={useManualOverrides} 
              onChange={() => setUseManualOverrides(!useManualOverrides)} 
              className="sr-only peer" 
            />
            <div className="relative w-8 h-4 bg-[#1A1D23] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-[#8E9299] after:border-slate-800 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[#3B82F6] peer-checked:after:bg-[#E0E2E5]"></div>
          </label>
        </div>

        {useManualOverrides ? (
          <div className="space-y-2 pt-1 font-mono">
            {/* T_hot_in override */}
            <div>
              <div className="flex justify-between text-[9px] text-[#8E9299] mb-0.5">
                <span>Hot Inlet (T_h,in)</span>
                <span>{manualTHotIn}°C</span>
              </div>
              <input
                type="range"
                min="50"
                max="120"
                value={manualTHotIn}
                onChange={(e) => setManualTHotIn(parseFloat(e.target.value))}
                className="w-full accent-red-500 h-1 bg-[#1A1D23] rounded cursor-pointer"
              />
            </div>

            {/* T_cold_in override */}
            <div>
              <div className="flex justify-between text-[9px] text-[#8E9299] mb-0.5">
                <span>Cold Inlet (T_c,in)</span>
                <span>{manualTColdIn}°C</span>
              </div>
              <input
                type="range"
                min="10"
                max="45"
                value={manualTColdIn}
                onChange={(e) => setManualTColdIn(parseFloat(e.target.value))}
                className="w-full accent-sky-500 h-1 bg-[#1A1D23] rounded cursor-pointer"
              />
            </div>

            {/* M_hot_flow override */}
            <div>
              <div className="flex justify-between text-[9px] text-[#8E9299] mb-0.5">
                <span>Hot Flow Rate</span>
                <span>{manualMHotFlow.toFixed(2)} kg/s</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="3.0"
                step="0.05"
                value={manualMHotFlow}
                onChange={(e) => setManualMHotFlow(parseFloat(e.target.value))}
                className="w-full accent-[#3B82F6] h-1 bg-[#1A1D23] rounded cursor-pointer"
              />
            </div>

            {/* M_cold_flow override */}
            <div>
              <div className="flex justify-between text-[9px] text-[#8E9299] mb-0.5">
                <span>Cold Flow Rate</span>
                <span>{manualMColdFlow.toFixed(2)} kg/s</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="3.5"
                step="0.05"
                value={manualMColdFlow}
                onChange={(e) => setManualMColdFlow(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 h-1 bg-[#1A1D23] rounded cursor-pointer"
              />
            </div>

            <button
              onClick={resetAllManualOverrides}
              className="w-full mt-2 py-1 text-2xs bg-[#1A1D23] hover:bg-[#25282F] text-[#E0E2E5] font-bold uppercase rounded border border-[#2D3139] font-mono cursor-pointer transition-all"
            >
              Reset Calibrations
            </button>
          </div>
        ) : (
          <p className="text-[9px] text-[#8E9299] leading-normal mb-1 py-1">
            Calibrate manually to inject simulated heat spike, cold coolant restriction, or low flow failures directly on the fly.
          </p>
        )}
      </div>
    </div>
  );
}
