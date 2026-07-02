/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MaintenanceForecast, CalculationMetrics } from '../types';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine,
  Legend
} from 'recharts';
import { 
  BrainCircuit, 
  ShieldAlert, 
  ChevronRight, 
  Activity, 
  Sparkles,
  CalendarDays
} from 'lucide-react';

interface ForecastingPanelProps {
  metrics: CalculationMetrics;
  history: { 
    timeLabel: string; 
    effectiveness: number; 
    foulingFactor: number; 
    isForecast: boolean;
  }[];
  daysRemaining: number;
  healthPercentage: number;
}

export default function ForecastingPanel({
  metrics,
  history,
  daysRemaining,
  healthPercentage
}: ForecastingPanelProps) {

  // Prepare recharts data
  const chartData = history.map((item) => ({
    name: item.timeLabel,
    'Effectiveness (%)': Math.round(item.effectiveness * 100),
    'Fouling Factor (%)': Math.round(item.foulingFactor),
    type: item.isForecast ? 'Forecast' : 'Historical'
  }));

  // Find index of first forecast item to draw vertical divisor line
  const divisorIndex = history.findIndex((item) => item.isForecast);
  const divisorName = divisorIndex !== -1 ? history[divisorIndex].timeLabel : undefined;

  const getHealthStatus = () => {
    if (healthPercentage > 75) return { text: 'Premium Operational State', color: 'text-emerald-400', border: 'border-emerald-950', bg: 'bg-emerald-950/20' };
    if (healthPercentage > 45) return { text: 'Noticeable Fouling Accumulation', color: 'text-amber-400', border: 'border-amber-950', bg: 'bg-amber-950/20' };
    return { text: 'Critical Maintenance Advised', color: 'text-red-400', border: 'border-red-950', bg: 'bg-red-950/20' };
  };

  const status = getHealthStatus();

  return (
    <div id="forecasting-panel-container" className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col h-full">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center space-x-2">
          <BrainCircuit size={16} className="text-purple-400" />
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono">Predictive AI Maintenance</h2>
        </div>
        <span className="text-[10px] bg-purple-950/70 border border-purple-900/60 text-purple-300 px-2.5 py-0.5 rounded-full font-mono flex items-center space-x-1">
          <Sparkles size={10} className="mr-0.5 animate-pulse" />
          <span>Regression Forecasting</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-4">
        {/* KEY HIGHLIGHTS SECTION */}
        <div className="lg:col-span-1 flex flex-col justify-between space-y-4">
          {/* Radial/Bento-style Gauge days counter */}
          <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-xl flex flex-col items-center justify-center text-center relative overflow-hidden h-full">
            <CalendarDays size={20} className="text-purple-400 mb-1 opacity-70" />
            <span className="text-[9px] font-bold font-mono text-slate-500 uppercase tracking-widest leading-none">
              Calculated Survival Time
            </span>
            <div className="my-2.5 flex items-baseline">
              <span className="text-3xl font-black font-mono tracking-tight text-white leading-none">
                {daysRemaining}
              </span>
              <span className="text-xs font-bold text-slate-500 font-mono ml-1">Days</span>
            </div>
            
            <div className={`px-2.5 py-1 rounded text-[9px] font-mono border ${status.color} ${status.border} ${status.bg} leading-tight`}>
              {status.text}
            </div>
          </div>

          {/* Current Health bar */}
          <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-xl">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[9px] font-bold font-mono text-slate-500 uppercase">THERMAL HEALTH INDEX</span>
              <span className={`text-xs font-bold font-mono ${healthPercentage > 60 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {healthPercentage}%
              </span>
            </div>
            {/* Health track */}
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-850">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  healthPercentage > 70 
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-500' 
                    : healthPercentage > 45 
                      ? 'bg-gradient-to-r from-amber-600 to-orange-500' 
                      : 'bg-gradient-to-r from-red-600 to-rose-500'
                }`}
                style={{ width: `${healthPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* TIME SERIES FORECASTING CHART */}
        <div id="chart-panel" className="lg:col-span-3 bg-slate-950/30 border border-slate-850 p-4 rounded-xl">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center space-x-1">
              <Activity size={12} className="text-slate-500" />
              <span className="text-[9px] font-bold font-mono text-slate-400 uppercase">Thermal Performance Projection</span>
            </div>
            <div className="flex items-center space-x-3 text-[9px] font-mono text-slate-500">
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-emerald-500 mr-1 inline-block" /> Past Run</span>
              <span className="flex items-center"><span className="w-0.5 h-2 border-l border-dashed border-purple-500 mr-1 inline-block" /> Prediction Divisor</span>
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-purple-500 mr-1 inline-block" /> Forecast (30D)</span>
            </div>
          </div>

          <div style={{ width: '100%', height: 210 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="effGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  stroke="#475569" 
                  fontSize={8} 
                  tickLine={false} 
                  dy={4}
                  interval={Math.ceil(chartData.length / 8)}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="#10b981" 
                  fontSize={8} 
                  tickLine={false} 
                  domain={[0, 100]}
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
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
                <Legend 
                  wrapperStyle={{ fontSize: '10px', marginTop: '10px' }}
                  iconSize={8}
                />
                {divisorName && (
                  <ReferenceLine 
                    yAxisId="left" 
                    x={divisorName} 
                    stroke="#a855f7" 
                    strokeWidth={1.5} 
                    strokeDasharray="4 4" 
                  />
                )}
                {/* Effectiveness Line */}
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="Effectiveness (%)" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                {/* Fouling Line */}
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="Fouling Factor (%)" 
                  stroke="#ef4444" 
                  strokeWidth={1.5}
                  dot={false}
                  strokeDasharray="4 4"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* FOOTER EXPLANATION PANEL */}
        <div className="bg-slate-950/20 border border-slate-850 p-3 rounded-lg flex items-start space-x-2.5">
        <Sparkles size={14} className="text-purple-400 mt-0.5 shrink-0 animate-pulse" />
        <div className="text-2xs text-slate-400 leading-relaxed font-sans font-medium">
          <span className="font-bold text-slate-200">Regression Engine:</span> Least-squares slope fitted to historical effectiveness (ε) projects a 30-day degradation forecast. Shutdown alert triggers if ε drops below <span className="text-purple-400 font-bold font-mono">45.0%</span>.
        </div>
      </div>
    </div>
  );
}
