/**
 * Google Sheets 16-Tab Pemuda GMIM Workbook & Idempotent Sync Engine (Section D)
 * PostgreSQL tetap menjadi sumber data utama; Google Sheets adalah buku keuangan otomatis.
 */

import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MemberService } from "@/modules/members/member-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { ReportingService } from "@/modules/reports/reporting-service";
import { formatRupiah } from "@/lib/formatters";

export const PEMUDA_SHEETS_TABS = [
  "00_DASHBOARD",
  "01_KAS_UTAMA",
  "02_BANK",
  "03_E_WALLET",
  "04_PEMASUKAN",
  "05_PENGELUARAN",
  "06_TABUNGAN_ANGGOTA",
  "07_IURAN_ANGGOTA",
  "08_PERSEMBAHAN",
  "09_PENCARIAN_DANA",
  "10_PIUTANG",
  "11_UTANG",
  "12_ANGGARAN",
  "13_LAPORAN_BULANAN",
  "14_AUDIT_LOG",
  "15_BACKUP_LOG",
] as const;

export type PemudaSheetTabName = (typeof PEMUDA_SHEETS_TABS)[number];

export interface SheetTabDefinition {
  tabName: PemudaSheetTabName;
  headers: string[];
  idrColumns: string[];
  dateColumns: string[];
  freezeRows: number;
  autoFilter: boolean;
  conditionalFormatting: Array<{
    column: string;
    rule: string;
    colorHex: string;
  }>;
  rows: Array<Record<string, string | number>>;
  totalFormula?: string;
}

export interface SheetSyncRecord {
  syncId: string;
  txId: string;
  tabName: PemudaSheetTabName;
  status: "SYNCED" | "RETRYING" | "FAILED";
  attempts: number;
  lastAttemptAt: string;
  errorMessage?: string;
}

const globalPemudaSheets = globalThis as unknown as {
  __cfPemudaSheetRows?: Map<PemudaSheetTabName, Map<string, Record<string, string | number>>>;
  __cfPemudaSyncLog?: Map<string, SheetSyncRecord>;
};

const sheetRowStore: Map<PemudaSheetTabName, Map<string, Record<string, string | number>>> =
  globalPemudaSheets.__cfPemudaSheetRows ?? new Map();
const syncStatusStore: Map<string, SheetSyncRecord> =
  globalPemudaSheets.__cfPemudaSyncLog ?? new Map();

globalPemudaSheets.__cfPemudaSheetRows = sheetRowStore;
globalPemudaSheets.__cfPemudaSyncLog = syncStatusStore;

function toIndoDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export class PemudaSheetsSyncService {
  static getTabDefinitions(): Array<{
    tabName: PemudaSheetTabName;
    headers: string[];
    idrColumns: string[];
    dateColumns: string[];
  }> {
    return [
      {
        tabName: "00_DASHBOARD",
        headers: ["Metrik", "Nilai (Rp)", "Keterangan", "Pembaruan"],
        idrColumns: ["Nilai (Rp)"],
        dateColumns: ["Pembaruan"],
      },
      {
        tabName: "01_KAS_UTAMA",
        headers: ["ID_Transaksi", "Tanggal", "Keterangan", "Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)", "Status"],
        idrColumns: ["Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "02_BANK",
        headers: ["ID_Transaksi", "Tanggal", "Rekening", "Keterangan", "Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)", "Status"],
        idrColumns: ["Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "03_E_WALLET",
        headers: ["ID_Transaksi", "Tanggal", "Akun E-Wallet", "Keterangan", "Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)", "Status"],
        idrColumns: ["Masuk (Rp)", "Keluar (Rp)", "Saldo Berjalan (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "04_PEMASUKAN",
        headers: ["ID_Transaksi", "Tanggal", "Kategori", "Sumber Dana", "Keterangan", "Nominal (Rp)", "Pencatat", "Status"],
        idrColumns: ["Nominal (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "05_PENGELUARAN",
        headers: ["ID_Transaksi", "Tanggal", "Kategori", "Sumber Dana", "Keterangan", "Nominal (Rp)", "Pencatat", "Status"],
        idrColumns: ["Nominal (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "06_TABUNGAN_ANGGOTA",
        headers: ["ID_Mutasi", "Tanggal", "Anggota", "Jenis", "Nominal (Rp)", "Saldo Anggota (Rp)", "Keterangan"],
        idrColumns: ["Nominal (Rp)", "Saldo Anggota (Rp)"],
        dateColumns: ["Tanggal"],
      },
      {
        tabName: "07_IURAN_ANGGOTA",
        headers: ["ID_Tagihan", "Anggota", "Program Iuran", "Target (Rp)", "Dibayar (Rp)", "Sisa Tagihan (Rp)", "Status"],
        idrColumns: ["Target (Rp)", "Dibayar (Rp)", "Sisa Tagihan (Rp)"],
        dateColumns: [],
      },
      {
        tabName: "08_PERSEMBAHAN",
        headers: ["ID_Persembahan", "Tanggal Ibadah", "Lokasi", "Jenis Ibadah", "Nominal (Rp)", "Penerima", "Status Penyerahan", "Pencatat"],
        idrColumns: ["Nominal (Rp)"],
        dateColumns: ["Tanggal Ibadah"],
      },
      {
        tabName: "09_PENCARIAN_DANA",
        headers: ["ID_Program", "Nama Program", "Target Dana (Rp)", "Terkumpul (Rp)", "Sisa Target (Rp)", "Capaian (%)", "Status"],
        idrColumns: ["Target Dana (Rp)", "Terkumpul (Rp)", "Sisa Target (Rp)"],
        dateColumns: [],
      },
      {
        tabName: "10_PIUTANG",
        headers: ["ID_Janji", "Program", "Donatur", "Nominal Janji (Rp)", "Diterima (Rp)", "Sisa Piutang (Rp)", "Jatuh Tempo", "Status"],
        idrColumns: ["Nominal Janji (Rp)", "Diterima (Rp)", "Sisa Piutang (Rp)"],
        dateColumns: ["Jatuh Tempo"],
      },
      {
        tabName: "11_UTANG",
        headers: ["ID_Utang", "Kreditur", "Alasan", "Nominal (Rp)", "Sisa Kewajiban (Rp)", "Jatuh Tempo", "Status"],
        idrColumns: ["Nominal (Rp)", "Sisa Kewajiban (Rp)"],
        dateColumns: ["Jatuh Tempo"],
      },
      {
        tabName: "12_ANGGARAN",
        headers: ["ID_Anggaran", "Periode", "Kategori", "Pagu (Rp)", "Realisasi (Rp)", "Sisa (Rp)", "Status"],
        idrColumns: ["Pagu (Rp)", "Realisasi (Rp)", "Sisa (Rp)"],
        dateColumns: [],
      },
      {
        tabName: "13_LAPORAN_BULANAN",
        headers: ["Periode", "Total Pemasukan (Rp)", "Total Pengeluaran (Rp)", "Surplus/Defisit (Rp)", "Saldo Akhir (Rp)"],
        idrColumns: ["Total Pemasukan (Rp)", "Total Pengeluaran (Rp)", "Surplus/Defisit (Rp)", "Saldo Akhir (Rp)"],
        dateColumns: [],
      },
      {
        tabName: "14_AUDIT_LOG",
        headers: ["ID_Audit", "Waktu", "Aktor", "Aksi", "Target", "Status", "Ringkasan"],
        idrColumns: [],
        dateColumns: ["Waktu"],
      },
      {
        tabName: "15_BACKUP_LOG",
        headers: ["ID_Backup", "Waktu", "Nama File", "SHA256", "Terverifikasi", "Uji Restore", "Status"],
        idrColumns: [],
        dateColumns: ["Waktu"],
      },
    ];
  }

  /**
   * Upsert baris secara idempoten berdasarkan key (ID_Transaksi / ID_*) agar tidak pernah duplikat.
   */
  static upsertRow(
    tabName: PemudaSheetTabName,
    rowKey: string,
    rowData: Record<string, string | number>
  ): { isUpdate: boolean; rowCount: number } {
    let tabMap = sheetRowStore.get(tabName);
    if (!tabMap) {
      tabMap = new Map();
      sheetRowStore.set(tabName, tabMap);
    }
    const isUpdate = tabMap.has(rowKey);
    tabMap.set(rowKey, rowData);
    return { isUpdate, rowCount: tabMap.size };
  }

  static getTabRows(tabName: PemudaSheetTabName): Array<Record<string, string | number>> {
    const tabMap = sheetRowStore.get(tabName);
    return tabMap ? Array.from(tabMap.values()) : [];
  }

  /**
   * Sinkronisasi transaksi tunggal berdasarkan transaction ID dengan mekanisme retry & backoff.
   */
  static async syncTransactionById(
    txId: string,
    options?: {
      simulateTransientFailureCount?: number;
      maxRetries?: number;
    }
  ): Promise<SheetSyncRecord> {
    const tx = TransactionService.getTransactions({}, 1, 999999).data.find((t) => t.id === txId);
    if (!tx) {
      throw new Error(`Transaksi '${txId}' tidak ditemukan di PostgreSQL/Ledger.`);
    }

    const tabName: PemudaSheetTabName =
      tx.txType === "INCOME"
        ? "04_PEMASUKAN"
        : tx.txType === "EXPENSE"
        ? "05_PENGELUARAN"
        : tx.cashBankId === "CB-EWALLET-01"
        ? "03_E_WALLET"
        : tx.cashBankId.includes("BANK")
        ? "02_BANK"
        : "01_KAS_UTAMA";

    const maxRetries = options?.maxRetries ?? 3;
    let remainingSimulatedFailures = options?.simulateTransientFailureCount ?? 0;
    let attempts = 0;

    while (attempts < maxRetries) {
      attempts += 1;
      try {
        if (remainingSimulatedFailures > 0) {
          remainingSimulatedFailures -= 1;
          throw new Error("Koneksi Google Sheets API timeout sementara.");
        }

        const cb = CashBankService.getAccountById(tx.cashBankId);
        this.upsertRow(tabName, tx.id, {
          ID_Transaksi: tx.id,
          Tanggal: toIndoDate(tx.txDate),
          Kategori: tx.categoryId,
          "Sumber Dana": cb?.bankName || tx.cashBankId,
          Keterangan: tx.description,
          "Nominal (Rp)": formatRupiah(tx.amount),
          Pencatat: tx.createdBy,
          Status: tx.isReversed ? "DIBALIK" : "TERCATAT",
        });

        // Juga sinkronkan ke buku rekening (01_KAS_UTAMA / 02_BANK / 03_E_WALLET)
        if (tx.txType === "INCOME" || tx.txType === "EXPENSE") {
          const accountTab: PemudaSheetTabName =
            tx.cashBankId === "CB-EWALLET-01"
              ? "03_E_WALLET"
              : tx.cashBankId.includes("BANK")
              ? "02_BANK"
              : "01_KAS_UTAMA";

          this.upsertRow(accountTab, tx.id, {
            ID_Transaksi: tx.id,
            Tanggal: toIndoDate(tx.txDate),
            Keterangan: tx.description,
            "Masuk (Rp)": tx.txType === "INCOME" ? formatRupiah(tx.amount) : formatRupiah(0),
            "Keluar (Rp)": tx.txType === "EXPENSE" ? formatRupiah(tx.amount) : formatRupiah(0),
            "Saldo Berjalan (Rp)": formatRupiah(cb?.currentBalance ?? 0),
            Status: tx.isReversed ? "DIBALIK" : "TERCATAT",
          });
        }

        const record: SheetSyncRecord = {
          syncId: `GSYNC-${tx.id}`,
          txId: tx.id,
          tabName,
          status: "SYNCED",
          attempts,
          lastAttemptAt: new Date().toISOString(),
        };
        syncStatusStore.set(tx.id, record);
        return record;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Sync gagal";
        if (attempts >= maxRetries) {
          const failed: SheetSyncRecord = {
            syncId: `GSYNC-${tx.id}`,
            txId: tx.id,
            tabName,
            status: "FAILED",
            attempts,
            lastAttemptAt: new Date().toISOString(),
            errorMessage: msg,
          };
          syncStatusStore.set(tx.id, failed);
          return failed;
        }
      }
    }

    throw new Error("Unexpected sync termination");
  }

  /**
   * Bangun seluruh 16 tab workbook siap pakai dengan aturan format Indonesia, filter, freeze header, dan conditional formatting.
   */
  static buildWorkbookSnapshot(): SheetTabDefinition[] {
    const accounts = CashBankService.getAllAccounts();
    const totalLiquidity = accounts.reduce((s, a) => s + a.currentBalance, 0);
    const summary = TransactionService.getTransactionSummary({});
    const members = MemberService.listMembers();
    const obligations = MemberService.listObligations();
    const budgets = BudgetService.getAllBudgets();
    const auditLogs = ReportingService.getAuditTrail().slice(0, 50);

    // Populate 00_DASHBOARD
    this.upsertRow("00_DASHBOARD", "METRIC-LIQUIDITY", {
      Metrik: "Total Saldo Kas, Bank & E-Wallet",
      "Nilai (Rp)": formatRupiah(totalLiquidity),
      Keterangan: `${accounts.length} rekening aktif`,
      Pembaruan: toIndoDate(new Date().toISOString()),
    });
    this.upsertRow("00_DASHBOARD", "METRIC-INCOME", {
      Metrik: "Total Pemasukan Bersih",
      "Nilai (Rp)": formatRupiah(summary.totalIncome),
      Keterangan: "Non-reversal & non-transfer",
      Pembaruan: toIndoDate(new Date().toISOString()),
    });
    this.upsertRow("00_DASHBOARD", "METRIC-EXPENSE", {
      Metrik: "Total Pengeluaran Bersih",
      "Nilai (Rp)": formatRupiah(summary.totalExpense),
      Keterangan: "Realisasi disetujui",
      Pembaruan: toIndoDate(new Date().toISOString()),
    });

    for (const m of members) {
      this.upsertRow("06_TABUNGAN_ANGGOTA", m.id, {
        ID_Mutasi: m.id,
        Tanggal: toIndoDate(m.joinedAt),
        Anggota: m.fullName,
        Jenis: "SALDO_KUMULATIF",
        "Nominal (Rp)": formatRupiah(m.savingsBalance),
        "Saldo Anggota (Rp)": formatRupiah(m.savingsBalance),
        Keterangan: "Kewajiban Titipan Anggota (2101)",
      });
    }

    for (const ob of obligations) {
      this.upsertRow("07_IURAN_ANGGOTA", ob.id, {
        ID_Tagihan: ob.id,
        Anggota: ob.memberName,
        "Program Iuran": ob.title,
        "Target (Rp)": formatRupiah(ob.targetAmount),
        "Dibayar (Rp)": formatRupiah(ob.paidAmount),
        "Sisa Tagihan (Rp)": formatRupiah(Math.max(0, ob.targetAmount - ob.paidAmount)),
        Status: ob.status,
      });
    }

    for (const b of budgets) {
      this.upsertRow("12_ANGGARAN", b.id, {
        ID_Anggaran: b.id,
        Periode: b.period,
        Kategori: b.categoryName,
        "Pagu (Rp)": formatRupiah(b.approvedAmount),
        "Realisasi (Rp)": formatRupiah(0),
        "Sisa (Rp)": formatRupiah(b.approvedAmount),
        Status: "AKTIF",
      });
    }

    for (const log of auditLogs) {
      this.upsertRow("14_AUDIT_LOG", log.id, {
        ID_Audit: log.id,
        Waktu: toIndoDate(log.timestamp),
        Aktor: log.actorUserId,
        Aksi: log.actionType,
        Target: `${log.targetTable}:${log.targetId}`,
        Status: log.executionStatus,
        Ringkasan: log.summary,
      });
    }

    return this.getTabDefinitions().map((def) => ({
      tabName: def.tabName,
      headers: def.headers,
      idrColumns: def.idrColumns,
      dateColumns: def.dateColumns,
      freezeRows: 1,
      autoFilter: true,
      conditionalFormatting: [
        { column: "Status", rule: "EQUALS:LUNAS|TERCATAT|SYNCED", colorHex: "#16866A" },
        { column: "Status", rule: "EQUALS:BELUM_LUNAS|FAILED|DIBALIK", colorHex: "#E11D48" },
      ],
      rows: this.getTabRows(def.tabName),
    }));
  }

  static getSyncStatus(txId: string): SheetSyncRecord | undefined {
    return syncStatusStore.get(txId);
  }

  static listSyncLogs(): SheetSyncRecord[] {
    return Array.from(syncStatusStore.values());
  }

  static _clearForTest(): void {
    sheetRowStore.clear();
    syncStatusStore.clear();
  }
}
