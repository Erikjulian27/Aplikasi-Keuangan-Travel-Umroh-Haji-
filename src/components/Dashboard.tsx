/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { ChartOfAccount, LedgerEntry } from '../types';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { 
  TrendingUp, 
  FileText, 
  CheckCircle, 
  HelpCircle, 
  ShieldAlert, 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  Activity,
  Percent,
  Scale,
  Calendar,
  Landmark,
  Info,
  Layers,
  Sparkles,
  Calculator,
  Search,
  BookOpen
} from 'lucide-react';

interface DashboardProps {
  ledgerEntries: LedgerEntry[];
  chartOfAccounts: ChartOfAccount[];
  addCoaAccount: (newCoa: ChartOfAccount) => void;
  deleteCoaAccount: (code: string) => void;
}

export default function Dashboard({ ledgerEntries, chartOfAccounts, addCoaAccount, deleteCoaAccount }: DashboardProps) {
  // Navigation tabs helper
  const [activeTab, setActiveTab] = useState<'ringkasan' | 'pajak' | 'coa'>('ringkasan');
  
  // Quick Category Filter for Dashboard Optimization
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | 'Umroh' | 'Haji' | 'TurWisata' | 'Operasional' | 'Umum'>('Semua');

  // Input states for Interactive Tax Simulator
  const [simAmount, setSimAmount] = useState<number>(35000000);
  const [simTaxType, setSimTaxType] = useState<'ppn_biro' | 'ppn_bebas' | 'pph_23' | 'pph_21'>('ppn_biro');
  const [simHasNpwp, setSimHasNpwp] = useState<boolean>(true);

  // States for tax checklist
  const [taxChecklist, setTaxChecklist] = useState({
    sptPpn: true,
    sptPph21: false,
    sptPph23: false,
    pembayaranAwal: true
  });

  const [showAddCoaModal, setShowAddCoaModal] = useState(false);
  const [newCoa, setNewCoa] = useState<Partial<ChartOfAccount>>({
    code: '',
    name: '',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: false,
    description: ''
  });

  // Helper to join or resolve category for each ledger entry to make categorization dynamic
  const entriesWithCategory = useMemo(() => {
    return ledgerEntries.map(entry => {
      const coaDebit = chartOfAccounts.find(c => c.code === entry.debitAccountCode);
      const coaKredit = chartOfAccounts.find(c => c.code === entry.kreditAccountCode);
      
      let resolvedCategory: 'Umroh' | 'Haji' | 'TurWisata' | 'Operasional' | 'Umum' = 'Umum';
      if (coaDebit && coaDebit.category !== 'Umum') {
        resolvedCategory = coaDebit.category;
      } else if (coaKredit && coaKredit.category !== 'Umum') {
        resolvedCategory = coaKredit.category;
      } else if (coaDebit) {
        resolvedCategory = coaDebit.category;
      }
      return {
        ...entry,
        resolvedCategory
      };
    });
  }, [ledgerEntries, chartOfAccounts]);

  // Filter entries based on category selected (Optimized)
  const filteredLedgerEntries = useMemo(() => {
    if (categoryFilter === 'Semua') return entriesWithCategory;
    return entriesWithCategory.filter(e => e.resolvedCategory === categoryFilter);
  }, [entriesWithCategory, categoryFilter]);

  // Calculate high-fidelity SAK ETAP financial numbers & Tax parameters
  const stats = useMemo(() => {
    let cashBankBalance = 450000000; // Starting capital simulation + dynamics
    let grossPendapatan = 0;
    let deferredLiability = 0; // 2-101: DP / Booking Fee
    let totalBeban = 0;

    // We calculate cash balance & total dynamic amounts from ALL entries or filtered ones
    // To maintain overall balance integrity but show filtered metrics when requested
    filteredLedgerEntries.forEach((entry) => {
      const isAsetInvolvesDebit = entry.debitAccountCode.startsWith('1');
      const isAsetInvolvesKredit = entry.kreditAccountCode.startsWith('1');

      // Net cash flow tracking
      if (isAsetInvolvesDebit) {
        cashBankBalance += entry.nominal;
      }
      if (isAsetInvolvesKredit) {
        cashBankBalance -= entry.nominal;
      }

      // SAK ETAP revenues
      if (entry.kreditAccountCode.startsWith('4')) {
        grossPendapatan += entry.nominal;
      }

      // Deferred liabilities (Uang muka jemaah 2-101)
      if (entry.kreditAccountCode === '2-101') {
        deferredLiability += entry.nominal;
      }

      // Expenses
      if (entry.debitAccountCode.startsWith('5')) {
        totalBeban += entry.nominal;
      }
    });

    const netCashflow = cashBankBalance - 450000000; // Delta change

    // --- Dynamic REAL TAXES based on current ledger entries (Fitur Pajak Biro) ---
    let pureUmrohRevenue = 0;   // 4-101 (Bebas PPN)
    let mixedTourRevenue = 0;   // 4-102 (PPN 1.1% PMK 71)
    let vendorHotelExpenses = 0;  // 5-103 (PPh 23 Withholding)
    let vendorCateringExpenses = 0; // 5-104 (PPh 23 Withholding)
    let mutawwifExpenses = 0;    // 5-107 (PPh 21 Withholding)

    ledgerEntries.forEach((e) => {
      if (e.kreditAccountCode === '4-101') pureUmrohRevenue += e.nominal;
      if (e.kreditAccountCode === '4-102') mixedTourRevenue += e.nominal;
      if (e.debitAccountCode === '5-103') vendorHotelExpenses += e.nominal;
      if (e.debitAccountCode === '5-104') vendorCateringExpenses += e.nominal;
      if (e.debitAccountCode === '5-107') mutawwifExpenses += e.nominal;
    });

    // PPN PMK 71/2022: 1.1% effective of mixed packages (Pendapatan Wisata Halal / mixed package)
    const estimatedPpnTerutang = mixedTourRevenue * 0.011;
    
    // Pure religious travel is exempt of PPN (Pasal 4A UU HPP)
    const ppnDibebaskan = pureUmrohRevenue * 0.011; 

    // PPh 23: Withholding at 2% on domestic rentals & travel vendor services
    const estimatedPph23 = (vendorHotelExpenses + vendorCateringExpenses) * 0.02;

    // PPh 21: Withholding at 2.5% on independent mutawwif guide fees
    const estimatedPph21 = mutawwifExpenses * 0.025;

    const netProfit = grossPendapatan - totalBeban;
    const profitMargin = grossPendapatan > 0 ? (netProfit / grossPendapatan) * 100 : 0;

    return {
      cashBankBalance,
      grossPendapatan,
      deferredLiability,
      totalBeban,
      netCashflow,
      voyagesCount: filteredLedgerEntries.filter(e => e.kategori === 'Pendapatan').length,
      
      // Tax statistics
      pureUmrohRevenue,
      mixedTourRevenue,
      estimatedPpnTerutang,
      ppnDibebaskan,
      estimatedPph23,
      estimatedPph21,
      totalTaxLiability: estimatedPpnTerutang + estimatedPph23 + estimatedPph21,

      // Profitability measures
      netProfit,
      profitMargin
    };
  }, [ledgerEntries, filteredLedgerEntries, chartOfAccounts]);

  // Chart 1: Cash flow Trend compiled dynamically from filtered ledger dates
  const trendData = useMemo(() => {
    const groups: Record<string, { date: string; inflow: number; outflow: number }> = {};
    
    const standardDays = ['2026-03-01', '2026-03-03', '2026-03-04', '2026-03-06', '2026-03-08', '2026-03-10', '2026-03-12', '2026-03-15', '2026-03-20'];
    standardDays.forEach(d => {
      groups[d] = { date: d, inflow: 0, outflow: 0 };
    });

    filteredLedgerEntries.forEach(e => {
      const date = e.tanggal;
      if (!groups[date]) {
        groups[date] = { date, inflow: 0, outflow: 0 };
      }
      if (e.kategori === 'Pendapatan') {
        groups[date].inflow += e.nominal;
      } else {
        groups[date].outflow += e.nominal;
      }
    });

    return Object.values(groups)
      .sort((a,b) => a.date.localeCompare(b.date))
      .map(g => ({
        ...g,
        formattedDate: new Date(g.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        Net: g.inflow - g.outflow
      }));
  }, [filteredLedgerEntries]);

  // Chart 2: Dynamic Expense Breakdown Category based on selection
  const expensePieData = useMemo(() => {
    const categories: Record<string, number> = {
      'Tiket Penerbangan (5-101)': 0,
      'Visa & Asuransi (5-102)': 0,
      'Akomodasi Hotel (5-103)': 0,
      'Katering & Trans (5-104)': 0,
      'Perlengkapan (5-105)': 0,
      'Lain-lain': 0
    };

    filteredLedgerEntries.forEach(e => {
      if (e.kategori === 'Pengeluaran') {
        if (e.debitAccountCode === '5-101') categories['Tiket Penerbangan (5-101)'] += e.nominal;
        else if (e.debitAccountCode === '5-102') categories['Visa & Asuransi (5-102)'] += e.nominal;
        else if (e.debitAccountCode === '5-103') categories['Akomodasi Hotel (5-103)'] += e.nominal;
        else if (e.debitAccountCode === '5-104') categories['Katering & Trans (5-104)'] += e.nominal;
        else if (e.debitAccountCode === '5-105') categories['Perlengkapan (5-105)'] += e.nominal;
        else categories['Lain-lain'] += e.nominal;
      }
    });

    return Object.entries(categories)
      .filter(([_, val]) => val > 0)
      .map(([name, value]) => ({ name, value }));
  }, [filteredLedgerEntries]);

  // Interactive Tax Simulator Results (Dynamic Calculation)
  const simulatedTaxOutput = useMemo(() => {
    let dpp = simAmount;
    let rate = 0;
    let taxAmount = 0;
    let label = '';
    let description = '';
    let journalRecommendation = { debit: '', kredit: '' };

    if (simTaxType === 'ppn_biro') {
      // PPN PMK 71 Tahun 2022: Pajak efektif 1.1% dari nilai paket
      dpp = simAmount;
      rate = 1.1;
      taxAmount = dpp * 0.011;
      label = 'PPN Jasa Keagenan Perjalanan (1.1%)';
      description = 'Berdasarkan PMK No. 71/PMK.03/2022 atas paket wisata mixed atau non-keagamaan murni.';
      journalRecommendation = {
        debit: 'Bank Syariah / Kas Utama (Rp ' + (simAmount + taxAmount).toLocaleString('id-ID') + ')',
        kredit: 'Pendapatan Paket Wisata (Rp ' + simAmount.toLocaleString('id-ID') + ') \nUtang Pajak PPN (Pendapatan Negara) (Rp ' + taxAmount.toLocaleString('id-ID') + ')'
      };
    } else if (simTaxType === 'ppn_bebas') {
      dpp = simAmount;
      rate = 0;
      taxAmount = 0;
      label = 'PPN Biro Perjalanan Ibadah (0% - Dibebaskan)';
      description = 'Berdasarkan UU HPP & PMK 71, penyelenggaraan perjalanan ibadah keagamaan murni (Umroh/Haji) DIBEBASKAN dari PPN.';
      journalRecommendation = {
        debit: 'Bank Syariah / Kas Utama (Rp ' + simAmount.toLocaleString('id-ID') + ')',
        kredit: 'Pendapatan Paket Keagamaan / Titipan Jemaah (Rp ' + simAmount.toLocaleString('id-ID') + ')'
      };
    } else if (simTaxType === 'pph_23') {
      // PPh Pasal 23: Potong 2% (4% jika tanpa NPWP)
      dpp = simAmount;
      rate = simHasNpwp ? 2 : 4;
      taxAmount = dpp * (rate / 100);
      label = 'Potongan PPh Pasal 23 Jasa Sewa / Katering (' + rate + '%)';
      description = 'Biro memotong pembayaran ke vendor lokal sebesar ' + rate + '% untuk disetor langsung ke kas negara.';
      journalRecommendation = {
        debit: 'Beban Operasional Hotel / Katering (Rp ' + simAmount.toLocaleString('id-ID') + ')',
        kredit: 'Bank / Kas Bersama (Rp ' + (simAmount - taxAmount).toLocaleString('id-ID') + ') \nUtang PPh Pasal 23 Ditahan (Rp ' + taxAmount.toLocaleString('id-ID') + ')'
      };
    } else if (simTaxType === 'pph_21') {
      // PPh Pasal 21: Tenaga Ahli Non-Pegawai (Mutawwif) efektif 2.5% (3% jika tanpa NPWP)
      dpp = simAmount;
      rate = simHasNpwp ? 2.5 : 3;
      taxAmount = dpp * (rate / 100);
      label = 'Potongan PPh Pasal 21 Jasa Tour Guide / Mutawwif (' + rate + '%)';
      description = 'Atas kompensasi Mutawwif / pembimbing lapangan non-pegawai tetap.';
      journalRecommendation = {
        debit: 'Beban Gaji Mutawwif & TL (Rp ' + simAmount.toLocaleString('id-ID') + ')',
        kredit: 'Kas / Bank Syariah (Rp ' + (simAmount - taxAmount).toLocaleString('id-ID') + ') \nUtang PPh Pasal 21 (Rp ' + taxAmount.toLocaleString('id-ID') + ')'
      };
    }

    return {
      label,
      dpp,
      rate,
      taxAmount,
      description,
      journalRecommendation
    };
  }, [simAmount, simTaxType, simHasNpwp]);

  // SAK ETAP accounting validation engine check
  const complianceStatus = useMemo(() => {
    const warnings: string[] = [];
    let isFullyCompliant = true;

    // Check 1: Booking fee recognized immediately as direct income instead of deferred liability liability
    const wrongDirectRevenues = ledgerEntries.filter(
      entry => entry.kategori === 'Pendapatan' && 
      (entry.deskripsi.toLowerCase().includes('booking') || entry.deskripsi.toLowerCase().includes('dp')) &&
      entry.kreditAccountCode === '4-101'
    );

    if (wrongDirectRevenues.length > 0) {
      isFullyCompliant = false;
      warnings.push(`Pencatatan Booking Fee langsung ke akun "Pendapatan Paket" melanggar asas SAK ETAP Bab 22 Pengakuan Pendapatan Perjalanan. Wajib dicatat sebagai Kewajiban/Titipan (Kodet COA: 2-101).`);
    }

    // Check 2: Direct operations expenses without associated revenues
    const totalVisas = ledgerEntries.filter(e => e.debitAccountCode === '5-102').reduce((acc, c) => acc + c.nominal, 0);
    const totalTickets = ledgerEntries.filter(e => e.debitAccountCode === '5-101').reduce((acc, c) => acc + c.nominal, 0);
    if (totalTickets > 0 && stats.grossPendapatan === 0 && stats.deferredLiability === 0) {
      warnings.push(`Pembelian tiket terdeteksi tanpa pencatatan uang penjamin penerimaan jemaah jaminan.`);
    }

    // Check 3: Mixed tour revenue tax matching
    const hasMixedRevenue = ledgerEntries.some(e => e.kreditAccountCode === '4-102');
    if (hasMixedRevenue && stats.estimatedPpnTerutang === 0) {
      warnings.push(`Terdeteksi Pendapatan Wisata Halal (4-102) namun belum mengalokasikan akun penyisihan PPN 1.1% PMK 71.`);
    }

    return {
      isFullyCompliant,
      warnings,
      score: isFullyCompliant ? 100 : Math.max(15, 100 - (warnings.length * 30))
    };
  }, [ledgerEntries, stats]);

  const PIE_COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#64748b'];

  const handleAddCoaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoa.code || !newCoa.name) return;

    addCoaAccount({
      id: `coa-custom-${Date.now()}`,
      code: newCoa.code,
      name: newCoa.name,
      type: newCoa.type as any,
      category: newCoa.category as any,
      isMandatory: false,
      description: newCoa.description || '-'
    });

    setNewCoa({
      code: '',
      name: '',
      type: 'Beban',
      category: 'Umroh',
      isMandatory: false,
      description: ''
    });
    setShowAddCoaModal(false);
  };

  return (
    <div className="space-y-6">
      {/* 🚀 Upper Status & Brand Headers */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <p className="text-xs font-mono text-slate-500 uppercase tracking-widest font-medium">Biro Keuangan Syariah terintegrasi</p>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">Dashboard Analitik & Integrasi Pajak</h2>
          <p className="text-sm text-slate-500 mt-1">
            Sistem rekapitulasi standar SAK ETAP, pelaporan PPN PMK 71, withholding PPh 21/23, dan penyelarasan otomatis.
          </p>
        </div>
        <div className="mt-4 lg:mt-0 flex gap-2 flex-wrap">
          <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl border border-emerald-100/60 flex items-center gap-2 text-xs font-semibold">
            <CheckCircle className="h-4 w-4" />
            Paper.id Aktif
          </div>
          <div className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl border border-indigo-100/60 flex items-center gap-2 text-xs font-semibold">
            <Percent className="h-4 w-4" />
            PMK 71 Compliant
          </div>
          <div className="bg-slate-50 text-slate-700 px-4 py-2 rounded-xl border border-slate-200 flex items-center gap-2 text-xs font-semibold">
            <Activity className="h-4 w-4 text-emerald-600" />
            SAK ETAP Ledger
          </div>
        </div>
      </div>

      {/* 🧭 Optimized Interactive Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('ringkasan')}
          className={`px-4 py-3 text-sm font-semibold transition-all duration-200 border-b-2 whitespace-nowrap -mb-[1px] flex items-center gap-2 ${
            activeTab === 'ringkasan'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
          id="tab-ringkasan"
        >
          <Layers className="h-4 w-4" />
          Kinerja Keuangan & Chart
        </button>
        <button
          onClick={() => setActiveTab('pajak')}
          className={`px-4 py-3 text-sm font-semibold transition-all duration-200 border-b-2 whitespace-nowrap -mb-[1px] flex items-center gap-2 ${
            activeTab === 'pajak'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
          id="tab-pajak"
        >
          <Percent className="h-4 w-4" />
          Manajemen & Kalkulator Pajak
        </button>
        <button
          onClick={() => setActiveTab('coa')}
          className={`px-4 py-3 text-sm font-semibold transition-all duration-200 border-b-2 whitespace-nowrap -mb-[1px] flex items-center gap-2 ${
            activeTab === 'coa'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
          id="tab-coa"
        >
          <FileText className="h-4 w-4" />
          Chart of Accounts (COA)
        </button>
      </div>

      {/* 📊 GLOBAL STATS BAR (Always show prominent metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Cash/Bank */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 relative overflow-hidden group">
          <div className="absolute right-0 top-0 h-16 w-16 bg-emerald-500/5 rounded-bl-full group-hover:bg-emerald-500/10 transition duration-300"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Saldo Kas & Bank Syariah</span>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 font-mono mt-3 leading-none">
            Rp {stats.cashBankBalance.toLocaleString('id-ID')}
          </h3>
          <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold mt-3">
            <CheckCircle className="h-3.5 w-3.5" />
            <span>Rekening Terverifikasi SAK</span>
          </div>
        </div>

        {/* Card 2: Deferred Liabilities */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 relative overflow-hidden group">
          <div className="absolute right-0 top-0 h-16 w-16 bg-blue-500/5 rounded-bl-full group-hover:bg-blue-500/10 transition duration-300"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">DP / Uang Muka Kewajiban</span>
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 font-mono mt-3 leading-none">
            Rp {stats.deferredLiability.toLocaleString('id-ID')}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-blue-600 font-semibold mt-3">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
            <span>SAK ETAP: Pasiva Lancar</span>
          </div>
        </div>

        {/* Card 3: Dynamic Real Corporate tax liability */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 relative overflow-hidden group">
          <div className="absolute right-0 top-0 h-16 w-16 bg-orange-500/5 rounded-bl-full group-hover:bg-orange-500/10 transition duration-300"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pajak Negara Terutang</span>
            <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 font-mono mt-3 leading-none">
            Rp {stats.totalTaxLiability.toLocaleString('id-ID')}
          </h3>
          <div className="flex items-center gap-1 text-xs text-orange-600 font-semibold mt-3">
            <Activity className="h-3.5 w-3.5" />
            <span>PPN Biro & PPh Potput</span>
          </div>
        </div>

        {/* Card 4: Estimated Net profitability */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 relative overflow-hidden group">
          <div className="absolute right-0 top-0 h-16 w-16 bg-indigo-500/5 rounded-bl-full group-hover:bg-indigo-500/10 transition duration-300"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Laba Bersih & Profit Margin</span>
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 font-mono mt-3 leading-none">
            Rp {stats.netProfit.toLocaleString('id-ID')}
          </h3>
          <div className="flex items-center justify-between text-xs text-indigo-700 font-semibold mt-3">
            <span>Margin Bersih:</span>
            <span className="bg-indigo-100 px-1.5 py-0.5 rounded font-bold font-mono">
              {stats.profitMargin.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* 🔮 INTERACTIVE VIEW SWITCHERS */}

      {activeTab === 'ringkasan' && (
        <div className="space-y-6">
          {/* Dashboard Optimization - Quick Category Filter panel */}
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider">Optimalkan Filter Dashboard:</span>
              </div>
              
              {/* Filter buttons */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {(['Semua', 'Umroh', 'Haji', 'TurWisata', 'Operasional', 'Umum'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition duration-200 border whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-105'
                    }`}
                    id={`filter-${cat}`}
                  >
                    {cat === 'Semua' ? 'Semua Kategori' : cat}
                  </button>
                ))}
              </div>
            </div>
            
            {categoryFilter !== 'Semua' && (
              <div className="mt-3 text-xs text-slate-500 flex items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl animate-fade-in">
                <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span>Menampilkan data keuangan khusus segmen <strong>{categoryFilter}</strong>. Seluruh visualisasi grafik dan pencarian transaksi di bawah ini telah disesuaikan secara real-time.</span>
              </div>
            )}
          </div>

          {/* SAK ETAP Compliance & Warns Panel */}
          <div className={`p-5 rounded-2xl border ${complianceStatus.isFullyCompliant ? 'bg-emerald-50/50 border-emerald-100 text-emerald-900' : 'bg-amber-50/50 border-amber-100 text-amber-900'}`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl ${complianceStatus.isFullyCompliant ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {complianceStatus.isFullyCompliant ? (
                  <CheckCircle className="h-6 w-6" />
                ) : (
                  <ShieldAlert className="h-6 w-6" />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-semibold text-base">Rasio Kepatuhan Standar Akuntansi SAK ETAP & Perpajakan</h4>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold leading-none ${complianceStatus.isFullyCompliant ? 'bg-emerald-200/60 text-emerald-800' : 'bg-amber-200/60 text-amber-800'}`}>
                    Indeks Akuntansi: {complianceStatus.score}%
                  </span>
                </div>
                {complianceStatus.isFullyCompliant ? (
                  <p className="text-sm text-emerald-700">
                    Luar biasa! Seluruh penjurnalan Anda saat ini sepenuhnya selaras dengan ketetapan SAK ETAP Bab 22 akuntansi travel & umroh. Booking jemaah ditranslasikan dengan benar sebagai pos liabilitas/uang muka yang ditangguhkan.
                  </p>
                ) : (
                  <div className="space-y-2 mt-2">
                    <p className="text-sm text-amber-700 font-medium border-b border-amber-250/20 pb-1">
                      Ada beberapa jurnal dari data murni draf Anda yang memerlukan perhatian audit PSAK / SAK ETAP & Perpajakan:
                    </p>
                    <ul className="list-disc pl-5 text-sm space-y-1 text-amber-900/80">
                      {complianceStatus.warnings.map((w, id) => (
                        <li key={id}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Analytical Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Arus Kas */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-slate-900 text-base">Tren Arus Kas Masuk vs Keluar</h4>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">Berdasarkan tanggal efektif pengakuan jurnal transaksi ({categoryFilter})</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                    <span>Inflow (Setoran)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
                    <span>Outflow (Operasi)</span>
                  </div>
                </div>
              </div>

              <div className="h-[280px] w-full min-h-[280px]">
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorInflow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorOutflow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="formattedDate" tickLine={false} stroke="#94a3b8" style={{ fontSize: '11px', fontFamily: 'monospace' }} />
                    <YAxis tickLine={false} axisLine={false} stroke="#94a3b8" style={{ fontSize: '11px', fontFamily: 'monospace' }}
                      tickFormatter={(v) => `Rp ${v >= 1000000 ? (v / 1000000) + 'jt' : v}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: 'none', color: '#f8fafc' }}
                      labelStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      formatter={(v: any) => [`Rp ${Number(v).toLocaleString('id-ID')}`]}
                    />
                    <Area type="monotone" dataKey="inflow" name="Dana Masuk" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorInflow)" />
                    <Area type="monotone" dataKey="outflow" name="Operasi Keluar" stroke="#ef4444" strokeWidth={2.5} fillOpacity={1} fill="url(#colorOutflow)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Expense Distribution */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h4 className="font-semibold text-slate-900 text-base">Alokasi Beban Perjalanan</h4>
                <p className="text-xs text-slate-400 mt-0.5">Komponen biaya langsung Umroh terbesar ({categoryFilter})</p>
              </div>
              {expensePieData.length > 0 ? (
                <div className="my-2 flex flex-col items-center">
                  <div className="h-[180px] w-full min-h-[180px]">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={expensePieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {expensePieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#f8fafc', fontSize: '12px' }}
                          formatter={(v: any) => [`Rp ${Number(v).toLocaleString('id-ID')}`]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] w-full mt-2 font-medium">
                    {expensePieData.map((d, index) => (
                      <div key={d.name} className="flex items-center gap-1.5 text-slate-650 truncate">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}></span>
                        <span className="truncate">{d.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400 font-medium">
                  Belum ada beban pengeluaran yang terdaftar khusus kategori <strong>({categoryFilter})</strong> dalam jurnal ledger.
                </div>
              )}
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-medium italic flex items-center gap-1">
                <HelpCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>Pembelian tiket Saudia/Garuda mendominasi pos pengeluaran.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🧾 TAX MANAGEMENT TAB */}
      {activeTab === 'pajak' && (
        <div className="space-y-6">
          {/* Main Informative Hero for Tax PMK 71 */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 relative overflow-hidden shadow-md">
            <div className="absolute right-0 top-0 h-40 w-40 bg-emerald-500/10 rounded-full blur-2xl"></div>
            <div className="absolute left-1/3 bottom-0 h-24 w-24 bg-indigo-500/10 rounded-full blur-xl"></div>
            
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold leading-none">
                <Sparkles className="h-3 w-3" />
                PMK 71/PMK.03/2022 Updates
              </div>
              <h3 className="text-xl md:text-2xl font-bold tracking-tight">Kepatuhan Perpajakan UU HPP Biro Perjalanan Keagamaan</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Penyelenggaraan Perjalanan Ibadah Keagamaan (Umroh/Haji) murni <strong className="text-emerald-400">DIBEBASKAN</strong> dari pengenaan PPN sesuai Pasal 4A UU PPN (Kategori COA: 4-101). Sementara Perjalanan Wisata Biasa/Tur Wisata Halal (Kategori COA: 4-102) dikenakan PPN dengan besaran tertentu <strong className="text-emerald-400">1.1% efektif</strong> (Metode Nilai Lain).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Real-time Taxes computed from actual Ledger Entries */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h4 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-emerald-600" />
                  Pelaporan SPT & Laba Kena Pajak Riil
                </h4>
                <p className="text-xs text-slate-500 mt-1">Berdasarkan data input transaksi komparatif di buku besar saat ini</p>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden bg-slate-50/20">
                {/* Row 1: PPN Wisata Halal (4-102) */}
                <div className="p-4 flex items-center justify-between flex-wrap gap-4 bg-white">
                  <div>
                    <h5 className="font-semibold text-sm text-slate-900">PPN Masukan/Keluaran Jasa Keagenan (Terutang)</h5>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-sm">Dihitung otomatis 1.1% dari omset Wisata Halal (COA: 4-102) sebesar Rp {stats.mixedTourRevenue.toLocaleString('id-ID')}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-rose-600">Rp {stats.estimatedPpnTerutang.toLocaleString('id-ID')}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold font-mono">1.1% PMK 71</span>
                  </div>
                </div>

                {/* Row 2: Pure Umroh (4-101) */}
                <div className="p-4 flex items-center justify-between flex-wrap gap-4 bg-white bg-emerald-50/10">
                  <div>
                    <h5 className="font-semibold text-sm text-slate-900 flex items-center gap-1">
                      PPN Keagamaan (Fasilitas Bebas Pajak)
                      <span className="inline-block bg-emerald-150 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded-full font-bold">Bebas</span>
                    </h5>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-sm">Penghambatan PPN 0% atas omset Umroh Murni (COA: 4-101) sebesar Rp {stats.pureUmrohRevenue.toLocaleString('id-ID')}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-emerald-600">Rp 0 {stats.ppnDibebaskan > 0 && <span className="text-[10px] text-emerald-500 font-semibold">(Hemat: Rp {stats.ppnDibebaskan.toLocaleString('id-ID')})</span>}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold font-mono">Pasal 4A UU HPP</span>
                  </div>
                </div>

                {/* Row 3: PPh 23 (Hotel & Food Catering) */}
                <div className="p-4 flex items-center justify-between flex-wrap gap-4 bg-white">
                  <div>
                    <h5 className="font-semibold text-sm text-slate-900">Potong Pungut PPh Pasal 23 (Withholding)</h5>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-sm">Estimasi withholding 2% pada vendor sewa akodomasi (5-103) & katering transit (5-104)</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-emerald-700">Rp {stats.estimatedPph23.toLocaleString('id-ID')}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold font-mono">2% Withholding Slip</span>
                  </div>
                </div>

                {/* Row 4: PPh 21 (Mutawwif) */}
                <div className="p-4 flex items-center justify-between flex-wrap gap-4 bg-white">
                  <div>
                    <h5 className="font-semibold text-sm text-slate-900">Withholding PPh Pasal 21 Non-Pegawai</h5>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-sm">Dihitung dari kompensasi Mutawwif / pembimbing ibadah & TL (5-107)</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-emerald-700">Rp {stats.estimatedPph21.toLocaleString('id-ID')}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold font-mono">2.5% Non-Pegawai</span>
                  </div>
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-4 bg-slate-900 text-white rounded-2xl flex items-center justify-between border border-slate-850">
                <div>
                  <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-widest font-mono">Total Kewajiban Setor SPT Bersama</h5>
                  <p className="text-xs text-slate-300 mt-0.5">Disetorkan paling lambat tanggal 10 & 20 bulan berikutnya</p>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-lg text-amber-400">Rp {stats.totalTaxLiability.toLocaleString('id-ID')}</div>
                  <span className="text-[10px] text-emerald-400 font-semibold">Ready for E-Filing</span>
                </div>
              </div>
            </div>

            {/* Interactive Tax Simulator (Kalkulator Simulasi) */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h4 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-indigo-600" />
                  Materi Simulasi Pajak Mandiri
                </h4>
                <p className="text-xs text-slate-500 mt-1">Uji aturan pajak untuk membuat draf transaksi baru secara mandiri</p>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase mb-1">Pilih Aturan Perpajakan</label>
                  <select
                    value={simTaxType}
                    onChange={(e: any) => setSimTaxType(e.target.value)}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold text-slate-800"
                  >
                    <option value="ppn_biro">PPN PMK 71 Jasa Keagenan (1.1%)</option>
                    <option value="ppn_bebas">PPN Ibadah Keagamaan Murni (0% Bebas)</option>
                    <option value="pph_23">PPh 23 Jasa Vendor/Sewa (2%)</option>
                    <option value="pph_21">PPh 21 Pembimbing Ibadah (2.5%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase mb-1">Nominal Transaksi (Rp)</label>
                  <input
                    type="number"
                    value={simAmount}
                    onChange={(e) => setSimAmount(Number(e.target.value))}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {(simTaxType === 'pph_23' || simTaxType === 'pph_21') && (
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                    <input
                      type="checkbox"
                      id="simHasNpwp"
                      checked={simHasNpwp}
                      onChange={(e) => setSimHasNpwp(e.target.checked)}
                      className="rounded border-slate-300 focus:ring-indigo-500 text-indigo-600"
                    />
                    <label htmlFor="simHasNpwp" className="text-xs font-medium text-slate-705">
                      Vendor memiliki NPWP aktif (Tanpa NPWP potongan pajak 100% lebih tinggi)
                    </label>
                  </div>
                )}

                {/* Simulated Results block with Journal guidance */}
                <div className="p-4 bg-indigo-50/70 border border-indigo-150/50 rounded-2xl space-y-3.5 animate-fade-in text-indigo-950">
                  <div className="flex items-center justify-between border-b border-indigo-200/50 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">{simulatedTaxOutput.label}</span>
                    <span className="font-mono text-sm font-bold bg-indigo-150 px-2 py-0.5 rounded text-indigo-800">{simulatedTaxOutput.rate}%</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-indigo-800">DPP (Dasar Pengenaan Pajak):</span>
                    <span className="font-mono text-sm font-bold text-indigo-950">Rp {simulatedTaxOutput.dpp.toLocaleString('id-ID')}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-indigo-800">Potensi Potongan/Setoran Pajak:</span>
                    <span className="font-mono text-base font-extrabold text-indigo-700">Rp {simulatedTaxOutput.taxAmount.toLocaleString('id-ID')}</span>
                  </div>

                  {/* Accounting Ledger entry suggestions */}
                  <div className="bg-white p-3 rounded-xl border border-indigo-100 text-[11px] font-medium space-y-1.5 shadow-sm text-slate-750">
                    <span className="text-[10px] font-bold text-indigo-600 block uppercase tracking-widest font-mono">Rekomendasi Entry Jurnal Standar SAK ETAP:</span>
                    <div className="space-y-1 divide-y divide-slate-50">
                      <div><strong className="text-slate-905">DEBIT:</strong> <pre className="font-sans text-emerald-700 mt-0.5 whitespace-pre-wrap">{simulatedTaxOutput.journalRecommendation.debit}</pre></div>
                      <div className="pt-1.5"><strong className="text-slate-905">KREDIT:</strong> <pre className="font-sans text-indigo-700 mt-0.5 whitespace-pre-wrap">{simulatedTaxOutput.journalRecommendation.kredit}</pre></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Indonesian Tax Regulation and FAQ Reference */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Daftar Aturan Resmi Pajak Travel
              </h4>
              
              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="p-1 px-2.5 bg-slate-100 font-mono text-xs font-bold rounded-lg text-slate-700 mt-0.5">1</div>
                  <div className="space-y-1">
                    <h5 className="text-sm font-bold text-slate-900">PMK 71/PMK.03/2022 Pasal 2 Ayat (2)</h5>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Menetapkan dasar pengenaan pajak (Nilai Lain) perjalanan umum luar negeri yang digabung dengan wisata halal domestik adalah PPN 1.1% dari jumlah tagihan bruto jemaah.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 px-2.5 bg-slate-100 font-mono text-xs font-bold rounded-lg text-slate-700 mt-0.5">2</div>
                  <div className="space-y-1">
                    <h5 className="text-sm font-bold text-slate-900">UU No. 7 Tahun 2021 (Harmonization of Tax / UU HPP)</h5>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Penegakan kebebasan PPN atas seluruh jasa spiritualitas murni (Umroh Syar&apos;i / Haji reguler tanpa wisata tambahan). Perlu pemisahan tegas rekening kas masuk jemaah agar lolos audit.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 px-2.5 bg-slate-100 font-mono text-xs font-bold rounded-lg text-slate-700 mt-0.5">3</div>
                  <div className="space-y-1">
                    <h5 className="text-sm font-bold text-slate-900">withholding Pajak Penghasilan (PPh 21/23)</h5>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Biro bersertifikasi wajib menerbitkan bukti potong unifikasi pph pasal 23 atas jasa outsourcing katering dan e-visa provider Saudi untuk mematuhi ketaatan izin Kemenag.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Compliance checklist & deadline calendar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-600" />
                Kalender & Jatuh Tempo Pelaporan
              </h4>

              <div className="space-y-3.5 pt-2">
                <div 
                  onClick={() => setTaxChecklist({ ...taxChecklist, sptPpn: !taxChecklist.sptPpn })}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-150 hover:bg-slate-50 transition cursor-pointer"
                  id="checklist-spt-ppn"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`h-5 w-5 rounded-md flex items-center justify-center border text-white ${taxChecklist.sptPpn ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300'}`}>
                      {taxChecklist.sptPpn && '✓'}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">SPT Masa PPN PMK 71</h5>
                      <p className="text-[10px] text-slate-400">Jatuh tempo: Akhir bulan masa pajak berikutnya</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">E-Filing</span>
                </div>

                <div 
                  onClick={() => setTaxChecklist({ ...taxChecklist, sptPph21: !taxChecklist.sptPph21 })}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-150 hover:bg-slate-50 transition cursor-pointer"
                  id="checklist-spt-pph21"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`h-5 w-5 rounded-md flex items-center justify-center border text-white ${taxChecklist.sptPph21 ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300'}`}>
                      {taxChecklist.sptPph21 && '✓'}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">SPT Masa PPh Pasal 21 (Tour Guide)</h5>
                      <p className="text-[10px] text-slate-400">Jatuh tempo: Tanggal 20 bulan masa berikutnya</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Setor & Lapor</span>
                </div>

                <div 
                  onClick={() => setTaxChecklist({ ...taxChecklist, sptPph23: !taxChecklist.sptPph23 })}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-150 hover:bg-slate-50 transition cursor-pointer"
                  id="checklist-spt-pph23"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`h-5 w-5 rounded-md flex items-center justify-center border text-white ${taxChecklist.sptPph23 ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300'}`}>
                      {taxChecklist.sptPph23 && '✓'}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">Pelaporan Unifikasi PPh 23 (Hotel/Food)</h5>
                      <p className="text-[10px] text-slate-400">Jatuh tempo: Tanggal 20 bulan masa berikutnya</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded">Drafted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🧾 CHART OF ACCOUNTS VIEW */}
      {activeTab === 'coa' && (
        <div className="space-y-6">
          {/* Chart of Accounts Panel (Daftar Akun) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Daftar Akun Penjurnalan (Chart of Accounts)</h3>
                <p className="text-sm text-slate-500 mt-0.5">Skema akun khusus travel umroh yang diatur berdasarkan standar SAK ETAP</p>
              </div>
              <button
                onClick={() => setShowAddCoaModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-medium text-xs transition-colors duration-200 flex items-center justify-center gap-1.5 shadow-sm"
                id="btn-tambah-coa"
              >
                Tambah Akun Keuangan (Ledger)
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100/80 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-widest font-mono">
                    <th className="py-3 px-4">Kode Akun</th>
                    <th className="py-3 px-4">Nama Akun</th>
                    <th className="py-3 px-4">Tipe Akun</th>
                    <th className="py-3 px-4">Kategori Jasa</th>
                    <th className="py-3 px-4">Status Syariah / Etap</th>
                    <th className="py-3 px-4">Deskripsi Akuntansi</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {chartOfAccounts.map((coa) => (
                    <tr key={coa.code} className="hover:bg-slate-50/50 transition duration-150">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800 bg-slate-50/30">{coa.code}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-900">{coa.name}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          coa.type === 'Aset' ? 'bg-emerald-100 text-emerald-800' :
                          coa.type === 'Kewajiban' ? 'bg-blue-100 text-blue-800' :
                          coa.type === 'Pendapatan' ? 'bg-purple-100 text-purple-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {coa.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 font-mono">{coa.category}</td>
                      <td className="py-3.5 px-4 text-xs">
                        {coa.isMandatory ? (
                          <span className="text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3.5 w-3.5 shrink-0" /> Wajib (ETAP)
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1">
                            <HelpCircle className="h-3.5 w-3.5 shrink-0" /> Opsional Jasa
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-505 text-xs truncate max-w-[240px]" title={coa.description}>
                        {coa.description}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {coa.isMandatory ? (
                          <span className="text-xs text-slate-350 italic cursor-not-allowed">Sistem Lock</span>
                        ) : (
                          <button
                            onClick={() => deleteCoaAccount(coa.code)}
                            className="text-xs text-rose-600 hover:text-rose-800 hover:underline font-semibold"
                          >
                            Hapus Account
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add COA Modal */}
      {showAddCoaModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h4 className="text-lg font-bold text-slate-900 mb-2">Tambah Chart of Accounts Khusus Biro</h4>
            <p className="text-xs text-slate-500 mb-5">Masukkan kode unik & identifikasi kepatuhan transaksi berdasarkan SAK ETAP.</p>
            
            <form onSubmit={handleAddCoaSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase tracking-wider mb-1.5">Kode Chart Account</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 5-108"
                    value={newCoa.code || ''}
                    onChange={(e) => setNewCoa({ ...newCoa, code: e.target.value })}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 animate-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase tracking-wider mb-1.5">Nama Akun Ledger</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Beban Manasik"
                    value={newCoa.name || ''}
                    onChange={(e) => setNewCoa({ ...newCoa, name: e.target.value })}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase tracking-wider mb-1.5">Tipe Pos Neraca</label>
                  <select
                    value={newCoa.type}
                    onChange={(e) => setNewCoa({ ...newCoa, type: e.target.value as any })}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="Aset">Aset</option>
                    <option value="Kewajiban">Kewajiban</option>
                    <option value="Ekuitas">Ekuitas</option>
                    <option value="Pendapatan">Pendapatan</option>
                    <option value="Beban">Beban</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-705 uppercase tracking-wider mb-1.5">Kategori Transaksi</label>
                  <select
                    value={newCoa.category}
                    onChange={(e) => setNewCoa({ ...newCoa, category: e.target.value as any })}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="Umroh">Paket Umroh</option>
                    <option value="Haji">Paket Haji</option>
                    <option value="TurWisata">Tur Wisata Halal</option>
                    <option value="Operasional">Pengeluaran Operasional</option>
                    <option value="Umum">Umum / Kas Negara</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-705 uppercase tracking-wider mb-1.5">Deskripsi Penjelasan</label>
                <textarea
                  rows={2}
                  placeholder="Penjelasan akuntansi akun ini..."
                  value={newCoa.description || ''}
                  onChange={(e) => setNewCoa({ ...newCoa, description: e.target.value })}
                  className="w-full border border-slate-200 p-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="flex gap-3 pt-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddCoaModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition shadow-sm"
                >
                  Tambah Akun ke Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
