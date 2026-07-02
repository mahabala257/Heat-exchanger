/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  ExchangerType, 
  DesignType, 
  SimulationMode, 
  SensorReading, 
  CalculationMetrics, 
  FaultAlert 
} from './types';
import { 
  performCalculations, 
  generateSensorData, 
  diagnoseFaults, 
  generatePredictiveForecast,
  SPECIFIC_HEAT_WATER,
  SPECIFIC_HEAT_OIL,
  SPECIFIC_HEAT_GLYCOL
} from './utils/calculations';

// Named Component Imports
import SensorGrid from './components/SensorGrid';
import ExchangerSchematic from './components/ExchangerSchematic';
import SimSettings from './components/SimSettings';
import FaultsPanel from './components/FaultsPanel';
import ForecastingPanel from './components/ForecastingPanel';
import ReportModal from './components/ReportModal';
import FoulingAnalysis from './components/FoulingAnalysis';
import ProcessControlPanel from './components/ProcessControlPanel';
import DistillationPlantIntegration from './components/DistillationPlantIntegration';
import EnergyOptimization from './components/EnergyOptimization';
import ChemicalPropertiesDatabase from './components/ChemicalPropertiesDatabase';
import EnvironmentalMonitoring from './components/EnvironmentalMonitoring';

// Lucide icons
import { 
  Cpu, 
  Database, 
  FileText, 
  HeartPulse,
  Sun,
  Moon
} from 'lucide-react';

