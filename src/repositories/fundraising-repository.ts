/**
 * Prisma Repository — Fundraising Activities, Items, Receivables & Payments
 * Enforces: Total = quantity * unitPrice (Decimal); pledges are NEVER counted as cash until paid.
 */

import { Prisma, PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class FundraisingRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async listActivities() {
    return this.db.fundraisingActivity.findMany({
      include: {
        items: true,
        expenses: true,
        receivables: {
          include: { payments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createReceivable(input: {
    activityId: string;
    buyerName: string;
    phoneNumber?: string;
    productName: string;
    quantity: number;
    unitPrice: string | number | Prisma.Decimal;
    dueDate: Date;
    notes?: string;
    isPublicVisible?: boolean;
  }) {
    if (input.quantity <= 0) {
      throw new Error("Kuantitas barang harus lebih dari 0.");
    }
    const unitPrice = new Prisma.Decimal(input.unitPrice);
    if (unitPrice.lte(0)) {
      throw new Error("Harga satuan harus lebih dari Rp 0.");
    }
    const totalAmount = unitPrice.mul(input.quantity);

    return this.db.fundraisingItemReceivable.create({
      data: {
        activityId: input.activityId,
        buyerName: input.buyerName.trim(),
        phoneNumber: input.phoneNumber?.trim() || null,
        productName: input.productName.trim(),
        quantity: input.quantity,
        unitPrice,
        totalAmount,
        paidAmount: new Prisma.Decimal(0),
        remainingAmount: totalAmount,
        dueDate: input.dueDate,
        status: "BELUM_BAYAR",
        notes: input.notes?.trim() || null,
        isPublicVisible: input.isPublicVisible ?? true,
      },
    });
  }

  async recordReceivablePayment(input: {
    receivableId: string;
    amount: string | number | Prisma.Decimal;
    paymentDate: Date;
    cashBankId: string;
    txId?: string;
    receiptUrl?: string;
    notes?: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pembayaran harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const rec = await tx.fundraisingItemReceivable.findUnique({
        where: { id: input.receivableId },
      });
      if (!rec) {
        throw new Error(`Piutang '${input.receivableId}' tidak ditemukan.`);
      }

      const currentRemaining = new Prisma.Decimal(rec.remainingAmount);
      if (amount.gt(currentRemaining)) {
        throw new Error("Nominal pembayaran melebihi sisa piutang.");
      }

      const nextPaid = new Prisma.Decimal(rec.paidAmount).plus(amount);
      const nextRemaining = currentRemaining.minus(amount);
      const nextStatus = nextRemaining.eq(0) ? "LUNAS" : "CICILAN";

      const payment = await tx.fundraisingPayment.create({
        data: {
          receivableId: rec.id,
          amount,
          paymentDate: input.paymentDate,
          cashBankId: input.cashBankId,
          txId: input.txId,
          receiptUrl: input.receiptUrl,
          notes: input.notes,
        },
      });

      const updated = await tx.fundraisingItemReceivable.update({
        where: { id: rec.id },
        data: {
          paidAmount: nextPaid,
          remainingAmount: nextRemaining,
          status: nextStatus,
        },
      });

      await tx.fundraisingActivity.update({
        where: { id: rec.activityId },
        data: { actualRevenue: { increment: amount } },
      });

      return { payment, receivable: updated };
    });
  }
}

