/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  SensorReading, 
  CalculationMetrics, 
  ExchangerType, 
  SimulationMode, 
  FaultAlert, 
  MaintenanceForecast 
} from '../types';

// Constants for Specific Heats (kJ/kg·K)
export const SPECIFIC_HEAT_WATER = 4.184;
export const SPECIFIC_HEAT_OIL = 1.97;
export const SPECIFIC_HEAT_GLYCOL = 2.42;

// Clean / Design UA value reference (kW/K)
export const DESIGN_UA = 12.5; 

/**
 * Calculates Log Mean Temperature Difference (LMTD)
 */
export function calculateLMTD(
  tHotIn: number,
  tHotOut: number,
  tColdIn: number,
  tColdOut: number,
  flowType: ExchangerType
): number {
  let dT1 = 0;
  let dT2 = 0;

  if (flowType === 'counter_flow') {
    dT1 = tHotIn - tColdOut;
    dT2 = tHotOut - tColdIn;
  } else {
    // parallel_flow or cross_flow approximation
    dT1 = tHotIn - tColdIn;
    dT2 = tHotOut - tColdOut;
  }

  // Handle thermodynamic anomalies gracefully
  if (dT1 <= 0 || dT2 <= 0) {
    return Math.max(0.1, (tHotIn + tHotOut) / 2 - (tColdIn + tColdOut) / 2);
  }

  // If temperature differences are practically identical, avoid dividing by ln(1)
  if (Math.abs(dT1 - dT2) < 0.1) {
    return (dT1 + dT2) / 2;
  }

  return (dT1 - dT2) / Math.log(dT1 / dT2);
}

/**
 * Executes complete heat exchanger thermodynamic computations
 */
export function performCalculations(
  reading: SensorReading,
  flowType: ExchangerType,
  cpHot: number,
  cpCold: number
): CalculationMetrics {
  const { tHotIn, tHotOut, mHotFlow, pHotIn, pHotOut, tColdIn, tColdOut, mColdFlow, pColdIn, pColdOut } = reading;

  // Q = m * Cp * dT
  const qHot = mHotFlow * cpHot * (tHotIn - tHotOut);
  const qCold = mColdFlow * cpCold * (tColdOut - tColdIn);
  
  // Average actual heat transfer
  const qAvg = Math.max(0.01, (qHot + qCold) / 2);

  // Heat balance error percentage
  let heatBalanceError = 0;
  if (Math.abs(qHot) > 0.01) {
    heatBalanceError = (Math.abs(qHot - qCold) / qHot) * 100;
  }

  // LMTD calculation
  const lmtd = calculateLMTD(tHotIn, tHotOut, tColdIn, tColdOut, flowType);

  // UA = Q / LMTD
  const ua = lmtd > 0.05 ? qAvg / lmtd : 0.01;

  // Maximum possible heat transfer
  const Ch = mHotFlow * cpHot;
  const Cc = mColdFlow * cpCold;
  const cMin = Math.min(Ch, Cc);
  const qMax = cMin * (tHotIn - tColdIn);

  // Effectiveness (epsilon)
  let effectiveness = qMax > 0.01 ? qAvg / qMax : 0;
  effectiveness = Math.max(0, Math.min(1, effectiveness));

  // Pressure drops
  const pressureDropHot = Math.max(0, pHotIn - pHotOut);
  const pressureDropCold = Math.max(0, pColdIn - pColdOut);

  // Fouling Factor / Performance Degradation Index
  // A standard index from 0% (pristine) to 100% (completely fouled)
  // based on how much current UA has degraded below design UA
  let foulingFactor = 0;
  if (effectiveness > 0) {
    const uaRatio = ua / DESIGN_UA;
    foulingFactor = Math.max(0, Math.min(100, (1 - uaRatio) * 100));
  }

  return {
    qHot,
    qCold,
    qAvg,
    lmtd,
    ua,
    effectiveness,
    heatBalanceError,
    foulingFactor,
    pressureDropHot,
    pressureDropCold
  };
}

/**
 * Simulates real-time heat exchanger sensor metrics with noise, drifts, and faults
 */
