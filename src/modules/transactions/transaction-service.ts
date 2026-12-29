/**
 * Transaction Service — Core Financial Transaction Engine
 * Church Finance Intelligence Platform
 *
 * Implements:
 * - Income recording with balanced double-entry journal
 * - Expense recording with approval tier evaluation
 * - Inter-account transfers (zero revenue/expense impact)
 * - Member custodial savings deposits/withdrawals (Account 2101/2103 Liability)
 * - Approval processing with Two-Person Rule
 * - Reversal (zero hard delete — counter-entry only)
 * - Closed-period protection
 * - Idempotency key deduplication
 * - Financial event emission
 */

import { ApprovalStatus, TransactionType } from "@prisma/client";
import { JournalService, BalancedJournalEntry } from "./journal-service";
import { ApprovalService } from "./approval-service";
import { FinancialEventService } from "./financial-event-service";
import { AttachmentService } from "./attachment-service";
import { CashBankService } from "./cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import {
  IncomeInput,
  ExpenseInput,
  TransferInput,
  ApprovalActionInput,
  ReversalActionInput,
} from "./validation";

export interface TransactionRecord {
  id: string;
  batchId: string;
  txDate: string;
  txType: TransactionType;
  amount: number;
  description: string;
  categoryId: string;
  fundId: string;
  cashBankId: string;
  destinationCashBankId?: string;
  counterpartyName?: string;
  memberId?: string;
  programId?: string;
  createdBy: string;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  rejectionReason?: string;
  isReversed: boolean;
  reversalTxId?: string;
  reversalReason?: string;
  receiptUrl?: string;
  referenceNumber?: string;
  journal: BalancedJournalEntry;
  createdAt: string;
}

export interface TransactionFilter {
  startDate?: string;
  endDate?: string;
  txType?: TransactionType;
  categoryId?: string;
  fundId?: string;
  cashBankId?: string;
  approvalStatus?: ApprovalStatus;
  searchText?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  totalTransferIn: number;
  totalTransferOut: number;
  txCount: number;
  pendingApprovalCount: number;
}

const globalTx = globalThis as unknown as {
  __cfTxStore?: Map<string, TransactionRecord>;
  __cfIdemKeys?: Set<string>;
  __cfTxSeq?: number;
  __cfBatchSeq?: number;
  __cfTxSeeded?: boolean;
};

const store: Map<string, TransactionRecord> = globalTx.__cfTxStore ?? new Map();
const idempotencyKeys: Set<string> = globalTx.__cfIdemKeys ?? new Set();
globalTx.__cfTxStore = store;
globalTx.__cfIdemKeys = idempotencyKeys;

if (globalTx.__cfTxSeq === undefined) globalTx.__cfTxSeq = 1;
if (globalTx.__cfBatchSeq === undefined) globalTx.__cfBatchSeq = 1;

function generateTxId(): string {
  const seq = String(globalTx.__cfTxSeq!++).padStart(6, "0");
  return `TX-${new Date().getFullYear()}-${seq}`;
}

function generateBatchId(): string {
  const seq = String(globalTx.__cfBatchSeq!++).padStart(5, "0");
  return `BTCH-${new Date().getFullYear()}-${seq}`;
}

function assertPeriodOpen(txDate: string): void {
  if (MasterDataService.isPeriodClosed(txDate)) {
    throw new Error(
      `Periode akuntansi '${txDate.slice(0, 7)}' telah ditutup (Closed-Period Protection). Hubungi Super Admin atau Bendahara untuk membuka periode jika ada penyesuaian resmi.`
    );
  }
}

