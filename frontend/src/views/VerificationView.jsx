import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import axios from 'axios';
import { CheckCircle, AlertTriangle, Save, Loader2, FileSpreadsheet, FileCode } from 'lucide-react';

export default function VerificationView({ selectedInvoiceId, invoices, refreshData, setCurrentPage }) {
  const pendingInvoices = invoices.filter(i => i.status === 'Pending Review');
  const [currentId, setCurrentId] = useState(selectedInvoiceId || (pendingInvoices[0]?.id || null));
  const [formValues, setFormValues] = useState({});
  const [saving, setSaving] = useState(false);

  const activeRecord = invoices.find(i => i.id === currentId) || pendingInvoices[0] || invoices[0];

  useEffect(() => {
    if (activeRecord) {
      setCurrentId(activeRecord.id);
      setFormValues({
        invoice_id: activeRecord.invoice_id || '',
        vendor_name: activeRecord.vendor_name || '',
        canonical_vendor_id: activeRecord.canonical_vendor_id || '',
        invoice_date: activeRecord.invoice_date || '',
        due_date: activeRecord.due_date || '',
        total_amount: activeRecord.total_amount || 0,
        tax_amount: activeRecord.tax_amount || 0,
        currency: activeRecord.currency || 'INR',
        gstin: activeRecord.gstin || ''
      });
    }
  }, [activeRecord?.id]);

  const handleChange = (field, value) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
  };

  const handleApprove = async () => {
    if (!activeRecord) return;

    setSaving(true);
    try {
      await axios.put(`/api/v1/invoices/${activeRecord.id}`, formValues);
      if (refreshData) refreshData();
      alert(`Invoice ${formValues.invoice_id || activeRecord.id} verified and updated successfully!`);
    } catch (err) {
      console.error(err);
      alert('Verification update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const downloadSingleCSV = () => {
    if (!activeRecord) return;
    const headers = ["Field", "Value"];
    const rows = [
      ["Invoice ID", `"${formValues.invoice_id || ''}"`],
      ["Vendor Name", `"${formValues.vendor_name || ''}"`],
      ["Canonical Vendor ID", `"${formValues.canonical_vendor_id || ''}"`],
      ["Invoice Date", `"${formValues.invoice_date || ''}"`],
      ["Due Date", `"${formValues.due_date || ''}"`],
      ["Total Amount", formValues.total_amount || 0],
      ["Tax Amount", formValues.tax_amount || 0],
      ["Currency", `"${formValues.currency || 'INR'}"`],
      ["GSTIN", `"${formValues.gstin || ''}"`],
      ["Status", `"Verified"`],
      ["Average Confidence", activeRecord.average_confidence || 0]
    ];
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `invoice_${formValues.invoice_id || activeRecord.id}_verified.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadSingleJSON = () => {
    if (!activeRecord) return;
    const exportObj = {
      id: activeRecord.id,
      file_name: activeRecord.file_name,
      verified_fields: formValues,
      status: "Verified",
      average_confidence: activeRecord.average_confidence,
      verified_at: new Date().toISOString()
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `invoice_${formValues.invoice_id || activeRecord.id}_verified.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.removeChild(downloadAnchor);
  };

  if (!activeRecord) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Header title="Human Verification Queue" breadcrumb="VERIFICATION QUEUE" />
        <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-2xl text-center space-y-4">
          <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="text-base font-extrabold text-emerald-900 m-0">All Invoices Verified! 🎉</h3>
          <p className="text-xs text-emerald-700 m-0">The human verification review queue is currently empty.</p>
          <button
            onClick={() => setCurrentPage('Dashboard')}
            className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-md hover:bg-indigo-700"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const avgConf = activeRecord.average_confidence || 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Header
        title="Human Verification Queue"
        breadcrumb={`VERIFICATION QUEUE › ${activeRecord.invoice_id || 'INV-SPECIMEN'}`}
      />

      {/* Target Selection Dropdown */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Select Audit Target:</label>
        <select
          value={activeRecord.id}
          onChange={(e) => setCurrentId(Number(e.target.value))}
          className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {invoices.map(i => (
            <option key={i.id} value={i.id}>
              #{i.id} - {i.file_name} (Vendor: {i.vendor_name || 'Unknown'}) [{i.status}]
            </option>
          ))}
        </select>
      </div>

      {/* Duplicate Warning Alert Banner */}
      {activeRecord.duplicate_flag === 1 && (
        <div className="bg-amber-100 border-l-4 border-amber-500 p-4 rounded-xl flex items-center justify-between text-amber-900 text-xs font-semibold">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <span>⚠️ Possible Duplicate Detected: An invoice with the same Vendor and Amount was processed recently.</span>
          </div>
          <span className="font-bold underline text-amber-800">Duplicate Alert</span>
        </div>
      )}

      {/* Overall Confidence Chip */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <span className="text-xs font-bold text-slate-700">Overall Document Confidence:</span>
        <div className="flex items-center space-x-2">
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            avgConf >= 0.8 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}>
            {(avgConf * 100).toFixed(1)}% OCR Confidence
          </span>
          <span className="text-xs font-semibold text-slate-500">
            {avgConf >= 0.8 ? '🟢 High Reliability' : '🟡 Human Audit Recommended'}
          </span>
        </div>
      </div>

      {/* Split Audit Workspace View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Document Preview */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 m-0">Document Preview Specimen</h3>
          <div className="bg-slate-900 p-4 rounded-2xl text-slate-200 font-mono text-xs overflow-auto max-h-[520px] border border-slate-800 leading-relaxed">
            <div className="text-indigo-400 font-bold mb-2 pb-1 border-b border-slate-800">
              ================ INVOICE SPECIMEN VIEW ================
            </div>
            <p>Source: {activeRecord.file_name}</p>
            <p>Timestamp: {activeRecord.created_at}</p>
            <p className="border-t border-slate-800 pt-2 mt-2">------------------------------------------------------</p>
            <p>Vendor:   {formValues.vendor_name || activeRecord.vendor_name}</p>
            <p>ID:       {formValues.invoice_id || activeRecord.invoice_id}</p>
            <p>Date:     {formValues.invoice_date || activeRecord.invoice_date}</p>
            <p>Due:      {formValues.due_date || activeRecord.due_date}</p>
            <p>Total:    ₹ {(formValues.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p>Tax:      ₹ {(formValues.tax_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p>GSTIN:    {formValues.gstin || activeRecord.gstin}</p>
            <p className="border-t border-slate-800 pt-2 mt-2">------------------------------------------------------</p>
          </div>
        </div>

        {/* Right Column: Editable Verification Form */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 m-0">Human Audit Editor</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">INVOICE ID</label>
              <input
                type="text"
                value={formValues.invoice_id || ''}
                onChange={(e) => handleChange('invoice_id', e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">VENDOR NAME</label>
              <input
                type="text"
                value={formValues.vendor_name || ''}
                onChange={(e) => handleChange('vendor_name', e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">INVOICE DATE</label>
                <input
                  type="text"
                  value={formValues.invoice_date || ''}
                  onChange={(e) => handleChange('invoice_date', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">DUE DATE</label>
                <input
                  type="text"
                  value={formValues.due_date || ''}
                  onChange={(e) => handleChange('due_date', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">TOTAL AMOUNT</label>
                <input
                  type="number"
                  step="0.01"
                  value={formValues.total_amount || 0}
                  onChange={(e) => handleChange('total_amount', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">TAX AMOUNT</label>
                <input
                  type="number"
                  step="0.01"
                  value={formValues.tax_amount || 0}
                  onChange={(e) => handleChange('tax_amount', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">GSTIN</label>
              <input
                type="text"
                value={formValues.gstin || ''}
                onChange={(e) => handleChange('gstin', e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleApprove}
            disabled={saving}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 mt-4"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Verification...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Approve & Mark Verified</span>
              </>
            )}
          </button>

          {/* Single Record Export Action Buttons below Approve & Mark Verified */}
          <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100">
            <button
              onClick={downloadSingleCSV}
              className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export to CSV</span>
            </button>
            <button
              onClick={downloadSingleJSON}
              className="py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
            >
              <FileCode className="w-4 h-4 text-indigo-600" />
              <span>Export to JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
