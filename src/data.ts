/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChartOfAccount, LedgerEntry, ClientInvoice, SyncLog } from './types';

export const INITIAL_CHART_OF_ACCOUNTS: ChartOfAccount[] = [
  {
    id: 'coa-1',
    code: '1-101',
    name: 'Kas Utama (Brankas Biro)',
    type: 'Aset',
    category: 'Umum',
    isMandatory: true,
    description: 'Kas tunai dalam Rupiah di kantor utama biro perjalanan.'
  },
  {
    id: 'coa-2',
    code: '1-102',
    name: 'Bank Syariah Mandiri (Operasional)',
    type: 'Aset',
    category: 'Umum',
    isMandatory: true,
    description: 'Akun bank utama untuk penerimaan setoran jemaah & pembayaran vendor.'
  },
  {
    id: 'coa-3',
    code: '1-103',
    name: 'Piutang Jemaah Belum Lunas',
    type: 'Aset',
    category: 'Umum',
    isMandatory: true,
    description: 'Piutang sisa pembayaran paket yang harus dilunasi H-30 keberangkatan.'
  },
  {
    id: 'coa-4',
    code: '1-104',
    name: 'DP Tiket & Vendor Dibayar Dimuka',
    type: 'Aset',
    category: 'Umum',
    isMandatory: false,
    description: 'Aset lancar penampung DP tiket pesawat atau booking hotel sebelum digunakan.'
  },
  {
    id: 'coa-5',
    code: '2-101',
    name: 'Uang Muka Pelanggan (Titipan Booking Umroh)',
    type: 'Kewajiban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Liabilitas penampung DP jemaah. Berdasarkan SAK ETAP, belum boleh diakui sebagai pendapatan.'
  },
  {
    id: 'coa-6',
    code: '4-101',
    name: 'Pendapatan Paket Umroh Reguler',
    type: 'Pendapatan',
    category: 'Umroh',
    isMandatory: true,
    description: 'Pendapatan diakui secara proporsional saat jemaah berangkat.'
  },
  {
    id: 'coa-7',
    code: '4-102',
    name: 'Pendapatan Layanan Wisata Halal / Tur',
    type: 'Pendapatan',
    category: 'TurWisata',
    isMandatory: false,
    description: 'Pendapatan dari paket tur luar negeri selain umroh (Tur Turki/Jepang dsb).'
  },
  {
    id: 'coa-8',
    code: '5-101',
    name: 'Beban Pembelian Tiket Pesawat Jemaah',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban langsung pembelian tiket pesawat maskapai (Garuda, Saudia, dsb).'
  },
  {
    id: 'coa-9',
    code: '5-102',
    name: 'Beban Pengurusan Visa Umrah & Asuransi',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban langsung pembuatan e-visa umroh & biaya muassasah Saudi.'
  },
  {
    id: 'coa-10',
    code: '5-103',
    name: 'Beban Akomodasi Hotel Mekkah & Madinah',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban langsung penyewaan kamar hotel di tanah suci.'
  },
  {
    id: 'coa-11',
    code: '5-104',
    name: 'Beban Katering & Transportasi Darat Saudi',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban konsumsi jemaah, bus antar kota Mekkah-Madinah-Jeddah.'
  },
  {
    id: 'coa-12',
    code: '5-105',
    name: 'Beban Perlengkapan Jemaah (Koper, Mukena, Kain Ihram)',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban penyediaan koper kargo, ihram, mukena, buku panduan doa, dsb.'
  },
  {
    id: 'coa-13',
    code: '5-106',
    name: 'Beban Paspor & Suntik Meningitis Jemaah',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: false,
    description: 'Beban pengurusan paspor kolektif dan suntik meningitis jemaah oleh biro.'
  },
  {
    id: 'coa-14',
    code: '5-107',
    name: 'Beban Gaji Mutawwif (Tour Guide) & TL',
    type: 'Beban',
    category: 'Umroh',
    isMandatory: true,
    description: 'Beban operasi kompensasi untuk pembimbing ibadah & tour leader.'
  },
];