export default function App() {
  // Theme Selection State
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('industrial_theme_mode');
    return (saved as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('industrial_theme_mode', themeMode);
  }, [themeMode]);

  // 1. Simulation Controls State
  const [flowType, setFlowType] = useState<ExchangerType>('counter_flow');
  const [designType, setDesignType] = useState<DesignType>('shell_and_tube');
  const [mode, setMode] = useState<SimulationMode>('normal');
  const [simSpeed, setSimSpeed] = useState<number>(1); // Rate of simulated drift
  const [hotFluid, setHotFluid] = useState<string>('steam');
  const [coldFluid, setColdFluid] = useState<string>('water');
  
  // 2. Telemetry and Timeline Ticks
  const [timeSec, setTimeSec] = useState<number>(0);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  // 3. User Manual Calibrations (Overrides)
  const [useManualOverrides, setUseManualOverrides] = useState<boolean>(false);
  const [manualTHotIn, setManualTHotIn] = useState<number>(85.0);
  const [manualTColdIn, setManualTColdIn] = useState<number>(20.0);
  const [manualMHotFlow, setManualMHotFlow] = useState<number>(1.8);
  const [manualMColdFlow, setManualMColdFlow] = useState<number>(2.5);

  // Dynamic Name mappings for process fluids
  const hotFluidName = useMemo(() => {
    switch (hotFluid) {
      case 'steam': return 'Utility Steam';
      case 'water': return 'Purified Water';
      case 'oil': return 'Crude Oil';
      case 'ethanol': return 'Ethanol Fuel';
      case 'chemicals': return 'Chemical Slurry';
      default: return 'Utility Steam';
    }
  }, [hotFluid]);

  const coldFluidName = useMemo(() => {
    switch (coldFluid) {
      case 'steam': return 'Secondary Steam';
      case 'water': return 'Purified Water';
      case 'oil': return 'Crude Oil';
      case 'ethanol': return 'Ethanol Fuel';
      case 'chemicals': return 'Chemical Slurry';
      default: return 'Purified Water';
    }
  }, [coldFluid]);

  // Calculate Specific Heats dynamically based on selected chemical streams
  const cpHot = useMemo(() => {
    switch (hotFluid) {
      case 'steam': return 2.01;            // kJ/kg·K (gaseous system utility)
      case 'oil': return SPECIFIC_HEAT_OIL; // 1.97 kJ/kg·K
      case 'water': return SPECIFIC_HEAT_WATER; // 4.184 kJ/kg·K
      case 'ethanol': return 2.44;          // kJ/kg·K
      case 'chemicals': return SPECIFIC_HEAT_GLYCOL; // 1.85 kJ/kg·K
      default: return 2.01;
    }
  }, [hotFluid]);

  const cpCold = useMemo(() => {
    switch (coldFluid) {
      case 'steam': return 2.01;            // kJ/kg·K
      case 'oil': return SPECIFIC_HEAT_OIL; // 1.97 kJ/kg·K
      case 'water': return SPECIFIC_HEAT_WATER; // 4.184 kJ/kg·K
      case 'ethanol': return 2.44;          // kJ/kg·K
      case 'chemicals': return SPECIFIC_HEAT_GLYCOL; // 1.85 kJ/kg·K
      default: return SPECIFIC_HEAT_WATER;
    }
  }, [coldFluid]);

  const resetAllManualOverrides = () => {
    setManualTHotIn(85.0);
    setManualTColdIn(20.0);
    setManualMHotFlow(1.8);
    setManualMColdFlow(2.5);
  };

  // 4. Generate dynamic incremental telemetry updates on interval
  const [currentReading, setCurrentReading] = useState<SensorReading>(() => 
    generateSensorData(0, 'normal', 'counter_flow', SPECIFIC_HEAT_WATER, SPECIFIC_HEAT_WATER)
  );

  // Core Simulation clock ticking effect (Pauses if simSpeed === 0)
  useEffect(() => {
    if (simSpeed === 0) return;

    const interval = setInterval(() => {
      setTimeSec((prev) => prev + simSpeed);
    }, 1000);

    return () => clearInterval(interval);
  }, [simSpeed]);

  // Hook simulated sensor reads to active clock ticks or manual slider values
  useEffect(() => {
    const overrides = useManualOverrides ? {
      tHotIn: manualTHotIn,
      tColdIn: manualTColdIn,
      mHotFlow: manualMHotFlow,
      mColdFlow: manualMColdFlow
    } : undefined;

    const reading = generateSensorData(timeSec, mode, flowType, cpHot, cpCold, overrides);
    setCurrentReading(reading);
  }, [timeSec, mode, flowType, cpHot, cpCold, useManualOverrides, manualTHotIn, manualTColdIn, manualMHotFlow, manualMColdFlow]);

  // 5. Evaluate Engineering Math Calculations
  const calculatedMetrics = useMemo(() => {
    return performCalculations(currentReading, flowType, cpHot, cpCold);
  }, [currentReading, flowType, cpHot, cpCold]);

  // 6. Diagnose Safety Warnings and System Alarms
  const activeAlarms = useMemo(() => {
    return diagnoseFaults(currentReading, calculatedMetrics, mode);
  }, [currentReading, calculatedMetrics, mode]);

  // 7. Dynamic History Trend Prep & Predictive AI Extrusion
  // Rather than forcing the operator to wait hours to see a forecasting slant,
  // we pre-compute a beautiful continuous array representing 25 historical samples,
  // progressing up to the current simulation level, followed by the projected 30 future cycles!
  const combinedHistoricalRecords = useMemo(() => {
    const historicalPoints: { 
      timeLabel: string; 
      effectiveness: number; 
      foulingFactor: number; 
      isForecast: boolean;
    }[] = [];

    // Simulate standard baseline profiles leading up to current aging conditions
    for (let k = 20; k >= 0; k--) {
      // Create a virtual historic timestamp representation
      const pastTime = timeSec - (k * 24); 
      let pastMode: SimulationMode = 'normal';

      if (mode !== 'normal' && k < 12) {
        // Show transitions into the active failure mode halfway through historical records
        pastMode = mode;
      }

      const pastReading = generateSensorData(pastTime, pastMode, flowType, cpHot, cpCold);
      const pastMetrics = performCalculations(pastReading, flowType, cpHot, cpCold);

      historicalPoints.push({
        timeLabel: `Day -${k}`,
        effectiveness: pastMetrics.effectiveness,
        foulingFactor: pastMetrics.foulingFactor,
        isForecast: false
      });
    }

    // Call linear regression forecaster using compiled historical curves
    const { forecast, daysRemaining, healthPercentage } = generatePredictiveForecast(historicalPoints, mode);

    const forecastPoints = forecast.map((item) => ({
      timeLabel: `Day +${item.days}`,
      effectiveness: item.effectiveness,
      foulingFactor: item.foulingFactor,
      isForecast: true
    }));

    return {
      historyData: [...historicalPoints, ...forecastPoints],
      daysRemaining,
      healthPercentage
    };
  }, [timeSec, mode, flowType, cpHot, cpCold]);

  // Expert alert acknowledgment function — dismisses visual alarms without resetting sim
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<Set<string>>(new Set());

  const handleAcknowledgeAll = () => {
    // Only visually dismiss alarms; do not reset simulation state
    setAcknowledgedAlertIds(new Set(activeAlarms.map(a => a.id + a.timestamp.toISOString())));
  };

  // Clear acknowledged set when mode changes (new alarms come in)
  useEffect(() => {
    setAcknowledgedAlertIds(new Set());
  }, [mode]);

  return (
    <div id="hex-application-root" className={`min-h-screen ${themeMode === 'light' ? 'theme-light bg-[#F8FAFC]' : 'bg-[#0A0B0D]'} text-[#E0E2E5] flex flex-col font-sans select-none antialiased selection:bg-[#3B82F6] selection:text-white`}>
      
      {/* PROFESSIONAL SECTOR TOPBAR */}
      <header id="hex-main-header" className="bg-[#111318] border-b border-[#2D3139] sticky top-0 z-40 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 shadow-lg shadow-black/40">
        
        {/* BRAND & METADATA INFRASTRUCTURE */}
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#3B82F6] rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.35)] text-white relative">
            <Cpu size={20} className="text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] bg-[#1A1D23] border border-[#2D3139] text-[#3B82F6] px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                Industrial Telemetry Unit
              </span>
              <span className="text-xs text-[#8E9299] font-mono">ID: HEX-802-A</span>
            </div>
            <h1 className="text-base font-black font-sans tracking-tight text-[#E0E2E5] uppercase mt-0.5">
              Heat Exchanger Performance & Predictive Monitor
            </h1>
          </div>
        </div>

        {/* METRICS INDEX RAIL */}
        <div className="flex items-center space-x-4 ml-auto sm:ml-0">
          {/* Active alerts counter badge */}
          <div className="hidden md:flex items-center space-x-2 bg-[#0A0B0D] border border-[#2D3139] px-3 py-1.5 rounded-lg">
            <HeartPulse size={12} className="text-[#8E9299]" />
            <div className="flex flex-col text-left font-mono">
              <span className="text-[9px] text-[#8E9299] uppercase leading-none">Diagnostic Feed</span>
              <span className={`text-[10px] font-bold ${activeAlarms.some(a=>a.level==='critical') ? 'text-red-400' : 'text-emerald-400'}`}>
                {activeAlarms.length > 0 && activeAlarms[0].faultType !== 'normal' 
                  ? `${activeAlarms.length} Active Warns` 
                  : 'Operating Optimal'}
              </span>
            </div>
          </div>

          {/* Aesthetic Dark/Light Toggle Switch */}
          <button
            onClick={() => setThemeMode(prev => prev === 'dark' ? 'light' : 'dark')}
            className="p-2 shadow-sm bg-[#1A1D23] hover:bg-[#25282F] border border-[#2D3139] text-[#E0E2E5] rounded transition-all flex items-center space-x-1.5 font-mono uppercase cursor-pointer outline-none"
            title={themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {themeMode === 'dark' ? (
              <>
                <Sun size={13} className="text-amber-400" />
                <span className="text-[10px] font-bold">Light</span>
              </>
            ) : (
              <>
                <Moon size={13} className="text-indigo-400" />
                <span className="text-[10px] font-bold">Dark</span>
              </>
            )}
          </button>

          <button
            onClick={() => setIsReportOpen(true)}
            className="px-4 py-2 text-xs bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold uppercase tracking-wide rounded flex items-center space-x-1.5 shadow-[0_0_10px_rgba(59,130,246,0.2)] transition-all cursor-pointer outline-none"
          >
            <FileText size={13} />
            <span>Audit Report</span>
          </button>
        </div>
      </header>

      {/* DASHBOARD CORE GRID LAYOUT */}
      <main id="hex-dashboard-main" className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full">
        
        {/* EDUCATIONAL ENGINEERING FORMULAS ANCHOR */}

        {/* PRIMARY CONTROLS PANEL & SENSORS ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* SIMULATION CONTROLS PANEL */}
          <div className="lg:col-span-1 h-full">
            <SimSettings 
              flowType={flowType}
              setFlowType={setFlowType}
              designType={designType}
              setDesignType={setDesignType}
              mode={mode}
              setMode={setMode}
              simSpeed={simSpeed}
              setSimSpeed={setSimSpeed}
              hotFluid={hotFluid}
              setHotFluid={setHotFluid}
              coldFluid={coldFluid}
              setColdFluid={setColdFluid}
              useManualOverrides={useManualOverrides}
              setUseManualOverrides={setUseManualOverrides}
              manualTHotIn={manualTHotIn}
              setManualTHotIn={setManualTHotIn}
              manualTColdIn={manualTColdIn}
              setManualTColdIn={setManualTColdIn}
              manualMHotFlow={manualMHotFlow}
              setManualMHotFlow={setManualMHotFlow}
              manualMColdFlow={manualMColdFlow}
              setManualMColdFlow={setManualMColdFlow}
              resetAllManualOverrides={resetAllManualOverrides}
            />
          </div>

          {/* DYNAMIC PATH LAYOUT & TELEMETRY */}
          <div className="lg:col-span-2 space-y-6">
            <ExchangerSchematic 
              reading={currentReading}
              flowType={flowType}
              designType={designType}
              hotFluidName={hotFluidName}
              coldFluidName={coldFluidName}
            />
            
            <SensorGrid 
              reading={currentReading}
              metrics={calculatedMetrics}
              hotFluidName={hotFluidName}
              coldFluidName={coldFluidName}
            />
          </div>
        </div>

        {/* CHEMICAL ENGINEERING FOULING ANALYSIS MODULE */}
        <FoulingAnalysis 
          metrics={calculatedMetrics}
          daysRemaining={combinedHistoricalRecords.daysRemaining}
        />

        {/* CHEMICAL PROCESS CONTROL SIMULATION PANEL */}
        <ProcessControlPanel 
          reading={currentReading}
          metrics={calculatedMetrics}
          useManualOverrides={useManualOverrides}
          setUseManualOverrides={setUseManualOverrides}
          manualTHotIn={manualTHotIn}
          setManualTHotIn={setManualTHotIn}
          manualTColdIn={manualTColdIn}
          setManualTColdIn={setManualTColdIn}
          manualMHotFlow={manualMHotFlow}
          setManualMHotFlow={setManualMHotFlow}
          manualMColdFlow={manualMColdFlow}
          setManualMColdFlow={setManualMColdFlow}
          resetAllManualOverrides={resetAllManualOverrides}
        />

        {/* DISTILLATION COLUMN FEED INTEGRATION AND PROCESS SAFETY MONITOR */}
        <DistillationPlantIntegration
          reading={currentReading}
          metrics={calculatedMetrics}
          mode={mode}
          setMode={setMode}
          hotFluid={hotFluid}
          setHotFluid={setHotFluid}
          coldFluid={coldFluid}
          setColdFluid={setColdFluid}
          useManualOverrides={useManualOverrides}
          setUseManualOverrides={setUseManualOverrides}
          manualTHotIn={manualTHotIn}
          setManualTHotIn={setManualTHotIn}
          manualTColdIn={manualTColdIn}
          setManualTColdIn={setManualTColdIn}
          manualMHotFlow={manualMHotFlow}
          setManualMHotFlow={setManualMHotFlow}
          manualMColdFlow={manualMColdFlow}
          setManualMColdFlow={setManualMColdFlow}
          resetAllManualOverrides={resetAllManualOverrides}
        />

        {/* THERMODYNAMIC ENERGY OPTIMIZATION & UTILITY RECONCILIATION */}
        <EnergyOptimization 
          reading={currentReading}
          metrics={calculatedMetrics}
          cpHot={cpHot}
          cpCold={cpCold}
          hotFluidName={hotFluidName}
          coldFluidName={coldFluidName}
        />

        {/* ENVIRONMENTAL MONITORING & CARBON DISPLACEMENT */}
        <EnvironmentalMonitoring 
          reading={currentReading}
          metrics={calculatedMetrics}
        />

        {/* PHYSICAL CHEMICAL FLUIDS PROPERTIES DATABASE */}
        <ChemicalPropertiesDatabase 
          hotFluid={hotFluid}
          coldFluid={coldFluid}
        />

        {/* PREDICTIVE AI & ALARM SYSTEM FEED */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* FORECAST TIMELINE GRAPH (RECHARTS) */}
          <div className="lg:col-span-2">
            <ForecastingPanel 
              metrics={calculatedMetrics}
              history={combinedHistoricalRecords.historyData}
              daysRemaining={combinedHistoricalRecords.daysRemaining}
              healthPercentage={combinedHistoricalRecords.healthPercentage}
            />
          </div>

          {/* DIAGNOSED FAULTS LOGS AND ACTIONS */}
          <div className="lg:col-span-1">
            <FaultsPanel 
              alerts={activeAlarms.filter(a => !acknowledgedAlertIds.has(a.id + a.timestamp.toISOString()))}
              clearHistory={handleAcknowledgeAll}
            />
          </div>
        </div>
      </main>

      {/* FOOTER METADATA BRANDING */}
      <footer id="hex-dashboard-footer" className="bg-[#0F1115] border-t border-[#2D3139] p-5 mt-auto text-center font-mono text-2xs text-[#8E9299] flex flex-col md:flex-row justify-between items-center px-8 space-y-2 md:space-y-0">
        <div className="flex items-center space-x-1.5 uppercase font-bold tracking-widest text-[#8E9299]">
          <Database size={10} className="text-[#8E9299]" />
          <span>Industrial Analytics Dashboard</span>
        </div>
        <p className="font-sans font-medium">
          Heat Exchanger Monitoring & Predictive Maintenance Systems • 2026 Process Analytics Corp
        </p>
        <span className="text-[#3B82F6] font-bold">&#9679; SECURE INSTRUMENTS ONLINE</span>
      </footer>

      {/* EXPORTABLE INDUSTRIAL INSPECTION AUDIT FORM MODAL */}
      <ReportModal 
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        reading={currentReading}
        metrics={calculatedMetrics}
        alerts={activeAlarms}
        flowType={flowType}
        designType={designType}
        mode={mode}
        daysRemaining={combinedHistoricalRecords.daysRemaining}
      />
    </div>
  );
}
