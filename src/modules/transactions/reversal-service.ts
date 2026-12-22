/**
 * Reversal Service
 * Church Finance Intelligence Platform — Milestone 5
 *
 * Mengelola koreksi pembukuan transaksi secara sah:
 * 1. Menolak pembatalan jika sudah pernah dibalik sebelumnya.
 * 2. Memeriksa syarat status transaksi yang sah untuk dibalik.
 * 3. Menghasilkan jurnal pembalik (counter-entry) yang membalik persis debit/kredit asli.
 * 4. Mencegah manipulasi penghapusan data fisik (Zero Hard Delete).
 */

import { ApprovalStatus } from "@prisma/client";
import { JournalService, BalancedJournalEntry } from "./journal-service";
import { FinancialEventService } from "./financial-event-service";
import { AuditIntegrationService, TransactionAuditContext } from "./audit-integration-service";
import { TransactionRecord } from "./transaction-service";

export interface ReversalExecutionResult {
  original: TransactionRecord;
  reversal: TransactionRecord;
}

export class ReversalService {
  /**
   * Validasi kelayakan transaksi untuk dibalik
   */
  static validateEligibility(record: TransactionRecord): { canReverse: boolean; reason?: string } {
    if (record.isReversed) {
      return {
        canReverse: false,
        reason: `Transaksi '${record.id}' sudah pernah di-reversal sebelumnya pada transaksi ${record.reversalTxId}.`,
      };
    }

    if (
      record.approvalStatus !== ApprovalStatus.APPROVED &&
      record.approvalStatus !== ApprovalStatus.AUTO_APPROVED
    ) {
      return {
        canReverse: false,
        reason: `Hanya transaksi yang sudah disetujui/diposting yang dapat di-reversal. Status saat ini: '${record.approvalStatus}'.`,
      };
    }

    return { canReverse: true };
  }

  /**
   * Membuat entri counter-entry reversal
   */
  static createCounterEntry(
    original: TransactionRecord,
    reversalTxId: string,
    reversalBatchId: string,
    reason: string,
    actorUserId: string
  ): { originalUpdated: TransactionRecord; reversalRecord: TransactionRecord } {
    const reversalJournal: BalancedJournalEntry = JournalService.buildReversalJournal(
      original.journal,
      reversalBatchId,
      reason
    );

    const reversalRecord: TransactionRecord = {
      id: reversalTxId,
      batchId: reversalBatchId,
      txDate: new Date().toISOString().substring(0, 10),
      txType: original.txType,
      amount: original.amount,
      description: `[REVERSAL] ${original.description} — Alasan: ${reason}`,
      categoryId: original.categoryId,
      fundId: original.fundId,
      cashBankId: original.cashBankId,
      createdBy: actorUserId,
      approvalStatus: ApprovalStatus.AUTO_APPROVED,
      isReversed: false,
      reversalTxId: original.id, // Menunjuk ke transaksi asli yang dibalik
      reversalReason: reason,
      journal: reversalJournal,
      createdAt: new Date().toISOString(),
    };

    const originalUpdated: TransactionRecord = {
      ...original,
      isReversed: true,
      reversalTxId,
      reversalReason: reason,
    };

    // Emit event & logging
    FinancialEventService.emit({
      eventType: "TRANSACTION_REVERSED",
      txId: original.id,
      amount: original.amount,
      actorUserId,
      details: `Reversal dilakukan: ${reason}. ID Pembalik: ${reversalTxId}`,
      timestamp: new Date().toISOString(),
    });

    return { originalUpdated, reversalRecord };
  }
}
