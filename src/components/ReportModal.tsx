/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from 'react';
import { SensorReading, CalculationMetrics, FaultAlert, ExchangerType, DesignType, SimulationMode } from '../types';
import {
  X,
  Printer,
  FileText,
  ShieldCheck,
  FileSpreadsheet,
  FileCode,
  Loader2
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reading: SensorReading;
  metrics: CalculationMetrics;
  alerts: FaultAlert[];
  flowType: ExchangerType;
  designType: DesignType;
  mode: SimulationMode;
  daysRemaining: number;
}

export default function ReportModal({
  isOpen,
  onClose,
  reading,
  metrics,
  alerts,
  flowType,
  designType,
  mode,
  daysRemaining
}: ReportModalProps) {
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const now = new Date();
  const isNormal = alerts.length === 0 || (alerts.length === 1 && alerts[0].faultType === 'normal');

  // ── PDF via html2canvas + jsPDF ──────────────────────────────────────────
  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setIsPdfGenerating(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        // Force light background so text is visible
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById('pdf-report-content');
          if (el) {
            el.style.backgroundColor = '#ffffff';
            el.style.color = '#0f172a';
            el.style.padding = '32px';
            el.style.width = '780px';
            // Make all text dark for PDF
            const all = el.querySelectorAll<HTMLElement>('*');
            all.forEach(node => {
              const color = window.getComputedStyle(node).color;
              // Replace light greys with dark
              if (color === 'rgb(142, 146, 153)' || color === 'rgb(100, 116, 139)') {
                node.style.color = '#334155';
              }
              if (color === 'rgb(224, 226, 229)' || color === 'rgb(248, 250, 252)') {
                node.style.color = '#0f172a';
              }
              const bg = window.getComputedStyle(node).backgroundColor;
              if (bg === 'rgb(10, 11, 13)' || bg === 'rgb(17, 19, 24)' || bg === 'rgb(26, 29, 35)') {
                node.style.backgroundColor = '#f8fafc';
                node.style.borderColor = '#e2e8f0';
              }
            });
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();   // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
      const margin = 10;
      const usableWidth = pageWidth - margin * 2;
      const imgWidth = usableWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Paginate if content is taller than one page
      let yPos = margin;
      let remainingHeight = imgHeight;
      let sourceY = 0;

      while (remainingHeight > 0) {
        const sliceHeight = Math.min(pageHeight - margin * 2, remainingHeight);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = (sliceHeight / imgWidth) * canvas.width;
        const ctx = sliceCanvas.getContext('2d')!;
        ctx.drawImage(canvas, 0, sourceY * (canvas.width / imgWidth), canvas.width, sliceCanvas.height, 0, 0, sliceCanvas.width, sliceCanvas.height);
        const sliceData = sliceCanvas.toDataURL('image/png');
        pdf.addImage(sliceData, 'PNG', margin, yPos, imgWidth, sliceHeight);
        remainingHeight -= sliceHeight;
        sourceY += sliceHeight;
        if (remainingHeight > 0) {
          pdf.addPage();
          yPos = margin;
        }
      }

      pdf.save(`HEX_Report_${now.toISOString().substring(0, 10)}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('PDF generation failed. Please try the Print button instead.');
    } finally {
      setIsPdfGenerating(false);
    }
  };

  // ── JSON export ──────────────────────────────────────────────────────────
  const handleExportJSON = () => {
    const reportData = {
      reportTimestamp: now.toISOString(),
      unitDesignation: 'THERM-HEX-802-A',
      constructionSpec: designType,
      flowConfiguration: flowType,
      systemMode: mode,
      daysRemainingOperational: daysRemaining,
      liveTelemetry: {
        hotSide: {
          tempInCelsius: reading.tHotIn,
          tempOutCelsius: reading.tHotOut,
          massFlowKgPerSec: reading.mHotFlow,
          pressureInKpa: reading.pHotIn,
          pressureOutKpa: reading.pHotOut,
          pressureDropKpa: metrics.pressureDropHot
        },
        coldSide: {
          tempInCelsius: reading.tColdIn,
          tempOutCelsius: reading.tColdOut,
          massFlowKgPerSec: reading.mColdFlow,
          pressureInKpa: reading.pColdIn,
          pressureOutKpa: reading.pColdOut,
          pressureDropKpa: metrics.pressureDropCold
        }
      },
      calculatedThermodynamics: {
        heatRateActualKW: metrics.qAvg,
        logMeanTempDiffCelsius: metrics.lmtd,
        overallHeatTransferCoeffUA_kW_K: metrics.ua,
        thermalEffectivenessPercent: metrics.effectiveness * 100,
        foulingDegradationPercent: metrics.foulingFactor,
        heatBalanceErrorPercent: metrics.heatBalanceError
      },
      activeAlarms: alerts.map(a => ({
        id: a.id,
        title: a.title,
        message: a.message,
        severity: a.level,
        recommendation: a.recommendation
      }))
    };
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HEX_Report_${now.toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── CSV export ───────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    const rows = [
      ['Parameter', 'Symbol', 'Value', 'Unit'],
      ['Report Timestamp', '-', now.toISOString(), 'UTC'],
      ['Unit Designation', '-', 'THERM-HEX-802-A', ''],
      ['Construction Spec', '-', designType.replace(/_/g, ' '), ''],
      ['Flow Configuration', '-', flowType.replace(/_/g, ' '), ''],
      ['Operating Mode', '-', mode, ''],
      ['Days Remaining', '-', String(daysRemaining), 'days'],
      [],
      ['HOT SIDE Inlet Temp', 'T_h,in', reading.tHotIn.toFixed(2), '°C'],
      ['HOT SIDE Outlet Temp', 'T_h,out', reading.tHotOut.toFixed(2), '°C'],
      ['HOT SIDE Mass Flow', 'm_hot', reading.mHotFlow.toFixed(3), 'kg/s'],
      ['HOT SIDE Inlet Pressure', 'P_h,in', reading.pHotIn.toFixed(1), 'kPa'],
      ['HOT SIDE Outlet Pressure', 'P_h,out', reading.pHotOut.toFixed(1), 'kPa'],
      ['HOT SIDE Pressure Drop', 'ΔP_hot', metrics.pressureDropHot.toFixed(1), 'kPa'],
      [],
      ['COLD SIDE Inlet Temp', 'T_c,in', reading.tColdIn.toFixed(2), '°C'],
      ['COLD SIDE Outlet Temp', 'T_c,out', reading.tColdOut.toFixed(2), '°C'],
      ['COLD SIDE Mass Flow', 'm_cold', reading.mColdFlow.toFixed(3), 'kg/s'],
      ['COLD SIDE Inlet Pressure', 'P_c,in', reading.pColdIn.toFixed(1), 'kPa'],
      ['COLD SIDE Outlet Pressure', 'P_c,out', reading.pColdOut.toFixed(1), 'kPa'],
      ['COLD SIDE Pressure Drop', 'ΔP_cold', metrics.pressureDropCold.toFixed(1), 'kPa'],
      [],
      ['Heat Rate Actual', 'Q_avg', metrics.qAvg.toFixed(2), 'kW'],
      ['LMTD', 'ΔT_lm', metrics.lmtd.toFixed(2), '°C'],
      ['Overall Heat Transfer Coeff', 'UA', metrics.ua.toFixed(2), 'kW/K'],
      ['Thermal Effectiveness', 'ε', (metrics.effectiveness * 100).toFixed(1), '%'],
      ['Fouling Degradation Index', 'D%', metrics.foulingFactor.toFixed(1), '%'],
      ['Heat Balance Error', 'Δ%', metrics.heatBalanceError.toFixed(2), '%']
    ];
    const csv = rows.map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HEX_Telemetry_${now.toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative bg-[#111318] border border-[#2D3139] rounded w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between p-5 border-b border-[#2D3139] sticky top-0 bg-[#111318] z-10">
          <div className="flex items-center space-x-2">
            <FileText className="text-[#3B82F6]" size={18} />
            <h2 className="text-base font-bold text-[#E0E2E5] font-mono uppercase tracking-wider">
              Industrial Audit Report
            </h2>
          </div>
          <div className="flex items-center space-x-2">
            <button onClick={handleExportCSV}
              className="px-3 py-1.5 text-xs font-bold uppercase border border-[#2D3139] text-emerald-400 hover:bg-[#1A1D23] rounded transition-all flex items-center space-x-1.5 font-mono cursor-pointer">
              <FileSpreadsheet size={12} /><span>CSV</span>
            </button>
            <button onClick={handleExportJSON}
              className="px-3 py-1.5 text-xs font-bold uppercase border border-[#2D3139] text-amber-400 hover:bg-[#1A1D23] rounded transition-all flex items-center space-x-1.5 font-mono cursor-pointer">
              <FileCode size={12} /><span>JSON</span>
            </button>
            <button onClick={handleExportPDF} disabled={isPdfGenerating}
              className="px-3 py-1.5 text-xs font-bold uppercase border border-[#3B82F6] text-[#3B82F6] hover:bg-[#1A1D23] rounded transition-all flex items-center space-x-1.5 font-mono cursor-pointer disabled:opacity-50">
              {isPdfGenerating
                ? <><Loader2 size={12} className="animate-spin" /><span>Generating…</span></>
                : <><Printer size={12} /><span>Download PDF</span></>}
            </button>
            <button onClick={onClose} className="p-1 text-[#8E9299] hover:text-[#E0E2E5] rounded hover:bg-[#1A1D23] transition-colors cursor-pointer">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── PRINTABLE REPORT AREA ── */}
        <div id="pdf-report-content" ref={reportRef} className="p-8 bg-white text-slate-900 font-sans leading-normal">

          {/* Title */}
          <div className="border-b-2 border-slate-300 pb-5 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-xl font-bold font-mono text-slate-900 uppercase tracking-tight">
                Heat Exchanger Performance Report
              </h1>
              <p className="text-xs text-slate-500 font-mono mt-1">
                Industrial Telemetry Audit — Unit: THERM-HEX-802-A
              </p>
            </div>
            <div className="mt-3 md:mt-0 bg-slate-100 border border-slate-300 px-4 py-2 rounded font-mono text-right text-xs">
              <div className="text-slate-500">COMPILED</div>
              <div className="text-slate-900 font-bold">
                {now.toISOString().substring(0, 10)} {now.toTimeString().substring(0, 8)} UTC
              </div>
            </div>
          </div>

          {/* Metadata row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              ['UNIT', 'THERM-HEX-802-A'],
              ['DESIGN', designType.replace(/_/g, ' ').toUpperCase()],
              ['FLOW CONFIG', flowType.replace(/_/g, ' ').toUpperCase()],
              ['OPERATIONAL LIFE', `${daysRemaining} days`]
            ].map(([label, value]) => (
              <div key={label} className="bg-slate-50 border border-slate-200 rounded p-3">
                <span className="block text-[9px] font-bold font-mono text-slate-400 uppercase mb-0.5">{label}</span>
                <span className="text-xs font-bold text-slate-800 font-mono">{value}</span>
              </div>
            ))}
          </div>

          {/* Section I — Sensor Telemetry */}
          <div className="mb-6">
            <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-widest border-b border-slate-300 pb-1.5 mb-3">
              I. THERMAL & MASS FLOW TELEMETRY
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Hot side */}
              <div className="border border-slate-200 rounded p-3 bg-red-50">
                <span className="block text-[10px] font-bold font-mono text-red-600 uppercase mb-2">
                  Loop A — Hot Stream
                </span>
                <table className="w-full text-xs font-mono">
                  <tbody>
                    {[
                      ['Inlet Temp (T_h,in)', `${reading.tHotIn.toFixed(2)} °C`],
                      ['Outlet Temp (T_h,out)', `${reading.tHotOut.toFixed(2)} °C`],
                      ['Mass Flow Rate', `${reading.mHotFlow.toFixed(3)} kg/s`],
                      ['Inlet Pressure', `${reading.pHotIn.toFixed(1)} kPa`],
                      ['Outlet Pressure', `${reading.pHotOut.toFixed(1)} kPa`],
                      ['Pressure Drop (ΔP)', `${metrics.pressureDropHot.toFixed(1)} kPa`],
                    ].map(([label, val]) => (
                      <tr key={label} className="border-b border-red-100">
                        <td className="py-1.5 text-slate-500">{label}</td>
                        <td className="py-1.5 text-right font-bold text-slate-800">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Cold side */}
              <div className="border border-slate-200 rounded p-3 bg-blue-50">
                <span className="block text-[10px] font-bold font-mono text-blue-600 uppercase mb-2">
                  Loop B — Cold Stream
                </span>
                <table className="w-full text-xs font-mono">
                  <tbody>
                    {[
                      ['Inlet Temp (T_c,in)', `${reading.tColdIn.toFixed(2)} °C`],
                      ['Outlet Temp (T_c,out)', `${reading.tColdOut.toFixed(2)} °C`],
                      ['Mass Flow Rate', `${reading.mColdFlow.toFixed(3)} kg/s`],
                      ['Inlet Pressure', `${reading.pColdIn.toFixed(1)} kPa`],
                      ['Outlet Pressure', `${reading.pColdOut.toFixed(1)} kPa`],
                      ['Pressure Drop (ΔP)', `${metrics.pressureDropCold.toFixed(1)} kPa`],
                    ].map(([label, val]) => (
                      <tr key={label} className="border-b border-blue-100">
                        <td className="py-1.5 text-slate-500">{label}</td>
                        <td className="py-1.5 text-right font-bold text-slate-800">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section II — Thermodynamics */}
          <div className="mb-6">
            <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-widest border-b border-slate-300 pb-1.5 mb-3">
              II. CALCULATED THERMODYNAMIC BALANCES
            </h3>
            <div className="border border-slate-200 rounded overflow-hidden">
              <table className="w-full text-xs font-mono">
                <thead className="bg-slate-100">
                  <tr className="text-left text-[9px] text-slate-500 uppercase font-bold tracking-wider">
                    <th className="px-3 py-2">Parameter</th>
                    <th className="px-3 py-2">Equation</th>
                    <th className="px-3 py-2 text-right">Value</th>
                    <th className="px-3 py-2 text-right">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Heat Rate (Q_avg)', 'Q = (ṁ·Cₚ·ΔT)_avg', `${metrics.qAvg.toFixed(2)} kW`, 'Variable'],
                    ['LMTD', 'ΔTₗₘ = (ΔT₁−ΔT₂)/ln(ΔT₁/ΔT₂)', `${metrics.lmtd.toFixed(2)} °C`, '> 35.0 °C'],
                    ['Overall Coeff (UA)', 'UA = Q_avg / ΔTₗₘ', `${metrics.ua.toFixed(2)} kW/K`, '12.50 kW/K'],
                    ['Effectiveness (ε)', 'ε = Q_actual / Q_max', `${(metrics.effectiveness * 100).toFixed(1)}%`, '> 55.0%'],
                    ['Fouling Index', 'D% = (1 − UA/UA₀) × 100', `${metrics.foulingFactor.toFixed(1)}%`, '< 15.0%'],
                    ['Heat Balance Error', 'Δ% = |Q_h − Q_c| / Q_h', `${metrics.heatBalanceError.toFixed(2)}%`, '< 10.0%'],
                  ].map(([param, eq, val, target]) => (
                    <tr key={param} className="bg-white">
                      <td className="px-3 py-2 font-bold text-slate-700">{param}</td>
                      <td className="px-3 py-2 italic text-slate-400">{eq}</td>
                      <td className="px-3 py-2 text-right font-bold text-slate-800">{val}</td>
                      <td className="px-3 py-2 text-right text-slate-400">{target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section III — Alarms */}
          <div className="mb-6">
            <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-widest border-b border-slate-300 pb-1.5 mb-3">
              III. ACTIVE FAULT ALARMS
            </h3>
            {isNormal ? (
              <div className="border border-green-200 bg-green-50 rounded p-4 flex items-center space-x-3">
                <ShieldCheck className="text-green-600" size={16} />
                <span className="text-xs font-mono font-bold text-green-700 uppercase">
                  No active alarms. System within safe thresholds.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.filter(a => a.faultType !== 'normal').map(alert => (
                  <div key={alert.id} className={`border rounded p-3 ${
                    alert.level === 'critical'
                      ? 'border-red-200 bg-red-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-xs font-bold font-mono uppercase ${
                        alert.level === 'critical' ? 'text-red-700' : 'text-amber-700'
                      }`}>
                        [{alert.id}] {alert.title}
                      </span>
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded uppercase font-bold ${
                        alert.level === 'critical'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-amber-100 text-amber-600'
                      }`}>{alert.level}</span>
                    </div>
                    <p className="text-xs text-slate-600 font-mono mb-1">{alert.message}</p>
                    <p className="text-xs text-slate-500 font-sans">
                      <span className="font-bold text-slate-600">Action: </span>{alert.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section IV — Recommendations */}
          <div className="mb-8">
            <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-widest border-b border-slate-300 pb-1.5 mb-3">
              IV. MAINTENANCE RECOMMENDATIONS
            </h3>
            <div className="border border-slate-200 rounded p-4 bg-slate-50">
              <ul className="list-disc pl-5 space-y-2 text-xs text-slate-600 font-sans">
                {mode === 'fouling' || metrics.foulingFactor > 25 ? (
                  <>
                    <li><strong className="text-slate-800">CIP Wash:</strong> Schedule Chemical Clean-In-Place with 2% sulfuric or citric acid to clear calcium carbonate fouling and restore UA.</li>
                    <li><strong className="text-slate-800">Water Quality Audit:</strong> Test cooling Loop B hardness parameters to prevent recurrence.</li>
                  </>
                ) : mode === 'blockage' || metrics.pressureDropHot > 40 ? (
                  <>
                    <li><strong className="text-slate-800">Halt Feed Pumps:</strong> Stop upstream pumps immediately to prevent seal damage from differential pressure spikes.</li>
                    <li><strong className="text-slate-800">Backwash Flush:</strong> Perform mechanical backflow flushing to dislodge particulates from tube inlets.</li>
                  </>
                ) : mode === 'leak' || metrics.heatBalanceError > 15 ? (
                  <>
                    <li><strong className="text-slate-800">Leak Test:</strong> Initiate dye or ultrasonic leak detection across tube bundle walls and head flanges.</li>
                    <li><strong className="text-slate-800">Gasket Replacement:</strong> Schedule emergency replacement of primary head gaskets at next shutdown.</li>
                  </>
                ) : (
                  <>
                    <li><strong className="text-slate-800">Optimal Status:</strong> Maintain current flow controls. Standard verification check in 120 operating days.</li>
                    <li><strong className="text-slate-800">Sensor Calibration:</strong> Run daily temperature sensor drift verification at Loop A and B nodes.</li>
                  </>
                )}
                <li>Verify pressure relief valves and flow sensor calibration at monthly physical inspection.</li>
              </ul>
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-6 border-t border-slate-300 flex justify-between text-xs text-slate-400 font-mono">
            <div>
              <p className="mb-8 text-slate-500">AUTOGENERATED — SYSTEM REPORT</p>
              <div className="border-t border-slate-300 w-44 pt-1">HEAT EXCHANGER ANALYZER</div>
            </div>
            <div className="text-right">
              <p className="mb-8 text-slate-500">VERIFIED BY FIELD OPERATOR</p>
              <div className="border-t border-slate-300 w-44 ml-auto pt-1">SIGNATURE / DATE</div>
            </div>
          </div>
        </div>

        {/* ── FOOTER ── */}
        <div className="p-4 border-t border-[#2D3139] flex justify-end space-x-3 bg-[#0A0B0D]">
          <button onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[#8E9299] uppercase rounded hover:bg-[#1A1D23] hover:text-[#E0E2E5] transition-colors cursor-pointer font-mono">
            Close
          </button>
          <button onClick={handleExportCSV}
            className="px-4 py-2 text-xs font-bold uppercase border border-emerald-900 text-emerald-400 bg-emerald-950/20 hover:bg-emerald-900/30 rounded flex items-center space-x-1.5 font-mono cursor-pointer">
            <FileSpreadsheet size={12} /><span>Export CSV</span>
          </button>
          <button onClick={handleExportJSON}
            className="px-4 py-2 text-xs font-bold uppercase border border-amber-900 text-amber-400 bg-amber-950/20 hover:bg-amber-900/30 rounded flex items-center space-x-1.5 font-mono cursor-pointer">
            <FileCode size={12} /><span>Export JSON</span>
          </button>
          <button onClick={handleExportPDF} disabled={isPdfGenerating}
            className="px-5 py-2 text-xs font-bold text-white bg-[#3B82F6] hover:bg-[#2563EB] uppercase rounded flex items-center space-x-1.5 font-mono cursor-pointer disabled:opacity-50">
            {isPdfGenerating
              ? <><Loader2 size={12} className="animate-spin" /><span>Generating…</span></>
              : <><Printer size={12} /><span>Download PDF</span></>}
          </button>
        </div>
      </div>
    </div>
  );
}
