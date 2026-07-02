/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ExchangerType = 'counter_flow' | 'parallel_flow' | 'cross_flow';
export type DesignType = 'shell_and_tube' | 'plate_and_frame';
export type SimulationMode = 'normal' | 'fouling' | 'blockage' | 'overheating' | 'leak';

export interface FluidProperties {
  name: string;
  density: number; // kg/m^3
  specificHeat: number; // kJ/kg·K
}

export interface SensorReading {
  timestamp: Date;
  timeSec: number;
  
  // Hot stream
  tHotIn: number; // °C
  tHotOut: number; // °C
  mHotFlow: number; // kg/s
  pHotIn: number; // kPa
  pHotOut: number; // kPa
  
  // Cold stream
  tColdIn: number; // °C
  tColdOut: number; // °C
  mColdFlow: number; // kg/s
  pColdIn: number; // kPa
  pColdOut: number; // kPa
}

export interface CalculationMetrics {
  qHot: number; // kW, hot side heat rate
  qCold: number; // kW, cold side heat rate
  qAvg: number; // kW, average heat rate transfer
  lmtd: number; // °C, Log Mean Temp Difference
  ua: number; // kW/K, overall transfer coefficient
  effectiveness: number; // 0 to 1, effectiveness
  heatBalanceError: number; // %, relative heat balance discrepancy
  foulingFactor: number; // m^2·K/W or simplified index (0-100% degradation)
  pressureDropHot: number; // kPa
  pressureDropCold: number; // kPa
}

export interface FaultAlert {
  id: string;
  timestamp: Date;
  level: 'info' | 'warning' | 'critical';
  faultType: 'normal' | 'low_efficiency' | 'overheating' | 'pressure_drop' | 'flow_blockage' | 'leak_possibility' | 'fouling';
  title: string;
  message: string;
  recommendation: string;
}

export interface MaintenanceForecast {
  days: number;
  effectiveness: number;
  foulingFactor: number;
  status: 'optimal' | 'attention' | 'critical';
}