function applyPostedBalances(record: TransactionRecord, reverseFactor: 1 | -1 = 1): void {
  if (record.txType === TransactionType.INCOME || record.txType === TransactionType.SAVINGS_DEPOSIT) {
    CashBankService.applyMutation({
      cashBankId: record.cashBankId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "DEBIT" : "CREDIT",
    });
    CashBankService.applyFundMutation({
      fundId: record.fundId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "INCREASE" : "DECREASE",
    });
  } else if (
    record.txType === TransactionType.EXPENSE ||
    record.txType === TransactionType.SAVINGS_WITHDRAWAL
  ) {
    CashBankService.applyMutation({
      cashBankId: record.cashBankId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "CREDIT" : "DEBIT",
    });
    CashBankService.applyFundMutation({
      fundId: record.fundId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "DECREASE" : "INCREASE",
    });
  } else if (record.txType === TransactionType.TRANSFER && record.destinationCashBankId) {
    CashBankService.applyMutation({
      cashBankId: record.cashBankId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "CREDIT" : "DEBIT",
    });
    CashBankService.applyMutation({
      cashBankId: record.destinationCashBankId,
      amount: record.amount,
      direction: reverseFactor === 1 ? "DEBIT" : "CREDIT",
    });
  }
}

export class TransactionService {
  /**
   * Populates realistic operational ledger records ONLY once for runtime UI/API use.
   * Never invoked after _clearStore() in tests.
   */
  static ensureDemoLedgerSeeded(): void {
    // P0 Zero-Data Hardening: NEVER auto-seed demo financial data in runtime.
    // Demo data is only permitted when explicitly opted in with ALLOW_DEMO_SEED=true.
    if (process.env.ALLOW_DEMO_SEED !== "true") {
      globalTx.__cfTxSeeded = true;
      return;
    }
    if (globalTx.__cfTxSeeded) return;
    globalTx.__cfTxSeeded = true;
    if (store.size > 0) return;

    const initialEntries: Array<() => void> = [
      // Previous Month (Nov 2026) baseline records for MoM comparison & trends
      () =>
        this.recordIncome(
          {
            txDate: "2026-11-15",
            sourceName: "Jemaat Ibadah Umum",
            categoryId: "CAT-KLK",
            fundId: "FND-GEN",
            cashBankId: "CB-CASH-01",
            amount: 21500000,
            paymentMethod: "CASH",
            referenceNumber: "KLK-NOV-01",
            description: "Kolekte Ibadah Minggu November 2026",
            receiptUrl: "",
            internalNotes: "",
            idempotencyKey: "SEED-202611-001",
          },
          "USR-TREASURER-01",
          "1101",
          "Kas Kecil (Brankas Gereja)",
          "4101",
          "Persembahan Kolekte Ibadah Umum"
        ),
      () =>
        this.recordIncome(
          {
            txDate: "2026-11-22",
            sourceName: "Persepuluhan Jemaat",
            categoryId: "CAT-PPL",
            fundId: "FND-GEN",
            cashBankId: "CB-BANK-BCA",
            amount: 24500000,
            paymentMethod: "BANK_TRANSFER",
            referenceNumber: "PPL-NOV-02",
            description: "Persepuluhan Transfer BCA November 2026",
            receiptUrl: "",
            internalNotes: "",
            idempotencyKey: "SEED-202611-002",
          },
          "USR-TREASURER-01",
          "1102",
          "Bank BCA — Rekening Operasional",
          "4102",
          "Persembahan Persepuluhan Jemaat"
        ),
      () =>
        this.recordExpense(
          {
            txDate: "2026-11-25",
            payeeName: "PLN & Telkom Indonesia",
            categoryId: "CAT-UTL",
            fundId: "FND-OPS",
            programId: "UMUM",
            cashBankId: "CB-BANK-BCA",
            amount: 4200000,
            paymentMethod: "BANK_TRANSFER",
            invoiceNumber: "INV-PLN-NOV26",
            description: "Pembayaran Tagihan Listrik PLN & Internet November",
            receiptUrl: "",
            idempotencyKey: "SEED-202611-003",
          },
          "USR-DEPUTY-01",
          "5201",
          "Beban Utilitas (Listrik, Air, Internet)",
          "1102",
          "Bank BCA — Rekening Operasional"
        ),
      () =>
        this.recordExpense(
          {
            txDate: "2026-11-28",
            payeeName: "CV Karya Mandiri Sound",
            categoryId: "CAT-SND",
            fundId: "FND-OPS",
            programId: "UMUM",
            cashBankId: "CB-BANK-BCA",
            amount: 8500000,
            paymentMethod: "BANK_TRANSFER",
            invoiceNumber: "INV-SND-881",
            description: "Pengajuan Pengadaan Mixer Audio Ibadah Utama",
            receiptUrl: "",
            idempotencyKey: "SEED-202611-004",
          },
          "USR-DEPUTY-01",
          "5204",
          "Peralatan Sound & Multimedia",
          "1102",
          "Bank BCA — Rekening Operasional"
        ),
      // Current Month (Dec 2026)
      () =>
        this.recordIncome(
          {
            txDate: "2026-12-01",
            sourceName: "Jemaat Ibadah Pagi & Sore",
            categoryId: "CAT-KLK",
            fundId: "FND-GEN",
            cashBankId: "CB-CASH-01",
            amount: 18500000,
            paymentMethod: "CASH",
            referenceNumber: "KLK-DEC-W1",
            description: "Persembahan Kolekte Ibadah Minggu I Desember 2026",
            receiptUrl: "",
            internalNotes: "",
            idempotencyKey: "SEED-202612-001",
          },
          "USR-TREASURER-01",
          "1101",
          "Kas Kecil (Brankas Gereja)",
          "4101",
          "Persembahan Kolekte Ibadah Umum"
        ),
      () =>
        this.recordIncome(
          {
            txDate: "2026-12-02",
            sourceName: "Jemaat Wilayah Barat",
            categoryId: "CAT-PPL",
            fundId: "FND-GEN",
            cashBankId: "CB-BANK-BCA",
            amount: 21250000,
            paymentMethod: "BANK_TRANSFER",
            referenceNumber: "TRF-PPL-902",
            description: "Persepuluhan Jemaat Transfer Bank BCA",
            receiptUrl: "",
            internalNotes: "",
            idempotencyKey: "SEED-202612-002",
          },
          "USR-TREASURER-01",
          "1102",
          "Bank BCA — Rekening Operasional",
          "4102",
          "Persembahan Persepuluhan Jemaat"
        ),
      () =>
        this.recordIncome(
          {
            txDate: "2026-12-03",
            sourceName: "Donatur Pembangunan",
            categoryId: "CAT-BLD",
            fundId: "FND-BLD",
            cashBankId: "CB-BANK-BNI",
            amount: 15000000,
            paymentMethod: "BANK_TRANSFER",
            referenceNumber: "BLD-DEC-003",
            description: "Donasi Khusus Pembangunan Gedung Lantai 2",
            receiptUrl: "",
            internalNotes: "",
            idempotencyKey: "SEED-202612-003",
          },
          "USR-TREASURER-01",
          "1103",
          "Bank BNI — Rekening Pembangunan",
          "4201",
          "Donasi Khusus Pembangunan Gedung"
        ),
      () =>
        this.recordExpense(
          {
            txDate: "2026-12-04",
            payeeName: "Pdt. Samuel Wijaya",
            categoryId: "CAT-HON",
            fundId: "FND-GEN",
            programId: "UMUM",
            cashBankId: "CB-CASH-01",
            amount: 3500000,
            paymentMethod: "CASH",
            invoiceNumber: "HON-DEC-01",
            description: "Honorarium Pembicara Kebaktian Kebangunan Rohani",
            receiptUrl: "",
            idempotencyKey: "SEED-202612-004",
          },
          "USR-RECORDER-01",
          "5101",
          "Honorarium Pelayan & Pembicara",
          "1101",
          "Kas Kecil (Brankas Gereja)"
        ),
      () =>
        this.recordExpense(
          {
            txDate: "2026-12-04",
            payeeName: "Toko Buku & ATK Gramedia",
            categoryId: "CAT-ATK",
            fundId: "FND-OPS",
            programId: "UMUM",
            cashBankId: "CB-CASH-01",
            amount: 425000,
            paymentMethod: "CASH",
            invoiceNumber: "NOTA-ATK-114",
            description: "Pembelian ATK Sekretariat & Kertas Tata Ibadah",
            receiptUrl: "",
            idempotencyKey: "SEED-202612-005",
          },
          "USR-RECORDER-01",
          "5202",
          "Perlengkapan Kantor & Ibadah",
          "1101",
          "Kas Kecil (Brankas Gereja)"
        ),
      () =>
        this.recordTransfer(
          {
            txDate: "2026-12-05",
            sourceCashBankId: "CB-CASH-01",
            destinationCashBankId: "CB-BANK-BCA",
            amount: 10000000,
            adminFee: 0,
            referenceNumber: "SETOR-BCA-0512",
            description: "Setoran Tunai Brankas Gereja ke Rekening BCA",
            idempotencyKey: "SEED-202612-006",
          },
          "USR-TREASURER-01",
          "1101",
          "Kas Kecil (Brankas Gereja)",
          "1102",
          "Bank BCA — Rekening Operasional"
        ),
      () =>
        this.recordCustodialSavings(
          {
            txDate: "2026-12-05",
            memberId: "MBR-001",
            memberName: "Yohanes Santoso",
            direction: "DEPOSIT",
            amount: 2500000,
            cashBankId: "CB-CASH-01",
            description: "Setoran Tabungan Natal & Ziarah Anggota",
            idempotencyKey: "SEED-202612-007",
          },
          "USR-RECORDER-01"
        ),
    ];

    for (const run of initialEntries) {
      try {
        run();
      } catch {
        // Seed idempotent guard
      }
    }

    // Approve Nov utility expense so Nov dashboard comparison has approved actuals
    const novUtil = Array.from(store.values()).find(
      (r) => r.referenceNumber === "INV-PLN-NOV26"
    );
    if (novUtil && novUtil.approvalStatus === ApprovalStatus.PENDING_APPROVAL) {
      try {
        this.processApproval(
          { txId: novUtil.id, action: "APPROVE", comments: "Tagihan rutin bulanan terverifikasi." },
          "USR-TREASURER-01",
          "TREASURER" as import("@prisma/client").Role
        );
      } catch {
        // ignore
      }
    }
  }

