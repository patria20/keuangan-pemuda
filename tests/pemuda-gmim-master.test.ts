import { describe, it, expect, beforeEach } from "vitest";
import { TelegramAuthService } from "@/modules/telegram/telegram-auth";
import { ReceiptOcrService } from "@/modules/telegram/receipt-ocr-service";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { MemberService } from "@/modules/members/member-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import {
  PemudaSheetsSyncService,
  PEMUDA_SHEETS_TABS,
} from "@/modules/integrations/pemuda-sheets-service";
import { WitaSchedulerService } from "@/modules/automation/wita-scheduler-service";
import { WeeklyReportService } from "@/modules/reports/weekly-report-service";
import { EncryptedBackupService } from "@/modules/automation/encrypted-backup-service";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { getInMemoryAuditBuffer } from "@/modules/audit/audit-logger";

describe("Pemuda GMIM Master Implementation — 17 Mandatory Verification Areas", () => {
  beforeEach(() => {
    TransactionService._clearStore();
    TelegramBotService._clearDraftsForTest();
    TelegramAuthService._resetForTest();
    OfferingService._clearForTest();
    FundraisingService._clearForTest();
    DebtService._clearForTest();
    PemudaSheetsSyncService._clearForTest();
    WitaSchedulerService._clearForTest();
    EncryptedBackupService._clearForTest();
  });

  // 1. OCR dan ekstraksi nominal + 2. Kategorisasi transaksi
  it("1 & 2. Extracts store, date, amount, and categorizes receipt text without assuming missing fields", async () => {
    const parsed = await ReceiptOcrService.parseReceiptText({
      ocrText: "TOKO ROTI MANADO\nTanggal: 2026-12-06\nSnack Rapat Pemuda\nTotal: Rp 175.000\nBayar: Kas Kecil",
    });

    expect(parsed.merchant).toContain("TOKO ROTI MANADO");
    expect(parsed.txDate).toBe("2026-12-06");
    expect(parsed.totalAmount).toBe(175000);
    expect(parsed.txType).toBe("EXPENSE");
    expect(parsed.suggestedCategoryId).toBe("CAT-KGT");
    expect(parsed.suggestedCashBankId).toBe("CB-CASH-01");
    expect(parsed.missingFields).toHaveLength(0);

    const incomplete = await ReceiptOcrService.parseReceiptText({
      ocrText: "Struk buram tanpa nominal dan tanggal",
    });
    expect(incomplete.missingFields).toContain("nominal");
    expect(incomplete.missingFields).toContain("tanggal");
  });

  // 3. Konfirmasi transaksi & 4. Koreksi transaksi & 6. Perhitungan saldo
  it("3, 4 & 6. Only confirmed Telegram drafts affect account balances and support correction", async () => {
    const beforeBalance = CashBankService.getAccountById("CB-CASH-01")!.currentBalance;

    const draftReply = await TelegramBotService.handleIncomingMessage({
      telegramUserId: "TG-8812031",
      ocrText: "INDOMARET MANADO\n2026-12-06\nAqua & Snack Rapat Pemuda\nTotal: Rp 120.000\nKas Kecil",
    });

    expect(draftReply.ok).toBe(true);
    expect(draftReply.draft?.status).toBe("AWAITING_CONFIRMATION");
    // Belum dikonfirmasi -> saldo belum berubah
    expect(CashBankService.getAccountById("CB-CASH-01")!.currentBalance).toBe(beforeBalance);

    // 4. Koreksi nominal dari 120.000 menjadi 150.000
    const editReply = await TelegramBotService.handleAction({
      telegramUserId: "TG-8812031",
      action: "EDIT",
      draftId: draftReply.draft!.id,
      correction: { amount: 150000 },
    });
    expect(editReply.draft?.amount).toBe(150000);

    // 3. Konfirmasi -> memengaruhi saldo & mengembalikan nomor transaksi + saldo terbaru
    const confirmReply = await TelegramBotService.handleAction({
      telegramUserId: "TG-8812031",
      action: "CONFIRM",
      draftId: draftReply.draft!.id,
    });
    expect(confirmReply.ok).toBe(true);
    expect(confirmReply.postedTxId).toBeTruthy();
    expect(confirmReply.latestBalance).toBe(beforeBalance - 150000);
  });

  // 5. Pencegahan duplikasi
  it("5. Detects duplicate transaction/draft with same date and amount", async () => {
    const first = await TelegramBotService.handleIncomingMessage({
      telegramUserId: "TG-8812031",
      ocrText: "PLN LISTRIK\n2026-12-06\nToken Listrik Pemuda\nTotal: Rp 200.000\nKas Kecil",
    });
    await TelegramBotService.handleAction({
      telegramUserId: "TG-8812031",
      action: "CONFIRM",
      draftId: first.draft!.id,
    });

    const dup = await TelegramBotService.handleIncomingMessage({
      telegramUserId: "TG-8812031",
      ocrText: "PLN LISTRIK\n2026-12-06\nToken Listrik Pemuda\nTotal: Rp 200.000\nKas Kecil",
    });
    expect(dup.draft?.duplicateWarning).toContain("Peringatan duplikat");
  });

  // 7. Pemisahan persembahan dari kas
  it("7. Keeps worship offerings strictly separated from Youth Cash balances", () => {
    const cashBefore = CashBankService.getAllAccounts().reduce((s, a) => s + a.currentBalance, 0);

    const offering = OfferingService.recordOffering({
      serviceDate: "2026-12-06",
      location: "Kolom 4 / Gereja Induk",
      serviceType: "Ibadah Pemuda Minggu Malam",
      amount: 1250000,
      recipient: "Bendahara Jemaat",
      recordedBy: "Bendahara Pemuda",
    });

    const cashAfter = CashBankService.getAllAccounts().reduce((s, a) => s + a.currentBalance, 0);
    expect(cashAfter).toBe(cashBefore);

    const report = OfferingService.getOfferingsReport();
    expect(report.totalCollected).toBe(1250000);
    expect(report.totalPendingHandover).toBe(1250000);

    OfferingService.updateHandoverStatus(offering.id, "DISERAHKAN");
    expect(OfferingService.getOfferingsReport().totalHandedOver).toBe(1250000);
  });

  // 8. Tabungan anggota & 9. Iuran anggota
  it("8 & 9. Tracks member savings as liability and member dues with partial payments", () => {
    const member = MemberService.listMembers()[0];
    const startSavings = member.savingsBalance;
    MemberService.recordSavingsOrDuesMutation(
      {
        memberId: member.id,
        kind: "SAVINGS_DEPOSIT",
        amount: 250000,
        cashBankId: "CB-CASH-01",
        txDate: "2026-12-06",
        description: "Setoran tabungan pemuda",
      },
      "USR-TREASURER-01"
    );
    expect(MemberService.listMembers()[0].savingsBalance).toBe(startSavings + 250000);

    const obligations = MemberService.listObligations();
    expect(obligations.length).toBeGreaterThan(0);
    const firstOb = obligations.find((o) => o.status !== "LUNAS");
    if (firstOb) {
      const beforePaid = firstOb.paidAmount;
      const remaining = firstOb.targetAmount - beforePaid;
      const partial = Math.min(50000, remaining);
      MemberService.recordSavingsOrDuesMutation(
        {
          memberId: firstOb.memberId,
          kind: "YOUTH_DUES",
          amount: partial,
          cashBankId: "CB-CASH-01",
          txDate: "2026-12-06",
          description: `Cicilan iuran ${firstOb.title}`,
          obligationId: firstOb.id,
        },
        "USR-TREASURER-01"
      );
      const updated = MemberService.listObligations().find((o) => o.id === firstOb.id)!;
      expect(updated.paidAmount).toBe(beforePaid + partial);
    }
  });

  // 10. Piutang & 12. Pembayaran sebagian (Fundraising)
  it("10 & 12. Records fundraising pledges as receivables without cash until partial/full payment", () => {
    const cashBefore = CashBankService.getAccountById("CB-BANK-BCA")!.currentBalance;
    const prog = FundraisingService.createProgram({
      name: "Bazar Pemuda Natal",
      targetAmount: 5000000,
      dueDate: "2026-12-20",
    });
    const pledge = FundraisingService.createPledge({
      programId: prog.id,
      donorName: "Keluarga Runtuwene",
      pledgedAmount: 1000000,
      dueDate: "2026-12-18",
    });

    // Janji TIDAK memengaruhi kas
    expect(CashBankService.getAccountById("CB-BANK-BCA")!.currentBalance).toBe(cashBefore);
    expect(pledge.remainingReceivable).toBe(1000000);

    // Pembayaran sebagian (cicilan Rp 400.000)
    const part1 = FundraisingService.recordPayment({
      pledgeId: pledge.id,
      amount: 400000,
      paymentDate: "2026-12-06",
      cashBankId: "CB-BANK-BCA",
    });
    expect(part1.pledge.status).toBe("CICILAN");
    expect(part1.pledge.remainingReceivable).toBe(600000);
    expect(CashBankService.getAccountById("CB-BANK-BCA")!.currentBalance).toBe(cashBefore + 400000);

    // AI matcher menemukan sisa piutang Rp 600.000
    const matched = FundraisingService.matchPaymentToPledge("Transfer dari Keluarga Runtuwene", 600000);
    expect(matched?.id).toBe(pledge.id);
  });

  // 11. Utang & 12. Pembayaran sebagian
  it("11 & 12. Tracks debts and partial installment settlements accurately", () => {
    const cashBefore = CashBankService.getAccountById("CB-CASH-01")!.currentBalance;
    const debt = DebtService.createDebt({
      creditorName: "Vendor Sound Manado",
      reason: "Sewa Sound Ibadah Padang",
      totalAmount: 1000000,
      debtDate: "2026-12-01",
      dueDate: "2026-12-15",
    });
    expect(debt.status).toBe("BELUM_LUNAS");

    const cicil = DebtService.payInstallment({
      debtId: debt.id,
      amount: 300000,
      paymentDate: "2026-12-06",
      cashBankId: "CB-CASH-01",
    });
    expect(cicil.debt.status).toBe("CICILAN");
    expect(cicil.debt.remainingAmount).toBe(700000);
    expect(CashBankService.getAccountById("CB-CASH-01")!.currentBalance).toBe(cashBefore - 300000);
  });

  // 13. Google Sheets synchronization (16 tabs, idempotent upsert, retry on failure)
  it("13. Syncs 16 Indonesian tabs idempotently by transaction ID with retry recovery", async () => {
    expect(PEMUDA_SHEETS_TABS).toHaveLength(16);

    const tx = TransactionService.recordIncome(
      {
        txDate: "2026-12-06",
        sourceName: "Pemuda Kolom 1",
        categoryId: "CAT-DON",
        fundId: "FND-GEN",
        cashBankId: "CB-EWALLET-01",
        amount: 300000,
        paymentMethod: "QRIS",
        referenceNumber: "QR-001",
        description: "Donasi QRIS Pemuda",
        receiptUrl: "",
        internalNotes: "",
        idempotencyKey: "GS-TEST-01",
      },
      "USR-TREASURER-01",
      "1105",
      "E-Wallet / QRIS Pemuda",
      "4103",
      "Donasi Pemuda"
    );

    const syncRes = await PemudaSheetsSyncService.syncTransactionById(tx.id, {
      simulateTransientFailureCount: 2,
      maxRetries: 3,
    });
    expect(syncRes.status).toBe("SYNCED");
    expect(syncRes.attempts).toBe(3);

    // Sinkronisasi ulang tidak membuat baris duplikat
    await PemudaSheetsSyncService.syncTransactionById(tx.id);
    const rows = PemudaSheetsSyncService.getTabRows("04_PEMASUKAN");
    expect(rows.filter((r) => r.ID_Transaksi === tx.id)).toHaveLength(1);

    const workbook = PemudaSheetsSyncService.buildWorkbookSnapshot();
    expect(workbook).toHaveLength(16);
  });

  // 14. Telegram authorization & bounded WITA reminders + Weekly report
  it("14. Enforces Telegram allowlist, bounded WITA reminders, and 14-point weekly report", async () => {
    const denied = await TelegramBotService.handleIncomingMessage({
      telegramUserId: "TG-UNKNOWN-999",
      text: "/saldo",
    });
    expect(denied.ok).toBe(false);

    const rem1 = WitaSchedulerService.triggerReminderCycle("SABTU_19_KELENGKAPAN");
    const rem2 = WitaSchedulerService.triggerReminderCycle("SABTU_19_KELENGKAPAN");
    const rem3 = WitaSchedulerService.triggerReminderCycle("SABTU_19_KELENGKAPAN");
    expect(rem1.sent).toBe(true);
    expect(rem2.sent).toBe(true);
    expect(rem3.sent).toBe(false); // Bounded, tidak pernah spam tanpa batas

    const weekly = WeeklyReportService.generateWeeklyReport("Minggu 1 Des 2026");
    const tgText = WeeklyReportService.formatTelegramSummary(weekly);
    expect(tgText).toContain("14. Transaksi Belum Lengkap");
    const pdf = WeeklyReportService.buildPrintablePdfDocument(weekly);
    expect(pdf.htmlContent).toContain("Laporan Keuangan Mingguan Pemuda GMIM");
  });

  // 15. Backup & 16. Restore + 17. Audit trail
  it("15, 16 & 17. Creates AES-256-GCM encrypted backup, verifies SHA-256 restore, and writes audit trail", async () => {
    const pkg = await EncryptedBackupService.createEncryptedBackup("MINGGUAN_SABTU");
    expect(pkg.integrityVerified).toBe(true);
    expect(pkg.driveArchiveId).toBeTruthy();

    const restoreResult = EncryptedBackupService.testRestore(pkg.backupId);
    expect(restoreResult.passed).toBe(true);

    // Simulasi korup -> verifikasi harus gagal
    const tampered = { ...pkg, plaintextSha256: "0000000000000000" };
    const tamperedCheck = EncryptedBackupService.verifyBackupIntegrity(tampered);
    expect(tamperedCheck.valid).toBe(false);

    await AuditIntegrationService.logTransactionCreation(
      "TX-PEMUDA-AUD-1",
      "INCOME",
      500000,
      { channel: "TELEGRAM" },
      { actorUserId: "USR-TREASURER-01", clientIp: "127.0.0.1" }
    );
    const logs = getInMemoryAuditBuffer();
    expect(logs.some((l) => l.targetId === "TX-PEMUDA-AUD-1")).toBe(true);
  });
});
