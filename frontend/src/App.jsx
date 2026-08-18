import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from './components/Sidebar';
import DashboardView from './views/DashboardView';
import UploadView from './views/UploadView';
import ExtractionResultView from './views/ExtractionResultView';
import VerificationView from './views/VerificationView';
import LedgerView from './views/LedgerView';

export default function App() {
  const [currentPage, setCurrentPage] = useState('Dashboard');
  const [stats, setStats] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);

  const fetchStatsAndInvoices = async () => {
    try {
      const [statsRes, invoicesRes] = await Promise.all([
        axios.get('/api/v1/stats'),
        axios.get('/api/v1/invoices')
      ]);
      setStats(statsRes.data);
      setInvoices(invoicesRes.data);
    } catch (err) {
      console.error('API connection failed:', err);
    }
  };

  useEffect(() => {
    fetchStatsAndInvoices();
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Matching Streamlit Dark Navy Sidebar */}
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        stats={stats}
      />

      {/* Main Page Workspace Container */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl">
        {currentPage === 'Dashboard' && (
          <DashboardView
            stats={stats}
            invoices={invoices}
            setCurrentPage={setCurrentPage}
            setSelectedInvoiceId={setSelectedInvoiceId}
          />
        )}

        {currentPage === 'Upload Invoice' && (
          <UploadView
            setCurrentPage={setCurrentPage}
            setLastResult={setLastResult}
            refreshStats={fetchStatsAndInvoices}
          />
        )}

        {currentPage === 'Extraction Result' && (
          <ExtractionResultView
            lastResult={lastResult}
            setCurrentPage={setCurrentPage}
            setSelectedInvoiceId={setSelectedInvoiceId}
          />
        )}

        {currentPage === 'Verification Queue' && (
          <VerificationView
            selectedInvoiceId={selectedInvoiceId}
            invoices={invoices}
            refreshData={fetchStatsAndInvoices}
            setCurrentPage={setCurrentPage}
          />
        )}

        {currentPage === 'Export Ledger' && (
          <LedgerView
            invoices={invoices}
            refreshData={fetchStatsAndInvoices}
            setCurrentPage={setCurrentPage}
            setSelectedInvoiceId={setSelectedInvoiceId}
          />
        )}
      </main>
    </div>
  );
}
