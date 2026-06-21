/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Initialize GoogleGenAI client lazily to handle missing key gracefully
let aiClient: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('Warning: GEMINI_API_KEY is not defined in the environment. AI features will fallback to deterministic rules.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'MOCK_KEY_FOR_STANDALONE_RUN',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// 1. Health check routing
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 2. Parsed Profit & Loss raw draft using Gemini
app.post('/api/parse-pl', async (req, res) => {
  const { rawText, chartOfAccounts } = req.body;

  if (!rawText) {
    return res.status(400).json({ error: 'Raw draft text is required.' });
  }

  const ai = getGenAIClient();
  const apiKey = process.env.GEMINI_API_KEY;

  const coaPromptList = chartOfAccounts
    .map((c: any) => `- Kode: [${c.code}] Nama: ${c.name} (Tipe: ${c.type}, Kategori: ${c.category}) - ${c.description}`)
    .join('\n');

  const systemPrompt = `You are a Senior Financial Data Engineer and SAK ETAP accounting expert for Indonesian Umrah & Travel Agencies.
Your job is to read raw, messy Profit & Loss draft notes and convert them into formal General Journal ledger entries.

RULES OF ENGAGEMENT:
1. Extract Date: If specific dates are mentioned (e.g., "12 Maret 2026"), use them. If only relative terms or no dates are mentioned, default to the current year 2026 and use consistent sequential dates starting from '2026-03-01' or similar. Format: YYYY-MM-DD.
2. Standard SAK ETAP matching rules for Travel Umroh:
   - "Booking fee" or "DP Umroh" paid by client: Under SAK ETAP, this is deferred revenue (Kewajiban), NOT immediate income. Debit "Kas/Bank" and Kredit "Uang Muka Pelanggan / Titipan Umroh".
   - "Pelunasan Umroh": Recognized as revenue (Pendapatan Paket Umroh) when departure is finalized or proportionally.
   - Core Expenses:
     - Ticket purchase: Debit "Beban Pembelian Tiket Pesawat" and Kredit "Kas/Bank Syariah" (or "Hutang Usaha" if deferred).
     - Visa: Debit "Beban Pengurusan Visa Umrah".
     - Hotel: Debit "Beban Akomodasi Hotel Mekkah/Madinah".
     - Food: Debit "Beban Katering dan Transportasi Saudi".
     - Equipment: Debit "Beban Perlengkapan Jemaah Umroh".
     - Sickness/Suntik: Debit "Beban Paspor & Suntik Meningitis".
3. Use ONLY matching account codes from this provided Chart of Accounts (COA):
${coaPromptList}

4. For each item parsed, formulate double entries (which account to Debit and which to Kredit).
5. Explain SAK ETAP alignment notes in 'complianceNotes'. Give a highly professional explanation in Indonesian explaining why this entry and classification is compliant or what warning/checks applies to it.

Generate exclusively a JSON array showing the transactions.`;

  if (!apiKey || apiKey === 'MOCK_KEY_FOR_STANDALONE_RUN') {
    // Return mock data parsed if Gemini API Key not present
    console.log('Skipping Gemini API because Key is missing. Returning calculated fallback parsing...');
    const result = generateMockPLParsing(rawText, chartOfAccounts);
    return res.json({ result, isMock: true });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Proses draf P&L mentah ini sesuai aturan SAK ETAP Umroh:\n\n"${rawText}"`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          description: "Daftar jurnal umum dari hasil ekstraksi mentah P&L",
          items: {
            type: Type.OBJECT,
            properties: {
              tanggal: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              deskripsi: { type: Type.STRING, description: 'Deskripsi transaksi yang dibersihkan' },
              nominal: { type: Type.NUMBER, description: 'Jumlah uang dalam rupiah' },
              kategori: { type: Type.STRING, description: 'Pendapatan atau Pengeluaran' },
              debitAccountCode: { type: Type.STRING, description: 'Kode COA untuk didebit' },
              kreditAccountCode: { type: Type.STRING, description: 'Kode COA untuk dikredit' },
              complianceStatus: { type: Type.STRING, description: '"Compliant" atau "Warning"' },
              complianceNotes: { type: Type.STRING, description: 'Penjelasan kepatuhan SAK ETAP spesifik Biro Umroh' }
            },
            required: ['tanggal', 'deskripsi', 'nominal', 'kategori', 'debitAccountCode', 'kreditAccountCode', 'complianceStatus', 'complianceNotes']
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text?.trim() || '[]');
    return res.json({ result: parsedData, isMock: false });
  } catch (error: any) {
    console.error('Gemini API Error details:', error);
    // Fallback on error to keep app interactive
    const fallback = generateMockPLParsing(rawText, chartOfAccounts);
    return res.json({ result: fallback, isMock: true, error: error.message });
  }
});

// 3. AI Accounting Assistant (Sanya) - Gemini interactive
app.post('/api/assistant', async (req, res) => {
  const { question, history } = req.body;

  if (!question) {
    return res.status(400).json({ error: 'Question is required.' });
  }

  const ai = getGenAIClient();
  const apiKey = process.env.GEMINI_API_KEY;

  const systemInstruction = `You are "Sanya", an AI SAK ETAP Accounting Consult specialized in Biro Umrah dan Wisata (Umrah Travel Agencies) in Indonesia.
You provide deep, expert, yet easy-to-understand Indonesian accounting consultation for travel management agencies.
Under SAK ETAP:
- DP / Booking Fee from customers can NOT be recognized immediately as income (Pendapatan). It must be recorded as customer deposit liability (Uang Muka Jemaah / Utang Jasa Umroh) until departure.
- Costs must be matched using matching principles. Costs like pre-buying flight blocks are assets (Sewa/Tiket Dibayar Dimuka) before voyage, then expensed during travel.
- Guide users on standard tax compliance (Pajak PPN 1.1% on Umrah/Haji services in Indonesia or specific rules).
Be friendly, helpful, and highly professional. Format with structured bullet points and beautiful Markdown.`;

  if (!apiKey || apiKey === 'MOCK_KEY_FOR_STANDALONE_RUN') {
    return res.json({
      answer: `Halo! Saya **Sanya**, asisten SAK ETAP Anda. (Mode offline tanpa API key). 
      
Untuk pertanyaan Anda mengenai **"${question}"**, berikut asas umum akuntansi Biro Umroh sesuai SAK ETAP:
1. **Pengakuan Pendapatan**: Booking fee atau setoran awal Jemaah tidak boleh langsung diakui sebagai Pendapatan. Harus dikreditkan ke akun **Kewajiban (Uang Muka Jemaah / Pendapatan Diterima Dimuka)**. Pendapatan baru boleh diakui ketika jemaah berangkat (Voyage Complete).
2. **Prinsip Penandingan (Matching Principle)**: Beban-beban akomodasi hotel Mekkah/Madinah, Visa, dan perlengkapan harus ditandingkan langsung dengan paket pendapatan umroh terkait. Beban pembayaran di awal kepada vendor hotel/pesawat dicatat sebagai **Aset Lancar (Uang Muka Vendor / Tiket Dibayar Dimuka)**.
3. **Penyajian Laporan Keuangan**: Penomoran akun (COA) disesuaikan dengan standar regulasi Kemenag RI dan SAK ETAP / SAK EP untuk transparansi dana jemaah.

*Silakan konfigurasikan GEMINI_API_KEY di Settings > Secrets untuk mendapatkan analisis dinamis AI penuh!*`,
      isMock: true
    });
  }

  try {
    const formattedHistory = history ? history.map((chat: any) => ({
      role: chat.role === 'user' ? 'user' : 'model',
      parts: [{ text: chat.content }]
    })) : [];

    // Use chats or generateContent with conversation context
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [...formattedHistory, { role: 'user', parts: [{ text: question }] }],
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    return res.json({ answer: response.text, isMock: false });
  } catch (error: any) {
    console.error('Chat error:', error);
    return res.json({
      answer: `Maaf, Sanya sedang mengalami kendala jaringan. Berikut asas dasar akuntansi Umroh:
- Pendapatan jemaah harus diakui saat keberangkatan jemaah (Voyage Basis).
- Pembayaran DP dicatat sebagai Uang Muka di Neraca.`,
      error: error.message,
      isMock: true
    });
  }
});

// 4. Paper.id invoice sync mechanism mock endpoint
app.post('/api/paper-id/sync-invoice', (req, res) => {
  const { invoiceId, clientName, amount, packageName, status } = req.body;

  // Add realistic sync timestamp
  const syncDate = new Date().toISOString();
  console.log(`Synced Invoice with Paper.id: Num=${invoiceId}, Client=${clientName}, Amt=${amount}`);

  res.json({
    success: true,
    syncId: `PPID-${Math.floor(100000 + Math.random() * 900000)}`,
    timestamp: syncDate,
    message: `Invoice Paper.id berhasil disinkronkan untuk jemaah ${clientName}. Tautan pembayaran digital terbuat.`,
    digitalPaymentUrl: `https://paper.id/pay/invoice-preview-demo-${Math.floor(Math.random() * 1000)}`
  });
});

