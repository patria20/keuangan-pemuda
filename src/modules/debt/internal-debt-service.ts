/**
 * UTANG INTERNAL OWNER — RAHASIA (Bagian 3B)
 * Ketentuan keamanan MUTLAK:
 * - Hanya OWNER yang dapat melihat dan mengelola modul ini.
 * - Tidak boleh muncul di portal anggota, laporan publik, Google Sheets publik, atau Telegram grup.
 * - Pinjaman dari kas mengurangi saldo kas; pengembaliannya dicatat sebagai pemulihan kas (bukan pemasukan operasional).
 */

import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export type InternalDebtStatus = "BELUM_LUNAS" | "CICILAN" | "LUNAS";

export interface InternalOwnerDebtRecord {
  id: string;
  borrowerName: string;
  amount: number;
  repaidAmount: number;
  remainingAmount: number;
  loanDate: string;
  dueDate: string;
  purpose: string;
  cashBankId: string;
  status: InternalDebtStatus;
  isConfidential: true;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const globalInternalDebt = globalThis as unknown as {
  __cfInternalOwnerDebts?: InternalOwnerDebtRecord[];
};

const internalDebtsStore: InternalOwnerDebtRecord[] =
  globalInternalDebt.__cfInternalOwnerDebts ?? [];
globalInternalDebt.__cfInternalOwnerDebts = internalDebtsStore;

export class InternalDebtService {
  static createInternalDebt(input: {
    borrowerName: string;
    amount: number;
    loanDate: string;
    dueDate: string;
    purpose: string;
    cashBankId: string;
    actorUserId: string;
  }): InternalOwnerDebtRecord {
    if (!input.borrowerName.trim() || !input.purpose.trim() || input.amount <= 0) {
      throw new Error("Nama peminjam, tujuan, dan nominal positif wajib diisi.");
    }

    const liquidity = CashBankService.validateExpenseLiquidity({
      cashBankId: input.cashBankId,
      fundId: "FND-GEN",
      amount: input.amount,
    });
    if (!liquidity.isValid) {
      throw new Error(liquidity.reason || "Saldo kas/bank tidak mencukupi untuk pinjaman internal.");
    }

    // Kurangi saldo kas/bank saat uang benar-benar keluar
    CashBankService.applyMutation({ cashBankId: input.cashBankId, amount: input.amount, direction: "CREDIT" });

    const now = new Date().toISOString();
    const record: InternalOwnerDebtRecord = {
      id: `INT-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      borrowerName: input.borrowerName.trim(),
      amount: input.amount,
      repaidAmount: 0,
      remainingAmount: input.amount,
      loanDate: input.loanDate,
      dueDate: input.dueDate,
      purpose: input.purpose.trim(),
      cashBankId: input.cashBankId,
      status: "BELUM_LUNAS",
      isConfidential: true,
      createdBy: input.actorUserId,
      createdAt: now,
      updatedAt: now,
    };

    internalDebtsStore.unshift(record);

    ReportingService.recordAuditEvent({
      actorUserId: input.actorUserId,
      actionType: "CREATE_INTERNAL_OWNER_DEBT",
      targetTable: "internal_owner_debts",
      targetId: record.id,
      executionStatus: "SUCCESS",
      summary: `Pinjaman internal rahasia dicatat (${record.id})`,
    });

    return record;
  }

  static recordRepayment(input: {
    debtId: string;
    amount: number;
    repaymentDate: string;
    actorUserId: string;
  }): InternalOwnerDebtRecord {
    const idx = internalDebtsStore.findIndex((d) => d.id === input.debtId);
    if (idx === -1) {
      throw new Error(`Utang internal '${input.debtId}' tidak ditemukan.`);
    }
    const debt = internalDebtsStore[idx];
    if (input.amount <= 0) {
      throw new Error("Nominal pengembalian harus lebih dari Rp 0.");
    }
    if (input.amount > debt.remainingAmount) {
      throw new Error(
        `Pengembalian (Rp ${input.amount.toLocaleString("id-ID")}) melebihi sisa pinjaman (Rp ${debt.remainingAmount.toLocaleString("id-ID")}).`
      );
    }

    // Pengembalian dicatat sebagai pemulihan kas, BUKAN pemasukan operasional baru
    CashBankService.applyMutation({ cashBankId: debt.cashBankId, amount: input.amount, direction: "DEBIT" });

    const nextRepaid = debt.repaidAmount + input.amount;
    const nextRemaining = Math.max(0, debt.amount - nextRepaid);
    const nextStatus: InternalDebtStatus = nextRemaining === 0 ? "LUNAS" : "CICILAN";

    const updated: InternalOwnerDebtRecord = {
      ...debt,
      repaidAmount: nextRepaid,
      remainingAmount: nextRemaining,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    internalDebtsStore[idx] = updated;

    ReportingService.recordAuditEvent({
      actorUserId: input.actorUserId,
      actionType: "REPAY_INTERNAL_OWNER_DEBT",
      targetTable: "internal_owner_debts",
      targetId: updated.id,
      executionStatus: "SUCCESS",
      summary: `Pengembalian pinjaman internal ${updated.id}: Rp ${input.amount.toLocaleString("id-ID")} (${updated.status})`,
    });

    return updated;
  }

  static listConfidentialDebts(): InternalOwnerDebtRecord[] {
    return [...internalDebtsStore];
  }

  static getSummary() {
    const all = this.listConfidentialDebts();
    return {
      totalLoaned: all.reduce((s, d) => s + d.amount, 0),
      totalRepaid: all.reduce((s, d) => s + d.repaidAmount, 0),
      totalRemaining: all.reduce((s, d) => s + d.remainingAmount, 0),
      unpaidCount: all.filter((d) => d.status !== "LUNAS").length,
      items: all,
    };
  }

  static _clearForTest(): void {
    internalDebtsStore.length = 0;
  }
}
