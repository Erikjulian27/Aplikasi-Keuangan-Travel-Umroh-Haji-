/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ClientInvoice, SyncLog } from '../types';
import { Network, Send, RefreshCw, Plus, ShieldCheck, Mail, MessageSquare, PlusCircle, Check, Loader, FileText, AlertTriangle, ExternalLink } from 'lucide-react';

interface PaperIdSyncProps {
  clientInvoices: ClientInvoice[];
  syncLogs: SyncLog[];
  onAddInvoice: (newInv: ClientInvoice) => void;
  onUpdateInvoice: (updatedInv: ClientInvoice) => void;
  onAddSyncLog: (newLog: SyncLog) => void;
}

export default function PaperIdSync({ clientInvoices, syncLogs, onAddInvoice, onUpdateInvoice, onAddSyncLog }: PaperIdSyncProps) {
  // Sync credential settings states
  const [paperApiToken, setPaperApiToken] = useState('demo_token_paper_id_sak_etap_2026_9078');
  const [paperClientId, setPaperClientId] = useState('cli_umrah_travel_amiin_prod');
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // New Invoice Form state
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [newInvoice, setNewInvoice] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    packageName: 'Umroh Regular Gold Ramadan (10 Pax)',
    amount: 250000000,
    pendingAmount: 250000000,
    dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // H+10
  });

  // Action status storage
  const [activeRemindedId, setActiveRemindedId] = useState<string | null>(null);
  const [activeSyncId, setActiveSyncId] = useState<string | null>(null);
  const [digitalReceipts, setDigitalReceipts] = useState<Record<string, { syncId: string; url: string; msg: string }>>({});

  const handleAddNewInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvoice.clientName || newInvoice.amount <= 0) return;

    onAddInvoice({
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV/UMR/2603/00${clientInvoices.length + 1}`,
      clientName: newInvoice.clientName,
      clientEmail: newInvoice.clientEmail,
      clientPhone: newInvoice.clientPhone,
      packageName: newInvoice.packageName,
      amount: Number(newInvoice.amount),
      pendingAmount: Number(newInvoice.pendingAmount),
      dueDate: newInvoice.dueDate,
      status: Number(newInvoice.pendingAmount) === 0 ? 'Lunas' :
              Number(newInvoice.pendingAmount) === Number(newInvoice.amount) ? 'Belum Bayar' : 'Sisa Pembayaran',
      remindedCount: 0
    });

    onAddSyncLog({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      service: 'Paper.id',
      action: 'Create Invoice',
      status: 'Success',
      message: `Berhasil mendaftarkan draf invoice baru untuk ${newInvoice.clientName}.`,
      operator: 'Data Engineer Keuangan'
    });

    setNewInvoice({
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      packageName: 'Umroh Regular Gold Ramadan (10 Pax)',
      amount: 250000000,
      pendingAmount: 250000000,
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    });
    setShowInvoiceForm(false);
  };

  // Synchronize an invoice through server simulation with Paper.id REST APIs
  const handleSyncInvoiceWithPaperId = async (inv: ClientInvoice) => {
    setActiveSyncId(inv.id);
    
    try {
      const response = await fetch('/api/paper-id/sync-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: inv.invoiceNumber,
          clientName: inv.clientName,
          amount: inv.amount,
          packageName: inv.packageName,
          status: inv.status
        })
      });

      const data = await response.json();
      if (data.success) {
        setDigitalReceipts(prev => ({
          ...prev,
          [inv.id]: {
            syncId: data.syncId,
            url: data.digitalPaymentUrl,
            msg: data.message
          }
        }));

        onAddSyncLog({
          id: `log-sync-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          service: 'Paper.id',
          action: 'Sync Payment Gateway',
          status: 'Success',
          message: `Sukses menjalin tautan invoice ${inv.invoiceNumber} di gerbang Paper.id. ID Sinkronisasi: ${data.syncId}`,
          operator: 'System Integration'
        });
      }
    } catch (err: any) {
      alert(`Sinkronisasi Paper.id bermasalah: ${err.message}`);
    } finally {
      setActiveSyncId(null);
    }
  };

  // Trigger automated client payment reminders simulating email and Whatsapp blast APIs
  const handleTriggerPaymentReminder = async (inv: ClientInvoice) => {
    setActiveRemindedId(inv.id);

    // Calculate delay days to due date
    const dueTime = new Date(inv.dueDate).getTime();
    const currTime = Date.now();
    const delayDays = Math.max(1, Math.ceil((dueTime - currTime) / (1000 * 60 * 60 * 24)));

    try {
      const response = await fetch('/api/remind-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: inv.clientName,
          phone: inv.clientPhone,
          amountPending: inv.pendingAmount,
          delayDays,
          packageName: inv.packageName
        })
      });

      const data = await response.json();
      if (data.success) {
        // Increment count and set last date in state
        const updated: ClientInvoice = {
          ...inv,
          remindedCount: inv.remindedCount + 1,
          lastRemindedDate: new Date().toISOString().split('T')[0]
        };
        onUpdateInvoice(updated);

        onAddSyncLog({
          id: `log-notif-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          service: 'System',
          action: 'Reminder Blast',
          status: 'Success',
          message: `Notifikasi Blast H-${delayDays} terkirim ke ${inv.clientName} (${inv.clientPhone}). Ref: ${data.notificationId}`,
          operator: 'Keuangan Biro'
        });

        alert(`Notifikasi pengingat pembayaran sukses diluncurkan!\n\nPesan terkirim ke: ${inv.clientName} (${inv.clientPhone})\n\nDetail: ${data.messageTemplate}`);
      }
    } catch (err: any) {
      alert(`Gagal melayangkan notifikasi pengingat: ${err.message}`);
    } finally {
      setActiveRemindedId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans text-slate-900 tracking-tight">Konektivitas Invoice & Notifikasi (Paper.id)</h2>
          <p className="text-xs text-slate-500 font-sans mt-0.5">Penagihan digital terpadu jemaah umroh dan pengingat pembayaran otomatis</p>
        </div>
        <button
          onClick={() => setShowInvoiceForm(!showInvoiceForm)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-medium text-xs transition duration-150 flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Plus className="h-4 w-4 shrink-0" /> Buat Invoice Jemaah Baru
        </button>
      </div>

      {/* API Credential and Settings Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Network className="h-5 w-5 text-emerald-600 shrink-0" />
          <h4 className="font-semibold text-slate-900 text-sm">Paper.id REST API Integration Configuration</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Paper.id API Client ID</label>
            <input
              type="password"
              value={paperClientId}
              onChange={(e) => setPaperClientId(e.target.value)}
              className="w-full border border-slate-200 p-2 text-xs rounded-xl font-mono focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">X-API-TOKEN / Bearer Secret</label>
            <input
              type="password"
              value={paperApiToken}
              onChange={(e) => setPaperApiToken(e.target.value)}
              className="w-full border border-slate-200 p-2 text-xs rounded-xl font-mono focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between font-sans text-[11px] text-slate-450">
          <p className="flex items-center gap-1">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> API sandboxed & authenticated securely. Payment gateway and virtual accounts generation enabled.
          </p>
          <button 
            type="button"
            className="text-emerald-600 font-bold hover:underline"
          >
            Tes Koneksi Ke Klien
          </button>
        </div>
      </div>

      {/* New Invoice Form */}
      {showInvoiceForm && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 animate-in slide-in-from-top-4 duration-150">
          <h4 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wider">Form Tambah Invoice Jemaah</h4>
          <form onSubmit={handleAddNewInvoiceSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Jemaah</label>
              <input
                type="text"
                required
                placeholder="Contoh: Bpk Sutarman"
                value={newInvoice.clientName}
                onChange={(e) => setNewInvoice({ ...newInvoice, clientName: e.target.value })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Aktif</label>
              <input
                type="email"
                required
                placeholder="sutarman@gmail.com"
                value={newInvoice.clientEmail}
                onChange={(e) => setNewInvoice({ ...newInvoice, clientEmail: e.target.value })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">No. HP / WhatsApp (Indonesia)</label>
              <input
                type="text"
                required
                placeholder="0812xxxxxxxx"
                value={newInvoice.clientPhone}
                onChange={(e) => setNewInvoice({ ...newInvoice, clientPhone: e.target.value })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pilihan Paket Wisata/Umroh</label>
              <select
                value={newInvoice.packageName}
                onChange={(e) => setNewInvoice({ ...newInvoice, packageName: e.target.value })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20"
              >
                <option value="Umroh Regular Gold Ramadan (10 Pax)">Umroh Regular Gold Ramadan (10 Pax)</option>
                <option value="Paket Umroh Plus Turki (2 Pax)">Paket Umroh Plus Turki (2 Pax)</option>
                <option value="Umroh Premium VVIP Saudia Airlines (4 Pax)">Umroh Premium VVIP Saudia Airlines (4 Pax)</option>
                <option value="Paket Haji Furoda Premium 2026">Paket Haji Furoda Premium 2026</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Biaya Paket (IDR)</label>
              <input
                type="number"
                required
                value={newInvoice.amount}
                onChange={(e) => setNewInvoice({ ...newInvoice, amount: Number(e.target.value), pendingAmount: Number(e.target.value) })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sisa Tagihan Belum Bayar (IDR)</label>
              <input
                type="number"
                required
                value={newInvoice.pendingAmount}
                onChange={(e) => setNewInvoice({ ...newInvoice, pendingAmount: Number(e.target.value) })}
                className="w-full border border-slate-200 p-2 text-sm rounded-xl focus:ring-1 focus:ring-emerald-500/20 font-mono"
              />
            </div>

            <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowInvoiceForm(false)}
                className="px-4 py-2 border border-slate-200 text-xs text-slate-600 rounded-xl hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 font-bold text-xs rounded-xl"
              >
                Simpan & Daftarkan Invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Registry List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h4 className="font-semibold text-slate-900 text-sm">Daftar Tagihan Kursus Jemaah Aktif</h4>
          <span className="text-[11px] font-semibold text-slate-500 font-mono text-right shrink-0">Total: {clientInvoices.length} Tagihan Terdaftar</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-widest font-mono">
                <th className="py-3 px-4">No. Invoice</th>
                <th className="py-3 px-4">Identitas Jemaah</th>
                <th className="py-3 px-4">Paket Pilihan</th>
                <th className="py-3 px-4 text-right">Nilai Total</th>
                <th className="py-3 px-4 text-right">Tagihan Sisa</th>
                <th className="py-3 px-4 text-center">Status Pembayaran</th>
                <th className="py-3 px-4 text-center">Tindakan Integrasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {clientInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/30">
                  <td className="py-4 px-4 font-mono font-bold text-slate-900 bg-slate-50/10">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-semibold text-slate-900 text-sm">{inv.clientName}</p>
                    <div className="flex gap-2 text-slate-450 text-xs mt-0.5">
                      <span>{inv.clientEmail}</span>
                      <span>•</span>
                      <span>{inv.clientPhone}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-slate-600">
                    {inv.packageName}
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-slate-900">
                    Rp {inv.amount.toLocaleString('id-ID')}
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-slate-900">
                    Rp {inv.pendingAmount.toLocaleString('id-ID')}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold leading-normal ${
                      inv.status === 'Lunas' ? 'bg-emerald-100 text-emerald-800' :
                      inv.status === 'Sisa Pembayaran' ? 'bg-yellow-100 text-yellow-800' : 'bg-rose-100 text-rose-850'
                    }`}>
                      {inv.status}
                    </span>
                    {inv.remindedCount > 0 && (
                      <span className="block text-[10px] text-slate-400 mt-1 font-medium italic">
                        Sudah diinkasso {inv.remindedCount}x
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-col gap-1.5 items-center justify-center">
                      {digitalReceipts[inv.id] ? (
                        <div className="text-center">
                          <span className="text-xs text-emerald-600 font-semibold flex items-center justify-center gap-1.5">
                            <Check className="h-4 w-4 shrink-0" /> Tersinkron Paper.id
                          </span>
                          <a 
                            href={digitalReceipts[inv.id].url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-[10px] text-sky-600 hover:underline flex items-center gap-0.5 justify-center mt-1"
                          >
                            Tautan VA Paper.id <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSyncInvoiceWithPaperId(inv)}
                          disabled={activeSyncId === inv.id}
                          className="w-full bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1 leading-none shadow-sm"
                        >
                          {activeSyncId === inv.id ? (
                            <>
                              <Loader className="h-3.5 w-3.5 animate-spin" />
                              <span>Sinkron...</span>
                            </>
                          ) : (
                            <>
                              <RefreshCw className="h-3.5 w-3.5" />
                              <span>Sinkron Paper.id</span>
                            </>
                          )}
                        </button>
                      )}

                      {inv.status !== 'Lunas' && (
                        <button
                          onClick={() => handleTriggerPaymentReminder(inv)}
                          disabled={activeRemindedId === inv.id}
                          className="w-full bg-emerald-50 text-emerald-800 hover:bg-emerald-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1 leading-none border border-emerald-103/60"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Kirim Reminder</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sync Logs and audit details */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-slate-500 shrink-0" />
          <h4 className="font-semibold text-slate-900 text-sm">Riwayat Aktivitas Log Sinkronisasi SAK ETAP</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 uppercase font-bold tracking-widest font-mono">
                <th className="py-2.5 px-3">Waktu Log</th>
                <th className="py-2.5 px-3">Layanan</th>
                <th className="py-2.5 px-3">Aktivitas Hub</th>
                <th className="py-2.5 px-3">Pesan Sinkronisasi</th>
                <th className="py-2.5 px-3">Operator</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-650">
              {syncLogs.slice().reverse().map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/40">
                  <td className="py-2 px-3 text-slate-400">{log.timestamp}</td>
                  <td className="py-2 px-3 font-bold text-slate-800 shrink-0">{log.service}</td>
                  <td className="py-2 px-3 text-indigo-700">{log.action}</td>
                  <td className="py-2 px-3 text-slate-600 font-sans">{log.message}</td>
                  <td className="py-2 px-3 text-[10.5px] font-sans italic">{log.operator}</td>
                  <td className="py-2 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status === 'Success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-105 text-rose-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
