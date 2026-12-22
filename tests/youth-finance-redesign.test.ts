import { describe, it, expect, beforeEach } from "vitest";
import { YOUTH_NAVIGATION } from "@/config/navigation";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { TransactionService } from "@/modules/transactions/transaction-service";

describe("Youth Finance Redesign Verification", () => {
  beforeEach(() => {
    TransactionService._clearStore();
  });

  it("includes all mandatory Pemuda GMIM navigation items without duplicate hrefs", () => {
    const items = YOUTH_NAVIGATION.flatMap((g) => g.items);
    expect(items.length).toBeGreaterThanOrEqual(22);
    expect(items.every((i) => i.isAvailable)).toBe(true);

    const hrefs = items.map((i) => i.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain("/keuangan/utang-internal");
    expect(hrefs).toContain("/transaksi/riwayat-perubahan");
    expect(hrefs).toContain("/dashboard");
    expect(hrefs).toContain("/transaksi");
    expect(hrefs).toContain("/keuangan/kas-bank");
    expect(hrefs).toContain("/anggota/tabungan");
    expect(hrefs).toContain("/anggota/iuran-pemuda");
    expect(hrefs).toContain("/keuangan/persembahan");
    expect(hrefs).toContain("/keuangan/pencarian-dana");
    expect(hrefs).toContain("/keuangan/utang");
    expect(hrefs).toContain("/kegiatan/anggaran");
    expect(hrefs).toContain("/perencanaan/anggaran-bulanan");
    expect(hrefs).toContain("/laporan/aktivitas");
    expect(hrefs).toContain("/anggota");
    expect(hrefs).toContain("/otomasi/telegram");
    expect(hrefs).toContain("/otomasi/jadwal");
    expect(hrefs).toContain("/sistem/backup-restore");
    expect(hrefs).toContain("/sistem/pengaturan-gereja");
  });

  it("supports Kas, Bank, and E-Wallet accounts with neutral transfer accounting", () => {
    const accounts = CashBankService.getAllAccounts();
    const ids = accounts.map((a) => a.id);
    expect(ids).toContain("CB-CASH-01");
    expect(ids).toContain("CB-BANK-BCA");
    expect(ids).toContain("CB-EWALLET-01");

    const transfer = TransactionService.recordTransfer(
      {
        txDate: "2026-12-06",
        sourceCashBankId: "CB-CASH-01",
        destinationCashBankId: "CB-EWALLET-01",
        amount: 500000,
        adminFee: 0,
        referenceNumber: "TRF-EW-01",
        description: "Top up E-Wallet Pemuda dari Kas Tunai",
        idempotencyKey: "TEST-TRF-EW-01",
      },
      "USR-TREASURER-01",
      "1101",
      "Kas Kecil (Brankas Gereja)",
      "1105",
      "E-Wallet / QRIS Pemuda"
    );

    TransactionService.syncBalancesForPostedRecord(transfer);
    const summary = TransactionService.getTransactionSummary({});
    expect(summary.totalIncome).toBe(0);
    expect(summary.totalExpense).toBe(0);
  });
});
