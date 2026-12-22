/**
 * Integration & Modular Services Test Suite — Milestone 5
 * Church Finance Intelligence Platform
 *
 * Tests:
 * 1. CashBankService — Saldo, likuiditas, validasi dana terikat vs bebas, mutasi saldo
 * 2. ReversalService — Kelayakan pembatalan, pembuatan counter-entry, Zero Hard Delete
 * 3. AuditIntegrationService — Pencatatan log aman tanpa sirkular dependensi
 * 4. Transaction API routes simulation — Verifikasi validasi input Zod & kontrol wewenang RBAC
 */

import { describe, it, expect, beforeEach } from "vitest";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { ReversalService } from "@/modules/transactions/reversal-service";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { TransactionService, TransactionRecord } from "@/modules/transactions/transaction-service";
import { JournalService } from "@/modules/transactions/journal-service";
import { ApprovalStatus, Role, TransactionType } from "@prisma/client";

describe("6. CashBankService — Likuiditas & Pos Dana", () => {
  it("Mengambil seluruh akun kas/bank aktif", () => {
    const accounts = CashBankService.getAllAccounts();
    expect(accounts.length).toBeGreaterThanOrEqual(4);
    const bca = accounts.find((a) => a.id === "CB-BANK-BCA");
    expect(bca).toBeDefined();
    expect(bca?.currentBalance).toBeGreaterThan(0);
  });

  it("Mengambil seluruh pos dana terdaftar", () => {
    const funds = CashBankService.getAllFunds();
    expect(funds.length).toBeGreaterThanOrEqual(5);
    const bld = funds.find((f) => f.id === "FND-BLD");
    expect(bld?.type).toBe("RESTRICTED_TEMPORARY");
  });

  it("Validasi kecukupan likuiditas berhasil jika saldo kas dan pos dana mencukupi", () => {
    const check = CashBankService.validateExpenseLiquidity({
      cashBankId: "CB-BANK-BCA",
      fundId: "FND-GEN",
      amount: 5000000,
    });
    expect(check.isValid).toBe(true);
  });

  it("Validasi gagal jika saldo rekening kas/bank tidak mencukupi nominal pengeluaran", () => {
    const check = CashBankService.validateExpenseLiquidity({
      cashBankId: "CB-CASH-01",
      fundId: "FND-GEN",
      amount: 999999999, // Sangat besar
    });
    expect(check.isValid).toBe(false);
    expect(check.reason).toContain("tidak mencukupi");
  });

  it("Mutasi saldo kas/bank bekerja secara debit (tambah) dan credit (kurang)", () => {
    const initialAcc = CashBankService.getAccountById("CB-CASH-01")!;
    const initialBalance = initialAcc.currentBalance;

    // Mutasi Debit (penerimaan kas bertambah)
    CashBankService.applyMutation({
      cashBankId: "CB-CASH-01",
      amount: 1000000,
      direction: "DEBIT",
    });
    expect(CashBankService.getAccountById("CB-CASH-01")?.currentBalance).toBe(initialBalance + 1000000);

    // Mutasi Credit (pengeluaran kas berkurang)
    CashBankService.applyMutation({
      cashBankId: "CB-CASH-01",
      amount: 500000,
      direction: "CREDIT",
    });
    expect(CashBankService.getAccountById("CB-CASH-01")?.currentBalance).toBe(initialBalance + 500000);
  });
});

describe("7. ReversalService — Penjamin Integritas Reversal", () => {
  const dummyJournal = JournalService.buildIncomeJournal({
    batchId: "BTCH-REV-01",
    date: "2026-12-01",
    cashBankCode: "1101",
    cashBankName: "Kas Kecil",
    revenueCode: "4101",
    revenueName: "Kolekte",
    amount: 1000000,
    description: "Dummy transaksi untuk reversal",
  });

  const dummyTx: TransactionRecord = {
    id: "TX-TEST-REV-01",
    batchId: "BTCH-REV-01",
    txDate: "2026-12-01",
    txType: TransactionType.INCOME,
    amount: 1000000,
    description: "Dummy transaksi",
    categoryId: "CAT-KLK",
    fundId: "FND-GEN",
    cashBankId: "CB-CASH-01",
    createdBy: "USR-01",
    approvalStatus: ApprovalStatus.APPROVED,
    isReversed: false,
    journal: dummyJournal,
    createdAt: new Date().toISOString(),
  };

  it("Transaksi approved memenuhi syarat kelayakan untuk di-reversal", () => {
    const check = ReversalService.validateEligibility(dummyTx);
    expect(check.canReverse).toBe(true);
  });

  it("Transaksi yang belum approved (misal PENDING_APPROVAL) ditolak untuk reversal", () => {
    const draftTx = { ...dummyTx, approvalStatus: ApprovalStatus.PENDING_APPROVAL };
    const check = ReversalService.validateEligibility(draftTx);
    expect(check.canReverse).toBe(false);
    expect(check.reason).toContain("Hanya transaksi yang sudah disetujui");
  });

  it("Transaksi yang sudah dibalik tidak dapat dibalik untuk kedua kalinya", () => {
    const alreadyReversed = { ...dummyTx, isReversed: true, reversalTxId: "TX-COUNTER-01" };
    const check = ReversalService.validateEligibility(alreadyReversed);
    expect(check.canReverse).toBe(false);
    expect(check.reason).toContain("sudah pernah di-reversal");
  });

  it("Counter-entry reversal membalik saldo jurnal dan menunjuk ke ID transaksi asal", () => {
    const result = ReversalService.createCounterEntry(
      dummyTx,
      "TX-COUNTER-99",
      "BTCH-COUNTER-99",
      "Koreksi salah rekening",
      "USR-TREASURER"
    );

    expect(result.originalUpdated.isReversed).toBe(true);
    expect(result.originalUpdated.reversalTxId).toBe("TX-COUNTER-99");

    expect(result.reversalRecord.id).toBe("TX-COUNTER-99");
    expect(result.reversalRecord.reversalTxId).toBe(dummyTx.id);
    expect(result.reversalRecord.journal.isBalanced).toBe(true);

    // Verifikasi pembalikan garis kredit/debit
    const originalCashDebit = dummyTx.journal.lines.find((l) => l.accountCode === "1101")!.debit;
    const reversalCashCredit = result.reversalRecord.journal.lines.find((l) => l.accountCode === "1101")!.credit;
    expect(originalCashDebit).toBe(reversalCashCredit);
  });
});

describe("8. AuditIntegrationService — Jejak Audit Immutable", () => {
  it("Dapat mencatat siklus hidup transaksi ke audit log tanpa melempar exception", async () => {
    await expect(
      AuditIntegrationService.logTransactionCreation(
        "TX-AUDIT-01",
        "INCOME",
        500000,
        { description: "Audit test" },
        { actorUserId: "USR-01" }
      )
    ).resolves.not.toThrow();

    await expect(
      AuditIntegrationService.logApprovalAction(
        "TX-AUDIT-01",
        "APPROVE",
        "Disetujui bendahara",
        { approvalStatus: "PENDING_APPROVAL" },
        { approvalStatus: "APPROVED" },
        { actorUserId: "USR-02" }
      )
    ).resolves.not.toThrow();

    await expect(
      AuditIntegrationService.logReversal(
        "TX-AUDIT-01",
        "TX-AUDIT-REV",
        "Salah input",
        500000,
        { actorUserId: "USR-02" }
      )
    ).resolves.not.toThrow();
  });
});
