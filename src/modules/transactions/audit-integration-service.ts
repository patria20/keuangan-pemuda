/**
 * Audit Integration Service
 * Church Finance Intelligence Platform — Milestone 5
 *
 * Menjembatani transaksi dengan audit logging tanpa sirkular dependensi.
 * Menjamin setiap event, posting, persetujuan, penolakan, dan reversal
 * tercatat secara immutable dengan state sanitization.
 */

import { recordAuditLog } from "@/modules/audit/audit-logger";

export interface TransactionAuditContext {
  actorUserId: string;
  clientIp?: string;
  correlationId?: string;
}

export class AuditIntegrationService {
  /**
   * Mencatat log saat transaksi baru dibuat
   */
  static async logTransactionCreation(
    txId: string,
    txType: string,
    amount: number,
    state: Record<string, unknown>,
    ctx: TransactionAuditContext
  ): Promise<void> {
    await recordAuditLog({
      actorUserId: ctx.actorUserId,
      actionType: `CREATE_${txType}`,
      targetTable: "transactions",
      targetId: txId,
      previousState: null,
      newState: { ...state, amount, status: "DRAFT_OR_PENDING" },
      executionStatus: "SUCCESS",
      clientIp: ctx.clientIp || "127.0.0.1",
      correlationId: ctx.correlationId,
    });
  }

  /**
   * Mencatat log saat status persetujuan berubah (APPROVED atau REJECTED)
   */
  static async logApprovalAction(
    txId: string,
    action: "APPROVE" | "REJECT",
    reason: string,
    prevState: Record<string, unknown>,
    nextState: Record<string, unknown>,
    ctx: TransactionAuditContext
  ): Promise<void> {
    await recordAuditLog({
      actorUserId: ctx.actorUserId,
      actionType: action === "APPROVE" ? "APPROVE_TRANSACTION" : "REJECT_TRANSACTION",
      targetTable: "transactions",
      targetId: txId,
      previousState: prevState,
      newState: { ...nextState, reason },
      executionStatus: "SUCCESS",
      clientIp: ctx.clientIp || "127.0.0.1",
      correlationId: ctx.correlationId,
    });
  }

  /**
   * Mencatat log saat transaksi di-reversal (koreksi jurnal pembalik)
   */
  static async logReversal(
    originalTxId: string,
    reversalTxId: string,
    reason: string,
    amount: number,
    ctx: TransactionAuditContext
  ): Promise<void> {
    await recordAuditLog({
      actorUserId: ctx.actorUserId,
      actionType: "REVERSE_TRANSACTION",
      targetTable: "transactions",
      targetId: originalTxId,
      previousState: { id: originalTxId, isReversed: false },
      newState: { id: originalTxId, isReversed: true, reversalTxId, reversalReason: reason, amount },
      executionStatus: "SUCCESS",
      clientIp: ctx.clientIp || "127.0.0.1",
      correlationId: ctx.correlationId,
    });
  }
}
