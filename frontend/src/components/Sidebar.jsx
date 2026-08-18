import React from 'react';
import { LayoutDashboard, Upload, CheckSquare, Database, FileText, Zap } from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage, stats }) {
  const navItems = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Upload Invoice', label: 'Upload Invoice', icon: Upload },
    { id: 'Verification Queue', label: 'Human Verification', icon: CheckSquare, badge: stats?.pending_count },
    { id: 'Export Ledger', label: 'Export Ledger', icon: Database },
  ];

  return (
    <aside className="w-64 sidebar-container min-h-screen flex flex-col justify-between p-4 flex-shrink-0">
      <div>
        {/* Brand Header */}
        <div className="flex items-center space-x-3 px-2 py-4 mb-6 border-b border-slate-700/60">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide m-0">INVOICE FLOW</h1>
            <p className="text-xs text-slate-400 m-0">Invoice Automation System</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id || (currentPage === 'Extraction Result' && item.id === 'Upload Invoice');
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold bg-amber-500 text-slate-950 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Status Panel */}
      <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">ML Engine</span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse"></span>
            Online
          </span>
        </div>
        <div className="text-xs text-slate-400 flex justify-between pt-1 border-t border-slate-800">
          <span>Model Accuracy:</span>
          <span className="font-bold text-slate-200">99.1% (LogReg)</span>
        </div>
      </div>
    </aside>
  );
}
