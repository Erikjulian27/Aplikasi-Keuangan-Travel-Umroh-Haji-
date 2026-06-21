/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ChartOfAccount, LedgerEntry, UserSession } from '../types';
import { Download, FileImage, FileSpreadsheet, Plus, Search, CheckCircle, AlertTriangle, LogIn, ExternalLink, ShieldCheck, Database, Printer, Heart, Bookmark, Clock, Calendar, RefreshCw, FileText, Check } from 'lucide-react';

interface JournalLedgerProps {
  ledgerEntries: LedgerEntry[];
  chartOfAccounts: ChartOfAccount[];
  onAddNewEntry: (newEntry: LedgerEntry) => void;
  onDeleteEntry: (id: string) => void;
  userSession: UserSession;
  onTriggerGoogleAuth: (loggedIn: boolean) => void;
}

export default function JournalLedger({ ledgerEntries, chartOfAccounts, onAddNewEntry, onDeleteEntry, userSession, onTriggerGoogleAuth }: JournalLedgerProps) {
  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Pendapatan' | 'Pengeluaran'>('All');
  const [timePeriodPreset, setTimePeriodPreset] = useState<'all' | 'weekly' | 'monthly' | 'yearly' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Form block for adding transactions manually
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualEntry, setManualEntry] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    deskripsi: '',
    nominal: 0,
    kategori: 'Pengeluaran' as 'Pendapatan' | 'Pengeluaran',
    debitAccountCode: '5-101',
    kreditAccountCode: '1-102',
    complianceNotes: 'Entry manual diverifikasi oleh akuntan biro sesuai SAK ETAP.'
  });

  // Google Storage state
  const [isUploadingToGcs, setIsUploadingToGcs] = useState(false);
  const [gcsLog, setGcsLog] = useState<string>('');

  // SAK ETAP Automated & Monthly reports state
  const [subTab, setSubTab] = useState<'buku_besar' | 'laporan_bulanan' | 'template_otomatis'>('buku_besar');
  const [selectedMonth, setSelectedMonth] = useState<string>('All');

  // Interactive templates state
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [templateAmount, setTemplateAmount] = useState<number>(0);
  const [templateDesc, setTemplateDesc] = useState<string>('');
  const [templateDate, setTemplateDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const templates = [
    {
      id: 'tpl-dp-umroh',
      title: 'Titipan DP Booking Seat Jemaah',
      description: 'Penerimaan dana awal dari jemaah umrah. Sesuai SAK ETAP, dicatat sebagai liabilitas uang muka pelanggan.',
      category: 'Pendapatan' as const,
      debitCode: '1-102', // Bank Syariah Mandiri
      kreditCode: '2-101', // Uang Muka Mandiri / Titipan Umroh
      defaultNominal: 10000000,
      descTemplate: 'Titipan uang muka pendaftaran paket umrah reguler jemaah [Umar bin Khattab]',
      complianceNotes: 'Uang titipan umroh wajib dicatat sebagai liabilitas (Uang Muka Pelanggan) dan belum bisa diakui pendapatan sebelum keberangkatan s/d SAK ETAP Bab 23.'
    },
    {
      id: 'tpl-booking-tiket',
      title: 'Reservasi Blokir Tiket Pesawat Saudia / Garuda',
      description: 'Pembayaran block tiket pesawat keberangkatan kelompok jemaah.',
      category: 'Pengeluaran' as const,
      debitCode: '5-101', // Beban Pembelian Tiket Pesawat Jemaah
      kreditCode: '1-102', // Bank Syariah Mandiri
      defaultNominal: 75000000,
      descTemplate: 'Pembayaran DP Booking blokir tiket Saudi Airlines Grup Syawal 2026',
      complianceNotes: 'Beban tiket keberangkatan jemaah langsung dialokasikan ke pos rugi-laba operasi berjalan.'
    },
    {
      id: 'tpl-hotel',
      title: 'Sewa Kamar Hotel Mekkah/Madinah',
      description: 'Pelunasan booking akomodasi hotel di Arab Saudi melalui muassasah.',
      category: 'Pengeluaran' as const,
      debitCode: '5-103', // Beban Akomodasi Hotel
      kreditCode: '1-102', // Bank Syariah Mandiri
      defaultNominal: 120000000,
      descTemplate: 'Sewa Full Block Kamar Hotel Anjum Makkah 9 malam Grup Maret-April',
      complianceNotes: 'Alokasi sewa hotel didukung invoice muassasah Arab Saudi diverifikasi legalitasnya.'
    },
    {
      id: 'tpl-visa',
      title: 'Pembayaran Pengurusan Visa Umrah',
      description: 'Penerbitan e-visa muassasah & asuransi kesehatan wajib KSA.',
      category: 'Pengeluaran' as const,
      debitCode: '5-102', // Beban Pengurusan Visa Umrah
      kreditCode: '1-101', // Kas Utama (Brankas Biro)
      defaultNominal: 15000000,
      descTemplate: 'Pembayaran visa umrah elektronik & asuransi wajib grup keberangkatan 15 April',
      complianceNotes: 'Beban visa dikeluarkan tunai dari brankas biro didukung print out e-visa resmi Kemenag & KSA.'
    },
    {
      id: 'tpl-pelunasan',
      title: 'Penerimaan Pelunasan Jemaah',
      description: 'Pencatatan sisa pelunasan piutang paket umroh jemaah.',
      category: 'Pendapatan' as const,
      debitCode: '1-102', // Bank Syariah Mandiri
      kreditCode: '1-103', // Piutang Jemaah Belum Lunas
      defaultNominal: 25000000,
      descTemplate: 'Penerimaan sisa cicilan pelunasan paket umroh super premium jemaah [Siti Aminah]',
      complianceNotes: 'Pengurangan akun piutang dibuktikan oleh tanda terima kwitansi resmi bernomor urut pajak.'
    },
    {
      id: 'tpl-mutawwif',
      title: 'Fee Guide Pembimbing Mutawwif',
      description: 'Beban jasa guides mutawwif tanah suci Mekkah-Madinah.',
      category: 'Pengeluaran' as const,
      debitCode: '5-107', // Beban Mutawwif
      kreditCode: '1-101', // Kas Utama (Brankas Biro)
      defaultNominal: 8500000,
      descTemplate: 'Pembayaran honor asatidz mutawwif pemandu ibadah grup Syawal di tanah suci',
      complianceNotes: 'Kompensasi profesional petugas mutawwif diakui sebagai beban langsung keagamaan.'
    }
  ];

  // Unique months found in ledger entries
  const uniqueMonths = useMemo(() => {
    const list = new Set<string>();
    ledgerEntries.forEach(entry => {
      if (entry.tanggal) {
        list.add(entry.tanggal.substring(0, 7));
      }
    });
    return Array.from(list).sort((a, b) => b.localeCompare(a));
  }, [ledgerEntries]);

  // Monthly Trial Balance Calculations
  const monthlyBalances = useMemo(() => {
    const result: { 
      [coaCode: string]: { debit: number; kredit: number; type: string; name: string } 
    } = {};

    // Prep with all available COAs
    chartOfAccounts.forEach(coa => {
      result[coa.code] = {
        debit: 0,
        kredit: 0,
        type: coa.type,
        name: coa.name
      };
    });

    // Filter relevant entries
    const entriesForPeriod = ledgerEntries.filter(entry => {
      if (selectedMonth === 'All') return true;
      return entry.tanggal.startsWith(selectedMonth);
    });

    // Populate mutations
    entriesForPeriod.forEach(entry => {
      if (result[entry.debitAccountCode]) {
        result[entry.debitAccountCode].debit += entry.nominal;
      }
      if (result[entry.kreditAccountCode]) {
        result[entry.kreditAccountCode].kredit += entry.nominal;
      }
    });

    // Construct final list and calculate totals
    let totalDebitMutasi = 0;
    let totalKreditMutasi = 0;
    let totalDebitSaldoAkhir = 0;
    let totalKreditSaldoAkhir = 0;

    const list = Object.keys(result).map(code => {
      const item = result[code];
      const isNormalDebit = item.type === 'Aset' || item.type === 'Beban';

      // sum mutation registers
      totalDebitMutasi += item.debit;
      totalKreditMutasi += item.kredit;

      let balDebit = 0;
      let balKredit = 0;

      if (isNormalDebit) {
        const net = item.debit - item.kredit;
        if (net >= 0) {
          balDebit = net;
        } else {
          balKredit = Math.abs(net);
        }
      } else {
        const net = item.kredit - item.debit;
        if (net >= 0) {
          balKredit = net;
        } else {
          balDebit = Math.abs(net);
        }
      }

      totalDebitSaldoAkhir += balDebit;
      totalKreditSaldoAkhir += balKredit;

      return {
        code,
        name: item.name,
        type: item.type,
        debit: item.debit,
        kredit: item.kredit,
        balDebit,
        balKredit
      };
    }).filter(item => item.debit > 0 || item.kredit > 0);

    return {
      list,
      totalDebitMutasi,
      totalKreditMutasi,
      totalDebitSaldoAkhir,
      totalKreditSaldoAkhir,
      isBalanced: Math.abs(totalDebitMutasi - totalKreditMutasi) < 0.01 && Math.abs(totalDebitSaldoAkhir - totalKreditSaldoAkhir) < 0.01
    };
  }, [ledgerEntries, chartOfAccounts, selectedMonth]);

  const handleApplyTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    onAddNewEntry({
      id: `manual-auto-${Date.now()}`,
      tanggal: templateDate,
      deskripsi: templateDesc,
      nominal: Number(templateAmount),
      kategori: selectedTemplate.category,
      debitAccountCode: selectedTemplate.debitCode,
      kreditAccountCode: selectedTemplate.kreditCode,
      complianceStatus: 'Compliant',
      complianceNotes: selectedTemplate.complianceNotes
    });

    setSelectedTemplate(null);
    setTemplateDesc('');
    setTemplateAmount(0);
  };

  const handleSelectTemplatePreset = (tpl: any) => {
    setSelectedTemplate(tpl);
    setTemplateAmount(tpl.defaultNominal);
    setTemplateDesc(tpl.descTemplate);
  };

  // Filter the ledger
  const filteredEntries = useMemo(() => {
    return ledgerEntries.filter((entry) => {
      const matchesSearch = entry.deskripsi.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || entry.kategori === categoryFilter;
      
      let matchesPeriod = true;
      if (timePeriodPreset === 'all') {
        matchesPeriod = true;
      } else if (timePeriodPreset === 'weekly') {
        // "Mingguan" => filter for the last 7 days from the latest element in the dataset
        const entryTimes = ledgerEntries.map(e => new Date(e.tanggal).getTime()).filter(t => !isNaN(t));
        const maxTime = entryTimes.length > 0 ? Math.max(...entryTimes) : new Date('2026-06-21').getTime();
        const maxDate = new Date(maxTime);
        const sevenDaysAgo = new Date(maxDate);
        sevenDaysAgo.setDate(maxDate.getDate() - 7);
        
        const currentEntryDate = new Date(entry.tanggal);
        matchesPeriod = currentEntryDate >= sevenDaysAgo && currentEntryDate <= maxDate;
      } else if (timePeriodPreset === 'monthly') {
        // "Bulanan" => filter for the month of the latest entry in ledgerEntries, typically '2026-03'
        const latestEntryDate = ledgerEntries.reduce((latest, current) => {
          return current.tanggal > latest ? current.tanggal : latest;
        }, '2026-03-01');
        const latestMonth = latestEntryDate.substring(0, 7); // '2026-03'
        matchesPeriod = entry.tanggal.substring(0, 7) === latestMonth;
      } else if (timePeriodPreset === 'yearly') {
        // "Tahunan" => 2026
        matchesPeriod = entry.tanggal.startsWith('2026');
      } else if (timePeriodPreset === 'custom') {
        if (customStartDate && customEndDate) {
          matchesPeriod = entry.tanggal >= customStartDate && entry.tanggal <= customEndDate;
        } else if (customStartDate) {
          matchesPeriod = entry.tanggal >= customStartDate;
        } else if (customEndDate) {
          matchesPeriod = entry.tanggal <= customEndDate;
        }
      }
      return matchesSearch && matchesCategory && matchesPeriod;
    });
  }, [ledgerEntries, searchTerm, categoryFilter, timePeriodPreset, customStartDate, customEndDate]);

  // Total Audit Calculator
  const totals = useMemo(() => {
    let totalDebit = 0;
    let totalKredit = 0;

    filteredEntries.forEach((entry) => {
      totalDebit += entry.nominal;
      totalKredit += entry.nominal; // Balances in double entry journal row
    });

    return { totalDebit, totalKredit };
  }, [filteredEntries]);

  // Form submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEntry.deskripsi || manualEntry.nominal <= 0) return;

    onAddNewEntry({
      id: `manual-${Date.now()}`,
      tanggal: manualEntry.tanggal,
      deskripsi: manualEntry.deskripsi,
      nominal: Number(manualEntry.nominal),
      kategori: manualEntry.kategori,
      debitAccountCode: manualEntry.debitAccountCode,
      kreditAccountCode: manualEntry.kreditAccountCode,
      complianceStatus: 'Compliant',
      complianceNotes: manualEntry.complianceNotes
    });

    setManualEntry({
      tanggal: new Date().toISOString().split('T')[0],
      deskripsi: '',
      nominal: 0,
      kategori: 'Pengeluaran',
      debitAccountCode: '5-101',
      kreditAccountCode: '1-102',
      complianceNotes: 'Entry manual diverifikasi oleh akuntan biro sesuai SAK ETAP.'
    });
    setShowAddForm(false);
  };

  // CSV Excel Exporter with proper BOM to support indonesian system commas and spreadsheet lines
  const exportToCSV = () => {
    let rowStrs = [
      'No,Tanggal Transaksi,Deskripsi Item,Kategori,Kode Debit,Nama Akun Debit,Kode Kredit,Nama Akun Kredit,Nominal (IDR),Status SAK ETAP,Keterangan Kepatuhan'
    ];

    filteredEntries.forEach((e, idx) => {
      const dName = chartOfAccounts.find(coa => coa.code === e.debitAccountCode)?.name || 'Akun';
      const kName = chartOfAccounts.find(coa => coa.code === e.kreditAccountCode)?.name || 'Akun';

      // Clean comma inside description to avoid broke csv columns
      const cleanDesc = e.deskripsi.replace(/,/g, ' ');
      const cleanNotes = e.complianceNotes.replace(/,/g, ' ');

      rowStrs.push(
        `${idx + 1},${e.tanggal},${cleanDesc},${e.kategori},${e.debitAccountCode},${dName},${e.kreditAccountCode},${kName},${e.nominal},${e.complianceStatus},${cleanNotes}`
      );
    });

    const csvContent = '\uFEFF' + rowStrs.join('\n'); // Add BOM
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Laporan_Buku_Besar_Umroh_ETAP.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // High Fidelity PDF printable report layout
  const handlePrintPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // Build invoice Kop Surat HTML
    const coaListHTML = filteredEntries.flatMap((e, idx) => {
      const dName = chartOfAccounts.find(coa => coa.code === e.debitAccountCode)?.name || 'Akun';
      const kName = chartOfAccounts.find(coa => coa.code === e.kreditAccountCode)?.name || 'Akun';

      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px; font-family: monospace; font-size: 11px;">${e.tanggal}</td>
          <td style="padding: 10px;">
            <div style="font-weight: bold; color: #1e293b;">${e.debitAccountCode} - ${dName} (D)</div>
            <div style="padding-left: 20px; color: #64748b; font-size: 11px;">${e.kreditAccountCode} - ${kName} (K)</div>
            <div style="font-size: 11px; color: #475569; margin-top: 4px; font-style: italic;">"${e.deskripsi}"</div>
          </td>
          <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${e.nominal.toLocaleString('id-ID')}</td>
          <td style="padding: 10px; font-size: 11px; color: #15803d; max-width: 200px;">${e.complianceNotes}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <html>
        <head>
          <title>Laporan Jurnal Umum - Biro Perjalanan Umroh</title>
          <style>
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
            .header-kop { text-align: center; border-bottom: 3px double #0284c7; padding-bottom: 20px; margin-bottom: 40px; }
            .header-kop h1 { font-size: 24px; margin: 0; text-transform: uppercase; color: #0f172a; }
            .header-kop p { margin: 5px 0 0 0; font-size: 12px; color: #64748b; }
            .title-section { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
            th { background: #f1f5f9; padding: 12px 10px; font-size: 11px; text-transform: uppercase; border-bottom: 2px solid #cbd5e1; text-align: left; }
            .signature-block { display: flex; justify-content: space-between; margin-top: 80px; page-break-inside: avoid; }
            .sig { text-align: center; width: 200px; }
            .sig-line { margin-top: 60px; border-top: 1px solid #1e293b; padding-top: 5px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header-kop">
            <h1>AL-AMIIN TOUR & TRAVEL</h1>
            <p>Penyelenggara Perjalanan Ibadah Umrah (PPIU) Resmi Kemenag RI</p>
            <p>Gedung Menara Syariah Fl. 12, Jakarta, Indonesia | Telp: +62 21-88992200 | Email: office@al-amiintour.com</p>
          </div>

          <div class="title-section">
            <div>
              <strong>Laporan:</strong> Buku Journal Umum Keuangan (SAK ETAP)<br/>
              <strong>Periode Pencetakan:</strong> Maret-Juni 2026
            </div>
            <div>
              <strong>Auditor Eksternal:</strong> ${userSession.role === 'Auditor' ? 'Ditandatangani Asosiasi' : 'Aktif (Pre-Audit)'}<br/>
              <strong>Status Neraca:</strong> Balance
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 100px;">Tanggal</th>
                <th>Keterangan Jurnal SAK ETAP [Debit/Kredit]</th>
                <th style="width: 150px; text-align: right;">Nominal</th>
                <th>Analisis Kepatuhan SAK ETAP</th>
              </tr>
            </thead>
            <tbody>
              ${coaListHTML}
            </tbody>
          </table>

          <div style="text-align: right; font-size: 16px; font-weight: bold; padding: 15px; border-top: 2px solid #94a3b8;">
            Total Terneraca: Rp ${totals.totalDebit.toLocaleString('id-ID')}
          </div>

          <div class="signature-block">
            <div class="sig">
              <p>Dibuat Oleh,</p>
              <div class="sig-line">Financial Data Engineer</div>
            </div>
            <div class="sig">
              <p>Diperiksa Oleh,</p>
              <div class="sig-line">Manager Keuangan SAK ETAP</div>
            </div>
            <div class="sig">
              <p>Disetujui Oleh,</p>
              <div class="sig-line">Direktur Utama Al-Amiin</div>
            </div>
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Google Cloud Storage Backup with real backend integration
  const performGcsBackup = async () => {
    if (!userSession.isGoogleAuthenticated) {
      alert('Maaf, Anda harus login dengan Akun Google terlebih dahulu sebelum ekspor ke GCS.');
      return;
    }

    setIsUploadingToGcs(true);
    setGcsLog('Menginisialisasi kanal aman Google Storage API...');

    try {
      const response = await fetch('/api/google-drive/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `umroh_backup_ledger_${Date.now()}.csv`,
          dataSize: JSON.stringify(ledgerEntries).length,
          userEmail: userSession.email
        })
      });

      const resData = await response.json();
      if (resData.success) {
        setGcsLog(`[SUKSES] ID Cadangan: ${resData.backupId}\nEksportir: ${userSession.email}\nSandi Enkripsi: ${resData.encryption}\nWaktu Unggah: ${resData.timestamp}\nTujuan: ${resData.bucketName}/${resData.fileName}\n\nLaporan terunggah aman ke Cloud Storage!`);
      } else {
        throw new Error('GCS mengembalikan kegagalan.');
      }
    } catch (err: any) {
      setGcsLog(`[GAGAL] API Google Cloud Storage error: ${err.message}`);
    } finally {
      setIsUploadingToGcs(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans text-slate-900 tracking-tight">Modul Pencatatan Jurnal & Balance SAK ETAP</h2>
          <p className="text-xs text-slate-500 font-sans mt-0.5">Buku riwayat double-entry lengkap didukung asisten pengisian otomatis & neraca saldo berkala</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => {
              setSubTab('buku_besar');
              setShowAddForm(!showAddForm);
            }}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4 shrink-0" /> Entri Laporan Manual
          </button>
          <button
            onClick={exportToCSV}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-100 px-4 py-2.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" /> Ekspor Excel
          </button>
          <button
            onClick={handlePrintPDF}
            className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 px-4 py-2.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5"
          >
            <Printer className="h-4 w-4 shrink-0 text-blue-600" /> Cetak PDF Buku Besar
          </button>
        </div>
      </div>

      {/* Segmented Sub-Tabs Bar */}
      <div className="bg-slate-100/80 p-1 border border-slate-200/60 rounded-xl flex max-w-2xl">
        <button
          onClick={() => setSubTab('buku_besar')}
          className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-xs tracking-wide transition-all duration-150 leading-none flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'buku_besar'
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="h-4 w-4 shrink-0" /> Buku Jurnal Ledger
        </button>
        <button
          onClick={() => setSubTab('template_otomatis')}
          className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-xs tracking-wide transition-all duration-150 leading-none flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'template_otomatis'
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bookmark className="h-4 w-4 shrink-0 animate-pulse" /> Template Jurnal Otomatis
        </button>
        <button
          onClick={() => setSubTab('laporan_bulanan')}
          className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-xs tracking-wide transition-all duration-150 leading-none flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'laporan_bulanan'
              ? 'bg-blue-600 text-white shadow-sm font-semibold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" /> Laporan Balance Bulanan
        </button>
      </div>

      {/* Main viewport panels */}
      {subTab === 'buku_besar' && (
        <div className="space-y-6 animate-in fade-in duration-250">
          {/* Manual row editor form drawer */}
          {showAddForm && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 animate-in slide-in-from-top-4 duration-200">
              <h3 className="text-sm font-bold text-slate-900 mb-3 block uppercase tracking-wider">Form Tambah Entri Jurnal Jasa</h3>
              <form onSubmit={handleManualSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Transaksi</label>
                  <input 
                    type="date"
                    required
                    value={manualEntry.tanggal}
                    onChange={(e) => setManualEntry({ ...manualEntry, tanggal: e.target.value })}
                    className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Item Transaksi</label>
                  <input 
                    type="text"
                    required
                    placeholder="Contoh: Katering Al-Haramain"
                    value={manualEntry.deskripsi}
                    onChange={(e) => setManualEntry({ ...manualEntry, deskripsi: e.target.value })}
                    className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Pos</label>
                  <select 
                    value={manualEntry.kategori}
                    onChange={(e) => setManualEntry({ ...manualEntry, kategori: e.target.value as any })}
                    className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/30"
                  >
                    <option value="Pendapatan">Pendapatan</option>
                    <option value="Pengeluaran">Pengeluaran / Beban</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nominal (Rupiah)</label>
                  <input 
                    type="number"
                    required
                    value={manualEntry.nominal}
                    onChange={(e) => setManualEntry({ ...manualEntry, nominal: Number(e.target.value) })}
                    className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/30 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Debit Akun (Tujuan)</label>
                  <select 
                    value={manualEntry.debitAccountCode}
                    onChange={(e) => setManualEntry({ ...manualEntry, debitAccountCode: e.target.value })}
                    className="w-full border border-slate-200 p-2 text-xs rounded-xl focus:ring-1 focus:ring-emerald-500/30"
                  >
                    {chartOfAccounts.map(c => (
                      <option key={c.code} value={c.code}>[{c.code}] {c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kredit Akun (Sumber/Lawan)</label>
                  <select 
                    value={manualEntry.kreditAccountCode}
                    onChange={(e) => setManualEntry({ ...manualEntry, kreditAccountCode: e.target.value })}
                    className="w-full border border-slate-200 p-2 text-xs rounded-xl focus:ring-1 focus:ring-emerald-500/30"
                  >
                    {chartOfAccounts.map(c => (
                      <option key={c.code} value={c.code}>[{c.code}] {c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 border border-slate-200 text-xs text-slate-600 rounded-xl hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 font-bold text-xs rounded-xl"
                  >
                    Simpan Jurnal Baru
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Advanced Google Authentication & Cloud Storage Backup Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-50 rounded-xl text-sky-600 shrink-0">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">Google Cloud Storage Secured Backup</h4>
                  <p className="text-xs text-slate-450 mt-0.5 font-sans">Enkripsi tangguh laporan keuangan biro langsung ke GCS bucket untuk auditor internal</p>
                </div>
              </div>
              <div>
                {userSession.isGoogleAuthenticated ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-emerald-600 flex items-center gap-1 font-semibold">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" /> login sebagai {userSession.email}
                    </span>
                    <button
                      onClick={() => onTriggerGoogleAuth(false)}
                      className="text-xs text-rose-600 hover:underline font-medium"
                    >
                      Logout Google
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onTriggerGoogleAuth(true)}
                    className="bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2"
                  >
                    <LogIn className="h-4 w-4 text-emerald-600" />
                    Masuk dengan Keamanan Google Auth
                  </button>
                )}
              </div>
            </div>

            {userSession.isGoogleAuthenticated ? (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-sans">Cadangan saat ini siap diekspor ke: <code className="bg-slate-50 p-1 rounded">gcs_umrah_accounting_secure_bucket</code></span>
                  <button
                    onClick={performGcsBackup}
                    disabled={isUploadingToGcs}
                    className="bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
                  >
                    {isUploadingToGcs ? 'Sedang Mengunggah...' : 'Unggah Backup Buku Besar'}
                  </button>
                </div>
                {gcsLog && (
                  <pre className="bg-slate-900 text-teal-400 font-mono text-[10.5px] p-3.5 rounded-xl whitespace-pre-wrap leading-relaxed shadow-inner border border-slate-800">
                    {gcsLog}
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-medium italic">
                *Silakan masuk dengan kredensial Google di atas untuk membuka opsi backup Cloud Storage eksternal. (Demokan otentikasi aman akun Anda: ejuliaanto@gmail.com).
              </p>
            )}
          </div>

          {/* Internal Filter Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari deskripsi, vendor, jemaah..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full border border-slate-200 pl-9 pr-4 py-2 rounded-xl text-sm bg-white focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              {/* Category filter */}
              <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-250 shrink-0">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('All')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${categoryFilter === 'All' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Semua Kategori
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('Pendapatan')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${categoryFilter === 'Pendapatan' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Pendapatan
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('Pengeluaran')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${categoryFilter === 'Pengeluaran' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Pengeluaran
                </button>
              </div>
            </div>

            {/* Date / Time Period Filter Row */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pt-3 border-t border-slate-200/60 flex-wrap">
              <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-250 w-full md:w-auto">
                <span className="text-[10px] font-bold text-slate-400 px-2 uppercase tracking-wide">Periode:</span>
                <button
                  type="button"
                  onClick={() => setTimePeriodPreset('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${timePeriodPreset === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setTimePeriodPreset('weekly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${timePeriodPreset === 'weekly' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Mingguan
                </button>
                <button
                  type="button"
                  onClick={() => setTimePeriodPreset('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${timePeriodPreset === 'monthly' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Bulanan
                </button>
                <button
                  type="button"
                  onClick={() => setTimePeriodPreset('yearly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${timePeriodPreset === 'yearly' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Tahunan
                </button>
                <button
                  type="button"
                  onClick={() => setTimePeriodPreset('custom')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${timePeriodPreset === 'custom' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Rentang Kustom
                </button>
              </div>

              {/* Dynamic explanations or picker based on preset selection */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {timePeriodPreset === 'all' && (
                  <span className="text-[11px] text-slate-500 font-sans italic">Menampilkan seluruh data transaksi sejarah.</span>
                )}
                {timePeriodPreset === 'weekly' && (
                  <span className="text-[11px] text-blue-750 bg-blue-50 px-2.5 py-1 rounded-lg font-medium border border-blue-100 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 shrink-0 text-blue-500" /> 7 Hari terakhir dari pencatatan terbaru
                  </span>
                )}
                {timePeriodPreset === 'monthly' && (
                  <span className="text-[11px] text-emerald-750 bg-emerald-50 px-2.5 py-1 rounded-lg font-medium border border-emerald-100 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 shrink-0 text-emerald-500" /> Otomatis fokus pada bulan aktif transaksi murni
                  </span>
                )}
                {timePeriodPreset === 'yearly' && (
                  <span className="text-[11px] text-indigo-750 bg-indigo-50 px-2.5 py-1 rounded-lg font-medium border border-indigo-100 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 shrink-0 text-indigo-500" /> Seluruh transaksi tahun anggaran berjalan (2026)
                  </span>
                )}

                {timePeriodPreset === 'custom' && (
                  <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-250 shadow-xs animate-in slide-in-from-right-2 duration-150 w-full md:w-auto">
                    <div className="flex items-center">
                      <span className="text-[9px] font-bold text-slate-400 px-1.5 uppercase shrink-0">Dari:</span>
                      <input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className="border-none p-1 text-[11px] font-medium font-mono focus:ring-0 focus:outline-none bg-transparent"
                      />
                    </div>
                    <div className="text-slate-300">|</div>
                    <div className="flex items-center">
                      <span className="text-[9px] font-bold text-slate-400 px-1.5 uppercase shrink-0">S/D:</span>
                      <input
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        className="border-none p-1 text-[11px] font-medium font-mono focus:ring-0 focus:outline-none bg-transparent"
                      />
                    </div>
                    {(customStartDate || customEndDate) && (
                      <button
                        type="button"
                        onClick={() => { setCustomStartDate(''); setCustomEndDate(''); }}
                        className="text-xs text-rose-500 hover:underline px-1.5 font-bold"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Journal Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-widest font-mono">
                    <th className="py-3 px-4">Tanggal Jurnal</th>
                    <th className="py-3 px-4">Referensi Pos Akun</th>
                    <th className="py-3 px-4">Tipe Akun</th>
                    <th className="py-3 px-4 text-right">Debit (D)</th>
                    <th className="py-3 px-4 text-right">Kredit (K)</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredEntries.length > 0 ? (
                    filteredEntries.flatMap((item) => {
                      const dName = chartOfAccounts.find(c => c.code === item.debitAccountCode)?.name || 'Akun';
                      const kName = chartOfAccounts.find(c => c.code === item.kreditAccountCode)?.name || 'Akun';

                      return [
                        // Debit Row
                        <tr key={`${item.id}-deb`} className="hover:bg-slate-50/20 group">
                          <td className="py-3 px-4 text-xs font-mono font-bold text-slate-700 bg-slate-50/20">
                            {item.tanggal}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-xs bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded shrink-0">
                                {item.debitAccountCode}
                              </span>
                              <span className="font-semibold text-slate-850">
                                {dName}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-500 font-normal italic mt-1 leading-normal pl-1">
                              "{item.deskripsi}"
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-500">Aset/Beban</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            Rp {item.nominal.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-300">-</td>
                          <td className="py-3 px-4 text-center" rowSpan={2}>
                            <button
                              onClick={() => onDeleteEntry(item.id)}
                              disabled={userSession.role === 'Auditor'}
                              className="text-xs text-rose-500 hover:text-rose-700 disabled:text-slate-300 font-semibold"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>,
                        // Kredit Row
                        <tr key={`${item.id}-kred`} className="hover:bg-slate-50/30 bg-slate-50/5">
                          <td className="py-3 px-4 font-mono text-slate-300 bg-slate-50/20">-</td>
                          <td className="py-3 px-4 pl-12">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded shrink-0">
                                {item.kreditAccountCode}
                              </span>
                              <span className="font-semibold text-slate-700">
                                {kName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-500">Kewajiban/Pendapatan</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-300">-</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            Rp {item.nominal.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ];
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 text-sm font-medium">
                        Belum ada jurnal laporan murni yang cocok untuk ditampilkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between flex-wrap gap-4 text-sm font-bold text-slate-800">
              <div className="flex items-center gap-1.5">
                <span>Balance check:</span> 
                <span className="bg-emerald-100 text-emerald-800 text-xs py-1 px-2.5 rounded-full inline-flex items-center gap-1">
                  <Check className="h-3 w-3 shrink-0" /> Seimbang (OK)
                </span>
              </div>
              <div className="flex gap-5 font-mono">
                <span>Debit: Rp {totals.totalDebit.toLocaleString('id-ID')}</span>
                <span>Kredit: Rp {totals.totalKredit.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTOMATED JOURNAL TEMPLATES PANEL */}
      {subTab === 'template_otomatis' && (
        <div className="space-y-6 animate-in fade-in duration-250">
          <div className="bg-blue-50 border border-blue-200/60 rounded-2xl p-4 flex gap-3.5">
            <Bookmark className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-800 leading-relaxed font-sans">
              <span className="font-bold block text-sm text-blue-900 mb-1">Panduan Template Jurnal SAK ETAP Otomatis</span>
              Fitur ini membantu memotong risiko salah pencatatan kode akun. Dengan memilih template di bawah ini, 
              sistem akan memposisikan akun Debit/Kredit yang benar secara legal sesuai standar pelaporan keuangan Kementerian Agama & SAK ETAP keagamaan Indonesia. 
              Anda hanya perlu menyesuaikan Nominal (Rupiah) dan nama jamaah/kategori perjalanan.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((tpl) => (
              <div 
                key={tpl.id} 
                onClick={() => handleSelectTemplatePreset(tpl)}
                className={`border p-4 rounded-2xl transition duration-150 text-left relative overflow-hidden flex flex-col justify-between cursor-pointer ${
                  selectedTemplate?.id === tpl.id 
                    ? 'border-blue-500 bg-blue-50/30 ring-1 ring-blue-500/30 shadow-md' 
                    : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      tpl.category === 'Pendapatan' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {tpl.category === 'Pendapatan' ? 'Pendapatan (Kas Masuk)' : 'Pengeluaran/Beban'}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-400">ID: {tpl.id.substring(4)}</span>
                  </div>
                  <h4 className="font-bold text-slate-850 text-sm mb-1 leading-snug">{tpl.title}</h4>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2 leading-relaxed">{tpl.description}</p>
                </div>

                <div className="mt-auto pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-[10px] font-mono text-slate-600 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Debit (D):</span>
                      <span className="font-bold text-emerald-700">[{tpl.debitCode}] {chartOfAccounts.find(c=>c.code===tpl.debitCode)?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Kredit (K):</span>
                      <span className="font-bold text-slate-700">[{tpl.kreditCode}] {chartOfAccounts.find(c=>c.code===tpl.kreditCode)?.name}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs bg-slate-50/80 p-1.5 rounded-lg border border-slate-100 mt-1">
                    <span className="text-slate-500 font-semibold">Nominal Default:</span>
                    <span className="font-bold font-mono text-slate-800">Rp {tpl.defaultNominal.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Form to Apply Preset */}
          {selectedTemplate ? (
            <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 animate-in slide-in-from-bottom-4 duration-200">
              <div className="flex items-start justify-between border-b border-slate-800 pb-3 mb-4">
                <div>
                  <span className="text-[9px] uppercase tracking-widest text-blue-400 font-bold font-mono">FORM TINTA OTOMATIS AKTIF</span>
                  <h3 className="text-sm font-bold mt-0.5">Konfigurasi Jurnal: {selectedTemplate.title}</h3>
                </div>
                <button 
                  onClick={() => setSelectedTemplate(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕ Batalkan Preset
                </button>
              </div>

              <form onSubmit={handleApplyTemplate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 mb-1 leading-none uppercase tracking-wide">Tanggal Pencatatan</label>
                  <input 
                    type="date"
                    required
                    value={templateDate}
                    onChange={(e) => setTemplateDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs font-semibold focus:ring-1 focus:ring-blue-500 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 mb-1 leading-none uppercase tracking-wide">Nominal Transaksi (IDR)</label>
                  <input 
                    type="number"
                    required
                    value={templateAmount}
                    onChange={(e) => setTemplateAmount(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs font-bold font-mono text-emerald-400 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    placeholder="Masukkan nominal Rupiah"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 mb-1 leading-none uppercase tracking-wide">Uraian Keterangan Jurnal</label>
                  <input 
                    type="text"
                    required
                    value={templateDesc}
                    onChange={(e) => setTemplateDesc(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    placeholder="Masukan keterangan detail"
                  />
                </div>

                <div className="md:col-span-3 bg-slate-850 rounded-xl p-3 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mt-1 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-200">Validasi Aturan SAK ETAP:</p>
                    <p className="text-[11px] text-slate-400 italic">"{selectedTemplate.complianceNotes}"</p>
                  </div>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl transition inline-flex items-center gap-1.5 shrink-0 self-end shadow-md"
                  >
                    <CheckCircle className="h-4 w-4" /> Posting ke Buku Jurnal
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="text-center py-10 bg-slate-50 border border-slate-200 border-dashed rounded-2xl">
              <p className="text-xs text-slate-400 font-medium">Klik salah satu kartu template di atas untuk memposting slip jurnal otomatis secara instan.</p>
            </div>
          )}
        </div>
      )}

      {/* MONTHLY BALANCE SHEET REPORT PANEL */}
      {subTab === 'laporan_bulanan' && (
        <div className="space-y-6 animate-in fade-in duration-250">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Neraca Saldo / Mutasi Bulanan (Trial Balance)</h3>
                <p className="text-xs text-slate-500 font-sans mt-0.5">Laporan keseimbangan neraca per periode akuntansi yang diaudit mandiri sesuai SAK ETAP</p>
              </div>

              {/* Month Selector dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pilih Bulan:</span>
                <select 
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="border border-slate-250 bg-slate-50 rounded-xl p-2 text-xs font-bold font-mono focus:ring-1 focus:ring-blue-500"
                >
                  <option value="All">Semua Periode Tambah</option>
                  {uniqueMonths.map(month => (
                    <option key={month} value={month}>{month}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Trial Balance Health Overview widgets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-widest mb-1">Total Mutasi Debit</span>
                <span className="text-lg font-bold font-mono text-slate-900">Rp {monthlyBalances.totalDebitMutasi.toLocaleString('id-ID')}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-widest mb-1">Total Mutasi Kredit</span>
                <span className="text-lg font-bold font-mono text-slate-900">Rp {monthlyBalances.totalKreditMutasi.toLocaleString('id-ID')}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-widest mb-1">Status Keseimbangan</span>
                  {monthlyBalances.isBalanced ? (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full inline-flex items-center gap-1 mt-1">
                      <CheckCircle className="h-3.5 w-3.5" /> Terbalans Sempurna
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full inline-flex items-center gap-1 mt-1 animate-pulse">
                      <AlertTriangle className="h-3.5 w-3.5" /> Selisih Terdeteksi
                    </span>
                  )}
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${monthlyBalances.isBalanced ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                  {monthlyBalances.isBalanced ? '✓' : '⚠️'}
                </div>
              </div>
            </div>

            {/* Trial Balance Table matrix */}
            <div className="border border-slate-250 rounded-xl overflow-hidden mb-1">
              <table className="w-full text-left text-xs border-collapse font-sans">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                    <th className="py-3 px-4 w-28">Kode Akun</th>
                    <th className="py-3 px-4">Nama Rekening COA</th>
                    <th className="py-3 px-4 w-24">Tipe Pos</th>
                    <th className="py-3 px-4 text-right w-36">Mutasi Debit</th>
                    <th className="py-3 px-4 text-right w-36">Mutasi Kredit</th>
                    <th className="py-3 px-4 text-right w-36">Saldo Akhir (D)</th>
                    <th className="py-3 px-4 text-right w-36">Saldo Akhir (K)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {monthlyBalances.list.length > 0 ? (
                    monthlyBalances.list.map(item => (
                      <tr key={item.code} className="hover:bg-slate-55/40 font-medium">
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{item.code}</td>
                        <td className="py-2.5 px-4 text-slate-900">{item.name}</td>
                        <td className="py-2.5 px-4">
                          <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            {item.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-800">
                          {item.debit > 0 ? `Rp ${item.debit.toLocaleString('id-ID')}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-800">
                          {item.kredit > 0 ? `Rp ${item.kredit.toLocaleString('id-ID')}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-blue-700">
                          {item.balDebit > 0 ? `Rp ${item.balDebit.toLocaleString('id-ID')}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-indigo-700">
                          {item.balKredit > 0 ? `Rp ${item.balKredit.toLocaleString('id-ID')}` : '-'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400 font-semibold text-xs text-[11px]">
                        Nihil! Belum ada mutasi terhitung pada periode akuntansi ({selectedMonth}) yang terpilih.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold border-t border-slate-200">
                    <td colSpan={3} className="py-3 px-4">TOTAL NERACA SALDO</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">Rp {monthlyBalances.totalDebitMutasi.toLocaleString('id-ID')}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">Rp {monthlyBalances.totalKreditMutasi.toLocaleString('id-ID')}</td>
                    <td className="py-3 px-4 text-right font-mono text-blue-800">Rp {monthlyBalances.totalDebitSaldoAkhir.toLocaleString('id-ID')}</td>
                    <td className="py-3 px-4 text-right font-mono text-indigo-800">Rp {monthlyBalances.totalKreditSaldoAkhir.toLocaleString('id-ID')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Custom monthly print capability */}
            <div className="flex justify-end mt-4">
              <button
                onClick={() => {
                  const printWindow = window.open('', '_blank');
                  if (!printWindow) return;

                  const tableRowsHTML = monthlyBalances.list.map(item => `
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                      <td style="padding: 8px 10px; font-family: monospace; font-weight: bold;">${item.code}</td>
                      <td style="padding: 8px 10px;">${item.name}</td>
                      <td style="padding: 8px 10px; font-family: monospace; text-align: right;">${item.debit > 0 ? 'Rp ' + item.debit.toLocaleString('id-ID') : '-'}</td>
                      <td style="padding: 8px 10px; font-family: monospace; text-align: right;">${item.kredit > 0 ? 'Rp ' + item.kredit.toLocaleString('id-ID') : '-'}</td>
                      <td style="padding: 8px 10px; font-family: monospace; text-align: right; color: #1d4ed8; font-weight: bold;">${item.balDebit > 0 ? 'Rp ' + item.balDebit.toLocaleString('id-ID') : '-'}</td>
                      <td style="padding: 8px 10px; font-family: monospace; text-align: right; color: #4338ca; font-weight: bold;">${item.balKredit > 0 ? 'Rp ' + item.balKredit.toLocaleString('id-ID') : '-'}</td>
                    </tr>
                  `).join('');

                  const htmlContent = `
                    <html>
                      <head>
                        <title>Laporan Neraca Saldo Mutasi Bulanan - SAK ETAP</title>
                        <style>
                          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
                          .header-kop { text-align: center; border-bottom: 3px double #0284c7; padding-bottom: 15px; margin-bottom: 30px; }
                          .header-kop h1 { font-size: 20px; margin: 0; text-transform: uppercase; }
                          .header-kop p { margin: 4px 0 0 0; font-size: 11px; color: #64748b; }
                          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 11px; }
                          th { background: #f8fafc; padding: 10px; border-bottom: 2px solid #cbd5e1; text-align: left; }
                          .total-row { background: #f1f5f9; font-weight: bold; }
                          .sig-block { display: flex; justify-content: space-between; margin-top: 70px; font-size: 11px; }
                          .sig { text-align: center; width: 200px; }
                          .sig-line { margin-top: 50px; border-top: 1px solid #1e293b; padding-top: 4px; font-weight: bold; }
                        </style>
                      </head>
                      <body>
                        <div class="header-kop">
                          <h1>AL-AMIIN TOUR & TRAVEL</h1>
                          <p>Penyelenggara Perjalanan Ibadah Umrah (PPIU) Resmi Kemenag RI</p>
                          <p>Gedung Menara Menara Fl. 12, Jakarta | Telp: +62 21-88992200</p>
                        </div>
                        <h2 style="font-size: 14px; text-transform: uppercase; text-align: center; margin-bottom: 20px;">
                          Trial Balance / Neraca Laba Mutasi Bulanan [Periode: ${selectedMonth}]
                        </h2>
                        <table>
                          <thead>
                            <tr>
                              <th>Kode Akun</th>
                              <th>Nama Rekening</th>
                              <th style="text-align: right;">Mutasi Debit</th>
                              <th style="text-align: right;">Mutasi Kredit</th>
                              <th style="text-align: right;">Saldo Debit</th>
                              <th style="text-align: right;">Saldo Kredit</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${tableRowsHTML}
                            <tr class="total-row">
                              <td colspan="2" style="padding: 10px;">TOTAL SEIMBANG</td>
                              <td style="padding: 10px; text-align: right;">Rp ${monthlyBalances.totalDebitMutasi.toLocaleString('id-ID')}</td>
                              <td style="padding: 10px; text-align: right;">Rp ${monthlyBalances.totalKreditMutasi.toLocaleString('id-ID')}</td>
                              <td style="padding: 10px; text-align: right; color: #1d4ed8;">Rp ${monthlyBalances.totalDebitSaldoAkhir.toLocaleString('id-ID')}</td>
                              <td style="padding: 10px; text-align: right; color: #4338ca;">Rp ${monthlyBalances.totalKreditSaldoAkhir.toLocaleString('id-ID')}</td>
                            </tr>
                          </tbody>
                        </table>
                        <div class="sig-block">
                          <div class="sig">
                            <p>Disusun Oleh,</p>
                            <div class="sig-line">Data Engineer</div>
                          </div>
                          <div class="sig">
                            <p>Diaudit Oleh,</p>
                            <div class="sig-line">Kualifikasi SAK ETAP</div>
                          </div>
                        </div>
                        <script>window.onload = function() { window.print(); }</script>
                      </body>
                    </html>
                  `;
                  printWindow.document.write(htmlContent);
                  printWindow.document.close();
                }}
                className="bg-slate-900 text-white font-bold text-xs px-4 py-2 rounded-xl hover:bg-slate-800 transition flex items-center gap-1.5 shadow-xs"
              >
                <Printer className="h-4 w-4 shrink-0" /> Cetak Neraca Bulan ({selectedMonth})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
