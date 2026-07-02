/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Database, Filter, Layers, ListFilter, ClipboardCheck, Info, Sparkles } from 'lucide-react';

interface ChemicalPropertiesDatabaseProps {
  hotFluid: string;
  coldFluid: string;
}

export interface ChemicalFluid {
  id: string;
  name: string;
  formula: string;
  cp: number;               // SPECIFIC HEAT: kJ/kg·K
  viscosity: number;        // VISCOSITY: cP (centipoise) at 25°C
  density: number;          // DENSITY: kg/m³ at 25°C
  conductivity: number;     // THERMAL CONDUCTIVITY: W/m·K
  flashPoint: string;       // °C or N/A
  hazardClass: string;      // NFPA-704 rated or standard description
  primaryUse: string;       // refinery process use
}

export const chemicalFluidsDb: ChemicalFluid[] = [
  {
    id: 'steam',
    name: 'Saturated Steam',
    formula: 'H₂O (g)',
    cp: 2.01,
    viscosity: 0.013,
    density: 0.597, // Saturated vapor density at 100°C
    conductivity: 0.025,
    flashPoint: 'Non-flammable',
    hazardClass: 'Health: 1, Flammability: 0',
    primaryUse: 'Utility heating, vaporizer drive, column reboiler medium'
  },
  {
    id: 'water',
    name: 'Industrial Purified Water',
    formula: 'H₂O (l)',
    cp: 4.184,
    viscosity: 0.89,
    density: 997.0,
    conductivity: 0.606,
    flashPoint: 'Non-flammable',
    hazardClass: 'Health: 0, Flammability: 0',
    primaryUse: 'Refinery cooling loops, overhead condensers, reaction jacket heat sink'
  },
  {
    id: 'oil',
    name: 'Crude Petroleum Oil',
    formula: 'C_n H_2n+2',
    cp: 1.97,
    viscosity: 8.5,
    density: 850.0,
    conductivity: 0.13,
    flashPoint: '45°C - 110°C',
    hazardClass: 'Health: 2, Flammability: 3, Reactivity: 0',
    primaryUse: 'Raw atmospheric feed stock, hydrocracker heater stream'
  },
  {
    id: 'ethanol',
    name: 'Anhydrous Ethanolic Fuel',
    formula: 'C₂H₅OH',
    cp: 2.44, // ethanol Specific Heat: ~2.44 kJ/kg K
    viscosity: 1.09,
    density: 789.0, // Ethanol density
    conductivity: 0.167, // Ethanol thermal conductivity
    flashPoint: '13°C',
    hazardClass: 'Health: 2, Flammability: 3, Poison Class II',
    primaryUse: 'Bio-fuel additive stream, solvent purification process'
  },
  {
    id: 'chemicals',
    name: 'Heavy Chemical Slurry',
    formula: '(CH₂OH)₂ Blend / Clays',
    cp: 1.85,
    viscosity: 16.1,
    density: 1113.0,
    conductivity: 0.258,
    flashPoint: '111°C',
    hazardClass: 'Health: 2, Flammability: 1, Poison Sched 5',
    primaryUse: 'Exothermic jacket stabilizer, viscous mechanical damper transfer fluid'
  }
];

