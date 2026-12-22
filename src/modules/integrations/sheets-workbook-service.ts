/**
 * Google Sheets 24-Sheet Indonesian Enterprise Workbook & Controlled Sync Service (Section 11)
 * Google Sheets acts as an integration & reporting medium — NEVER as primary database replacement.
 */

import { MasterDataService } from "@/modules/finance/master-data";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { MemberService } from "@/modules/members/member-service";
import { ProgramService } from "@/modules/programs/program-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { ReportingService } from "@/modules/reports/reporting-service";
import { BackupService } from "@/modules/automation/automation-service";

export interface WorkbookSheetSpec {
  index: number;
  sheetName: string;
  title: string;
  description: string;
  columns: string[];
  idrColumns: string[];
  dateColumns: string[];
  formulas: string[];
  rowCount: number;
  sampleRows: Array<Array<string | number>>;
}

export interface SheetSyncLogItem {
  id: string;
  timestamp: string;
  direction: "EXPORT_POSTGRES_TO_SHEETS" | "STAGED_IMPORT_REVIEW";
  status: "SUCCESS" | "PENDING_APPROVAL" | "REJECTED";
  sheetsUpdated: number;
  recordsCount: number;
  actorUserId: string;
  notes: string;
}

const globalSheets = globalThis as unknown as {
  __cfSheetsSyncLogs?: SheetSyncLogItem[];
};

const syncLogs: SheetSyncLogItem[] =
  globalSheets.__cfSheetsSyncLogs ?? [
    {
      id: "SYNC-202612-01",
      timestamp: "2026-12-05T18:00:00.000Z",
      direction: "EXPORT_POSTGRES_TO_SHEETS",
      status: "SUCCESS",
      sheetsUpdated: 24,
      recordsCount: 112,
      actorUserId: "SYSTEM_SCHEDULER",
      notes: "Ekspor terstruktur 24 sheet Bahasa Indonesia siap sinkronisasi (Mode Aman Idempoten).",
    },
  ];
globalSheets.__cfSheetsSyncLogs = syncLogs;