export function generateSensorData(
  timeSec: number,
  mode: SimulationMode,
  flowType: ExchangerType,
  cpHot: number,
  cpCold: number,
  overrides?: Partial<SensorReading>
): SensorReading {
  // Base steady-state inputs
  let baseHotIn = 85.0; // °C
  let baseColdIn = 20.0; // °C
  let baseHotFlow = 1.8; // kg/s
  let baseColdFlow = 2.5; // kg/s
  let basepHotIn = 310.0; // kPa
  let basepColdIn = 290.0; // kPa
  
  // Add cyclic industrial variations and high frequency Gaussian noise approximations
  const waveCycle = Math.sin(timeSec / 60) * 1.5;
  const noise = (Math.random() - 0.5) * 0.3;
  const flowNoise = (Math.random() - 0.5) * 0.04;
  const pressNoise = (Math.random() - 0.5) * 1.2;

  // Apply operational mode aberrations
  switch (mode) {
    case 'overheating':
      // Hot fluid temperature spike from upstream process
      baseHotIn = 112.0 + Math.sin(timeSec / 15) * 3.0;
      break;

    case 'fouling':
      // Gradual tube wall fouling reduces overall heat transfer coefficient,
      // which results in wider outlet temperature gaps (less cooling/heating)
      // and slightly restricted channels resulting in higher pressure drops.
      basepHotIn += 35.0; // increased feed pressure due to restriction
      basepColdIn += 28.0;
      break;

    case 'blockage':
      // Sudden physical blockage inside tube bundles
      baseHotFlow = 0.6 + flowNoise; // Flow gets choked
      basepHotIn += 70.0; // Massive upstream backup pressure pressure
      break;

    case 'leak':
      // Gasket wall fatigue, hot fluid leaking into cold loop
      baseHotFlow = 1.8;
      baseColdFlow = 2.1; 
      break;

    case 'normal':
    default:
      break;
  }

  // Calculate actual inlet temperatures
  const tHotIn = Math.max(30, baseHotIn + waveCycle + noise);
  const tColdIn = Math.max(5, baseColdIn + (waveCycle * 0.4) + noise);
  const mHotFlow = Math.max(0.1, baseHotFlow + flowNoise);
  const mColdFlow = Math.max(0.1, baseColdFlow + flowNoise);

  // Pressure settings
  let pHotIn = basepHotIn + pressNoise;
  let pColdIn = basepColdIn + pressNoise;

  // Approximate outlet temperatures based on effectiveness under clean or degraded state
  let simulatedUA = DESIGN_UA; // design value in kW/K
  let simulatedDpMultiplierHot = 1.0;
  let simulatedDpMultiplierCold = 1.0;

  if (mode === 'fouling') {
    simulatedUA = DESIGN_UA * 0.55; // 45% degradation
    simulatedDpMultiplierHot = 1.6;
    simulatedDpMultiplierCold = 1.5;
  } else if (mode === 'blockage') {
    simulatedUA = DESIGN_UA * 0.38; // 62% degradation due to bypass/inactive areas
    simulatedDpMultiplierHot = 3.2; // Massive pressure restriction!
  } else if (mode === 'leak') {
    simulatedUA = DESIGN_UA * 0.82; // Slight drop
  }

  // Effectiveness calculation from analytical formulas to simulate realistic outlets
  const Ch = mHotFlow * cpHot;
  const Cc = mColdFlow * cpCold;
  const cMin = Math.min(Ch, Cc);
  const cMax = Math.max(Ch, Cc);
  const Cr = cMin / cMax;

  // Number of transfer units estimation NTU = UA / Cmin
  const NTU = simulatedUA / cMin;
  
  // Effectiveness calculation based on configuration
  let simulatedEff = 0.0;
  if (flowType === 'counter_flow') {
    if (Math.abs(Cr - 1) < 0.01) {
      simulatedEff = NTU / (1 + NTU);
    } else {
      simulatedEff = (1 - Math.exp(-NTU * (1 - Cr))) / (1 - Cr * Math.exp(-NTU * (1 - Cr)));
    }
  } else {
    // parallel flow
    simulatedEff = (1 - Math.exp(-NTU * (1 + Cr))) / (1 + Cr);
  }

  // Heat rate actual based on design simulation
  const simulatedQActual = simulatedEff * cMin * (tHotIn - tColdIn);

  // Solve for outlet temperatures:
  // Q = Ch * (Th_in - Th_out) => Th_out = Th_in - Q / Ch
  // Q = Cc * (Tc_out - Tc_in) => Tc_out = Tc_in + Q / Cc
  let tHotOut = tHotIn - (simulatedQActual / Ch);
  let tColdOut = tColdIn + (simulatedQActual / Cc);

  // Apply Mode-specific adjustments to simulated temperature readings
  if (mode === 'leak') {
    // A leak would cross-mix fluids, leading to unusual heat balance discrepancies
    // Skew temperatures to simulate heat balance failure, but keep thermodynamically valid
    const leakSkewHot = Math.min(4.5, tHotOut - tColdIn - 2.0); // Ensure tHotOut stays above tColdIn
    const leakSkewCold = 1.5;
    tHotOut -= Math.max(0, leakSkewHot);
    tColdOut -= leakSkewCold;
  }

  // Solve simulated pressure drops: DeltaP is proportional to density * velocity^2
  // Simplified model: base drop is 15 kPa at nominal 1.8 kg/s
  const baseDpHot = 12.0 * Math.pow(mHotFlow / 1.8, 1.8) * simulatedDpMultiplierHot;
  const baseDpCold = 14.0 * Math.pow(mColdFlow / 2.5, 1.8) * simulatedDpMultiplierCold;

  let pHotOut = pHotIn - baseDpHot + pressNoise;
  let pColdOut = pColdIn - baseDpCold + pressNoise;

  // Apply optional manual overrides from active GUI sliders
  const mergedReading: SensorReading = {
    timestamp: new Date(),
    timeSec,
    tHotIn: overrides?.tHotIn !== undefined ? overrides.tHotIn : tHotIn,
    tHotOut: overrides?.tHotOut !== undefined ? overrides.tHotOut : tHotOut,
    mHotFlow: overrides?.mHotFlow !== undefined ? overrides.mHotFlow : mHotFlow,
    pHotIn: overrides?.pHotIn !== undefined ? overrides.pHotIn : pHotIn,
    pHotOut: overrides?.pHotOut !== undefined ? overrides.pHotOut : pHotOut,
    tColdIn: overrides?.tColdIn !== undefined ? overrides.tColdIn : tColdIn,
    tColdOut: overrides?.tColdOut !== undefined ? overrides.tColdOut : tColdOut,
    mColdFlow: overrides?.mColdFlow !== undefined ? overrides.mColdFlow : mColdFlow,
    pColdIn: overrides?.pColdIn !== undefined ? overrides.pColdIn : pColdIn,
    pColdOut: overrides?.pColdOut !== undefined ? overrides.pColdOut : pColdOut,
  };

  return mergedReading;
}

