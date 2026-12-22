/**
 * Prisma Repository — Audit Logs, Data Change History, Notifications, Backups & Sync Logs
 */

import { Prisma, PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export class AuditRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async recordChange(input: {
    targetTable: string;
    targetId: string;
    changeType: "EDIT" | "REVERSAL" | "SOFT_DELETE";
    beforeValue: unknown;
    afterValue: unknown;
    reason: string;
    actorUserId: string;
  }) {
    if (!input.reason.trim()) {
      throw new Error("Alasan perubahan wajib diisi untuk jejak audit.");
    }

    return this.db.dataChangeHistory.create({
      data: {
        targetTable: input.targetTable,
        targetId: input.targetId,
        changeType: input.changeType,
        beforeJson: JSON.stringify(input.beforeValue ?? {}),
        afterJson: JSON.stringify(input.afterValue ?? {}),
        reason: input.reason.trim(),
        actorUserId: input.actorUserId,
      },
    });
  }

  async listChangeHistory(targetTable?: string, targetId?: string, take = 50) {
    return this.db.dataChangeHistory.findMany({
      where: {
        ...(targetTable ? { targetTable } : {}),
        ...(targetId ? { targetId } : {}),
      },
      orderBy: { changedAt: "desc" },
      take: Math.min(200, Math.max(1, take)),
    });
  }

  async createNotification(input: {
    title: string;
    message: string;
    severity?: "LOW" | "MEDIUM" | "HIGH";
    category?: string;
    relatedTxId?: string;
  }) {
    return this.db.notification.create({
      data: {
        title: input.title,
        message: input.message,
        severity: input.severity ?? "LOW",
        category: input.category ?? "SYSTEM",
        relatedTxId: input.relatedTxId ?? null,
      },
    });
  }

  async recordGoogleSyncLog(input: {
    targetType: string;
    targetId: string;
    sheetTab: string;
    status: "SYNCED" | "RETRYING" | "FAILED";
    attempts: number;
    errorMessage?: string;
  }) {
    return this.db.googleSyncLog.create({
      data: {
        targetType: input.targetType,
        targetId: input.targetId,
        sheetTab: input.sheetTab,
        status: input.status,
        attempts: input.attempts,
        errorMessage: input.errorMessage ?? null,
      },
    });
  }

  async recordBackupLog(input: {
    backupType: string;
    fileName: string;
    sha256: string;
    sizeBytes: number;
    recordCountsJson?: Prisma.InputJsonValue;
    integrityVerified: boolean;
    driveFileId?: string;
    status: "CREATED" | "VERIFIED" | "FAILED";
  }) {
    return this.db.backupLog.create({
      data: {
        backupType: input.backupType,
        fileName: input.fileName,
        sha256: input.sha256,
        sizeBytes: input.sizeBytes,
        recordCountsJson: input.recordCountsJson,
        integrityVerified: input.integrityVerified,
        driveFileId: input.driveFileId ?? null,
        status: input.status,
      },
    });
  }
}

