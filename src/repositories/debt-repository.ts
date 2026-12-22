/**
 * Prisma Repository — Organization Payables & Confidential Internal Owner Debt
 * STRICT PRIVACY: InternalOwnerDebt methods must ONLY be called after OWNER auth verification.
 */

import { Prisma, PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class DebtRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async listOrganizationPayables() {
    return this.db.organizationPayable.findMany({
      include: { installments: { orderBy: { paymentDate: "desc" } } },
      orderBy: { dueDate: "asc" },
    });
  }

  async createInternalOwnerDebt(input: {
    borrowerName: string;
    amount: string | number | Prisma.Decimal;
    loanDate: Date;
    dueDate: Date;
    purpose: string;
    cashBankId: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pinjaman internal harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const account = await tx.cashBankAccount.findUnique({ where: { id: input.cashBankId } });
      if (!account) throw new Error("Akun kas/bank tidak ditemukan.");
      if (new Prisma.Decimal(account.currentBalance).lt(amount)) {
        throw new Error("Saldo kas/bank tidak mencukupi untuk pinjaman internal.");
      }

      await tx.cashBankAccount.update({
        where: { id: input.cashBankId },
        data: { currentBalance: { decrement: amount } },
      });

      return tx.internalOwnerDebt.create({
        data: {
          borrowerName: input.borrowerName.trim(),
          amount,
          repaidAmount: new Prisma.Decimal(0),
          remainingAmount: amount,
          loanDate: input.loanDate,
          dueDate: input.dueDate,
          purpose: input.purpose.trim(),
          cashBankId: input.cashBankId,
          status: "BELUM_LUNAS",
          isConfidential: true,
          createdBy: input.createdBy,
        },
      });
    });
  }

  /**
   * Repayment restores cash balance without creating operational revenue.
   */
  async repayInternalOwnerDebt(input: {
    debtId: string;
    amount: string | number | Prisma.Decimal;
    repaymentDate: Date;
    notes?: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pengembalian harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const debt = await tx.internalOwnerDebt.findUnique({ where: { id: input.debtId } });
      if (!debt) throw new Error(`Utang internal '${input.debtId}' tidak ditemukan.`);

      const currentRemaining = new Prisma.Decimal(debt.remainingAmount);
      if (amount.gt(currentRemaining)) {
        throw new Error("Nominal pengembalian melebihi sisa pinjaman.");
      }

      const nextRepaid = new Prisma.Decimal(debt.repaidAmount).plus(amount);
      const nextRemaining = currentRemaining.minus(amount);
      const nextStatus = nextRemaining.eq(0) ? "LUNAS" : "CICILAN";

      await tx.cashBankAccount.update({
        where: { id: debt.cashBankId },
        data: { currentBalance: { increment: amount } },
      });

      const repayment = await tx.internalOwnerDebtRepayment.create({
        data: {
          debtId: debt.id,
          amount,
          repaymentDate: input.repaymentDate,
          notes: input.notes,
          createdBy: input.createdBy,
        },
      });

      const updated = await tx.internalOwnerDebt.update({
        where: { id: debt.id },
        data: {
          repaidAmount: nextRepaid,
          remainingAmount: nextRemaining,
          status: nextStatus,
        },
      });

      return { repayment, debt: updated };
    });
  }

  async listConfidentialInternalDebts() {
    return this.db.internalOwnerDebt.findMany({
      include: { repayments: { orderBy: { repaymentDate: "desc" } } },
      orderBy: { loanDate: "desc" },
    });
  }
}