/**
 * Runs industrial diagnostic logic to detect abnormal operations & faults
 */
export function diagnoseFaults(
  reading: SensorReading,
  metrics: CalculationMetrics,
  mode: SimulationMode
): FaultAlert[] {
  const alerts: FaultAlert[] = [];
  const now = new Date();

  // 1. Overheating Diagnostics
  if (reading.tHotIn > 105.0) {
    alerts.push({
      id: 'F-101',
      timestamp: now,
      level: 'critical',
      faultType: 'overheating',
      title: 'Reactor Core Overheating High-Alarm',
      message: `Inlet reactor stream exceeds safe thermodynamic parameters: T_h,in = ${reading.tHotIn.toFixed(1)}°C (Limit: 105.0°C).`,
      recommendation: 'Initiate emergency auxiliary backup cooling bypass and verify safety steam relief valves.'
    });
  } else if (reading.tHotIn > 92.0) {
    alerts.push({
      id: 'W-101',
      timestamp: now,
      level: 'warning',
      faultType: 'overheating',
      title: 'Inlet Overheating Advisory',
      message: `Intake heat load is trending above baseline: T_h,in = ${reading.tHotIn.toFixed(1)}°C.`,
      recommendation: 'Monitor upstream distillation column temperatures and adjust cooling supply valves.'
    });
  }

  // 2. Heat Transfer Effectiveness / Efficiency Alarm
  if (metrics.effectiveness < 0.40) {
    alerts.push({
      id: 'F-102',
      timestamp: now,
      level: 'critical',
      faultType: 'low_efficiency',
      title: 'Critical Exchanger Effectiveness Drop',
      message: `Thermal effectiveness is extremely low: ε = ${(metrics.effectiveness * 100).toFixed(1)}% (Target: > 50%).`,
      recommendation: 'Perform immediate inspection. Consider chemical CIP (Clean-In-Place) wash or mechanical plate scraping.'
    });
  } else if (metrics.effectiveness < 0.50) {
    alerts.push({
      id: 'W-102',
      timestamp: now,
      level: 'warning',
      faultType: 'low_efficiency',
      title: 'Exchanger Degraded Efficiency Advisory',
      message: `Heat transfer effectiveness indicates system fouling: ε = ${(metrics.effectiveness * 100).toFixed(1)}%.`,
      recommendation: 'Schedule proactive shutdown for tube bundled cleaning within next 48-72 hours.'
    });
  }

  // 3. Pressure Drops (Choked flow / restriction)
  if (metrics.pressureDropHot > 50.0) {
    alerts.push({
      id: 'F-103',
      timestamp: now,
      level: 'critical',
      faultType: 'pressure_drop',
      title: 'Severe Hot-Loop Differential Pressure Spike',
      message: `Hot side pressure drop is extremely high: ΔP = ${metrics.pressureDropHot.toFixed(1)} kPa. Tube bundle is choked.`,
      recommendation: 'Check pump frequency drive, verify line valve positions, and audit tube inlets for debris blockage.'
    });
  } else if (metrics.pressureDropHot > 30.0) {
    alerts.push({
      id: 'W-103',
      timestamp: now,
      level: 'warning',
      faultType: 'pressure_drop',
      title: 'High Pressure Drop Warning',
      message: `Pressure restriction building on hot loop: ΔP = ${metrics.pressureDropHot.toFixed(1)} kPa.`,
      recommendation: 'Check upstream filters and prepare backflow flushing sequence.'
    });
  }

  // 4. Flow Rate Blocks
  if (reading.mHotFlow < 0.8 && mode === 'blockage') {
    alerts.push({
      id: 'F-104',
      timestamp: now,
      level: 'critical',
      faultType: 'flow_blockage',
      title: 'Tube Bundle Blockage Detected',
      message: `Hot loop flow rate has collapsed to ${reading.mHotFlow.toFixed(2)} kg/s with massive pressure backup.`,
      recommendation: 'Halt upstream feed pumps immediately. Flush tubes to clear calcium sediments and organic residue.'
    });
  }

  // 5. Leakage / Heat Balance Discrepancy (Thermodynamic Gasket Fatigue)
  if (metrics.heatBalanceError > 15.0) {
    alerts.push({
      id: 'F-105',
      timestamp: now,
      level: 'warning',
      faultType: 'leak_possibility',
      title: 'Internal Cross-Boundary Leak Advisory',
      message: `Heat Balance Discrepancy is high: ${(metrics.heatBalanceError).toFixed(1)}%. Hot side energy losses do not mirror cold side energy gains.`,
      recommendation: 'Perform acoustic emissions analysis and verify gasket integrity at primary head flanges.'
    });
  }

  // 6. Fouling Severity Alarm (high fouling degradation index)
  if (metrics.foulingFactor > 60) {
    alerts.push({
      id: 'F-106',
      timestamp: now,
      level: 'critical',
      faultType: 'fouling',
      title: 'Critical Tube Fouling Detected',
      message: `Fouling degradation index has reached ${metrics.foulingFactor.toFixed(1)}%. Heat transfer coefficient is severely compromised.`,
      recommendation: 'Schedule immediate CIP (Clean-In-Place) chemical wash or mechanical tube bundle cleaning to restore thermal performance.'
    });
  } else if (metrics.foulingFactor > 35) {
    alerts.push({
      id: 'W-106',
      timestamp: now,
      level: 'warning',
      faultType: 'fouling',
      title: 'Tube Surface Fouling Advisory',
      message: `Fouling degradation index is elevated at ${metrics.foulingFactor.toFixed(1)}%. Performance decline is measurable.`,
      recommendation: 'Plan a proactive cleaning cycle within the next maintenance window to prevent further efficiency loss.'
    });
  }

  // General Normal Operating Info
  if (alerts.length === 0) {
    alerts.push({
      id: 'I-101',
      timestamp: now,
      level: 'info',
      faultType: 'normal',
      title: 'Thermodynamic Baseline Optimal',
      message: 'All temperature ranges, pressure profiles, flows and fouling parameters are within safe nominal thresholds. No immediate action required.',
      recommendation: 'Continue real-time monitoring and log standard daily baseline data.'
    });
  }

  return alerts;
}