  static recordIncome(
    input: IncomeInput,
    actorUserId: string,
    cashBankCode: string,
    cashBankName: string,
    revenueCode: string,
    revenueName: string
  ): TransactionRecord {
    assertPeriodOpen(input.txDate);

    if (idempotencyKeys.has(input.idempotencyKey)) {
      throw new Error(
        `Duplikasi transaksi terdeteksi. Kunci idempoten '${input.idempotencyKey}' sudah digunakan.`
      );
    }

    if (input.receiptUrl && input.receiptUrl !== "") {
      const attachCheck = AttachmentService.validateAttachmentUrl(input.receiptUrl);
      if (!attachCheck.isValid) {
        throw new Error(`Bukti transaksi tidak valid: ${attachCheck.reason}`);
      }
    }

    const txId = generateTxId();
    const batchId = generateBatchId();

    const journal = JournalService.buildIncomeJournal({
      batchId,
      date: input.txDate,
      cashBankCode,
      cashBankName,
      revenueCode,
      revenueName,
      amount: input.amount,
      description: input.description,
    });

    const record: TransactionRecord = {
      id: txId,
      batchId,
      txDate: input.txDate,
      txType: TransactionType.INCOME,
      amount: input.amount,
      description: input.description,
      categoryId: input.categoryId,
      fundId: input.fundId,
      cashBankId: input.cashBankId,
      counterpartyName: input.sourceName,
      createdBy: actorUserId,
      approvalStatus: ApprovalStatus.AUTO_APPROVED,
      isReversed: false,
      receiptUrl: input.receiptUrl ?? "",
      referenceNumber: input.referenceNumber ?? "",
      journal,
      createdAt: new Date().toISOString(),
    };

    store.set(txId, record);
    idempotencyKeys.add(input.idempotencyKey);

    FinancialEventService.emit({
      eventType: "TRANSACTION_POSTED",
      txId,
      amount: input.amount,
      actorUserId,
      fundId: input.fundId,
      categoryName: revenueName,
      details: `Pemasukan dicatat: ${input.description} — Rp ${input.amount.toLocaleString("id-ID")}`,
      timestamp: new Date().toISOString(),
    });

    FinancialEventService.checkLargeTransaction(input.amount, txId, actorUserId);

    return record;
  }

