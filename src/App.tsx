/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChartOfAccount, LedgerEntry, ClientInvoice, SyncLog, AccessRole, UserSession } from './types';
import { 
  INITIAL_CHART_OF_ACCOUNTS, 
  INITIAL_LEDGER_ENTRIES, 
  INITIAL_CLIENT_INVOICES, 
  INITIAL_SYNC_LOGS 
} from './data';

import Dashboard from './components/Dashboard';
import PLParser from './components/PLParser';
import JournalLedger from './components/JournalLedger';
import PaperIdSync from './components/PaperIdSync';
import SanyaAssistant from './components/SanyaAssistant';

import { 
  LayoutDashboard, 
  FileText, 
  BookOpen, 
  Network, 
  Bot, 
  User, 
  LogOut, 
  ShieldCheck, 
  Flame, 
  Lock,
  Compass,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';

export default function App() {
  // App Core States
  const [chartOfAccounts, setChartOfAccounts] = useState<ChartOfAccount[]>(INITIAL_CHART_OF_ACCOUNTS);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(INITIAL_LEDGER_ENTRIES);
  const [clientInvoices, setClientInvoices] = useState<ClientInvoice[]>(INITIAL_CLIENT_INVOICES);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>(INITIAL_SYNC_LOGS);

  // Active Tab Navigator
  const [activeTab, setActiveTab] = useState<'dashboard' | 'parser' | 'journal' | 'paperid' | 'sanya'>('dashboard');

  // Role Base Authentication Session State
  const [userSession, setUserSession] = useState<UserSession>({
    email: null,
    role: 'DataEngineer', // Default role
    isGoogleAuthenticated: false
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleRoleChange = (role: AccessRole) => {
    setUserSession(prev => ({ ...prev, role }));
    showToast(`Peran akses berhasil diubah ke: ${role}`);
  };

  const handleGoogleAuthTrigger = (loggedIn: boolean) => {
    if (loggedIn) {
      setUserSession(prev => ({
        ...prev,
        email: 'ejuliaanto@gmail.com',
        isGoogleAuthenticated: true
      }));
      showToast('Otentikasi Akun Google berhasil dikoneksikan via Google Auth!');
      
      // Save logs
      const newLog: SyncLog = {
        id: `log-auth-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        service: 'System',
        action: 'Google Authentication',
        status: 'Success',
        message: 'Koneksi pengamanan otentikasi Google sukses terjalin.',
        operator: 'ejuliaanto@gmail.com'
      };
      setSyncLogs(prev => [...prev, newLog]);
    } else {
      setUserSession(prev => ({
        ...prev,
        email: null,
        isGoogleAuthenticated: false
      }));
      showToast('Berhasil keluar dari keamanan sesi Akun Google.');
    }
  };

  // State callbacks to communicate across modules
  const handleAddNewLedgerEntry = (newEntry: LedgerEntry) => {
    setLedgerEntries(prev => [...prev, newEntry]);
    showToast('Transaksi manual baru berhasil direkam ke Buku Jurnal.');
  };

  const handleDeleteLedgerEntry = (id: string) => {
    setLedgerEntries(prev => prev.filter(e => e.id !== id));
    showToast('Jurnal transaksi berhasil dihapus.');
  };

  const handleAddParsedEntries = (newEntries: LedgerEntry[]) => {
    setLedgerEntries(prev => [...prev, ...newEntries]);
    showToast(`${newEntries.length} Jurnal hasil draf P&L berhasil dimasukkan ke Buku Besar.`);
  };

  const handleAddNewCOA = (newCoa: ChartOfAccount) => {
    setChartOfAccounts(prev => [...prev, newCoa]);
    showToast(`Akun Keuangan baru [${newCoa.code}] - ${newCoa.name} berhasil dibuat.`);
  };

  const handleDeleteCOA = (code: string) => {
    setChartOfAccounts(prev => prev.filter(c => c.code !== code));
    showToast(`Akun Keuangan ${code} telah dikeluarkan dari Chart Of Accounts.`);
  };

  const handleAddNewInvoice = (newInv: ClientInvoice) => {
    setClientInvoices(prev => [...prev, newInv]);
    showToast(`Invoice Tagihan baru #${newInv.invoiceNumber} berhasil diedarkan.`);
  };

  const handleUpdateInvoice = (updatedInv: ClientInvoice) => {
    setClientInvoices(prev => prev.map(i => i.id === updatedInv.id ? updatedInv : i));
  };

  const handleAddSyncLog = (newLog: SyncLog) => {
    setSyncLogs(prev => [...prev, newLog]);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex overflow-hidden">
      {/* Dynamic Toast Feedback Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[9999] bg-slate-900 border border-slate-800 text-slate-100 py-3.5 px-5 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200">
          <div className="h-5 w-5 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0">✓</div>
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-68 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 min-h-screen sticky top-0 hidden md:flex">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/35 shrink-0">
            <Compass className="h-5 w-5 shrink-0" />
          </div>
          <div className="leading-tight">
            <h2 className="text-white font-bold text-sm uppercase tracking-wider leading-none">SyariahFinance</h2>
            <p className="text-[9px] text-slate-400 mt-1 font-semibold tracking-wider uppercase opacity-85">SAK ETAP Compliant</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {/* Dashboard Link */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-blue-600/15 text-blue-400 border-l-4 border-blue-500 font-semibold'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0 text-slate-450" />
            <span className="text-left">Arus Kas & Dashboard</span>
          </button>

          {/* Parser Link */}
          <button
            onClick={() => setActiveTab('parser')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
              activeTab === 'parser'
                ? 'bg-blue-600/15 text-blue-400 border-l-4 border-blue-500 font-semibold'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0 text-slate-450" />
            <span className="text-left">Parser Kinerja P&L</span>
          </button>

          {/* Journal Ledger Link */}
          <button
            onClick={() => setActiveTab('journal')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
              activeTab === 'journal'
                ? 'bg-blue-600/15 text-blue-400 border-l-4 border-blue-500 font-semibold'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0 text-slate-450" />
            <span className="text-left">Buku Jurnal SAK-ETAP</span>
          </button>

          {/* Paper.id Link */}
          <button
            onClick={() => setActiveTab('paperid')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
              activeTab === 'paperid'
                ? 'bg-blue-600/15 text-blue-400 border-l-4 border-blue-500 font-semibold'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <Network className="h-4 w-4 shrink-0 text-slate-450" />
            <span className="text-left">Hub Paper.id Penagihan</span>
          </button>

          {/* Sanya Assistant */}
          <button
            onClick={() => setActiveTab('sanya')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
              activeTab === 'sanya'
                ? 'bg-blue-600/15 text-blue-400 border-l-4 border-blue-500 font-semibold'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <Bot className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="text-left">Asisten Audit AI</span>
          </button>
        </nav>

        {/* Bottom Panel */}
        <div className="p-4 border-t border-slate-850 space-y-3.5 bg-slate-900/60">
          {userSession.role === 'Auditor' && (
            <div className="bg-amber-950/40 text-amber-500 border border-amber-900/30 rounded-xl p-3 text-[10px] font-bold flex items-center gap-1.5 leading-tight">
              <Lock className="h-3.5 w-3.5 shrink-0" /> Mode Auditor: Read-Only
            </div>
          )}
          <div className="bg-slate-800/40 border border-slate-800/60 rounded-xl p-3 flex items-center gap-2">
            {userSession.isGoogleAuthenticated ? (
              <>
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest leading-none">Google Cloud Active</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-slate-600 rounded-full"></div>
                <span className="text-[10px] font-bold text-slate-450 uppercase tracking-widest leading-none">GCS Offline</span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-y-auto">
        {/* Top Header Row of Professional Polish Theme */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            {/* Logo backup for mobile */}
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white md:hidden shrink-0">SF</div>
            <div>
              <h1 className="text-xs sm:text-sm font-bold text-slate-800 tracking-tight leading-none uppercase">
                {activeTab === 'dashboard' && "ARUS KAS & COA UMROH"}
                {activeTab === 'parser' && "PARSER NERACA LABA RUGI MENTAH (AI)"}
                {activeTab === 'journal' && "BUKU JURNAL UMUM SAK ETAP"}
                {activeTab === 'paperid' && "PAPER.ID SINKRONISASI INVOICE"}
                {activeTab === 'sanya' && "SANYA - ASISTEN AKUNTANSI AKREDITASI"}
              </h1>
              <p className="text-[10.5px] text-slate-400 mt-1 font-sans hidden sm:block">Standar Akuntansi Keuangan Entitas Tanpa Akuntabilitas Publik (SAK ETAP)</p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            {/* Quick Mobile role toggle or Desktop Full role togglers */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 text-[11px] font-medium max-w-xs">
              <span className="text-[9px] text-slate-450 px-2 font-bold uppercase tracking-wider hidden lg:block">Otoritas:</span>
              {(['DataEngineer', 'Auditor', 'Administrator'] as AccessRole[]).map((role) => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(role)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-150 leading-none cursor-pointer ${
                    userSession.role === role 
                      ? 'bg-blue-600 text-white shadow-xs font-semibold' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {role === 'DataEngineer' ? 'Engineer' : role}
                </button>
              ))}
            </div>

            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold leading-none text-slate-800">
                  {userSession.isGoogleAuthenticated ? 'ejuliaanto@gmail.com' : 'Guest Operator'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5 tracking-wide">
                  {userSession.role === 'DataEngineer' ? 'Financial Engineer' : userSession.role}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs shadow-xs shrink-0">
                {userSession.isGoogleAuthenticated ? 'EJ' : 'OP'}
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Navbar Tab strip */}
        <nav className="bg-slate-900 text-slate-300 px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto md:hidden scrollbar-none border-b border-slate-800">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('parser')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              activeTab === 'parser' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Parser P&L
          </button>
          <button
            onClick={() => setActiveTab('journal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              activeTab === 'journal' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Jurnal Umum
          </button>
          <button
            onClick={() => setActiveTab('paperid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              activeTab === 'paperid' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Paper.id Hub
          </button>
          <button
            onClick={() => setActiveTab('sanya')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              activeTab === 'sanya' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Asisten AI
          </button>
        </nav>

        {/* Main Content Workspace viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-7xl mx-auto overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <Dashboard 
                  ledgerEntries={ledgerEntries}
                  chartOfAccounts={chartOfAccounts}
                  addCoaAccount={handleAddNewCOA}
                  deleteCoaAccount={handleDeleteCOA}
                />
              </motion.div>
            )}

            {activeTab === 'parser' && (
              <motion.div
                key="parser"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <PLParser 
                  chartOfAccounts={chartOfAccounts}
                  onAddParsedEntries={handleAddParsedEntries}
                  userRole={userSession.role}
                />
              </motion.div>
            )}

            {activeTab === 'journal' && (
              <motion.div
                key="journal"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <JournalLedger 
                  ledgerEntries={ledgerEntries}
                  chartOfAccounts={chartOfAccounts}
                  onAddNewEntry={handleAddNewLedgerEntry}
                  onDeleteEntry={handleDeleteLedgerEntry}
                  userSession={userSession}
                  onTriggerGoogleAuth={handleGoogleAuthTrigger}
                />
              </motion.div>
            )}

            {activeTab === 'paperid' && (
              <motion.div
                key="paperid"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <PaperIdSync 
                  clientInvoices={clientInvoices}
                  syncLogs={syncLogs}
                  onAddInvoice={handleAddNewInvoice}
                  onUpdateInvoice={handleUpdateInvoice}
                  onAddSyncLog={handleAddSyncLog}
                />
              </motion.div>
            )}

            {activeTab === 'sanya' && (
              <motion.div
                key="sanya"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <SanyaAssistant />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer Branding of Professional Polish Theme */}
        <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 px-6 sm:px-8 py-4 text-xs font-medium flex justify-between items-center text-center mt-auto flex-wrap gap-4">
          <div>
            © 2026 Al-Amiin Tour & Travel. Penyelenggara Perjalanan Ibadah Umrah (PPIU) Resmi Kemenag RI.
          </div>
          <div className="flex gap-4 text-xs font-mono">
            <span>Google SECURED: ejuliaanto@gmail.com</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
