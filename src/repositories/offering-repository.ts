/**
 * Prisma Repository — Separated Worship Offerings
 * GOLDEN RULE: Worship offerings NEVER increment Youth GMIM cash balances.
 */

import { Prisma, PrismaClient, OfferingHandoverStatus } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class OfferingRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async listOfferings(params: { startDate?: Date; endDate?: Date; status?: OfferingHandoverStatus } = {}) {
    return this.db.worshipOffering.findMany({
      where: {
        ...(params.startDate || params.endDate
          ? {
              serviceDate: {
                ...(params.startDate ? { gte: params.startDate } : {}),
                ...(params.endDate ? { lte: params.endDate } : {}),
              },
            }
          : {}),
        ...(params.status ? { handoverStatus: params.status } : {}),
      },
      orderBy: { serviceDate: "desc" },
    });
  }

  async recordOffering(input: {
    serviceDate: Date;
    serviceName: string;
    location: string;
    amount: string | number | Prisma.Decimal;
    recordedBy: string;
    recipient?: string;
    receiptUrl?: string;
    notes?: string;
  }) {
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0)) {
      throw new Error("Nominal persembahan harus lebih dari Rp 0.");
    }

    return this.db.worshipOffering.create({
      data: {
        serviceDate: input.serviceDate,
        serviceName: input.serviceName.trim(),
        location: input.location.trim(),
        amount,
        recordedBy: input.recordedBy,
        recipient: input.recipient?.trim() || null,
        handoverStatus: OfferingHandoverStatus.BELUM_DISERAHKAN,
        receiptUrl: input.receiptUrl?.trim() || null,
        notes: input.notes?.trim() || null,
      },
    });
  }

  async updateHandoverStatus(id: string, status: OfferingHandoverStatus, recipient?: string, receiptUrl?: string) {
    return this.db.worshipOffering.update({
      where: { id },
      data: {
        handoverStatus: status,
        ...(recipient !== undefined ? { recipient } : {}),
        ...(receiptUrl !== undefined ? { receiptUrl } : {}),
      },
    });
  }
}