export const INITIAL_LEDGER_ENTRIES: LedgerEntry[] = [
  {
    id: 'led-1',
    tanggal: '2026-03-01',
    deskripsi: 'Setoran Dana Awal (Booking Fee) Umroh Akbar 10 Pax Jemaah @Rp25Jt',
    nominal: 250000000,
    kategori: 'Pendapatan',
    debitAccountCode: '1-102', // Bank Syariah Mandiri
    kreditAccountCode: '2-101', // Uang Muka Jemaah (Kewajiban)
    complianceStatus: 'Compliant',
    complianceNotes: 'SAK ETAP: Transaksi DP wajib dicatat sebagai Kewajiban (Uang Muka) terlebih dahulu karena voyage / ibadah umroh belum terselenggara.'
  },
  {
    id: 'led-2',
    tanggal: '2026-03-03',
    deskripsi: 'Pembelian Tiket Blok Seat Saudia Airlines untuk Keberangkatan Maret',
    nominal: 120000000,
    kategori: 'Pengeluaran',
    debitAccountCode: '5-101', // Beban Tiket Pesawat
    kreditAccountCode: '1-102', // Bank Syariah Mandiri
    complianceStatus: 'Compliant',
    complianceNotes: 'Penandingan Biaya langsung pembelian tiket ke Beban Tiket Pesawat.'
  },
  {
    id: 'led-3',
    tanggal: '2026-03-04',
    deskripsi: 'Pembuatan E-Visa Umrah & Penjaminan Provider Muassasah ke Saudi',
    nominal: 15000000,
    kategori: 'Pengeluaran',
    debitAccountCode: '5-102', // Beban Visa
    kreditAccountCode: '1-102',
    complianceStatus: 'Compliant',
    complianceNotes: 'Biaya e-visa diakui langsung sebagai beban perjalanan umrah.'
  },
  {
    id: 'led-4',
    tanggal: '2026-03-06',
    deskripsi: 'Deposit Pemesanan Hotel Pullman Zamzam Mekkah 10 Jemaah',
    nominal: 50000000,
    kategori: 'Pengeluaran',
    debitAccountCode: '5-103', // Beban Akomodasi Hotel
    kreditAccountCode: '1-102',
    complianceStatus: 'Compliant',
    complianceNotes: 'Penyewaan kamar hotel di Mekkah dicatat dalam akun beban operasi langsung akomodasi.'
  },
  {
    id: 'led-5',
    tanggal: '2026-03-08',
    deskripsi: 'Beli Perlengkapan Koper, Kain Ihram, Mukena, Tas Paspor di Vendor Lokal',
    nominal: 12000000,
    kategori: 'Pengeluaran',
    debitAccountCode: '5-105', // Beban Perlengkapan
    kreditAccountCode: '1-101', // Kas Utama
    complianceStatus: 'Compliant',
    complianceNotes: 'Pembelian perlengkapan fisik jemaah didebetkan pada biaya langsung perlengkapan umroh.'
  },
  {
    id: 'led-6',
    tanggal: '2026-03-10',
    deskripsi: 'Pemasukan Tunai dari Wisata Halal Turki Grup Anggota DPRD',
    nominal: 45000000,
    kategori: 'Pendapatan',
    debitAccountCode: '1-101',
    kreditAccountCode: '4-102', // Pendapatan Wisata Halal
    complianceStatus: 'Compliant',
    complianceNotes: 'Pendapatan tur halal non-ibadah diakui proporsional saat kesepakatan penandatanganan manifes.'
  }
];

