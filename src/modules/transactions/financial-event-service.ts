export type FinancialEventType =
  | "TRANSACTION_CREATED"
  | "TRANSACTION_POSTED"
  | "TRANSACTION_PENDING_APPROVAL"
  | "TRANSACTION_APPROVED"
  | "TRANSACTION_REJECTED"
  | "TRANSACTION_REVERSED"
  | "LARGE_TRANSACTION_DETECTED"
  | "BUDGET_LIMIT_EXCEEDED"
  | "RESTRICTED_FUND_DEFICIT"
  | "UNAUTHORIZED_APPROVAL_ATTEMPT";

export interface FinancialEventPayload {
  eventType: FinancialEventType;
  txId?: string;
  amount?: number;
  actorUserId: string;
  fundId?: string;
  categoryName?: string;
  details: string;
  timestamp: string;
}

export type FinancialEventListener = (event: FinancialEventPayload) => void;

/**
 * Financial Event Service (In-Memory Bus for Automation, Audit & AI Notifications)
 */
export class FinancialEventService {
  private static listeners: FinancialEventListener[] = [];

  static subscribe(listener: FinancialEventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  static emit(event: FinancialEventPayload): void {
    // Notify all subscribers
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error("Error in financial event listener:", err);
      }
    }
  }

  static checkLargeTransaction(amount: number, txId: string, actorUserId: string): void {
    const LARGE_THRESHOLD = 10000000; // Rp 10.000.000
    if (amount >= LARGE_THRESHOLD) {
      this.emit({
        eventType: "LARGE_TRANSACTION_DETECTED",
        txId,
        amount,
        actorUserId,
        details: `Transaksi bernilai besar terdeteksi: Rp ${amount.toLocaleString("id-ID")}`,
        timestamp: new Date().toISOString(),
      });
    }
  }
}