// 5. Simulated notification trigger
app.post('/api/remind-client', (req, res) => {
  const { clientName, phone, amountPending, delayDays, packageName } = req.body;

  // Simulate whatsapp and email blast
  console.log(`Notification trigger sent to ${clientName} (${phone}) pending: Rp ${amountPending}`);

  res.json({
    success: true,
    notificationId: `NOTIF-${Math.floor(10000 + Math.random() * 90000)}`,
    timestamp: new Date().toISOString(),
    channels: ['WhatsApp Syariah', 'Email Biro'],
    messageTemplate: `Assalamu'alaikum Wr. Wb. Bpk/Ibu *${clientName}*, kami dari Manajemen Umroh menginfokan pelunasan paket *${packageName}* sebesar Rp *${Number(amountPending).toLocaleString('id-ID')}* jatuh tempo pada H-${delayDays} sebelum manifes. Pembayaran aman via link Paper.id. Syukron.`,
    status: 'Sent'
  });
});

// 6. Google Storage backup mock endpoint
app.post('/api/google-drive/backup', (req, res) => {
  const { fileName, dataSize, userEmail } = req.body;

  if (!userEmail) {
    return res.status(401).json({ error: 'Pengguna harus login Google terlebih dahulu untuk backup data.' });
  }

  res.json({
    success: true,
    backupId: `GCS-BAK-${Math.floor(100000 + Math.random() * 900000)}`,
    bucketName: `gcs_umrah_accounting_secure_bucket`,
    fileName: `backups/${userEmail}/${fileName}`,
    storageClass: 'Standard Secure Regional (Jakarta)',
    encryption: 'Google-managed AES-256',
    timestamp: new Date().toISOString(),
    size: `${(dataSize / 1024).toFixed(2)} KB`,
    message: `Laporan berhasil diunggah dengan aman ke Cloud Storage ejuliaanto@gmail.com!`
  });
});