  static recordExpense(
    input: ExpenseInput,
    actorUserId: string,
    expenseCode: string,
    expenseName: string,
    cashBankCode: string,
    cashBankName: string
  ): TransactionRecord {
    assertPeriodOpen(input.txDate);

    if (idempotencyKeys.has(input.idempotencyKey)) {
      throw new Error(
        `Duplikasi transaksi terdeteksi. Kunci idempoten '${input.idempotencyKey}' sudah digunakan.`
      );
    }

    if (input.receiptUrl && input.receiptUrl !== "") {
      const attachCheck = AttachmentService.validateAttachmentUrl(input.receiptUrl);
      if (!attachCheck.isValid) {
        throw new Error(`Kuitansi tidak valid: ${attachCheck.reason}`);
      }
    }

    const tierResult = ApprovalService.evaluateExpenseTier(input.amount);
    const txId = generateTxId();
    const batchId = generateBatchId();

    const journal = JournalService.buildExpenseJournal({
      batchId,
      date: input.txDate,
      expenseCode,
      expenseName,
      cashBankCode,
      cashBankName,
      amount: input.amount,
      description: input.description,
    });

    const record: TransactionRecord = {
      id: txId,
      batchId,
      txDate: input.txDate,
      txType: TransactionType.EXPENSE,
      amount: input.amount,
      description: input.description,
      categoryId: input.categoryId,
      fundId: input.fundId,
      cashBankId: input.cashBankId,
      counterpartyName: input.payeeName,
      programId: input.programId,
      createdBy: actorUserId,
      approvalStatus: tierResult.requiredStatus,
      isReversed: false,
      receiptUrl: input.receiptUrl ?? "",
      referenceNumber: input.invoiceNumber ?? "",
      journal,
      createdAt: new Date().toISOString(),
    };

    store.set(txId, record);
    idempotencyKeys.add(input.idempotencyKey);

    const eventType = tierResult.canAutoPost
      ? "TRANSACTION_POSTED"
      : "TRANSACTION_PENDING_APPROVAL";

    FinancialEventService.emit({
      eventType,
      txId,
      amount: input.amount,
      actorUserId,
      fundId: input.fundId,
      categoryName: expenseName,
      details: `Pengeluaran: ${input.description} — ${tierResult.approvalMessage}`,
      timestamp: new Date().toISOString(),
    });

    FinancialEventService.checkLargeTransaction(input.amount, txId, actorUserId);

    return record;
  }

