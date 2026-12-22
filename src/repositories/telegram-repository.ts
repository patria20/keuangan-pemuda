/**
 * Prisma Repository — Telegram AI (ANYONE_DRAFT + update_id Deduplication)
 */

import { Prisma, PrismaClient, TelegramDraftStatus } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class TelegramRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  /**
   * Returns true if updateId is newly registered; false if duplicate (already processed).
   */
  async registerUpdateOnce(updateId: bigint, senderId?: string): Promise<boolean> {
    const existing = await this.db.telegramUpdate.findUnique({ where: { updateId } });
    if (existing) return false;

    await this.db.telegramUpdate.create({
      data: { updateId, senderId: senderId ?? null },
    });
    return true;
  }

  async createDraft(input: {
    updateId?: bigint;
    senderTelegramId: string;
    senderName: string;
    isOwnerSender: boolean;
    txType: "INCOME" | "EXPENSE";
    txDate?: Date | null;
    amount?: string | number | Prisma.Decimal | null;
    categoryId?: string | null;
    categoryName?: string | null;
    cashBankId?: string | null;
    fundId?: string;
    programId?: string | null;
    description: string;
    receiptUrl?: string | null;
    ocrRawText?: string | null;
    ocrPayloadJson?: Prisma.InputJsonValue;
    aiConfidence?: number | null;
    missingFields?: Prisma.InputJsonValue;
    duplicateWarning?: string | null;
    status?: TelegramDraftStatus;
  }) {
    return this.db.telegramDraft.create({
      data: {
        updateId: input.updateId ?? null,
        senderTelegramId: input.senderTelegramId,
        senderName: input.senderName,
        isOwnerSender: input.isOwnerSender,
        txType: input.txType,
        txDate: input.txDate ?? null,
        amount:
          input.amount !== null && input.amount !== undefined
            ? new Prisma.Decimal(input.amount)
            : null,
        categoryId: input.categoryId ?? null,
        categoryName: input.categoryName ?? null,
        cashBankId: input.cashBankId ?? null,
        fundId: input.fundId ?? "FND-GEN",
        programId: input.programId ?? null,
        description: input.description,
        receiptUrl: input.receiptUrl ?? null,
        ocrRawText: input.ocrRawText ?? null,
        ocrPayloadJson: input.ocrPayloadJson,
        aiConfidence:
          input.aiConfidence !== null && input.aiConfidence !== undefined
            ? new Prisma.Decimal(input.aiConfidence)
            : null,
        missingFields: input.missingFields,
        duplicateWarning: input.duplicateWarning ?? null,
        status: input.status ?? TelegramDraftStatus.PENDING_OWNER,
      },
    });
  }

  async listDrafts(status?: TelegramDraftStatus, take = 50) {
    return this.db.telegramDraft.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      take: Math.min(100, Math.max(1, take)),
    });
  }

  async updateDraftStatus(id: string, status: TelegramDraftStatus, postedTxId?: string, ownerNotes?: string) {
    return this.db.telegramDraft.update({
      where: { id },
      data: {
        status,
        ...(postedTxId ? { postedTxId } : {}),
        ...(ownerNotes !== undefined ? { ownerNotes } : {}),
      },
    });
  }
}

