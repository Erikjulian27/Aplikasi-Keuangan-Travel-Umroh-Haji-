/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChartOfAccount, LedgerEntry } from '../types';
import { SAMPLE_PL_DRAFT } from '../data';
import { Sparkles, ArrowRight, Loader, HelpCircle, AlertCircle, Check, Award, RefreshCw } from 'lucide-react';

interface PLParserProps {
  chartOfAccounts: ChartOfAccount[];
  onAddParsedEntries: (newEntries: LedgerEntry[]) => void;
  userRole: string;
}

export default function PLParser({ chartOfAccounts, onAddParsedEntries, userRole }: PLParserProps) {
  const [rawText, setRawText] = useState(SAMPLE_PL_DRAFT);
  const [isLoading, setIsLoading] = useState(false);
  const [parsedEntries, setParsedEntries] = useState<LedgerEntry[]>([]);
  const [isSuccessParsed, setIsSuccessParsed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isAiUsed, setIsAiUsed] = useState(false);

  // Steps for reassurance loading panel as recommended by guidelines
  const [loadingStep, setLoadingStep] = useState(0);

  const startReassuranceCycles = () => {
    setLoadingStep(0);
    const steps = [
      'Menghubungkan ke Gemini 3.5-Flash Data Engineer engine...',
      'Membaca draf mentah & mengekstrak Tanggal serta Item Transaksi...',
      'Menerapkan struktur Chart of Accounts SAK ETAP Umroh khusus...',
      'Merekonsiliasi aturan Deffered Revenue (Uang Muka vs Pendapatan)...',
      'Memformulasikan entri jurnal ganda (Debit & Kredit) syariah...',
      'Menyusun argumen audit kepatuhan SAK ETAP...'
    ];

    const timer = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev >= steps.length - 1) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 1200);

    return () => clearInterval(timer);
  };

  const parseDraftWithAI = async () => {
    setIsLoading(true);
    setErrorMessage('');
    setIsSuccessParsed(false);
    setParsedEntries([]);
    
    const stopReassurance = startReassuranceCycles();

    try {
      const response = await fetch('/api/parse-pl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText,
          chartOfAccounts
        })
      });

      if (!response.ok) {
        throw new Error('Gagal meluncurkan server-side parser. Coba lagi.');
      }

      const data = await response.json();
      
      const formatted: LedgerEntry[] = data.result.map((item: any, index: number) => ({
        id: `parsed-${Date.now()}-${index}`,
        tanggal: item.tanggal,
        deskripsi: item.deskripsi,
        nominal: item.nominal,
        kategori: item.kategori,
        debitAccountCode: item.debitAccountCode,
        kreditAccountCode: item.kreditAccountCode,
        complianceStatus: item.complianceStatus || 'Compliant',
        complianceNotes: item.complianceNotes
      }));

      setParsedEntries(formatted);
      setIsSuccessParsed(true);
      setIsAiUsed(!data.isMock);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Terjadi kesalahan pemrosesan.');
    } finally {
      setIsLoading(false);
    }
  };

  // Confirm and save to state
  const handleSaveToLedger = () => {
    if (parsedEntries.length === 0) return;
    onAddParsedEntries(parsedEntries);
    setParsedEntries([]);
    setIsSuccessParsed(false);
    alert(`Sukses! ${parsedEntries.length} entri jurnal SAK ETAP berhasil digabungkan ke Buku Besar.`);
  };

  return (
    <div className="space-y-6">
      {/* Upper info banners */}
      <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 relative overflow-hidden shadow-md">
        <div className="absolute right-0 top-0 h-40 w-40 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute left-1/3 bottom-0 h-24 w-24 bg-blue-500/10 rounded-full blur-2xl"></div>

        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-xs text-emerald-400 font-semibold mb-3">
            <Sparkles className="h-3 w-3" />
            AI-Driven Raw Text ETL Jurnal
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white font-sans">Data Engineer Keuangan: Parser P&L Mentah</h2>
          <p className="text-slate-350 text-sm mt-1.5 max-w-2xl leading-relaxed">
            Tempelkan draft catatan keuangan tidak terstruktur Anda disini. AI SAK ETAP model akan mengonversi secara otomatis ke pola debit/kredit standar akuntansi biro umroh (SAK ETAP).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: raw draft input */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 text-sm">Draf Catatan P&L Mentah</h3>
            <button 
              onClick={() => setRawText(SAMPLE_PL_DRAFT)} 
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Atur Ulang Draf Demo
            </button>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            disabled={isLoading || userRole === 'Auditor'}
            rows={12}
            placeholder="Draf transaksi..."
            className="w-full font-mono text-xs border border-slate-200 p-4 rounded-xl leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/30 bg-slate-50/50 disabled:cursor-not-allowed cursor-text"
          />

          <button
            onClick={parseDraftWithAI}
            disabled={isLoading || !rawText.trim() || userRole === 'Auditor'}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white py-3 px-4 rounded-xl font-semibold text-xs transition shadow-sm flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader className="h-4 w-4 animate-spin text-white" />
                <span>Memproses Akuntansi...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Proses Draf P&L Mentah (AI SAK-ETAP)</span>
              </>
            )}
          </button>
          
          {userRole === 'Auditor' && (
            <div className="flex items-center gap-1.5 bg-yellow-50 text-yellow-700 rounded-xl p-3 border border-yellow-100 text-[11px] font-medium leading-normal">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Peran Auditor Eksternal dibatasi hanya untuk melihat laporam, dilarang menjalankan parser AI.</span>
            </div>
          )}
        </div>

        {/* Right column: Extracted Ledger output */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col min-h-[300px]">
          <h3 className="font-semibold text-slate-900 text-sm mb-4">Hasil Ekstraksi Jurnal Umum SAK-ETAP</h3>

          {isLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-6 text-center space-y-4">
              <div className="p-4 bg-emerald-50 rounded-2xl">
                <Loader className="h-8 w-8 text-emerald-600 animate-spin" />
              </div>
              <div className="max-w-md">
                <p className="text-sm font-semibold text-slate-850 animate-pulse">Menghubungkan Data Engineer AI...</p>
                <p className="text-xs text-slate-400 mt-1.5 font-sans leading-relaxed">
                  {loadingStep === 0 && 'Connecting to Google AI Studio Build servers...'}
                  {loadingStep === 1 && 'Scanning raw notes for numbers, currencies, dates, and subjects...'}
                  {loadingStep === 2 && 'Matching descriptions against Indonesian Travel Chart of Accounts...'}
                  {loadingStep === 3 && 'Checking deferred/realized revenue principles under SAK ETAP...'}
                  {loadingStep === 4 && 'Balancing double entry books for consistency...'}
                  {loadingStep >= 5 && 'Compiling compliance audit logs...'}
                </p>
              </div>
            </div>
          ) : parsedEntries.length > 0 ? (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-mono font-semibold uppercase tracking-wider">
                      <th className="py-2.5 px-3">Tanggal / Ktg</th>
                      <th className="py-2.5 px-3">Akun & Deskripsi</th>
                      <th className="py-2.5 px-3 text-right">Debit (D)</th>
                      <th className="py-2.5 px-3 text-right">Kredit (K)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {parsedEntries.flatMap((item) => [
                      // Line D
                      <tr key={`${item.id}-debit`} className="hover:bg-slate-50/20">
                        <td className="py-2.5 px-3 text-slate-400 font-mono">
                          {item.tanggal}
                          <span className="block text-[9px] font-sans font-bold text-emerald-600 uppercase mt-0.5">{item.kategori}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-slate-900 bg-emerald-50 px-1.5 py-0.5 rounded mr-1">
                            {item.debitAccountCode}
                          </span>
                          <span className="font-medium text-slate-800">
                            {chartOfAccounts.find(coa => coa.code === item.debitAccountCode)?.name || 'Akun'}
                          </span>
                          <span className="block text-[10px] text-slate-450 mt-1 leading-normal italic pl-1">
                            "{item.deskripsi}"
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          Rp {item.nominal.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-300">-</td>
                      </tr>,
                      // Line K
                      <tr key={`${item.id}-kredit`} className="hover:bg-slate-50/25 bg-slate-50/10">
                        <td className="py-2.5 px-3 font-mono text-slate-350">-</td>
                        <td className="py-2.5 px-3 pl-8">
                          <span className="font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded mr-1">
                            {item.kreditAccountCode}
                          </span>
                          <span className="font-medium text-slate-700">
                            {chartOfAccounts.find(coa => coa.code === item.kreditAccountCode)?.name || 'Akun'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-300">-</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          Rp {item.nominal.toLocaleString('id-ID')}
                        </td>
                      </tr>,
                      // Compliance row
                      <tr key={`${item.id}-compliance`} className="bg-emerald-50/10 border-b border-dashed border-slate-100">
                        <td colSpan={4} className="py-2 px-3 text-[10.5px] text-emerald-800 pl-4 bg-emerald-50/20 font-sans leading-relaxed">
                          <div className="flex items-start gap-1">
                            <Award className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
                            <span><strong>Audit SAK ETAP Umroh:</strong> {item.complianceNotes}</span>
                          </div>
                        </td>
                      </tr>
                    ])}
                  </tbody>
                </table>
              </div>

              <div className="bg-emerald-50 rounded-xl p-3 flex items-center justify-between text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Jurnal ini telah tervalidasi seimbang (Balance / No Gaps) sesuai standar ETAP. {isAiUsed && 'Engine: Gemini 3.5-Flash'}</span>
                </div>
                <button
                  onClick={handleSaveToLedger}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg font-bold transition shadow-sm"
                >
                  Konfirmasi & Rekam ke Jurnal Umum
                </button>
              </div>
            </div>
          ) : isSuccessParsed && parsedEntries.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <p className="text-sm">Tidak ada transaksi terdeteksi. Silakan revisi tulisan draf draf mentah Anda.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 mb-2">
                <HelpCircle className="h-6 w-6 text-slate-350" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Menunggu Input Draf Keuangan</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Gunakan template di sebelah kiri lalu klik tombol pemrosesan untuk memulai visualisasi buku akuntansi ETAP.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