  static recordTransfer(
    input: TransferInput,
    actorUserId: string,
    sourceCode: string,
    sourceName: string,
    destinationCode: string,
    destinationName: string
  ): TransactionRecord {
    assertPeriodOpen(input.txDate);

    if (idempotencyKeys.has(input.idempotencyKey)) {
      throw new Error(
        `Duplikasi transaksi terdeteksi. Kunci idempoten '${input.idempotencyKey}' sudah digunakan.`
      );
    }

    const txId = generateTxId();
    const batchId = generateBatchId();

    const journal = JournalService.buildTransferJournal({
      batchId,
      date: input.txDate,
      destinationCode,
      destinationName,
      sourceCode,
      sourceName,
      amount: input.amount,
      adminFee: input.adminFee,
      description: input.description,
    });

    const record: TransactionRecord = {
      id: txId,
      batchId,
      txDate: input.txDate,
      txType: TransactionType.TRANSFER,
      amount: input.amount,
      description: input.description,
      categoryId: "CAT-TRANSFER",
      fundId: "FND-GEN",
      cashBankId: input.sourceCashBankId,
      destinationCashBankId: input.destinationCashBankId,
      counterpartyName: `${sourceName} -> ${destinationName}`,
      createdBy: actorUserId,
      approvalStatus: ApprovalStatus.AUTO_APPROVED,
      isReversed: false,
      referenceNumber: input.referenceNumber ?? "",
      journal,
      createdAt: new Date().toISOString(),
    };

    store.set(txId, record);
    idempotencyKeys.add(input.idempotencyKey);

    FinancialEventService.emit({
      eventType: "TRANSACTION_POSTED",
      txId,
      amount: input.amount,
      actorUserId,
      details: `Transfer dari ${sourceName} ke ${destinationName}: ${input.description}`,
      timestamp: new Date().toISOString(),
    });

    return record;
  }

