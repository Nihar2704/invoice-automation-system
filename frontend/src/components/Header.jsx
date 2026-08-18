import React from 'react';

export default function Header({ title, breadcrumb }) {
  return (
    <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 mb-6 border-b border-slate-200">
      <div>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
          {breadcrumb || `SYSTEM TERMINAL › ${title.toUpperCase()}`}
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 m-0 tracking-tight">{title}</h2>
      </div>

      <div className="flex items-center space-x-3 mt-3 sm:mt-0">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>
          System Ready
        </span>
        <span className="text-xs font-medium text-slate-500">
          {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
      </div>
    </header>
  );
}
