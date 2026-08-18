import React, { useState } from 'react';
import Header from '../components/Header';
import { Search, Download, FileSpreadsheet, FileCode, Trash2 } from 'lucide-react';
import axios from 'axios';

export default function LedgerView({ invoices, refreshData, setCurrentPage, setSelectedInvoiceId }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = invoices.filter(inv => {
    const matchesSearch =
      (inv.vendor_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.invoice_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.gstin || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.file_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'VERIFIED' && inv.status === 'Verified') ||
      (statusFilter === 'PENDING' && inv.status === 'Pending Review');

    return matchesSearch && matchesStatus;
  });

  const downloadCSV = () => {
    if (filtered.length === 0) return;
    const headers = ["ID", "File Name", "Invoice ID", "Vendor Name", "Invoice Date", "Due Date", "Total Amount", "Tax Amount", "Currency", "GSTIN", "Status", "Average Confidence", "Created At"];
    const rows = filtered.map(i => [
      i.id,
      `"${i.file_name || ''}"`,
      `"${i.invoice_id || ''}"`,
      `"${i.vendor_name || ''}"`,
      `"${i.invoice_date || ''}"`,
      `"${i.due_date || ''}"`,
      i.total_amount || 0,
      i.tax_amount || 0,
      `"${i.currency || 'INR'}"`,
      `"${i.gstin || ''}"`,
      `"${i.status || ''}"`,
      i.average_confidence || 0,
      `"${i.created_at || ''}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `invoices_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadJSON = () => {
    if (filtered.length === 0) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filtered, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `invoices_export_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.removeChild(downloadAnchor);
  };

  const handleDelete = async (id) => {
    if (window.confirm(`Are you sure you want to delete invoice record #${id}?`)) {
      try {
        await axios.delete(`/api/v1/invoices/${id}`);
        if (refreshData) refreshData();
      } catch (err) {
        console.error(err);
        alert('Delete failed.');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Header title="Invoice History & Export Ledger" breadcrumb="SYSTEM TERMINAL › EXPORT LEDGER" />

      {/* Filter & Export Action Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 w-full sm:w-auto flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search vendor, ID, GSTIN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="VERIFIED">Verified Only</option>
            <option value="PENDING">Pending Review</option>
          </select>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <button
            onClick={downloadCSV}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={downloadJSON}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
          >
            <FileCode className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Main Ledger Database Table */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="invoice-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Vendor Name</th>
              <th>Invoice ID</th>
              <th>Date</th>
              <th>Total Amount</th>
              <th>GSTIN</th>
              <th>OCR Score</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="font-bold text-slate-400 text-xs">#{inv.id}</td>
                <td className="font-bold text-slate-900 text-xs">{inv.vendor_name || 'Unknown Vendor'}</td>
                <td className="font-semibold text-slate-800 text-xs">{inv.invoice_id || 'N/A'}</td>
                <td className="text-slate-500 text-xs">{inv.invoice_date || 'N/A'}</td>
                <td className="font-extrabold text-slate-900 text-xs">
                  ₹ {(inv.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="font-mono text-slate-600 text-xs">{inv.gstin || 'N/A'}</td>
                <td>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    (inv.average_confidence || 0) >= 0.85 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {((inv.average_confidence || 0) * 100).toFixed(0)}%
                  </span>
                </td>
                <td>
                  <span className={inv.status === 'Verified' ? 'badge-accepted' : 'badge-review'}>
                    {inv.status === 'Verified' ? 'VERIFIED' : 'PENDING'}
                  </span>
                </td>
                <td>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setSelectedInvoiceId(inv.id);
                        setCurrentPage('Verification Queue');
                      }}
                      className="px-2 py-1 text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      View
                    </button>
                    <button
                      onClick={() => handleDelete(inv.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="9" className="text-center py-8 text-slate-400 font-medium">
                  No matching invoice records found in SQLite database.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