  /**
   * Custodial Member Savings Deposit / Withdrawal (Strictly Account 2101 Liability, NEVER revenue/expense)
   */
  static recordCustodialSavings(
    input: {
      txDate: string;
      memberId: string;
      memberName: string;
      direction: "DEPOSIT" | "WITHDRAWAL";
      amount: number;
      cashBankId: string;
      liabilityCode?: string;
      description: string;
      idempotencyKey: string;
    },
    actorUserId: string
  ): TransactionRecord {
    assertPeriodOpen(input.txDate);

    if (idempotencyKeys.has(input.idempotencyKey)) {
      throw new Error(`Duplikasi transaksi terdeteksi (${input.idempotencyKey}).`);
    }

    const cb = CashBankService.getAccountById(input.cashBankId);
    const cbCode = cb?.accountCode || "1101";
    const cbName = cb?.bankName || "Kas Kecil";
    const liabCode = input.liabilityCode || "2101";
    const liabName =
      liabCode === "2103"
        ? "Titipan Iuran Komisi Pemuda & Kategorial"
        : "Titipan Tabungan Anggota (Kustodian)";

    const txId = generateTxId();
    const batchId = generateBatchId();

    const journal =
      input.direction === "DEPOSIT"
        ? JournalService.buildIncomeJournal({
            batchId,
            date: input.txDate,
            cashBankCode: cbCode,
            cashBankName: cbName,
            revenueCode: liabCode,
            revenueName: liabName,
            amount: input.amount,
            description: `${input.description} (${input.memberName})`,
          })
        : JournalService.buildExpenseJournal({
            batchId,
            date: input.txDate,
            expenseCode: liabCode,
            expenseName: liabName,
            cashBankCode: cbCode,
            cashBankName: cbName,
            amount: input.amount,
            description: `${input.description} (${input.memberName})`,
          });

    const record: TransactionRecord = {
      id: txId,
      batchId,
      txDate: input.txDate,
      txType:
        input.direction === "DEPOSIT"
          ? TransactionType.SAVINGS_DEPOSIT
          : TransactionType.SAVINGS_WITHDRAWAL,
      amount: input.amount,
      description: `${input.description} — ${input.memberName}`,
      categoryId: "CAT-MBR-SAVINGS",
      fundId: "FND-MBR",
      cashBankId: input.cashBankId,
      counterpartyName: input.memberName,
      memberId: input.memberId,
      createdBy: actorUserId,
      approvalStatus: ApprovalStatus.AUTO_APPROVED,
      isReversed: false,
      journal,
      createdAt: new Date().toISOString(),
    };

    store.set(txId, record);
    idempotencyKeys.add(input.idempotencyKey);
    return record;
  }

  /**
   * Synchronizes CashBank & Fund balances when called from API Layer
   */
  static syncBalancesForPostedRecord(record: TransactionRecord): void {
    if (
      record.approvalStatus === ApprovalStatus.AUTO_APPROVED ||
      record.approvalStatus === ApprovalStatus.APPROVED
    ) {
      applyPostedBalances(record, 1);
    }
  }