export default function ChemicalPropertiesDatabase({ hotFluid, coldFluid }: ChemicalPropertiesDatabaseProps) {
  const [selectedFluidId, setSelectedFluidId] = useState<string>('steam');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredFluids = useMemo(() => {
    return chemicalFluidsDb.filter(f => 
      f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      f.formula.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.primaryUse.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const activeFluidInfo = useMemo(() => {
    return chemicalFluidsDb.find(f => f.id === selectedFluidId) || chemicalFluidsDb[0];
  }, [selectedFluidId]);

  return (
    <div id="chemical-properties-db-panel" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 shadow-lg flex flex-col h-full relative overflow-hidden">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-900/10 rounded-full filter blur-2xl pointer-events-none" />

      {/* HEADER */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#2D3139]">
        <div className="flex items-center space-x-2.5">
          <Database size={17} className="text-blue-400" />
          <div>
            <h2 className="text-sm font-bold text-[#E0E2E5] uppercase tracking-wider font-mono">
              Refinery Chemical & Fluid Properties Database
            </h2>
            <span className="text-[10px] text-blue-400 font-mono block">ASTM D1250 Standard Thermophysical Data</span>
          </div>
        </div>
        <span className="text-[9px] bg-blue-950/20 border border-blue-900/60 text-blue-400 px-2 py-0.5 rounded font-mono font-bold">
          Refinery Engine v1.0
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* LEFTSIDE: LIST WITH HIGHLIGHT ON CURRENT ACTIVE IN SYSTEM */}
        <div className="lg:col-span-4 flex flex-col space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search fluids by formula or use..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0A0B0D] text-xs font-mono border border-[#2D3139] rounded px-3 py-1.5 text-[#E0E2E5] focus:outline-none focus:border-blue-500 placeholder-[#8E9299]/55"
            />
          </div>

          <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
            {filteredFluids.map((fluid) => {
              const isHot = hotFluid === fluid.id;
              const isCold = coldFluid === fluid.id;
              const isSelected = selectedFluidId === fluid.id;

              return (
                <button
                  key={fluid.id}
                  onClick={() => setSelectedFluidId(fluid.id)}
                  className={`w-full text-left p-2 rounded border transition-all cursor-pointer font-mono flex items-center justify-between relative ${
                    isSelected 
                      ? 'bg-blue-950/20 border-blue-600/80 text-[#E0E2E5]' 
                      : 'bg-[#0A0B0D] border-[#2D3139] text-[#8E9299] hover:bg-[#1A1D23] hover:text-[#E0E2E5]'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="text-2xs font-bold leading-tight">{fluid.name}</span>
                    <span className="text-[8px] mt-0.5 text-[#8E9299]">{fluid.formula}</span>
                  </div>

                  {/* ACTIVE STATUS DOT TAGS */}
                  <div className="flex space-x-1">
                    {isHot && (
                      <span className="text-[7px] bg-red-950/30 text-red-400 border border-red-900/60 px-1 rounded font-bold font-mono uppercase scale-90">
                        HOT
                      </span>
                    )}
                    {isCold && (
                      <span className="text-[7px] bg-sky-950/30 text-sky-400 border border-sky-900/60 px-1 rounded font-bold font-mono uppercase scale-90">
                        COLD
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHTSIDE: PROPERTIES METRICS DETAIL GRID */}
        <div className="lg:col-span-8 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div>
            {/* TITLE HEADER CARD */}
            <div className="flex justify-between items-start pb-2 border-b border-[#2D3139]/70 mb-3 font-mono">
              <div>
                <span className="text-xs font-bold text-[#E0E2E5]">{activeFluidInfo.name}</span>
                <span className="block text-[8px] text-[#8E9299]">Physical state: Saturated phase equilibrium</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] bg-blue-950/40 text-blue-300 border border-blue-900/40 px-2 py-0.5 rounded uppercase font-bold">
                  {activeFluidInfo.formula}
                </span>
              </div>
            </div>

            {/* CHEMICAL PROPERTIES CARDS GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* CP */}
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded text-center">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Specific Heat Capacity</span>
                <span className="text-sm font-black font-mono text-teal-400">{activeFluidInfo.cp.toFixed(3)}</span>
                <span className="block text-[7px] text-[#8E9299] font-mono mt-0.5">kJ/kg·K (Cp)</span>
              </div>

              {/* VISCOSITY */}
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded text-center">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Dynamic Viscosity</span>
                <span className="text-sm font-black font-mono text-sky-400">{activeFluidInfo.viscosity.toFixed(3)}</span>
                <span className="block text-[7px] text-[#8E9299] font-mono mt-0.5">cP at 25°C</span>
              </div>

              {/* DENSITY */}
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded text-center">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Fluid Density</span>
                <span className="text-sm font-black font-mono text-amber-400">{activeFluidInfo.density.toFixed(1)}</span>
                <span className="block text-[7px] text-[#8E9299] font-mono mt-0.5">kg/m³</span>
              </div>

              {/* CONDUCTIVITY */}
              <div className="bg-[#111318] border border-[#2D3139] p-2.5 rounded text-center">
                <span className="block text-[8px] font-mono text-[#8E9299] uppercase leading-none mb-1">Therm Conductivity</span>
                <span className="text-sm font-black font-mono text-red-400">{activeFluidInfo.conductivity.toFixed(3)}</span>
                <span className="block text-[7px] text-[#8E9299] font-mono mt-0.5">W/m·K</span>
              </div>
            </div>

            {/* PROCESS DETAILS ROWS */}
            <div className="mt-3.5 space-y-1.5 text-2xs font-mono">
              <div className="flex justify-between border-b border-[#2D3139]/40 pb-1">
                <span className="text-[#8E9299]">Flash Point (ASTM D93):</span>
                <span className="text-[#E0E2E5] font-semibold">{activeFluidInfo.flashPoint}</span>
              </div>
              <div className="flex justify-between border-b border-[#2D3139]/40 pb-1">
                <span className="text-[#8E9299]">NFPA Regulatory Hazard Scope:</span>
                <span className="text-[#E0E2E5] font-semibold">{activeFluidInfo.hazardClass}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8E9299] flex-shrink-0">Primary Refinery Destination:</span>
                <span className="text-[#E0E2E5] font-semibold truncate text-right pl-2 max-w-[340px]">{activeFluidInfo.primaryUse}</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC COMPOSITIONAL FEEDBACK NOTE */}
          <div className="mt-3 leading-tight bg-[#111318] p-2 rounded text-[10px] text-[#8E9299] flex items-start space-x-1.5 font-sans">
            <Info size={11} className="text-blue-400 mt-0.5 flex-shrink-0" />
            <p>
              Note: Chemical properties vary highly depending on thermal layer levels or heat exchanger fouling. High Cp values mean greater latent/sensible storage holding ability, whereas high viscosity values trigger increased pressure load bounds.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