/**
 * Predicts the next 30 days of degradation parameters utilizing linear regression.
 * Forecasts when efficiency will fall below standard operational limit (usually epsilon = 45% or 0.45).
 */
export function generatePredictiveForecast(
  history: { effectiveness: number; foulingFactor: number }[],
  currentMode: SimulationMode
): {
  forecast: MaintenanceForecast[];
  daysRemaining: number;
  healthPercentage: number;
} {
  // If there's not enough history, generate a theoretical degradation line based on current simulation mode
  const dataPointsCount = history.length;
  let slopeEff = -0.002; // Change in effectiveness per day
  let slopeFoul = 0.8; // Change in fouling % per day
  
  if (currentMode === 'fouling') {
    slopeEff = -0.012; // High fouling rate
    slopeFoul = 2.2;
  } else if (currentMode === 'blockage') {
    slopeEff = -0.025; // Blockage cuts performance fast
    slopeFoul = 3.5;
  } else if (currentMode === 'normal') {
    slopeEff = -0.0004; // Extremely stable, very long lifetime
    slopeFoul = 0.15;
  }

  // If we have actual historical performance tracking of effectiveness, calculate the slope dynamically via Least Squares
  let lastEff = history.length > 0 ? history[history.length - 1].effectiveness : 0.72;
  let lastFoul = history.length > 0 ? history[history.length - 1].foulingFactor : 5.0;

  if (dataPointsCount >= 5) {
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    
    // Fit a simple regression line y = mx + c to the history
    for (let i = 0; i < dataPointsCount; i++) {
      sumX += i;
      sumY += history[i].effectiveness;
      sumXY += i * history[i].effectiveness;
      sumXX += i * i;
    }
    
    const calculatedSlope = (dataPointsCount * sumXY - sumX * sumY) / (dataPointsCount * sumXX - sumX * sumX);
    if (!isNaN(calculatedSlope) && isFinite(calculatedSlope) && calculatedSlope < 0) {
      // Respect physical boundary: effectiveness is declining
      slopeEff = calculatedSlope * 24; // Scaled to "per day" from "per sample cycle"
    }
  }

  const forecastList: MaintenanceForecast[] = [];
  let daysRemaining = 90; // Default

  // Construct daily projections over the next 30 days
  for (let d = 1; d <= 30; d++) {
    // Project values forward
    const projectedEff = Math.max(0.1, lastEff + slopeEff * d);
    const projectedFoul = Math.min(100, lastFoul + slopeFoul * d);

    let status: 'optimal' | 'attention' | 'critical' = 'optimal';
    if (projectedEff < 0.45 || projectedFoul > 45) {
      status = 'critical';
    } else if (projectedEff < 0.55 || projectedFoul > 25) {
      status = 'attention';
    }

    forecastList.push({
      days: d,
      effectiveness: projectedEff,
      foulingFactor: projectedFoul,
      status
    });
  }

  // Express when the system effectiveness drops below limit (45%)
  const criticalLimit = 0.45;
  if (slopeEff < 0) {
    const calculatedDays = Math.ceil((criticalLimit - lastEff) / slopeEff);
    daysRemaining = calculatedDays > 0 ? Math.min(150, calculatedDays) : 0;
  } else {
    daysRemaining = 120; // Very stable
  }

  // Calculate generic index (100% is perfect, 0% is complete failure)
  const healthPercentage = Math.round(
    Math.max(0, Math.min(100, ((lastEff - 0.35) / (0.85 - 0.35)) * 100))
  );

  return {
    forecast: forecastList,
    daysRemaining,
    healthPercentage
  };
}