  static processApproval(
    input: ApprovalActionInput,
    approverUserId: string,
    approverRole: import("@prisma/client").Role
  ): TransactionRecord {
    const record = store.get(input.txId);
    if (!record) {
      throw new Error(`Transaksi '${input.txId}' tidak ditemukan.`);
    }

    if (record.approvalStatus !== ApprovalStatus.PENDING_APPROVAL) {
      throw new Error(
        `Transaksi '${input.txId}' berstatus '${record.approvalStatus}' dan tidak dapat diubah.`
      );
    }

    const authCheck = ApprovalService.validateApproverAuthority({
      approverUserId,
      approverRole,
      requesterUserId: record.createdBy,
      amount: record.amount,
    });

    if (!authCheck.isAuthorized) {
      FinancialEventService.emit({
        eventType: "UNAUTHORIZED_APPROVAL_ATTEMPT",
        txId: input.txId,
        amount: record.amount,
        actorUserId: approverUserId,
        details: authCheck.reason ?? "Tidak memiliki wewenang persetujuan.",
        timestamp: new Date().toISOString(),
      });
      throw new Error(authCheck.reason ?? "Tidak memiliki wewenang persetujuan.");
    }

    if (input.action === "APPROVE") {
      record.approvalStatus = ApprovalStatus.APPROVED;
      record.approvedBy = approverUserId;
      FinancialEventService.emit({
        eventType: "TRANSACTION_APPROVED",
        txId: record.id,
        amount: record.amount,
        actorUserId: approverUserId,
        details: `Transaksi disetujui oleh ${approverUserId}. Komentar: ${input.comments}`,
        timestamp: new Date().toISOString(),
      });
    } else {
      record.approvalStatus = ApprovalStatus.REJECTED;
      record.rejectionReason = input.rejectionReason;
      FinancialEventService.emit({
        eventType: "TRANSACTION_REJECTED",
        txId: record.id,
        amount: record.amount,
        actorUserId: approverUserId,
        details: `Transaksi ditolak: ${input.rejectionReason}`,
        timestamp: new Date().toISOString(),
      });
    }

    store.set(record.id, record);
    return record;
  }

  static reverseTransaction(
    input: ReversalActionInput,
    actorUserId: string
  ): { original: TransactionRecord; reversal: TransactionRecord } {
    const original = store.get(input.txId);
    if (!original) {
      throw new Error(`Transaksi '${input.txId}' tidak ditemukan.`);
    }

    assertPeriodOpen(original.txDate);

    if (original.isReversed) {
      throw new Error(`Transaksi '${input.txId}' sudah pernah di-reversal sebelumnya.`);
    }

    if (
      original.approvalStatus !== ApprovalStatus.APPROVED &&
      original.approvalStatus !== ApprovalStatus.AUTO_APPROVED
    ) {
      throw new Error(
        `Hanya transaksi yang sudah disetujui yang dapat di-reversal. Status saat ini: '${original.approvalStatus}'`
      );
    }

    const reversalBatchId = generateBatchId();
    const reversalTxId = generateTxId();

    const reversalJournal = JournalService.buildReversalJournal(
      original.journal,
      reversalBatchId,
      input.reversalReason
    );

    const reversalRecord: TransactionRecord = {
      id: reversalTxId,
      batchId: reversalBatchId,
      txDate: new Date().toISOString().substring(0, 10),
      txType: original.txType,
      amount: original.amount,
      description: `[REVERSAL] ${original.description} — Alasan: ${input.reversalReason}`,
      categoryId: original.categoryId,
      fundId: original.fundId,
      cashBankId: original.cashBankId,
      destinationCashBankId: original.destinationCashBankId,
      createdBy: actorUserId,
      approvalStatus: ApprovalStatus.AUTO_APPROVED,
      isReversed: false,
      reversalTxId: original.id,
      reversalReason: input.reversalReason,
      journal: reversalJournal,
      createdAt: new Date().toISOString(),
    };

    original.isReversed = true;
    original.reversalTxId = reversalTxId;
    original.reversalReason = input.reversalReason;

    store.set(original.id, original);
    store.set(reversalTxId, reversalRecord);

    FinancialEventService.emit({
      eventType: "TRANSACTION_REVERSED",
      txId: original.id,
      amount: original.amount,
      actorUserId,
      details: `Reversal dilakukan: ${input.reversalReason}. ID Reversal: ${reversalTxId}`,
      timestamp: new Date().toISOString(),
    });

    return { original, reversal: reversalRecord };
  }

