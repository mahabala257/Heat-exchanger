/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FaultAlert } from '../types';
import { 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  ShieldAlert, 
  VolumeX, 
  HelpCircle,
  Clock,
  Wrench
} from 'lucide-react';

interface FaultsPanelProps {
  alerts: FaultAlert[];
  clearHistory: () => void;
}

export default function FaultsPanel({ alerts, clearHistory }: FaultsPanelProps) {
  
  const getSeverityStyles = (level: 'info' | 'warning' | 'critical') => {
    switch (level) {
      case 'critical':
        return {
          bg: 'bg-red-950/40 border-red-900 text-red-400',
          badge: 'bg-red-500/10 border-red-500/40 text-red-400',
          icon: <ShieldAlert size={18} className="text-red-500 shrink-0" />
        };
      case 'warning':
        return {
          bg: 'bg-amber-950/40 border-amber-900 text-amber-400',
          badge: 'bg-amber-500/10 border-amber-500/40 text-amber-400 border',
          icon: <AlertTriangle size={18} className="text-amber-500 shrink-0" />
        };
      case 'info':
      default:
        return {
          bg: 'bg-emerald-950/20 border-emerald-950 text-emerald-400',
          badge: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          icon: <CheckCircle size={18} className="text-emerald-500 shrink-0" />
        };
    }
  };

  return (
    <div id="faults-panel-container" className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center space-x-2">
          <ShieldAlert size={16} className="text-slate-400" />
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono">Expert Alarms</h2>
        </div>
        <button
          onClick={clearHistory}
          className="text-[10px] text-slate-500 hover:text-slate-300 font-mono flex items-center space-x-1 outline-none transition-colors"
        >
          <VolumeX size={11} />
          <span>Acknowledge All</span>
        </button>
      </div>

      {/* ACTIVE WARNINGS FEED */}
      <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[360px] pr-1.5 scrollbar-thin scrollbar-thumb-slate-800">
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <CheckCircle size={28} className="text-emerald-500/40 mb-2" />
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">All Systems Balanced</span>
            <span className="text-[10px] text-slate-500 max-w-xs mt-1 leading-normal font-medium">
              No active warnings. Heat exchanger is performing inside design-specified parameters.
            </span>
          </div>
        ) : (
          alerts.map((alert) => {
            const styles = getSeverityStyles(alert.level);
            return (
              <div
                key={alert.id}
                id={`alert-card-${alert.id}`}
                className={`p-4 rounded-lg border flex items-start space-x-3 transition-all duration-300 ${styles.bg}`}
              >
                {styles.icon}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-200 leading-tight">
                      {alert.title}
                    </span>
                    <span className="text-[8px] font-mono opacity-80 shrink-0">
                      ID: {alert.id}
                    </span>
                  </div>
                  
                  <p className="text-2xs leading-relaxed text-slate-300 mb-2.5 font-medium">
                    {alert.message}
                  </p>

                  <div className="border-t border-slate-800/60 pt-2 flex flex-col space-y-1">
                    <span className="text-[9px] font-bold font-mono text-slate-400 uppercase tracking-widest leading-none flex items-center">
                      <Wrench size={10} className="mr-1 text-slate-500" /> Engineering Guideline:
                    </span>
                    <span className="text-2xs text-slate-300 leading-relaxed font-sans font-medium">
                      {alert.recommendation}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1 text-[8px] text-slate-500 font-mono mt-2.5 leading-none">
                    <Clock size={8} />
                    <span>Logged: {alert.timestamp.toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800/60 p-2.5 bg-slate-950/20 rounded-lg">
        <h4 className="text-[9px] font-bold font-mono text-slate-400 uppercase flex items-center mb-1">
          <HelpCircle size={10} className="mr-1 text-slate-500" /> Diagnosed Threshold Criteria
        </h4>
        <div className="grid grid-cols-2 gap-2 text-[8px] font-mono text-slate-500 leading-normal">
          <div>
            • Overheating High-Alarm: <span className="text-slate-400">&gt; 105.0°C</span>
          </div>
          <div>
            • Degraded Efficiency: <span className="text-slate-400">&lt; 50% ε</span>
          </div>
          <div>
            • Pressure High-Alarm: <span className="text-slate-400">&gt; 50.0 kPa ΔP</span>
          </div>
          <div>
            • Leak balance differential: <span className="text-slate-400">&gt; 15% discrepancy</span>
          </div>
        </div>
      </div>
    </div>
  );
}
