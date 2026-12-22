/**
 * Prisma Repository — Members, Custodial Savings & Dues
 * Strict privacy isolation: member queries always filter by explicit memberId.
 */

import {
  Prisma,
  PrismaClient,
  SavingsMutationType,
  ObligationStatus,
} from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class MemberRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async listMembers(params: { search?: string; isActive?: boolean; page?: number; perPage?: number } = {}) {
    const page = Math.max(1, params.page ?? 1);
    const perPage = Math.min(100, Math.max(1, params.perPage ?? 20));
    const where: Prisma.MemberWhereInput = {};

    if (typeof params.isActive === "boolean") where.isActive = params.isActive;
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { phoneNumber: { contains: q } },
        { memberCode: { contains: q, mode: "insensitive" } },
      ];
    }

    const [data, total] = await Promise.all([
      this.db.member.findMany({
        where,
        include: { savingsAccount: true },
        orderBy: { fullName: "asc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      this.db.member.count({ where }),
    ]);

    return { data, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
  }

  async createMember(input: {
    memberCode: string;
    fullName: string;
    phoneNumber: string;
    notes?: string;
    accessPinHash?: string;
  }) {
    return this.db.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          memberCode: input.memberCode,
          fullName: input.fullName.trim(),
          phoneNumber: input.phoneNumber.replace(/[^\d+]/g, ""),
          notes: input.notes?.trim() || null,
          accessPinHash: input.accessPinHash || null,
          isActive: true,
        },
      });

      await tx.memberSavings.create({
        data: { memberId: member.id, balance: new Prisma.Decimal(0) },
      });

      return member;
    });
  }

  async deactivateMember(memberId: string) {
    return this.db.member.update({
      where: { id: memberId },
      data: { isActive: false },
    });
  }

  async getPortalDataForMember(memberId: string) {
    const member = await this.db.member.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        memberCode: true,
        fullName: true,
        phoneNumber: true,
        joinedAt: true,
        isActive: true,
        savingsAccount: {
          select: {
            id: true,
            balance: true,
            transactions: {
              orderBy: { txDate: "desc" },
              take: 50,
            },
          },
        },
        obligations: {
          where: { memberId },
          orderBy: { dueDate: "asc" },
        },
        duesPayments: {
          where: { memberId },
          orderBy: { paymentDate: "desc" },
          take: 50,
        },
      },
    });
    return member;
  }

  async recordSavingsMutation(input: {
    memberId: string;
    mutationType: SavingsMutationType;
    amount: string | number | Prisma.Decimal;
    txDate: Date;
    description: string;
    cashBankId?: string;
    txId?: string;
    receiptUrl?: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal mutasi tabungan harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const savings = await tx.memberSavings.findUnique({ where: { memberId: input.memberId } });
      if (!savings) throw new Error("Rekening tabungan anggota tidak ditemukan.");

      const current = new Prisma.Decimal(savings.balance);
      let next = current;

      if (input.mutationType === SavingsMutationType.DEPOSIT) {
        next = current.plus(amount);
      } else if (input.mutationType === SavingsMutationType.WITHDRAWAL) {
        if (current.lt(amount)) {
          throw new Error("Saldo tabungan anggota tidak mencukupi untuk penarikan.");
        }
        next = current.minus(amount);
      }

      await tx.memberSavings.update({
        where: { id: savings.id },
        data: { balance: next },
      });

      const mutation = await tx.memberSavingsTransaction.create({
        data: {
          savingsId: savings.id,
          mutationType: input.mutationType,
          amount,
          runningBalance: next,
          txDate: input.txDate,
          cashBankId: input.cashBankId,
          txId: input.txId,
          receiptUrl: input.receiptUrl,
          description: input.description,
          createdBy: input.createdBy,
        },
      });

      return { mutation, newBalance: next };
    });
  }

  async recordDuesPayment(input: {
    obligationId: string;
    memberId: string;
    amount: string | number | Prisma.Decimal;
    paymentDate: Date;
    cashBankId?: string;
    txId?: string;
    receiptUrl?: string;
    notes?: string;
    createdBy: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal pembayaran iuran harus lebih dari Rp 0.");
    }

    return this.db.$transaction(async (tx) => {
      const ob = await tx.memberObligation.findUnique({ where: { id: input.obligationId } });
      if (!ob || ob.memberId !== input.memberId) {
        throw new Error("Tagihan iuran tidak ditemukan untuk anggota ini.");
      }

      const nextPaid = new Prisma.Decimal(ob.paidAmount).plus(amount);
      const effectiveTarget = new Prisma.Decimal(ob.targetAmount).minus(new Prisma.Decimal(ob.waiverAmount));
      const remaining = effectiveTarget.minus(nextPaid);

      if (remaining.lt(0)) {
        throw new Error("Pembayaran melebihi sisa kewajiban iuran.");
      }

      const status = remaining.eq(0)
        ? ObligationStatus.LUNAS
        : nextPaid.gt(0)
        ? ObligationStatus.SEBAGIAN
        : ObligationStatus.BELUM_LUNAS;

      const payment = await tx.duesPayment.create({
        data: {
          obligationId: ob.id,
          memberId: input.memberId,
          amount,
          paymentDate: input.paymentDate,
          cashBankId: input.cashBankId,
          txId: input.txId,
          receiptUrl: input.receiptUrl,
          notes: input.notes,
          createdBy: input.createdBy,
        },
      });

      const updatedObligation = await tx.memberObligation.update({
        where: { id: ob.id },
        data: { paidAmount: nextPaid, status },
      });

      return { payment, obligation: updatedObligation, remaining };
    });
  }
}

