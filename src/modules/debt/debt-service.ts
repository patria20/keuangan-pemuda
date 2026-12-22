/**
 * Debt / Payables Service (Section H: MODUL UTANG)
 * Mengelola utang/kewajiban Pemuda GMIM, cicilan bertahap, sisa kewajiban, dan pelunasan.
 */

import { ApprovalStatus } from "@prisma/client";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";

export type DebtStatus = "BELUM_LUNAS" | "CICILAN" | "LUNAS";

export interface DebtInstallmentRecord {
  id: string;
  paymentDate: string;
  amount: number;
  cashBankId?: string;
  receiptUrl?: string;
  notes?: string;
}

export interface DebtPayableRecord {
  id: string;
  creditorName: string;
  reason: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  debtDate: string;
  dueDate: string;
  receiptUrl: string;
  installments: DebtInstallmentRecord[];
  status: DebtStatus;
  createdAt: string;
  updatedAt: string;
}

const globalDebt = globalThis as unknown as {
  __cfYouthDebts?: DebtPayableRecord[];
};

const debtsStore: DebtPayableRecord[] = globalDebt.__cfYouthDebts ?? [];
globalDebt.__cfYouthDebts = debtsStore;

export class DebtService {
  static createDebt(input: {
    creditorName: string;
    reason: string;
    totalAmount: number;
    debtDate: string;
    dueDate: string;
    receiptUrl?: string;
  }): DebtPayableRecord {
    if (!input.creditorName.trim() || !input.reason.trim() || input.totalAmount <= 0) {
      throw new Error("Nama kreditur, alasan, dan nominal utang positif wajib diisi.");
    }

    const now = new Date().toISOString();
    const record: DebtPayableRecord = {
      id: `UTG-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      creditorName: input.creditorName.trim(),
      reason: input.reason.trim(),
      totalAmount: input.totalAmount,
      paidAmount: 0,
      remainingAmount: input.totalAmount,
      debtDate: input.debtDate,
      dueDate: input.dueDate,
      receiptUrl: input.receiptUrl?.trim() || "",
      installments: [],
      status: "BELUM_LUNAS",
      createdAt: now,
      updatedAt: now,
    };

    debtsStore.unshift(record);
    return record;
  }

  static payInstallment(input: {
    debtId: string;
    amount: number;
    paymentDate: string;
    cashBankId?: string;
    receiptUrl?: string;
    notes?: string;
    actorUserId?: string;
  }): { debt: DebtPayableRecord; postedTxId?: string } {
    const idx = debtsStore.findIndex((d) => d.id === input.debtId);
    if (idx === -1) {
      throw new Error(`Utang '${input.debtId}' tidak ditemukan.`);
    }
    const debt = debtsStore[idx];
    if (input.amount <= 0) {
      throw new Error("Nominal cicilan harus lebih dari Rp 0.");
    }
    if (input.amount > debt.remainingAmount) {
      throw new Error(
        `Cicilan (Rp ${input.amount.toLocaleString("id-ID")}) melebihi sisa kewajiban (Rp ${debt.remainingAmount.toLocaleString("id-ID")}).`
      );
    }

    let postedTxId: string | undefined;
    if (input.cashBankId) {
      const liquidity = CashBankService.validateExpenseLiquidity({
        cashBankId: input.cashBankId,
        fundId: "FND-GEN",
        amount: input.amount,
      });
      if (!liquidity.isValid) {
        throw new Error(liquidity.reason || "Saldo tidak mencukupi untuk membayar cicilan utang.");
      }

      const cb = CashBankService.getAccountById(input.cashBankId);
      let tx = TransactionService.recordExpense(
        {
          txDate: input.paymentDate,
          payeeName: debt.creditorName,
          categoryId: "CAT-EXT",
          fundId: "FND-GEN",
          programId: "PRG-KEWAJIBAN",
          cashBankId: input.cashBankId,
          amount: input.amount,
          paymentMethod: input.cashBankId.includes("EWALLET")
            ? "QRIS"
            : input.cashBankId.includes("BANK")
            ? "BANK_TRANSFER"
            : "CASH",
          invoiceNumber: debt.id,
          description: `Cicilan Utang ke ${debt.creditorName}: ${debt.reason}`,
          receiptUrl: input.receiptUrl || "",
          idempotencyKey: `DEBT-PAY-${debt.id}-${Date.now()}`,
        },
        input.actorUserId || "USR-TREASURER-01",
        "5299",
        "Pembayaran Kewajiban / Utang",
        cb?.accountCode || "1101",
        cb?.bankName || "Kas Kecil (Brankas Gereja)"
      );

      if (tx.approvalStatus === ApprovalStatus.PENDING_APPROVAL) {
        tx = TransactionService.processApproval(
          {
            txId: tx.id,
            action: "APPROVE",
            comments: "Pembayaran kewajiban utang Pemuda GMIM",
          },
          input.actorUserId || "USR-TREASURER-01",
          "TREASURER"
        );
      }
      TransactionService.syncBalancesForPostedRecord(tx);
      postedTxId = tx.id;
    }

    const nextPaid = debt.paidAmount + input.amount;
    const nextRemaining = Math.max(0, debt.totalAmount - nextPaid);
    const nextStatus: DebtStatus = nextRemaining === 0 ? "LUNAS" : "CICILAN";

    const installment: DebtInstallmentRecord = {
      id: `CIC-${Date.now().toString().slice(-6)}`,
      paymentDate: input.paymentDate,
      amount: input.amount,
      cashBankId: input.cashBankId,
      receiptUrl: input.receiptUrl || "",
      notes: input.notes || "",
    };

    const updated: DebtPayableRecord = {
      ...debt,
      paidAmount: nextPaid,
      remainingAmount: nextRemaining,
      receiptUrl: input.receiptUrl || debt.receiptUrl,
      installments: [...debt.installments, installment],
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    debtsStore[idx] = updated;

    return { debt: updated, postedTxId };
  }

  static listDebts(): DebtPayableRecord[] {
    return [...debtsStore];
  }

  static getDebtSummary() {
    const all = this.listDebts();
    return {
      totalCount: all.length,
      totalOriginalDebt: all.reduce((s, d) => s + d.totalAmount, 0),
      totalPaid: all.reduce((s, d) => s + d.paidAmount, 0),
      totalRemaining: all.reduce((s, d) => s + d.remainingAmount, 0),
      unpaidCount: all.filter((d) => d.status !== "LUNAS").length,
      items: all,
    };
  }

  static _clearForTest(): void {
    debtsStore.length = 0;
  }
}
