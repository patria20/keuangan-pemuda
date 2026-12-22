/**
 * Prisma Repository — Transactions & Financial Accounts
 * Layer: Service -> Repository -> Prisma -> PostgreSQL (Supabase)
 *
 * Guarantees:
 * - Decimal arithmetic (Prisma.Decimal) — zero floating-point money drift
 * - Atomic database transactions (prisma.$transaction)
 * - Idempotency key deduplication
 * - Inter-account transfers never inflate income/expense
 * - Reversal counter-entry only (zero hard delete on posted transactions)
 */

import {
  Prisma,
  PrismaClient,
  TransactionType,
  ApprovalStatus,
  BatchStatus,
} from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface RepoTransactionFilter {
  startDate?: Date;
  endDate?: Date;
  txType?: TransactionType;
  fundId?: string;
  cashBankId?: string;
  memberId?: string;
  approvalStatus?: ApprovalStatus;
  search?: string;
  page?: number;
  perPage?: number;
}

export class TransactionRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async listAccounts(activeOnly = true) {
    return this.db.cashBankAccount.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      include: { account: true },
      orderBy: { id: "asc" },
    });
  }

  async findAccountById(id: string, tx?: DbClient) {
    const client = tx ?? this.db;
    return client.cashBankAccount.findUnique({ where: { id } });
  }

  async findByIdempotencyKey(idempotencyKey: string) {
    return this.db.transactionBatch.findUnique({
      where: { idempotencyKey },
      include: { transactions: true },
    });
  }

  async listPaginated(filter: RepoTransactionFilter = {}) {
    const page = Math.max(1, filter.page ?? 1);
    const perPage = Math.min(100, Math.max(1, filter.perPage ?? 20));
    const where: Prisma.TransactionWhereInput = {};

    if (filter.startDate || filter.endDate) {
      where.txDate = {
        ...(filter.startDate ? { gte: filter.startDate } : {}),
        ...(filter.endDate ? { lte: filter.endDate } : {}),
      };
    }
    if (filter.txType) where.txType = filter.txType;
    if (filter.fundId) where.fundId = filter.fundId;
    if (filter.cashBankId) where.cashBankId = filter.cashBankId;
    if (filter.memberId) where.memberId = filter.memberId;
    if (filter.approvalStatus) where.approvalStatus = filter.approvalStatus;
    if (filter.search) {
      where.description = { contains: filter.search, mode: "insensitive" };
    }

    const [items, total] = await Promise.all([
      this.db.transaction.findMany({
        where,
        orderBy: [{ txDate: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      this.db.transaction.count({ where }),
    ]);

    return {
      data: items,
      total,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    };
  }

  async recordIncome(input: {
    txId: string;
    batchId: string;
    idempotencyKey: string;
    txDate: Date;
    amount: string | number | Prisma.Decimal;
    debitAccountCode: string;
    creditAccountCode: string;
    cashBankId: string;
    fundId: string;
    description: string;
    receiptUrl?: string;
    referenceNumber?: string;
    memberId?: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pemasukan harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const existing = await tx.transactionBatch.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { transactions: true },
      });
      if (existing) {
        return { batch: existing, transaction: existing.transactions[0], deduplicated: true };
      }

      const batch = await tx.transactionBatch.create({
        data: {
          id: input.batchId,
          batchDate: input.txDate,
          batchType: "SINGLE",
          description: input.description,
          totalDebit: amount,
          totalCredit: amount,
          isBalanced: true,
          receiptUrl: input.receiptUrl,
          idempotencyKey: input.idempotencyKey,
          createdBy: input.createdBy,
          status: BatchStatus.POSTED,
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          id: input.txId,
          batchId: batch.id,
          txDate: input.txDate,
          txType: TransactionType.INCOME,
          debitAccountCode: input.debitAccountCode,
          creditAccountCode: input.creditAccountCode,
          cashBankId: input.cashBankId,
          fundId: input.fundId,
          amount,
          memberId: input.memberId,
          description: input.description,
          receiptUrl: input.receiptUrl,
          referenceNumber: input.referenceNumber,
          approvalStatus: ApprovalStatus.APPROVED,
          createdBy: input.createdBy,
          approvedBy: input.createdBy,
        },
      });

      await tx.cashBankAccount.update({
        where: { id: input.cashBankId },
        data: { currentBalance: { increment: amount } },
      });

      await tx.fund.update({
        where: { id: input.fundId },
        data: { currentBalance: { increment: amount } },
      });

      return { batch, transaction, deduplicated: false };
    });
  }

  async recordExpense(input: {
    txId: string;
    batchId: string;
    idempotencyKey: string;
    txDate: Date;
    amount: string | number | Prisma.Decimal;
    debitAccountCode: string;
    creditAccountCode: string;
    cashBankId: string;
    fundId: string;
    description: string;
    receiptUrl?: string;
    referenceNumber?: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pengeluaran harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const existing = await tx.transactionBatch.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { transactions: true },
      });
      if (existing) {
        return { batch: existing, transaction: existing.transactions[0], deduplicated: true };
      }

      const account = await tx.cashBankAccount.findUnique({ where: { id: input.cashBankId } });
      if (!account) {
        throw new Error(`Akun keuangan '${input.cashBankId}' tidak ditemukan.`);
      }
      if (new Prisma.Decimal(account.currentBalance).lt(amount)) {
        throw new Error(`Saldo akun '${account.bankName}' tidak mencukupi.`);
      }

      const batch = await tx.transactionBatch.create({
        data: {
          id: input.batchId,
          batchDate: input.txDate,
          batchType: "SINGLE",
          description: input.description,
          totalDebit: amount,
          totalCredit: amount,
          isBalanced: true,
          receiptUrl: input.receiptUrl,
          idempotencyKey: input.idempotencyKey,
          createdBy: input.createdBy,
          status: BatchStatus.POSTED,
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          id: input.txId,
          batchId: batch.id,
          txDate: input.txDate,
          txType: TransactionType.EXPENSE,
          debitAccountCode: input.debitAccountCode,
          creditAccountCode: input.creditAccountCode,
          cashBankId: input.cashBankId,
          fundId: input.fundId,
          amount,
          description: input.description,
          receiptUrl: input.receiptUrl,
          referenceNumber: input.referenceNumber,
          approvalStatus: ApprovalStatus.APPROVED,
          createdBy: input.createdBy,
          approvedBy: input.createdBy,
        },
      });

      await tx.cashBankAccount.update({
        where: { id: input.cashBankId },
        data: { currentBalance: { decrement: amount } },
      });

      await tx.fund.update({
        where: { id: input.fundId },
        data: { currentBalance: { decrement: amount } },
      });

      return { batch, transaction, deduplicated: false };
    });
  }

  /**
   * Inter-account transfer — neutral to organizational income/expense.
   */
  async recordTransfer(input: {
    txId: string;
    batchId: string;
    idempotencyKey: string;
    txDate: Date;
    amount: string | number | Prisma.Decimal;
    sourceCashBankId: string;
    destinationCashBankId: string;
    sourceAccountCode: string;
    destinationAccountCode: string;
    fundId: string;
    description: string;
    createdBy: string;
  }) {
    if (input.sourceCashBankId === input.destinationCashBankId) {
      throw new Error("Akun asal dan akun tujuan transfer tidak boleh sama.");
    }
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal transfer harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const existing = await tx.transactionBatch.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { transactions: true },
      });
      if (existing) {
        return { batch: existing, transaction: existing.transactions[0], deduplicated: true };
      }

      const source = await tx.cashBankAccount.findUnique({ where: { id: input.sourceCashBankId } });
      if (!source) throw new Error("Akun asal tidak ditemukan.");
      if (new Prisma.Decimal(source.currentBalance).lt(amount)) {
        throw new Error(`Saldo akun asal '${source.bankName}' tidak mencukupi.`);
      }

      const batch = await tx.transactionBatch.create({
        data: {
          id: input.batchId,
          batchDate: input.txDate,
          batchType: "SINGLE",
          description: input.description,
          totalDebit: amount,
          totalCredit: amount,
          isBalanced: true,
          idempotencyKey: input.idempotencyKey,
          createdBy: input.createdBy,
          status: BatchStatus.POSTED,
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          id: input.txId,
          batchId: batch.id,
          txDate: input.txDate,
          txType: TransactionType.TRANSFER,
          debitAccountCode: input.destinationAccountCode,
          creditAccountCode: input.sourceAccountCode,
          cashBankId: input.sourceCashBankId,
          fundId: input.fundId,
          amount,
          description: input.description,
          approvalStatus: ApprovalStatus.APPROVED,
          createdBy: input.createdBy,
          approvedBy: input.createdBy,
        },
      });

      await tx.cashBankAccount.update({
        where: { id: input.sourceCashBankId },
        data: { currentBalance: { decrement: amount } },
      });
      await tx.cashBankAccount.update({
        where: { id: input.destinationCashBankId },
        data: { currentBalance: { increment: amount } },
      });

      return { batch, transaction, deduplicated: false };
    });
  }

  /**
   * Reversal counter-entry (zero hard delete on posted transactions).
   */
  async reverseTransaction(input: {
    originalTxId: string;
    reversalTxId: string;
    reversalBatchId: string;
    reason: string;
    actorUserId: string;
  }) {
    if (!input.reason.trim()) {
      throw new Error("Alasan reversal wajib diisi.");
    }

    return this.db.$transaction(async (tx) => {
      const original = await tx.transaction.findUnique({ where: { id: input.originalTxId } });
      if (!original) throw new Error(`Transaksi '${input.originalTxId}' tidak ditemukan.`);
      if (original.isReversed) throw new Error("Transaksi ini sudah pernah di-reversal.");

      const amount = new Prisma.Decimal(original.amount);

      const batch = await tx.transactionBatch.create({
        data: {
          id: input.reversalBatchId,
          batchDate: new Date(),
          batchType: "REVERSAL",
          description: `Reversal ${original.id}: ${input.reason}`,
          totalDebit: amount,
          totalCredit: amount,
          isBalanced: true,
          idempotencyKey: `REV-${original.id}`,
          createdBy: input.actorUserId,
          status: BatchStatus.REVERSED,
        },
      });

      const reversalTx = await tx.transaction.create({
        data: {
          id: input.reversalTxId,
          batchId: batch.id,
          txDate: new Date(),
          txType: original.txType,
          debitAccountCode: original.creditAccountCode,
          creditAccountCode: original.debitAccountCode,
          cashBankId: original.cashBankId,
          fundId: original.fundId,
          amount,
          description: `REVERSAL: ${original.description} (${input.reason})`,
          approvalStatus: ApprovalStatus.APPROVED,
          createdBy: input.actorUserId,
          approvedBy: input.actorUserId,
          isReversed: true,
          reversalTxId: original.id,
          reversalReason: input.reason,
        },
      });

      await tx.transaction.update({
        where: { id: original.id },
        data: {
          isReversed: true,
          reversalTxId: reversalTx.id,
          reversalReason: input.reason,
        },
      });

      if (original.cashBankId) {
        if (original.txType === TransactionType.INCOME) {
          await tx.cashBankAccount.update({
            where: { id: original.cashBankId },
            data: { currentBalance: { decrement: amount } },
          });
          await tx.fund.update({
            where: { id: original.fundId },
            data: { currentBalance: { decrement: amount } },
          });
        } else if (original.txType === TransactionType.EXPENSE) {
          await tx.cashBankAccount.update({
            where: { id: original.cashBankId },
            data: { currentBalance: { increment: amount } },
          });
          await tx.fund.update({
            where: { id: original.fundId },
            data: { currentBalance: { increment: amount } },
          });
        }
      }

      return { original, reversalTx };
    });
  }
}