const SHEET_DEFINITIONS: Array<{
  sheetName: string;
  title: string;
  description: string;
  columns: string[];
  idrColumns: string[];
  dateColumns: string[];
  formulas: string[];
}> = [
  {
    sheetName: "01_PETUNJUK_PENGGUNAAN",
    title: "Petunjuk Penggunaan Workbook Integrasi",
    description: "Dokumentasi tata kelola Google Sheets sebagai media ekspor & pelaporan (bukan database utama).",
    columns: ["Bagian", "Judul Kebijakan", "Penjelasan Operasional", "Status"],
    idrColumns: [],
    dateColumns: [],
    formulas: ["Validasi Data: Daftar Pilihan Terkunci", "Freeze Header: Baris 1–3"],
  },
  {
    sheetName: "02_DASHBOARD_RINGKASAN",
    title: "Dashboard Ringkasan Eksekutif Gereja",
    description: "Rekapitulasi metrik utama pemasukan, pengeluaran, surplus, dan kas bank.",
    columns: ["Metrik", "Nilai Aktual (Rp)", "Periode", "Sumber Sheet"],
    idrColumns: ["Nilai Aktual (Rp)"],
    dateColumns: [],
    formulas: [
      "=SUM('09_TRANSAKSI_PEMASUKAN'!F2:F1000)",
      "=SUM('10_TRANSAKSI_PENGELUARAN'!F2:F1000)",
    ],
  },
  {
    sheetName: "03_MASTER_AKUN",
    title: "Master Bagan Akun (Chart of Accounts)",
    description: "Daftar akun standar 1xxx Aset, 2xxx Liabilitas, 3xxx Aset Neto, 4xxx Pendapatan, 5xxx Beban.",
    columns: ["Kode Akun", "Nama Akun", "Kategori", "Saldo Normal", "Status"],
    idrColumns: [],
    dateColumns: [],
    formulas: ["Unik Primary Key: Kode Akun (4 digit)"],
  },
  {
    sheetName: "04_MASTER_KATEGORI",
    title: "Master Kategori Transaksi",
    description: "Pemetaan kategori transaksi operasional ke kode akun buku besar.",
    columns: ["ID Kategori", "Nama Kategori", "Tipe", "Kode Akun GL", "Status"],
    idrColumns: [],
    dateColumns: [],
    formulas: ["=VLOOKUP(D2,'03_MASTER_AKUN'!A:B,2,FALSE)"],
  },
  {
    sheetName: "05_MASTER_POS_DANA",
    title: "Master Pos Dana (Bebas & Terikat)",
    description: "Pemisahan Dana Umum, Pembangunan, Diakonia, Misi, Kegiatan, dan Titipan Anggota.",
    columns: ["ID Dana", "Nama Pos Dana", "Jenis Pembatasan", "Saldo Berjalan (Rp)", "Alokasi (Rp)"],
    idrColumns: ["Saldo Berjalan (Rp)", "Alokasi (Rp)"],
    dateColumns: [],
    formulas: ["=SUMIF('09_TRANSAKSI_PEMASUKAN'!E:E,A2,'09_TRANSAKSI_PEMASUKAN'!F:F)"],
  },
  {
    sheetName: "06_MASTER_KAS_BANK",
    title: "Master Rekening Kas & Bank",
    description: "Daftar brankas tunai dan rekening bank resmi gereja beserta tanggal rekonsiliasi.",
    columns: ["ID Rekening", "Kode Akun", "Nama Rekening", "No. Rekening", "Saldo Buku (Rp)"],
    idrColumns: ["Saldo Buku (Rp)"],
    dateColumns: [],
    formulas: ["=SUM(E2:E20)"],
  },
  {
    sheetName: "07_MASTER_ANGGOTA",
    title: "Master Data Anggota Jemaat",
    description: "Data jemaat peserta tabungan kustodian dan iuran komisi.",
    columns: ["ID Anggota", "Kode Jemaat", "Nama Lengkap", "Wilayah", "Komisi", "Saldo Tabungan (Rp)"],
    idrColumns: ["Saldo Tabungan (Rp)"],
    dateColumns: [],
    formulas: ["=SUM(F2:F1000)"],
  },
  {
    sheetName: "08_MASTER_PROGRAM",
    title: "Master Kegiatan & Program Gereja",
    description: "Daftar program pelayanan, panitia, plafon anggaran, dan status LPJ.",
    columns: ["ID Program", "Kode", "Nama Kegiatan", "Komisi", "Anggaran (Rp)", "Realisasi (Rp)", "Status LPJ"],
    idrColumns: ["Anggaran (Rp)", "Realisasi (Rp)"],
    dateColumns: [],
    formulas: ["=E2-F2 (Sisa Anggaran Kegiatan)"],
  },
  {
    sheetName: "09_TRANSAKSI_PEMASUKAN",
    title: "Register Transaksi Pemasukan",
    description: "Seluruh transaksi pemasukan sah non-transfer dan non-tabungan.",
    columns: ["ID Transaksi", "Tanggal", "Keterangan", "Kategori", "Pos Dana", "Nominal (Rp)", "Status"],
    idrColumns: ["Nominal (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=SUMIFS(F:F,G:G,\"AUTO_APPROVED\")"],
  },
  {
    sheetName: "10_TRANSAKSI_PENGELUARAN",
    title: "Register Transaksi Pengeluaran",
    description: "Seluruh pengeluaran operasional dan program beserta status persetujuan Tier 1–3.",
    columns: ["ID Transaksi", "Tanggal", "Keterangan", "Kategori", "Pos Dana", "Nominal (Rp)", "Status"],
    idrColumns: ["Nominal (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=SUMIFS(F:F,G:G,\"APPROVED\")+SUMIFS(F:F,G:G,\"AUTO_APPROVED\")"],
  },
  {
    sheetName: "11_TRANSAKSI_TRANSFER",
    title: "Register Transfer Antar Kas & Bank",
    description: "Mutasi internal antar rekening kas/bank (bersaldo netral pendapatan/beban).",
    columns: ["ID Transaksi", "Tanggal", "Keterangan", "Rekening Sumber", "Nominal (Rp)", "Referensi"],
    idrColumns: ["Nominal (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=SUM(E2:E1000)"],
  },
  {
    sheetName: "12_JURNAL_UMUM",
    title: "Jurnal Umum Double-Entry",
    description: "Setiap baris jurnal Debit dan Kredit yang seimbang per batch.",
    columns: ["Batch ID", "Tanggal", "Kode Akun", "Nama Akun", "Debit (Rp)", "Kredit (Rp)", "Keterangan"],
    idrColumns: ["Debit (Rp)", "Kredit (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=IF(ABS(SUM(E:E)-SUM(F:F))<0.01,\"SEIMBANG\",\"SELISIH\")"],
  },
  {
    sheetName: "13_BUKU_BESAR",
    title: "Buku Besar (General Ledger)",
    description: "Mutasi kronologis dan saldo berjalan per kode akun.",
    columns: ["Tanggal", "ID Transaksi", "Kode Akun", "Nama Akun", "Debit (Rp)", "Kredit (Rp)", "Saldo Berjalan (Rp)"],
    idrColumns: ["Debit (Rp)", "Kredit (Rp)", "Saldo Berjalan (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=G2+E3-F3 (Saldo Normal Debit)"],
  },
  {
    sheetName: "14_NERACA_SALDO",
    title: "Neraca Saldo (Trial Balance)",
    description: "Ringkasan saldo Debit, Kredit, dan Saldo Akhir setiap akun aktif.",
    columns: ["Kode Akun", "Nama Akun", "Kategori", "Total Debit (Rp)", "Total Kredit (Rp)", "Saldo Akhir (Rp)"],
    idrColumns: ["Total Debit (Rp)", "Total Kredit (Rp)", "Saldo Akhir (Rp)"],
    dateColumns: [],
    formulas: ["=SUM(D2:D100)=SUM(E2:E100)"],
  },
  {
    sheetName: "15_ANGGARAN",
    title: "Rencana Anggaran Tahunan & Bulanan",
    description: "Pagu anggaran yang diajukan dan disetujui majelis.",
    columns: ["ID Anggaran", "Periode", "Mata Anggaran", "Pos Dana", "Plafon Disetujui (Rp)", "Status"],
    idrColumns: ["Plafon Disetujui (Rp)"],
    dateColumns: [],
    formulas: ["=SUM(E2:E100)"],
  },
  {
    sheetName: "16_REALISASI_ANGGARAN",
    title: "Perbandingan Realisasi vs Anggaran",
    description: "Pemantauan penyerapan anggaran dan sisa plafon per mata anggaran.",
    columns: ["Mata Anggaran", "Plafon (Rp)", "Realisasi (Rp)", "Sisa Anggaran (Rp)", "Serapan (%)"],
    idrColumns: ["Plafon (Rp)", "Realisasi (Rp)", "Sisa Anggaran (Rp)"],
    dateColumns: [],
    formulas: ["=B2-C2", "=IF(B2>0,C2/B2,0)"],
  },
  {
    sheetName: "17_PERSEBAHAN",
    title: "Rekapitulasi Persembahan & Persepuluhan",
    description: "Ringkasan penerimaan kolekte, persepuluhan, syukur, dan donasi.",
    columns: ["ID Transaksi", "Tanggal", "Sumber / Penyetor", "Kategori", "Nominal (Rp)", "Metode"],
    idrColumns: ["Nominal (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=SUM(E2:E1000)"],
  },
  {
    sheetName: "18_TABUNGAN_ANGGOTA",
    title: "Rekening Titipan Tabungan Anggota (2101)",
    description: "Catatan liabilitas kustodian titipan jemaat (bukan pendapatan gereja).",
    columns: ["ID Mutasi", "Tanggal", "Anggota", "Jenis", "Akun", "Nominal (Rp)"],
    idrColumns: ["Nominal (Rp)"],
    dateColumns: ["Tanggal"],
    formulas: ["=SUMIFS(F:F,D:D,\"SAVINGS_DEPOSIT\")-SUMIFS(F:F,D:D,\"SAVINGS_WITHDRAWAL\")"],
  },
  {
    sheetName: "19_ARUS_KAS",
    title: "Laporan Arus Kas (Cash Flow Statement)",
    description: "Arus masuk dan keluar bersih aktivitas operasional serta kustodian.",
    columns: ["Komponen Arus Kas", "Keterangan", "Nilai Bersih (Rp)"],
    idrColumns: ["Nilai Bersih (Rp)"],
    dateColumns: [],
    formulas: ["=SUM(C2:C10)"],
  },
  {
    sheetName: "20_LAPORAN_KEUANGAN",
    title: "Laporan Aktivitas & Posisi Keuangan (ISAK 35)",
    description: "Ikhtisar perubahan aset neto bebas & terikat serta neraca posisi keuangan.",
    columns: ["Pos Laporan", "Kategori", "Nilai (Rp)"],
    idrColumns: ["Nilai (Rp)"],
    dateColumns: [],
    formulas: ["Total Aset = Total Liabilitas + Total Aset Neto"],
  },
  {
    sheetName: "21_AUDIT_TRAIL",
    title: "Jejak Audit Tidak Dapat Dihapus (Immutable Audit Trail)",
    description: "Riwayat aktivitas transaksi, otorisasi, reversal, dan tata kelola sistem.",
    columns: ["ID Audit", "Waktu", "Aktor", "Aksi", "Target", "Status", "Ringkasan"],
    idrColumns: [],
    dateColumns: ["Waktu"],
    formulas: ["Append-Only Log: Perubahan langsung di Sheet ditolak oleh server."],
  },
  {
    sheetName: "22_BACKUP_LOG",
    title: "Log Pencadangan & Verifikasi Checksum",
    description: "Histori backup PostgreSQL beserta hash SHA-256 dan uji pemulihan.",
    columns: ["ID Backup", "Tanggal", "File", "Ukuran", "SHA-256", "Status Verifikasi"],
    idrColumns: [],
    dateColumns: ["Tanggal"],
    formulas: ["Verifikasi Checksum Wajib Lulus Sebelum Restore"],
  },
  {
    sheetName: "23_SYNC_LOG",
    title: "Log Sinkronisasi Google Sheets",
    description: "Catatan sinkronisasi idempoten antara PostgreSQL dan Google Sheets.",
    columns: ["ID Sync", "Waktu", "Arah Sinkronisasi", "Status", "Jumlah Sheet", "Catatan"],
    idrColumns: [],
    dateColumns: ["Waktu"],
    formulas: ["Idempotency Sync Policy: DB -> Sheets Primary Flow"],
  },
  {
    sheetName: "24_DATA_DICTIONARY",
    title: "Kamus Data & Kebijakan Akuntansi",
    description: "Definisi resmi kolom, aturan Decimal(19,2), zona waktu Asia/Jakarta, dan kontak.",
    columns: ["Istilah / Field", "Tipe Data", "Format Standar", "Keterangan Teknis"],
    idrColumns: [],
    dateColumns: [],
    formulas: ["Standar Moneter: IDR Tanpa Desimal Pecahan Mengambang"],
  },
];