export const INITIAL_CLIENT_INVOICES: ClientInvoice[] = [
  {
    id: 'inv-1',
    invoiceNumber: 'INV/UMR/2603/001',
    clientName: 'Ir. H. Syarifudin',
    clientEmail: 'syarifudin.h@gmail.com',
    clientPhone: '081284920234',
    packageName: 'Umroh Regular Gold Ramadan (10 Pax)',
    amount: 250000000,
    pendingAmount: 100000000,
    dueDate: '2026-06-25',
    status: 'Sisa Pembayaran',
    remindedCount: 1,
    lastRemindedDate: '2026-06-15'
  },
  {
    id: 'inv-2',
    invoiceNumber: 'INV/UMR/2603/002',
    clientName: 'Ibu Hj. Aminah Sulistyo',
    clientEmail: 'aminah.sulis12@yahoo.com',
    clientPhone: '081394200119',
    packageName: 'Paket Umroh Plus Turki (2 Pax)',
    amount: 72000000,
    pendingAmount: 35000000,
    dueDate: '2026-06-28',
    status: 'Sisa Pembayaran',
    remindedCount: 0
  },
  {
    id: 'inv-3',
    invoiceNumber: 'INV/UMR/2603/003',
    clientName: 'Bpk. Dr. Faisal Ahmad',
    clientEmail: 'faisal.ahmad@clinic.id',
    clientPhone: '085293214954',
    packageName: 'Umroh Premium VVIP Saudia Airlines (4 Pax)',
    amount: 180000000,
    pendingAmount: 0,
    dueDate: '2026-06-12',
    status: 'Lunas',
    remindedCount: 0
  },
  {
    id: 'inv-4',
    invoiceNumber: 'INV/UMR/2603/004',
    clientName: 'Ustadz KH. Abdul Rasyid',
    clientEmail: 'rasyid.pesantren@gmail.com',
    clientPhone: '08119044234',
    packageName: 'Paket Haji Furoda Premium 2026',
    amount: 320000000,
    pendingAmount: 320000000,
    dueDate: '2026-06-19',
    status: 'Overdue',
    remindedCount: 2,
    lastRemindedDate: '2026-06-20'
  }
];

export const INITIAL_SYNC_LOGS: SyncLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-06-21 08:30:12',
    service: 'Paper.id',
    action: 'Auto-Sync Invoices',
    status: 'Success',
    message: 'Sinkronisasi berkala Paper.id berhasil. 4 Invoice terupdate.',
    operator: 'System Daemon'
  },
  {
    id: 'log-2',
    timestamp: '2026-06-21 09:12:44',
    service: 'Google Drive',
    action: 'Cloud Storage Export',
    status: 'Success',
    message: 'Unggah arsip PDF Jurnal Umum periode Maret 2026 berhasil.',
    operator: 'ejuliaanto@gmail.com'
  },
  {
    id: 'log-3',
    timestamp: '2026-06-21 09:40:00',
    service: 'System',
    action: 'Draf P&L Parsing (AI)',
    status: 'Success',
    message: 'Hasil parsing draf P&L mentah sukses dimuat ke Jurnal.',
    operator: 'Data Engineer Keuangan'
  }
];

export const SAMPLE_PL_DRAFT = `DRAF LAPORAN KEUANGAN BIRO TRAVEL UMROH & WISATA (PERIODE MARET 2026)
Laporan Mentah Keuangan:

12 Maret 2026:
- Terima booking fee umroh reguler (DP) jemaah rombongan Kemenag sebanyak 10 pax. Per pax menyetor Rp 25.000.000, masuk rekening Bank Syariah Mandiri.
- Mengambil dana kas utama Rp 12.000.000 tunai untuk memesan perlengkapan jemaah di pasar (Koper kargo, ihram, dll).

15 Maret 2026:
- Membeli tiket pesawat blok seat Saudia Airlines dengan pembayaran lunas ditarik dari Bank Syariah Mandiri sebesar Rp 120.000.000.
- Memproses E-Visa umroh jemaah lewat muassasah senilai total Rp 15.000.000 dari rekening bank.

20 Maret 2026:
- Pembayaran DP akomodasi hotel bintang 5 di Mekkah Pullman ZamZam sebesar Rp 50.000.000 menggunakan transfer bank.`;
