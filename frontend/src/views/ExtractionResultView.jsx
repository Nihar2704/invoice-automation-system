import React, { useState } from 'react';
import Header from '../components/Header';
import { CheckCircle2, ArrowRight, Eye, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function ExtractionResultView({ lastResult, setCurrentPage, setSelectedInvoiceId }) {
  const [showOverlays, setShowOverlays] = useState(true);

  if (!lastResult || !lastResult.extraction) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Header title="Extraction Result" breadcrumb="SYSTEM TERMINAL › RESULT" />
        <div className="bg-amber-50 border border-amber-200 p-8 rounded-2xl text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h3 className="text-base font-extrabold text-amber-900 m-0">No Recent Extraction File Found</h3>
          <p className="text-xs text-amber-700 m-0">Head over to "Upload Invoice" to process your first document!</p>
          <button
            onClick={() => setCurrentPage('Upload Invoice')}
            className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-md hover:bg-indigo-700"
          >
            Upload Document Now
          </button>
        </div>
      </div>
    );
  }

  const { record_id, file_url, extraction, is_duplicate } = lastResult;
  const vals = extraction.extracted_values || {};
  const meta = extraction.field_metadata || {};
  const avgConf = extraction.average_confidence || 0;

  const fieldsMapping = [
    { label: 'Invoice ID', key: 'invoice_id' },
    { label: 'Vendor Name', key: 'vendor_name' },
    { label: 'Invoice Date', key: 'invoice_date' },
    { label: 'Due Date', key: 'due_date' },
    { label: 'Total Amount', key: 'total_amount' },
    { label: 'Tax Amount', key: 'tax_amount' },
    { label: 'GSTIN', key: 'gstin' }
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Header title="Extraction Result" breadcrumb={`EXTRACTION RESULT › ${extraction.file_name}`} />

      {/* Success Notification Banner */}
      <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="text-xs font-bold text-emerald-900">
            Structured Extraction Complete for: <span className="underline">{extraction.file_name}</span>
          </span>
        </div>
        <button
          onClick={() => {
            setSelectedInvoiceId(record_id);
            setCurrentPage('Verification Queue');
          }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-1.5"
        >
          <span>Verify & Edit</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Overall Confidence Progress Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-700">Overall Document Reliability:</span>
          <span className={avgConf >= 0.8 ? 'text-emerald-700' : 'text-amber-700'}>
            {(avgConf * 100).toFixed(1)}% OCR Score — {avgConf >= 0.8 ? '🟢 High Reliability Document' : '🟡 Human Audit Recommended'}
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-2.5 rounded-full transition-all ${avgConf >= 0.8 ? 'bg-emerald-500' : 'bg-amber-500'}`}
            style={{ width: `${Math.min(100, Math.max(0, avgConf * 100))}%` }}
          ></div>
        </div>
      </div>

      {/* Top 4 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Invoice ID</span>
          <span className="text-lg font-extrabold text-slate-900 truncate block">{vals.invoice_id || 'Not Found'}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Vendor Name</span>
          <span className="text-lg font-extrabold text-slate-900 truncate block">{vals.vendor_name || 'Not Found'}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Total Amount</span>
          <span className="text-lg font-extrabold text-slate-900 truncate block">
            {vals.total_amount ? `₹ ${vals.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Not Found'}
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Average Confidence</span>
          <span className="text-lg font-extrabold text-slate-900 block">{(avgConf * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Split View: Document Viewer & Extracted Fields Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Interactive Document Bounding Box Viewer */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">Document Preview</h3>
            <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showOverlays}
                onChange={(e) => setShowOverlays(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>🎯 Show AI Bounding Box Overlays</span>
            </label>
          </div>

          <div className="bg-slate-900 p-4 rounded-2xl text-slate-200 font-mono text-xs overflow-auto max-h-[500px] border border-slate-800 leading-relaxed">
            <div className="text-indigo-400 font-bold mb-2 pb-1 border-b border-slate-800">
              ========== DIGITIZED SPECIMEN READOUT ==========
            </div>
            {fieldsMapping.map(({ label, key }) => {
              const val = vals[key];
              const fMeta = meta[key] || {};
              const conf = fMeta.confidence || 0;
              const status = fMeta.status || 'Low Confidence';

              return (
                <div key={key} className={`py-1.5 px-2 rounded mb-1 flex justify-between items-center ${
                  showOverlays ? (conf >= 0.8 ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300' : conf >= 0.6 ? 'bg-amber-950/60 border border-amber-500/40 text-amber-300' : 'bg-rose-950/60 border border-rose-500/40 text-rose-300') : ''
                }`}>
                  <span><strong>{label}:</strong> {val || '---'}</span>
                  {showOverlays && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {(conf * 100).toFixed(0)}% ({status})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Structured Extracted Values Table */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 m-0">Field Classification Detail</h3>
          <div className="overflow-x-auto">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Extracted Value</th>
                  <th>Confidence</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {fieldsMapping.map(({ label, key }) => {
                  const val = vals[key];
                  const fMeta = meta[key] || {};
                  const conf = fMeta.confidence || 0;
                  const status = fMeta.status || 'Low Confidence';

                  let displayVal = val || 'Not Extracted';
                  if ((key === 'total_amount' || key === 'tax_amount') && val) {
                    displayVal = `INR ${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  }

                  return (
                    <tr key={key} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-bold text-slate-900 text-xs">{label}</td>
                      <td className="font-semibold text-slate-800 text-xs">{displayVal}</td>
                      <td className="font-bold text-slate-900 text-xs">{(conf * 100).toFixed(0)}%</td>
                      <td>
                        <span className={status === 'Accepted' ? 'badge-accepted' : status === 'Review Needed' ? 'badge-review' : 'badge-low'}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