export class SheetsWorkbookService {
  static buildWorkbook(): WorkbookSheetSpec[] {
    TransactionService.ensureDemoLedgerSeeded();
    const allTx = TransactionService.getTransactions({}, 1, 999999).data;
    const coa = MasterDataService.getCoa();
    const cats = MasterDataService.getCategories();
    const funds = CashBankService.getAllFunds();
    const accounts = CashBankService.getAllAccounts();
    const members = MemberService.listMembers();
    const programs = ProgramService.listPrograms();
    const budgets = BudgetService.getBudgetsWithRealization();
    const ledger = ReportingService.getGeneralLedger();
    const tb = ReportingService.getTrialBalance();
    const rep = ReportingService.getActivityAndBalanceReport();
    const audit = ReportingService.getAuditTrail();
    const backups = BackupService.listBackups();

    const rowsBySheet: Record<string, Array<Array<string | number>>> = {
      "01_PETUNJUK_PENGGUNAAN": [
        ["1", "Sumber Kebenaran Utama", "PostgreSQL adalah sumber data utama. Google Sheets hanya untuk pelaporan dan ekspor.", "WAJIB"],
        ["2", "Proteksi Impor", "Perubahan manual di spreadsheet tidak dapat menimpa database tanpa antrean persetujuan.", "AKTIF"],
        ["3", "Format Standar", "Gunakan format tanggal YYYY-MM-DD (WIB) dan mata uang Rupiah (IDR).", "AKTIF"],
      ],
      "02_DASHBOARD_RINGKASAN": [
        ["Total Pemasukan Bersih", rep.isak35Activity.totalIncome, "Periode Aktif", "09_TRANSAKSI_PEMASUKAN"],
        ["Total Pengeluaran Bersih", rep.isak35Activity.totalExpense, "Periode Aktif", "10_TRANSAKSI_PENGELUARAN"],
        ["Total Saldo Kas & Bank", rep.balanceSheet.totalAssets, "Saat Ini", "06_MASTER_KAS_BANK"],
        ["Surplus / (Defisit) Berjalan", rep.isak35Activity.totalNetChange, "Periode Aktif", "20_LAPORAN_KEUANGAN"],
      ],
      "03_MASTER_AKUN": coa.map((a) => [a.code, a.name, a.category, a.normalBalance, a.isActive ? "AKTIF" : "NONAKTIF"]),
      "04_MASTER_KATEGORI": cats.map((c) => [c.id, c.name, c.type, c.accountCode, c.isActive ? "AKTIF" : "NONAKTIF"]),
      "05_MASTER_POS_DANA": funds.map((f) => [f.id, f.name, f.type, f.currentBalance, f.allocatedAmount]),
      "06_MASTER_KAS_BANK": accounts.map((a) => [a.id, a.accountCode, a.bankName, a.accountNumber || "-", a.currentBalance]),
      "07_MASTER_ANGGOTA": members.map((m) => [m.id, m.memberCode, m.fullName, m.wilayah, m.commission, m.savingsBalance]),
      "08_MASTER_PROGRAM": programs.map((p) => [p.id, p.code, p.name, p.commission, p.budgetApproved, p.actualSpent, p.lpjStatus]),
      "09_TRANSAKSI_PEMASUKAN": allTx
        .filter((t) => t.txType === "INCOME" && !t.isReversed && !t.reversalTxId)
        .map((t) => [t.id, t.txDate, t.description, t.categoryId, t.fundId, t.amount, t.approvalStatus]),
      "10_TRANSAKSI_PENGELUARAN": allTx
        .filter((t) => t.txType === "EXPENSE" && !t.isReversed && !t.reversalTxId)
        .map((t) => [t.id, t.txDate, t.description, t.categoryId, t.fundId, t.amount, t.approvalStatus]),
      "11_TRANSAKSI_TRANSFER": allTx
        .filter((t) => t.txType === "TRANSFER" && !t.isReversed)
        .map((t) => [t.id, t.txDate, t.description, t.cashBankId, t.amount, t.referenceNumber || "-"]),
      "12_JURNAL_UMUM": allTx.flatMap((t) =>
        t.journal.lines.map((l) => [t.batchId, t.txDate, l.accountCode, l.accountName, l.debit, l.credit, l.description])
      ),
      "13_BUKU_BESAR": ledger.map((r) => [r.txDate, r.txId, r.accountCode, r.accountName, r.debit, r.credit, r.runningBalance]),
      "14_NERACA_SALDO": tb.rows.map((r) => [r.accountCode, r.accountName, r.category, r.totalDebit, r.totalCredit, r.endingBalance]),
      "15_ANGGARAN": budgets.map((b) => [b.id, b.period, b.categoryName, b.fundId, b.approvedAmount, b.status]),
      "16_REALISASI_ANGGARAN": budgets.map((b) => [b.categoryName, b.approvedAmount, b.actualAmount, b.remainingAmount, b.utilizationPercentage]),
      "17_PERSEBAHAN": allTx
        .filter((t) => t.txType === "INCOME" && !t.isReversed && !t.reversalTxId)
        .map((t) => [t.id, t.txDate, t.counterpartyName || "Jemaat", t.categoryId, t.amount, t.referenceNumber || "-"]),
      "18_TABUNGAN_ANGGOTA": MemberService.listHistory().map((h) => [h.id, h.txDate, h.memberName, h.kind, h.accountCode, h.amount]),
      "19_ARUS_KAS": [
        ["Arus Kas Masuk Operasional", "Penerimaan Persembahan & Donasi", rep.cashFlows.operatingInflow],
        ["Arus Kas Keluar Operasional", "Pembayaran Beban Pelayanan & Utilitas", -rep.cashFlows.operatingOutflow],
        ["Arus Kas Kustodian Bersih", "Setoran / Penarikan Tabungan Anggota (2101)", rep.cashFlows.custodialNetInflow],
      ],
      "20_LAPORAN_KEUANGAN": [
        ["Total Aset Kas & Bank", "NERACA", rep.balanceSheet.totalAssets],
        ["Total Liabilitas Kustodian", "NERACA", rep.balanceSheet.totalLiabilities],
        ["Total Aset Neto Gereja", "NERACA", rep.balanceSheet.totalNetAssets],
        ["Surplus / (Defisit) Aktivitas", "ISAK 35", rep.isak35Activity.totalNetChange],
      ],
      "21_AUDIT_TRAIL": audit.slice(0, 50).map((a) => [a.id, a.timestamp, a.actorUserId, a.actionType, a.targetId, a.executionStatus, a.summary]),
      "22_BACKUP_LOG": backups.map((b) => [b.id, b.createdAt, b.fileName, b.sizeLabel, b.sha256, b.verified ? "TERVERIFIKASI" : "MENUNGGU"]),
      "23_SYNC_LOG": syncLogs.map((s) => [s.id, s.timestamp, s.direction, s.status, s.sheetsUpdated, s.notes]),
      "24_DATA_DICTIONARY": [
        ["amount", "Decimal(19,2)", "Rp #,##0", "Presisi moneter tanpa floating point"],
        ["txDate", "Date", "YYYY-MM-DD", "Tanggal transaksi zona waktu Asia/Jakarta (WIB)"],
        ["fundId", "String FK", "FND-xxx", "Identitas pemisahan Dana Bebas vs Terikat"],
      ],
    };

    return SHEET_DEFINITIONS.map((def, idx) => {
      const sampleRows = rowsBySheet[def.sheetName] || [];
      return {
        index: idx + 1,
        ...def,
        rowCount: sampleRows.length,
        sampleRows,
      };
    });
  }

  static getSyncLogs(): SheetSyncLogItem[] {
    return [...syncLogs];
  }

  static triggerControlledSync(actorUserId: string): SheetSyncLogItem {
    const workbook = this.buildWorkbook();
    const totalRows = workbook.reduce((s, sh) => s + sh.rowCount, 0);
    const log: SheetSyncLogItem = {
      id: `SYNC-${Date.now().toString(36).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      direction: "EXPORT_POSTGRES_TO_SHEETS",
      status: "SUCCESS",
      sheetsUpdated: workbook.length,
      recordsCount: totalRows,
      actorUserId,
      notes: `Ekspor workbook 24 sheet selesai (${totalRows} baris tersinkronisasi secara idempoten).`,
    };
    syncLogs.unshift(log);
    return log;
  }
}