  static getTransactions(
    filter: TransactionFilter,
    page = 1,
    perPage = 20
  ): PaginatedResult<TransactionRecord> {
    let results = Array.from(store.values());

    if (filter.startDate) {
      results = results.filter((r) => r.txDate >= filter.startDate!);
    }
    if (filter.endDate) {
      results = results.filter((r) => r.txDate <= filter.endDate!);
    }
    if (filter.txType) {
      results = results.filter((r) => r.txType === filter.txType);
    }
    if (filter.categoryId) {
      results = results.filter((r) => r.categoryId === filter.categoryId);
    }
    if (filter.fundId) {
      results = results.filter((r) => r.fundId === filter.fundId);
    }
    if (filter.cashBankId) {
      results = results.filter((r) => r.cashBankId === filter.cashBankId);
    }
    if (filter.approvalStatus) {
      results = results.filter((r) => r.approvalStatus === filter.approvalStatus);
    }
    if (filter.searchText) {
      const q = filter.searchText.toLowerCase();
      results = results.filter(
        (r) =>
          r.description.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          (r.referenceNumber ?? "").toLowerCase().includes(q) ||
          (r.counterpartyName ?? "").toLowerCase().includes(q)
      );
    }

    results.sort((a, b) => {
      if (a.txDate !== b.txDate) return a.txDate < b.txDate ? 1 : -1;
      return a.id < b.id ? 1 : -1;
    });

    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const offset = (page - 1) * perPage;
    const data = results.slice(offset, offset + perPage);

    return { data, total, page, perPage, totalPages };
  }

  static getTransactionSummary(filter: TransactionFilter): TransactionSummary {
    const all = this.getTransactions(filter, 1, 999999).data;

    let totalIncome = 0;
    let totalExpense = 0;
    let totalTransferIn = 0;
    let totalTransferOut = 0;
    let pendingApprovalCount = 0;

    for (const r of all) {
      if (
        r.approvalStatus === ApprovalStatus.REJECTED ||
        r.approvalStatus === ApprovalStatus.CANCELLED ||
        r.approvalStatus === ApprovalStatus.DRAFT
      ) {
        continue;
      }

      if (r.isReversed) continue;
      if (r.reversalTxId) continue;

      if (r.txType === TransactionType.INCOME) {
        totalIncome += r.amount;
      } else if (r.txType === TransactionType.EXPENSE) {
        totalExpense += r.amount;
      } else if (r.txType === TransactionType.TRANSFER) {
        totalTransferIn += r.amount;
        totalTransferOut += r.amount;
      }

      if (r.approvalStatus === ApprovalStatus.PENDING_APPROVAL) {
        pendingApprovalCount++;
      }
    }

    return {
      totalIncome,
      totalExpense,
      totalTransferIn,
      totalTransferOut,
      txCount: all.length,
      pendingApprovalCount,
    };
  }

  static exportTransactionsCSV(filter: TransactionFilter): string {
    const records = this.getTransactions(filter, 1, 999999).data;

    const header = [
      "ID Transaksi",
      "Tanggal",
      "Tipe",
      "Deskripsi",
      "Nominal (Rp)",
      "Status Persetujuan",
      "Pos Dana",
      "Rekening Kas/Bank",
      "Sudah Reversal",
    ].join(",");

    const rows = records.map((r) =>
      [
        r.id,
        r.txDate,
        r.txType,
        `"${r.description.replace(/"/g, '""')}"`,
        r.amount.toFixed(2),
        r.approvalStatus,
        r.fundId,
        r.cashBankId,
        r.isReversed ? "Ya" : "Tidak",
      ].join(",")
    );

    return [header, ...rows].join("\n");
  }

  static getPendingApprovals(): TransactionRecord[] {
    return Array.from(store.values()).filter(
      (r) => r.approvalStatus === ApprovalStatus.PENDING_APPROVAL
    );
  }

  static applyReversalBalances(original: TransactionRecord): void {
    applyPostedBalances(original, -1);
  }

  static _clearStore(): void {
    store.clear();
    idempotencyKeys.clear();
    globalTx.__cfTxSeq = 1;
    globalTx.__cfBatchSeq = 1;
    globalTx.__cfTxSeeded = true;
  }
}