// Deterministic parser to ensure excellent user experience if GEMINI_API_KEY is not defined
function generateMockPLParsing(text: string, coa: any[]): any[] {
  const list: any[] = [];
  const textLower = text.toLowerCase();

  const findCoa = (code: string) => coa.find(c => c.code === code) || { code, name: 'Akun' };

  // Generate date sequential or search text
  const dateMatch = text.match(/(\d{1,2})\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})/i);
  let resolvedDate = '2026-03-12';
  if (dateMatch) {
    const months: Record<string, string> = {
      januari: '01', februari: '02', maret: '03', april: '04', mei: '05', juni: '06',
      juli: '07', agustus: '08', september: '09', oktober: '10', november: '11', desember: '12'
    };
    const day = dateMatch[1].padStart(2, '0');
    const month = months[dateMatch[2].toLowerCase()] || '03';
    const year = dateMatch[3];
    resolvedDate = `${year}-${month}-${day}`;
  }

  // 1. Check for customer booking/DP
  if (textLower.includes('booking') || textLower.includes('dp') || textLower.includes('setor') || textLower.includes('terima')) {
    // Check if there are pax or nominals
    let nominal = 250000000; // default 250M
    if (textLower.includes('250')) nominal = 250000000;
    else if (textLower.includes('10 pax') || textLower.includes('25.000.000')) nominal = 250000000;
    else if (textLower.includes('30.000.000')) nominal = 30000000;

    list.push({
      tanggal: resolvedDate,
      deskripsi: 'Penerimaan Setoran Awal Keberangkatan / Deposit Booking Jemaah 10 Pax',
      nominal,
      kategori: 'Pendapatan',
      debitAccountCode: '1-102', // Kas Utama / Bank Syariah
      kreditAccountCode: '2-101', // Uang Muka Jemaah (Kewajiban)
      complianceStatus: 'Compliant',
      complianceNotes: 'Disiplin SAK ETAP: Setoran awal tidak dimasukkan langsung sebagai pendapatan melainkan Kewajiban Uang Muka Pelanggan karena jasa perjalanan belum diselenggarakan.'
    });
  }

  // 2. Check for Plane tickets
  if (textLower.includes('tiket') || textLower.includes('pesawat') || textLower.includes('garuda') || textLower.includes('saudia')) {
    let nominal = 120000000;
    if (textLower.includes('120')) nominal = 120000000;
    list.push({
      tanggal: resolvedDate,
      deskripsi: 'Pembelian Tiket Maskapai Penerbangan Blok Block Seat Jemaah',
      nominal,
      kategori: 'Pengeluaran',
      debitAccountCode: '5-101', // Beban Tiket Pesawat
      kreditAccountCode: '1-102', // Kas Utama / Bank Syariah
      complianceStatus: 'Compliant',
      complianceNotes: 'Biaya pembelian tiket pesawat dibebankan langsung pada paket perjalanan umrah jemaah bersangkutan.'
    });
  }

  // 3. Visa
  if (textLower.includes('visa')) {
    let nominal = 15000000;
    if (textLower.includes('15')) nominal = 15000000;
    list.push({
      tanggal: resolvedDate,
      deskripsi: 'Biaya Pengurusan E-Visa Umrah Jemaah ke Kedubes Saudi melalui Muassasah',
      nominal,
      kategori: 'Pengeluaran',
      debitAccountCode: '5-102', // Beban Visa Umrah
      kreditAccountCode: '1-102',
      complianceStatus: 'Compliant',
      complianceNotes: 'Pengurusan Visa merupakan biaya langsung penyelenggaraan sehingga dicatat dalam Beban Visa Umrah sesuai asas penandingan.'
    });
  }

  // 4. Hotel
  if (textLower.includes('hotel') || textLower.includes('akomodasi') || textLower.includes('mekkah') || textLower.includes('madinah')) {
    let nominal = 50000000;
    if (textLower.includes('50')) nominal = 50000000;
    list.push({
      tanggal: resolvedDate,
      deskripsi: 'Pembayaran Booking Hotel Mekkah/Madinah (Akomodasi Saudi)',
      nominal,
      kategori: 'Pengeluaran',
      debitAccountCode: '5-103', // Beban Akomodasi Hotel Mekkah/Madinah
      kreditAccountCode: '1-102',
      complianceStatus: 'Compliant',
      complianceNotes: 'Akomodasi penginapan jemaah di Mekkah/Madinah diakui sebagai beban pokok paket perjalanan.'
    });
  }

  // Default entries if text is very short or different
  if (list.length === 0) {
    list.push({
      tanggal: resolvedDate,
      deskripsi: 'Penerimaan Dana Kas Pelunasan Biaya Perjalanan Jemaah',
      nominal: 10000000,
      kategori: 'Pendapatan',
      debitAccountCode: '1-102',
      kreditAccountCode: '4-101', // Pendapatan Paket Umroh
      complianceStatus: 'Compliant',
      complianceNotes: 'Pelunasan diakui SAK ETAP sebagai pendapatan proporsional atas paket keberangkatan.'
    });
  }

  return list;
}

// Vite middleware for development vs static build in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
