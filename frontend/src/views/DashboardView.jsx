import React from 'react';
import Header from '../components/Header';
import { FileText, CheckCircle, Clock, AlertTriangle, Activity, DollarSign, ArrowRight } from 'lucide-react';

export default function DashboardView({ stats, invoices, setCurrentPage, setSelectedInvoiceId }) {
  const cards = [
    {
      title: 'Total Invoices Processed',
      val: stats?.total_processed?.toLocaleString() || '0',
      sub: `${stats?.total_processed || 0} files`,
      icon: FileText,
      badge: 'success'
    },
    {
      title: 'Verified Invoices',
      val: stats?.verified_count?.toLocaleString() || '0',
      sub: `${stats?.verified_count || 0} done`,
      icon: CheckCircle,
      badge: 'success'
    },
    {
      title: 'Pending Review',
      val: stats?.pending_count?.toString() || '0',
      sub: `${stats?.pending_count || 0} review`,
      icon: Clock,
      badge: stats?.pending_count > 0 ? 'warning' : 'success'
    },
    {
      title: 'Duplicate Warnings',
      val: stats?.duplicate_count?.toString() || '0',
      sub: stats?.duplicate_count > 0 ? `${stats.duplicate_count} alerts` : 'no alerts',
      icon: AlertTriangle,
      badge: stats?.duplicate_count > 0 ? 'danger' : 'success'
    },
    {
      title: 'Average Confidence',
      val: stats?.average_confidence ? `${(stats.average_confidence * 100).toFixed(1)}%` : '0.0%',
      sub: 'OCR score',
      icon: Activity,
      badge: stats?.average_confidence >= 0.85 ? 'success' : 'warning'
    },
    {
      title: 'Total Invoice Amount',
      val: stats?.total_volume_amount ? `₹ ${stats.total_volume_amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '₹ 0.00',
      sub: 'INR',
      icon: DollarSign,
      badge: 'success'
    }
  ];

  return (
    <div className="space-y-6">
      <Header title="Executive Overview" breadcrumb="SYSTEM TERMINAL › DASHBOARD" />

      {/* 6 KPI Cards Grid matching Streamlit card layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{c.title}</span>
                  <Icon className={`w-4 h-4 ${c.badge === 'success' ? 'text-emerald-500' : c.badge === 'warning' ? 'text-amber-500' : 'text-rose-500'}`} />
                </div>
                <div className="text-xl font-extrabold text-slate-900 tracking-tight">{c.val}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">{c.sub}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  c.badge === 'success' ? 'bg-emerald-100 text-emerald-800' : c.badge === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {c.badge.toUpperCase()}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Activity Log + ML Intelligence Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Log Table */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 m-0">Recent Processing Activity</h3>
              <p className="text-xs text-slate-500 m-0">Latest digitized invoice line executions</p>
            </div>
            <button
              onClick={() => setCurrentPage('Export Ledger')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Date</th>
                  <th>Total Amount</th>
                  <th>OCR Score</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(0, 6).map((inv) => {
                  const words = inv.vendor_name ? inv.vendor_name.split(' ') : [];
                  const initials = words.length > 0 ? words.slice(0, 2).map(w => w[0]).join('').toUpperCase() : 'IN';
                  const conf = inv.average_confidence || 0;
                  const isVerified = inv.status === 'Verified';

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {initials}
                          </div>
                          <div className="font-bold text-slate-900 text-sm truncate max-w-[150px]">
                            {inv.vendor_name || 'Unknown Vendor'}
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-500 font-medium text-xs">
                        {inv.created_at ? inv.created_at.substring(0, 10) : 'N/A'}
                      </td>
                      <td className="font-extrabold text-slate-900 text-sm">
                        ₹ {(inv.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          conf >= 0.85 ? 'bg-emerald-100 text-emerald-800' : conf >= 0.60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {(conf * 100).toFixed(1)}%
                        </span>
                      </td>
                      <td>
                        <span className={isVerified ? 'badge-accepted' : 'badge-review'}>
                          {isVerified ? 'VERIFIED' : 'PENDING'}
                        </span>
                      </td>
                      <td>
                        {!isVerified && (
                          <button
                            onClick={() => {
                              setSelectedInvoiceId(inv.id);
                              setCurrentPage('Verification Queue');
                            }}
                            className="px-2.5 py-1 text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg transition-colors"
                          >
                            Audit
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {invoices.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-6 text-slate-400 font-medium">
                      No invoices processed yet. Head to "Upload Invoice" to start!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ML Intelligence & Quick Upload Box */}
        <div className="space-y-6">
          <div className="sidebar-container p-5 rounded-2xl text-white shadow-sm space-y-3">
            <div className="flex items-center space-x-2 text-indigo-400">
              <Activity className="w-5 h-5" />
              <h4 className="text-sm font-bold text-white uppercase tracking-wider m-0">ML Intelligence Engine</h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed m-0">
              Line classification powered by <strong>FeatureUnion</strong> (1-3 Word n-grams + 2-5 Character sub-words) trained on 2,286 augmented invoice lines with <strong>99.13% accuracy</strong>.
            </p>
            <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">OCR Preprocessing:</span>
              <span className="font-bold text-emerald-400">OpenCV CLAHE & Deskew</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider m-0">Quick Action</h4>
            <p className="text-xs text-slate-500 m-0">Upload new invoice PDF or image specimen for instant processing.</p>
            <button
              onClick={() => setCurrentPage('Upload Invoice')}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2"
            >
              <FileText className="w-4 h-4" />
              <span>Upload Document</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
