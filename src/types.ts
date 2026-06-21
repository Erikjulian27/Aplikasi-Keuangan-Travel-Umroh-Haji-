/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChartOfAccount {
  id: string;
  code: string;
  name: string;
  type: 'Aset' | 'Kewajiban' | 'Ekuitas' | 'Pendapatan' | 'Beban';
  category: 'Umroh' | 'Haji' | 'TurWisata' | 'Operasional' | 'Umum';
  isMandatory: boolean;
  description: string;
}

export interface LedgerEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD
  deskripsi: string;
  nominal: number;
  kategori: 'Pendapatan' | 'Pengeluaran';
  debitAccountCode: string; // References ChartOfAccount.code
  kreditAccountCode: string; // References ChartOfAccount.code
  complianceStatus: 'Compliant' | 'Warning' | 'Pending';
  complianceNotes: string;
  invoiceRef?: string; // References Paper.id Invoice code
}

export interface ClientInvoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  packageName: string;
  amount: number;
  pendingAmount: number;
  dueDate: string; // YYYY-MM-DD
  status: 'Lunas' | 'Sisa Pembayaran' | 'Belum Bayar' | 'Overdue';
  remindedCount: number;
  lastRemindedDate?: string;
}

export interface SyncLog {
  id: string;
  timestamp: string;
  service: 'Paper.id' | 'Google Drive' | 'System';
  action: string;
  status: 'Success' | 'Failed';
  message: string;
  operator: string;
}

export type AccessRole = 'Administrator' | 'DataEngineer' | 'Auditor';

export interface UserSession {
  email: string | null;
  role: AccessRole;
  isGoogleAuthenticated: boolean;
}
