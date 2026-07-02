/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { ExchangerType, DesignType, SensorReading } from '../types';
import { Info, Layers, Radio, Settings, Compass, HelpCircle } from 'lucide-react';

interface SchematicProps {
  reading: SensorReading;
  flowType: ExchangerType;
  designType: DesignType;
  hotFluidName: string;
  coldFluidName: string;
}

interface PIDInstrument {
  tag: string;
  name: string;
  value: string;
  unit: string;
  description: string;
  fluidSide: 'hot' | 'cold';
  status: 'optimal' | 'warning' | 'alert';
}

export default function ExchangerSchematic({ 
  reading, 
  flowType, 
  designType, 
  hotFluidName, 
  coldFluidName 
}: SchematicProps) {
  const { 
    tHotIn, tHotOut, mHotFlow, pHotIn, pHotOut,
    tColdIn, tColdOut, mColdFlow, pColdIn, pColdOut 
  } = reading;

  // Selected Instrument Detail state
  const [selectedTag, setSelectedTag] = useState<string>('HX-101');

  // Math for dynamic flows
  const hotOpeningPercent = Math.max(0, Math.min(100, (mHotFlow / 4.0) * 100));
  const coldOpeningPercent = Math.max(0, Math.min(100, (mColdFlow / 4.0) * 100));

  // Pressure Watch thresholds for Safety Valve
  const pressLimit = 350; // kPa threshold limit
  const isOverpressure = pHotIn > pressLimit || pColdIn > pressLimit;

  // Build high-precision instrument dictionary
  const instruments = useMemo<Record<string, PIDInstrument>>(() => {
    return {
      'HX-101': {
        tag: 'HX-101',
        name: `${designType === 'shell_and_tube' ? 'Shell & Tube' : 'Plate & Frame'} Heat Exchanger`,
        value: `${flowType === 'counter_flow' ? 'Counter-Current' : 'Co-Current'}`,
        unit: 'Flow Regime',
        description: `Primary thermodynamic exchanger core. Facilitates thermal energy crosswise reclaim without physical mixture. Material: SS-316L clad sheets. Configured: ${designType.replace('_', ' ').toUpperCase()}.`,
        fluidSide: 'hot',
        status: 'optimal'
      },
      'TT-101': {
        tag: 'TT-101',
        name: 'Hot Inlet Temperature Transmitter',
        value: tHotIn.toFixed(1),
        unit: '°C',
        description: `Measures entry bulk temperature of ${hotFluidName} stream. Thermowell assembly placed in 4" SCH-40 inlet nozzle pipeline.`,
        fluidSide: 'hot',
        status: tHotIn > 140 ? 'warning' : 'optimal'
      },
      'TT-102': {
        tag: 'TT-102',
        name: 'Hot Outlet Temperature Transmitter',
        value: tHotOut.toFixed(1),
        unit: '°C',
        description: `Measures exit temperature of cooled ${hotFluidName} stream. Useful for calculating cooling rate dynamics.`,
        fluidSide: 'hot',
        status: 'optimal'
      },
      'PT-101': {
        tag: 'PT-101',
        name: 'Hot Inlet Pressure Transmitter',
        value: pHotIn.toFixed(1),
        unit: 'kPa',
        description: `Monitors hydraulic entry pressure of Loop A. Alerts control system if scale/fouling creates inlet backing blockages.`,
        fluidSide: 'hot',
        status: pHotIn > pressLimit ? 'alert' : 'optimal'
      },
      'PT-102': {
        tag: 'PT-102',
        name: 'Hot Outlet Pressure Transmitter',
        value: pHotOut.toFixed(1),
        unit: 'kPa',
        description: `Monitors hydraulic exit pressure of Loop A. Evaluates pressure drop delta (dP) across internal tubes.`,
        fluidSide: 'hot',
        status: 'optimal'
      },
      'FT-101': {
        tag: 'FT-101',
        name: 'Hot Loop Coriolis Flow Transmitter',
        value: mHotFlow.toFixed(2),
        unit: 'kg/s',
        description: `Heavy duty Coriolis mass flowmeter directly tracking transfer momentum of incoming ${hotFluidName}.`,
        fluidSide: 'hot',
        status: mHotFlow < 0.2 ? 'warning' : 'optimal'
      },
      'TT-201': {
        tag: 'TT-201',
        name: 'Cold Inlet Temperature Transmitter',
        value: tColdIn.toFixed(1),
        unit: '°C',
        description: `Tracks entry temperature of incoming coolant/process stream of ${coldFluidName}. Placed upstream of Loop B.`,
        fluidSide: 'cold',
        status: 'optimal'
      },
      'TT-202': {
        tag: 'TT-202',
        name: 'Cold Outlet Temperature Transmitter',
        value: tColdOut.toFixed(1),
        unit: '°C',
        description: `Tracks outlet temperature of heated ${coldFluidName}. Main proxy metric for heat reclamation balance.`,
        fluidSide: 'cold',
        status: tColdOut > 75 ? 'warning' : 'optimal'
      },
      'PT-201': {
        tag: 'PT-201',
        name: 'Cold Inlet Pressure Transmitter',
        value: pColdIn.toFixed(1),
        unit: 'kPa',
        description: `Monitors entry pressure of shell stream. High pressure can indicate blockage or calcification.`,
        fluidSide: 'cold',
        status: pColdIn > pressLimit ? 'alert' : 'optimal'
      },
      'PT-202': {
        tag: 'PT-202',
        name: 'Cold Outlet Pressure Transmitter',
        value: pColdOut.toFixed(1),
        unit: 'kPa',
        description: `Measures exit pressure of Loop B stream after flowing through the baffle assemblies.`,
        fluidSide: 'cold',
        status: 'optimal'
      },
      'FT-201': {
        tag: 'FT-201',
        name: 'Cold Loop Magnetic Flow Transmitter',
        value: mColdFlow.toFixed(2),
        unit: 'kg/s',
        description: `High precision electromagnetic flowmeter checking volumetric velocity of cold ${coldFluidName} feed.`,
        fluidSide: 'cold',
        status: mColdFlow < 0.2 ? 'warning' : 'optimal'
      },
      'FCV-101': {
        tag: 'FCV-101',
        name: 'Hot Flow Control Cascade Valve',
        value: hotOpeningPercent.toFixed(0),
        unit: '% Open',
        description: `Electro-pneumatic flow actuator controlling throughput of ${hotFluidName}. Features spring-return fail-closed safety state.`,
        fluidSide: 'hot',
        status: 'optimal'
      },
      'FCV-201': {
        tag: 'FCV-201',
        name: 'Cold Flow Control Cascade Valve',
        value: coldOpeningPercent.toFixed(0),
        unit: '% Open',
        description: `Pneumatic control valve regulating mass cooling injection of ${coldFluidName} based on downstream thermal setpoint feedback loop.`,
        fluidSide: 'cold',
        status: 'optimal'
      }
    };
  }, [designType, flowType, tHotIn, tHotOut, pHotIn, pHotOut, mHotFlow, tColdIn, tColdOut, pColdIn, pColdOut, mColdFlow, hotOpeningPercent, coldOpeningPercent, hotFluidName, coldFluidName]);

  const selectedItem = useMemo(() => {
    return instruments[selectedTag] || instruments['HX-101'];
  }, [selectedTag, instruments]);

  return (
    <div id="p-and-id-industrial-visualizer-container" className="bg-[#111318] border border-[#2D3139] rounded-xl p-5 flex flex-col items-center w-full relative overflow-hidden">
      
      {/* HAZARDOUS CLASSIFICATION STRIPE ACROSS CORNER */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-stripes bg-yellow-500/10 pointer-events-none transform rotate-45 translate-x-10 -translate-y-10" />

      {/* COMPONENT TITLE */}
      <div className="flex justify-between w-full mb-4.5 pb-2 border-b border-[#2D3139] items-center">
        <div>
          <h3 id="p-and-id-title" className="text-sm font-bold font-mono tracking-wider text-[#E0E2E5] uppercase">
            P&ID System Mimic (Process & Instrumentation)
          </h3>
          <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">Refinery Exchanger Loop Tag: HX-101</span>
        </div>
        <span className="px-2.5 py-0.5 text-[9px] font-mono rounded border uppercase bg-[#0A0B0D] border-green-900/60 text-green-400 font-bold tracking-wider">
          {designType === 'shell_and_tube' ? 'Shell & Tube Config' : 'Plate & Frame Config'}
        </span>
      </div>

      {/* MAIN LAYOUT SPLITTER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full items-stretch">
        
        {/* SVG INDUSTRIAL INTERACTIVE CANVAS (P&ID DIAGRAM) */}
        <div className="lg:col-span-8 bg-[#0A0B0D] border border-[#2D3139] rounded p-4 relative flex flex-col justify-between overflow-x-auto">
          
          <div className="text-[9px] font-mono text-[#8E9299] flex justify-between items-center mb-3">
            <span>🔴 LOOP A: {hotFluidName.toUpperCase()} PIPELINES</span>
            <span>🔵 LOOP B: {coldFluidName.toUpperCase()} PIPELINES</span>
          </div>

          <div className="flex justify-center py-2 w-full min-w-[500px]">
            <svg id="p-and-id-svg" width="580" height="280" viewBox="0 0 580 280" className="overflow-visible select-none">
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#4B5563" />
                </marker>
                <marker id="arrow-blue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
                </marker>
                <marker id="arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F87171" />
                </marker>
              </defs>

              {/* GRID GUIDE */}
              <g stroke="#2D3139" strokeWidth="0.5" strokeDasharray="3 15" strokeOpacity="0.3">
                <line x1="0" y1="40" x2="580" y2="40" />
                <line x1="0" y1="140" x2="580" y2="140" />
                <line x1="0" y1="240" x2="580" y2="240" />
              </g>

              {/* ----------------- PIPELINES & PROCESS FLOW LINES ----------------- */}
              {/* Hot inlet pipeline (red/orange) */}
              <path 
                d="M 15 140 L 90 140 L 150 140" 
                fill="none" 
                stroke="#EF4444" 
                strokeWidth="4" 
                markerEnd="url(#arrow-red)" 
              />
              {/* Hot outlet pipeline */}
              <path 
                d="M 430 140 L 565 140" 
                fill="none" 
                stroke="#F97316" 
                strokeWidth="4" 
                markerEnd="url(#arrow-red)" 
              />

              {/* Cold inlet pipeline (lower-left to bottom heat exchanger nozzle) */}
              <path 
                d="M 30 250 L 110 250 L 110 200" 
                fill="none" 
                stroke="#38BDF8" 
                strokeWidth="3.5" 
                markerEnd="url(#arrow-blue)" 
              />
              {/* Cold outlet pipeline (top exchanger nozzle to upper-right) */}
              <path 
                d="M 370 80 L 370 40 L 550 40" 
                fill="none" 
                stroke="#06B6D4" 
                strokeWidth="3.5" 
                markerEnd="url(#arrow-blue)" 
              />

              {/* Overpressure Safety bypass pipeline (dotted line) */}
              {isOverpressure && (
                <path 
                  d="M 80 140 L 80 40 L 350 40" 
                  fill="none" 
                  stroke="#F59E0B" 
                  strokeWidth="2" 
                  strokeDasharray="4 4" 
                  className="animate-pulse"
                />
              )}


              {/* ----------------- PROCESS PUMPS & SYMBOLS ----------------- */}
              {/* Hot Loop Pump A (Rotating centrifugal icon) */}
              <g id="pump-hot" transform="translate(45, 140)">
                <circle cx="0" cy="0" r="14" fill="#1E293B" stroke="#F87171" strokeWidth="2" />
                <path d="M -14 0 L 0 -14 L 0 14 Z" fill="#334155" opacity="0.5" />
                <path d="M -8 -8 L 8 8 M -8 8 L 8 -8" stroke="#F87171" strokeWidth="1.5" className={mHotFlow > 0.1 ? "animate-spin" : ""} style={{ transformOrigin: '0px 0px' }} />
                <text x="0" y="26" fill="#8E9299" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">P-101A</text>
              </g>

              {/* Cold Loop Pump B */}
              <g id="pump-cold" transform="translate(60, 250)">
                <circle cx="0" cy="0" r="14" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
                <path d="M -14 0 L 0 -14 L 0 14 Z" fill="#334155" opacity="0.5" />
                <path d="M -8 -8 L 8 8 M -8 8 L 8 -8" stroke="#38BDF8" strokeWidth="1.5" className={mColdFlow > 0.1 ? "animate-spin" : ""} style={{ transformOrigin: '0px 0px' }} />
                <text x="0" y="26" fill="#8E9299" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">P-201A</text>
              </g>


              {/* ----------------- VALVES SYMBOLS ----------------- */}
              {/* Hot control valve FCV-101 */}
              <g id="valve-fcv-101" transform="translate(115, 140)" className="cursor-pointer" onClick={() => setSelectedTag('FCV-101')}>
                {/* Triangular butterfly shape standard symbol */}
                <path d="M -10 -8 L 10 8 L 10 -8 L -10 8 Z" fill={selectedTag === 'FCV-101' ? '#451A03' : '#1F2937'} stroke="#EF4444" strokeWidth="1.5" />
                {/* Actuator stem and diaphragm cap */}
                <line x1="0" y1="0" x2="0" y2="-12" stroke="#EF4444" strokeWidth="1.5" />
                <path d="M -12 -12 Q 0 -18 12 -12 Z" fill="#1E293B" stroke="#EF4444" strokeWidth="1.5" />
                <text x="0" y="18" fill="#8E9299" fontSize="7" fontFamily="monospace" textAnchor="middle">FCV-101</text>
                {/* Flow % open tag */}
                <rect x="-14" y="-30" width="28" height="10" rx="2" fill="#7F1D1D" stroke="#B91C1C" strokeWidth="0.5" />
                <text x="0" y="-23" fill="#FECACA" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{hotOpeningPercent.toFixed(0)}%</text>
              </g>

              {/* Cold control valve FCV-201 */}
              <g id="valve-fcv-201" transform="translate(110, 225)" className="cursor-pointer" onClick={() => setSelectedTag('FCV-201')}>
                <path d="M -10 -8 L 10 8 L 10 -8 L -10 8 Z" fill={selectedTag === 'FCV-201' ? '#172554' : '#1F2937'} stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="0" y1="0" x2="0" y2="-12" stroke="#38BDF8" strokeWidth="1.5" />
                <path d="M -12 -12 Q 0 -18 12 -12 Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
                <text x="18" y="4" fill="#8E9299" fontSize="7" fontFamily="monospace" textAnchor="start">FCV-201</text>
                <rect x="-14" y="-28" width="28" height="10" rx="2" fill="#1E3A8A" stroke="#2563EB" strokeWidth="0.5" />
                <text x="0" y="-21" fill="#DBEAFE" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{coldOpeningPercent.toFixed(0)}%</text>
              </g>


              {/* ----------------- CENTRAL HEAT EXCHANGER HX-101 BODY ----------------- */}
              <g id="central-hx-box" transform="translate(150, 80)" className="cursor-pointer" onClick={() => setSelectedTag('HX-101')}>
                {/* Shadow glow on select */}
                <rect 
                  x="0" y="0" width="280" height="120" rx="10" 
                  fill="#111318" 
                  stroke={selectedTag === 'HX-101' ? '#3B82F6' : '#475569'} 
                  strokeWidth={selectedTag === 'HX-101' ? '2.5' : '1.5'} 
                />
                
                {/* Physical Internals Mimic depending on selected type */}
                {designType === 'shell_and_tube' ? (
                  // Tubes array
                  <g stroke="#DC2626" strokeOpacity="0.4" strokeWidth="2.5" strokeDasharray="3 3">
                    <line x1="10" y1="30" x2="270" y2="30" />
                    <line x1="10" y1="60" x2="270" y2="60" />
                    <line x1="10" y1="90" x2="270" y2="90" />
                  </g>
                ) : (
                  // Plates array
                  <g stroke="#3B82F6" strokeOpacity="0.3" strokeWidth="3">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <line key={i} x1={20 + i * 18} y1="10" x2={20 + i * 18} y2="110" />
                    ))}
                  </g>
                )}

                {/* Tag name overlay plate */}
                <rect x="90" y="45" width="100" height="30" rx="4" fill="#0A0B0D" stroke="#2D3139" strokeWidth="1" />
                <text x="140" y="64" fill="#E0E2E5" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="middle">HX-101</text>
                <text x="140" y="72" fill="#585D66" fontSize="6.5" fontFamily="monospace" textAnchor="middle">RECLAIMER CORE</text>
              </g>


              {/* ----------------- P&ID INSTRUMENT BUBBLES & LEADS (ROUND INDICATORS) ----------------- */}
              
              {/* --- TUBE SIDE INLET TRANSMITTERS --- */}
              {/* PT-101 */}
              <g id="bubble-pt-101" transform="translate(130, 70)" className="cursor-pointer" onClick={() => setSelectedTag('PT-101')}>
                <line x1="0" y1="0" x2="0" y2="70" stroke="#EF4444" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'PT-101' ? '#7F1D1D' : '#0A0B0D'} stroke="#EF4444" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#EF4444" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">PT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">101</text>
                {/* Small indicator reading readout tag */}
                <rect x="-24" y="-22" width="48" height="9" rx="2" fill="#030712" stroke="#EF4444" strokeWidth="0.4" />
                <text x="0" y="-15" fill="#EF4444" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{pHotIn.toFixed(0)} kPa</text>
              </g>

              {/* FT-101 */}
              <g id="bubble-ft-101" transform="translate(190, 220)" className="cursor-pointer" onClick={() => setSelectedTag('FT-101')}>
                <line x1="0" y1="0" x2="0" y2="-80" stroke="#EF4444" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'FT-101' ? '#7F1D1D' : '#0A0B0D'} stroke="#EF4444" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#EF4444" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">FT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">101</text>
                <rect x="-24" y="16" width="48" height="9" rx="2" fill="#030712" stroke="#EF4444" strokeWidth="0.4" />
                <text x="0" y="23" fill="#EF4444" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{mHotFlow.toFixed(2)} k/s</text>
              </g>

              {/* TT-101 */}
              <g id="bubble-tt-101" transform="translate(245, 230)" className="cursor-pointer" onClick={() => setSelectedTag('TT-101')}>
                <line x1="0" y1="0" x2="0" y2="-90" stroke="#EF4444" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'TT-101' ? '#7F1D1D' : '#0A0B0D'} stroke="#EF4444" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#EF4444" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">TT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">101</text>
                <rect x="-24" y="16" width="48" height="9" rx="2" fill="#030712" stroke="#EF4444" strokeWidth="0.4" />
                <text x="0" y="23" fill="#EF4444" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{tHotIn.toFixed(1)}°C</text>
              </g>


              {/* --- TUBE SIDE OUTLET TRANSMITTERS --- */}
              {/* TT-102 */}
              <g id="bubble-tt-102" transform="translate(470, 220)" className="cursor-pointer" onClick={() => setSelectedTag('TT-102')}>
                <line x1="0" y1="0" x2="0" y2="-80" stroke="#F97316" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'TT-102' ? '#7C2D12' : '#0A0B0D'} stroke="#F97316" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#F97316" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">TT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">102</text>
                <rect x="-24" y="16" width="48" height="9" rx="2" fill="#030712" stroke="#F97316" strokeWidth="0.4" />
                <text x="0" y="23" fill="#F97316" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{tHotOut.toFixed(1)}°C</text>
              </g>

              {/* PT-102 */}
              <g id="bubble-pt-102" transform="translate(525, 70)" className="cursor-pointer" onClick={() => setSelectedTag('PT-102')}>
                <line x1="0" y1="0" x2="0" y2="70" stroke="#F97316" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'PT-102' ? '#7C2D12' : '#0A0B0D'} stroke="#F97316" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#F97316" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">PT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">102</text>
                <rect x="-24" y="-22" width="48" height="9" rx="2" fill="#030712" stroke="#F97316" strokeWidth="0.4" />
                <text x="0" y="-15" fill="#F97316" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{pHotOut.toFixed(0)} kPa</text>
              </g>


              {/* --- SHELL SIDE LOWER INLET TRANSMITTERS --- */}
              {/* FT-201 */}
              <g id="bubble-ft-201" transform="translate(230, 20)" className="cursor-pointer" onClick={() => setSelectedTag('FT-201')}>
                <line x1="0" y1="0" x2="-120" y2="230" stroke="#38BDF8" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'FT-201' ? '#1E3A8A' : '#0A0B0D'} stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#38BDF8" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">FT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">201</text>
                <rect x="-24" y="-22" width="48" height="9" rx="2" fill="#030712" stroke="#38BDF8" strokeWidth="0.4" />
                <text x="0" y="-15" fill="#38BDF8" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{mColdFlow.toFixed(2)} k/s</text>
              </g>

              {/* TT-201 */}
              <g id="bubble-tt-201" transform="translate(290, 15)" className="cursor-pointer" onClick={() => setSelectedTag('TT-201')}>
                <line x1="0" y1="0" x2="-180" y2="235" stroke="#38BDF8" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'TT-201' ? '#1E3A8A' : '#0A0B0D'} stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#38BDF8" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">TT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">201</text>
                <rect x="-24" y="-22" width="48" height="9" rx="2" fill="#030712" stroke="#38BDF8" strokeWidth="0.4" />
                <text x="0" y="-15" fill="#38BDF8" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{tColdIn.toFixed(1)}°C</text>
              </g>


              {/* --- SHELL SIDE UPPER OUTLET TRANSMITTERS --- */}
              {/* TT-202 */}
              <g id="bubble-tt-202" transform="translate(390, 250)" className="cursor-pointer" onClick={() => setSelectedTag('TT-202')}>
                <line x1="0" y1="0" x2="-20" y2="-210" stroke="#06B6D4" strokeWidth="0.8" strokeDasharray="2 2" />
                <circle cx="0" cy="0" r="12" fill={selectedTag === 'TT-202' ? '#164E63' : '#0A0B0D'} stroke="#06B6D4" strokeWidth="1.5" />
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#06B6D4" strokeWidth="0.8" />
                <text x="0" y="-2" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">TT</text>
                <text x="0" y="8" fill="#E0E2E5" fontSize="7" fontFamily="monospace" textAnchor="middle">202</text>
                <rect x="-24" y="15" width="48" height="9" rx="2" fill="#030712" stroke="#06B6D4" strokeWidth="0.4" />
                <text x="0" y="22" fill="#06B6D4" fontSize="7" fontFamily="monospace" fontWeight="bold" textAnchor="middle">{tColdOut.toFixed(1)}°C</text>
              </g>

            </svg>
          </div>

          <div className="text-[8px] font-mono text-[#8E9299] text-center border-t border-[#2D3139] pt-2 mt-2 leading-none">
            Interactive: Click any transmitter element (e.g. TT-101, FCV-101) to query ASTM calibration records & sensor details.
          </div>
        </div>

        {/* DETAILS SIDEBAR COMPONENT PANEL */}
        <div className="lg:col-span-4 bg-[#0A0B0D] border border-[#2D3139] p-4 rounded flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#2D3139] pb-2 font-mono">
              <span className="text-[10px] text-[#8E9299] uppercase font-bold tracking-wider">
                D. Instrument Interrogation
              </span>
              <span className="text-[9px] bg-blue-950/20 text-blue-400 border border-blue-900/40 px-1.5 py-0.5 rounded leading-none uppercase font-bold">
                {selectedItem.tag}
              </span>
            </div>

            {/* LIVE DISPLAY */}
            <div className="bg-[#111318] border border-[#2D3139] p-3 rounded font-mono space-y-1.5">
              <span className="text-[7px] text-zinc-500 uppercase block font-bold">CALIBRATED FIELD INSTRUMENT</span>
              <span className="text-xs font-black text-[#E0E2E5] block leading-tight">{selectedItem.name}</span>
              
              <div className="h-px bg-[#2D3139] my-2" />

              <div className="flex justify-between items-baseline">
                <span className="text-[8px] text-[#8E9299]">Live Readout Value:</span>
                <span className={`text-base font-black ${selectedItem.fluidSide === 'hot' ? 'text-orange-400' : 'text-sky-400'}`}>
                  {selectedItem.value} <span className="text-xs font-medium text-zinc-500">{selectedItem.unit}</span>
                </span>
              </div>
            </div>

            {/* DESCRIPTION */}
            <div className="text-2xs font-mono space-y-2 leading-relaxed">
              <p className="text-[#8E9299]">
                {selectedItem.description}
              </p>

              <div className="bg-[#111318] p-2.5 rounded text-[8px] text-zinc-500 space-y-1">
                <div className="flex justify-between">
                  <span>Modbus Address:</span>
                  <span className="text-[#E0E2E5]">4002{selectedTag.charCodeAt(3) || 7}</span>
                </div>
                <div className="flex justify-between">
                  <span>HART Protocol:</span>
                  <span className="text-[#E0E2E5]">v7.4 Revision</span>
                </div>
                <div className="flex justify-between">
                  <span>Refinery Area Zone:</span>
                  <span className="text-[#E0E2E5]">Class I Div 1 Group B (IS)</span>
                </div>
              </div>
            </div>
          </div>

          {/* DYNAMIC SCENARIO HIGHLIGHTER */}
          <div className="mt-4 pt-4 border-t border-[#2D3139] space-y-2 text-2xs font-mono">
            {isOverpressure ? (
              <div className="bg-red-950/20 border border-red-900 text-red-400 p-2.5 rounded flex items-center space-x-2 animate-pulse leading-tight">
                <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
                <div>
                  <span className="block font-black">P&ID BYPASS SHUNT ON</span>
                  <span>Pressure &gt; 350 kPa. Relief Line venting load.</span>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-950/10 border border-emerald-900/45 text-emerald-400 p-2 rounded flex items-center space-x-2 leading-tight">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <div>
                  <span className="block font-bold">HYDRAULIC STATUS PASS</span>
                  <span>All lines holding certified rated pressures.</span>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
