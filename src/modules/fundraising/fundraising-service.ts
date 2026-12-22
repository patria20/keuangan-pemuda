/**
 * Fundraising, Pledges & Receivables Service (Section G)
 * ATURAN MUTLAK: Janji pembayaran (pledge/piutang) TIDAK dicatat sebagai kas masuk
 * sebelum uang benar-benar diterima.
 */

import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";

export type PledgeSettlementStatus = "BELUM_BAYAR" | "CICILAN" | "LUNAS";

export interface FundraisingProgram {
  id: string;
  name: string;
  targetAmount: number;
  dueDate: string;
  description?: string;
  createdAt: string;
}

export interface PledgeBillingEvent {
  id: string;
  date: string;
  type: "REMINDER_SENT" | "PARTIAL_PAYMENT" | "FULL_SETTLEMENT";
  amount?: number;
  receiptUrl?: string;
  notes: string;
}

export interface PledgeReceivableRecord {
  id: string;
  programId: string;
  programName: string;
  donorName: string;
  pledgedAmount: number;
  receivedAmount: number;
  remainingReceivable: number;
  dueDate: string;
  receiptUrl: string;
  billingHistory: PledgeBillingEvent[];
  status: PledgeSettlementStatus;
  createdAt: string;
  updatedAt: string;
}

const globalFundraising = globalThis as unknown as {
  __cfFundraisingPrograms?: FundraisingProgram[];
  __cfFundraisingPledges?: PledgeReceivableRecord[];
};

const programsStore: FundraisingProgram[] = globalFundraising.__cfFundraisingPrograms ?? [];
const pledgesStore: PledgeReceivableRecord[] = globalFundraising.__cfFundraisingPledges ?? [];

globalFundraising.__cfFundraisingPrograms = programsStore;
globalFundraising.__cfFundraisingPledges = pledgesStore;

export class FundraisingService {
  static createProgram(input: {
    name: string;
    targetAmount: number;
    dueDate: string;
    description?: string;
  }): FundraisingProgram {
    if (!input.name.trim() || input.targetAmount <= 0) {
      throw new Error("Nama program dan target dana positif wajib diisi.");
    }
    const program: FundraisingProgram = {
      id: `FRG-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      name: input.name.trim(),
      targetAmount: input.targetAmount,
      dueDate: input.dueDate,
      description: input.description?.trim() || "",
      createdAt: new Date().toISOString(),
    };
    programsStore.unshift(program);
    return program;
  }

  /**
   * Mencatat janji/piutang baru. TIDAK memengaruhi saldo kas maupun pemasukan!
   */
  static createPledge(input: {
    programId: string;
    donorName: string;
    pledgedAmount: number;
    dueDate: string;
    notes?: string;
  }): PledgeReceivableRecord {
    const program = programsStore.find((p) => p.id === input.programId);
    if (!program) {
      throw new Error(`Program pencarian dana '${input.programId}' tidak ditemukan.`);
    }
    if (!input.donorName.trim() || input.pledgedAmount <= 0) {
      throw new Error("Nama donatur dan nominal janji positif wajib diisi.");
    }

    const now = new Date().toISOString();
    const record: PledgeReceivableRecord = {
      id: `PIU-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      programId: program.id,
      programName: program.name,
      donorName: input.donorName.trim(),
      pledgedAmount: input.pledgedAmount,
      receivedAmount: 0,
      remainingReceivable: input.pledgedAmount,
      dueDate: input.dueDate,
      receiptUrl: "",
      billingHistory: [],
      status: "BELUM_BAYAR",
      createdAt: now,
      updatedAt: now,
    };

    pledgesStore.unshift(record);
    return record;
  }

  /**
   * Mencatat pembayaran aktual (penuh atau sebagian/cicilan) dan menyinkronkan ke Kas/Bank.
   */
  static recordPayment(input: {
    pledgeId: string;
    amount: number;
    paymentDate: string;
    cashBankId?: string;
    receiptUrl?: string;
    notes?: string;
    actorUserId?: string;
  }): { pledge: PledgeReceivableRecord; postedTxId?: string } {
    const idx = pledgesStore.findIndex((p) => p.id === input.pledgeId);
    if (idx === -1) {
      throw new Error(`Piutang/janji '${input.pledgeId}' tidak ditemukan.`);
    }
    const pledge = pledgesStore[idx];
    if (input.amount <= 0) {
      throw new Error("Nominal pembayaran harus lebih dari Rp 0.");
    }
    if (input.amount > pledge.remainingReceivable) {
      throw new Error(
        `Nominal pembayaran (Rp ${input.amount.toLocaleString("id-ID")}) melebihi sisa piutang (Rp ${pledge.remainingReceivable.toLocaleString("id-ID")}).`
      );
    }

    const nextReceived = pledge.receivedAmount + input.amount;
    const nextRemaining = Math.max(0, pledge.pledgedAmount - nextReceived);
    const nextStatus: PledgeSettlementStatus = nextRemaining === 0 ? "LUNAS" : "CICILAN";

    const billingEvent: PledgeBillingEvent = {
      id: `BIL-${Date.now().toString().slice(-6)}`,
      date: input.paymentDate,
      type: nextRemaining === 0 ? "FULL_SETTLEMENT" : "PARTIAL_PAYMENT",
      amount: input.amount,
      receiptUrl: input.receiptUrl || "",
      notes: input.notes || `Pembayaran janji ${pledge.programName}`,
    };

    const updated: PledgeReceivableRecord = {
      ...pledge,
      receivedAmount: nextReceived,
      remainingReceivable: nextRemaining,
      receiptUrl: input.receiptUrl || pledge.receiptUrl,
      billingHistory: [...pledge.billingHistory, billingEvent],
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    pledgesStore[idx] = updated;

    let postedTxId: string | undefined;
    if (input.cashBankId) {
      const cb = CashBankService.getAccountById(input.cashBankId);
      const tx = TransactionService.recordIncome(
        {
          txDate: input.paymentDate,
          sourceName: pledge.donorName,
          categoryId: "CAT-DON",
          fundId: "FND-ACT",
          cashBankId: input.cashBankId,
          amount: input.amount,
          paymentMethod: input.cashBankId.includes("EWALLET")
            ? "QRIS"
            : input.cashBankId.includes("BANK")
            ? "BANK_TRANSFER"
            : "CASH",
          referenceNumber: pledge.id,
          description: `Pelunasan Pencarian Dana: ${pledge.programName} (${pledge.donorName})`,
          receiptUrl: input.receiptUrl || "",
          internalNotes: input.notes || "",
          idempotencyKey: `FRG-PAY-${pledge.id}-${Date.now()}`,
        },
        input.actorUserId || "USR-TREASURER-01",
        cb?.accountCode || "1101",
        cb?.bankName || "Kas Kecil (Brankas Gereja)",
        "4103",
        "Persembahan Khusus / Pencarian Dana"
      );
      TransactionService.syncBalancesForPostedRecord(tx);
      postedTxId = tx.id;
    }

    return { pledge: updated, postedTxId };
  }

  /**
   * AI Payment Matcher: mencari tagihan/piutang yang paling cocok dengan teks pembayaran masuk.
   */
  static matchPaymentToPledge(queryText: string, amount?: number): PledgeReceivableRecord | null {
    const q = queryText.toLowerCase();
    const candidates = pledgesStore.filter((p) => p.status !== "LUNAS");

    let best: { score: number; pledge: PledgeReceivableRecord } | null = null;
    for (const p of candidates) {
      let score = 0;
      if (q.includes(p.donorName.toLowerCase())) score += 3;
      if (q.includes(p.programName.toLowerCase())) score += 2;
      if (q.includes(p.id.toLowerCase())) score += 5;
      if (amount && p.remainingReceivable === amount) score += 2;
      if (amount && p.pledgedAmount === amount) score += 1;
      if (score > 0 && (!best || score > best.score)) {
        best = { score, pledge: p };
      }
    }

    return best ? best.pledge : null;
  }

  static getFundraisingReport(programId?: string) {
    const programs = programId
      ? programsStore.filter((p) => p.id === programId)
      : programsStore;
    const pledges = programId
      ? pledgesStore.filter((p) => p.programId === programId)
      : pledgesStore;

    const totalTarget = programs.reduce((s, p) => s + p.targetAmount, 0);
    const totalReceived = pledges.reduce((s, p) => s + p.receivedAmount, 0);
    const totalReceivable = pledges.reduce((s, p) => s + p.remainingReceivable, 0);
    const achievementPct = totalTarget > 0 ? Number(((totalReceived / totalTarget) * 100).toFixed(2)) : 0;

    return {
      programs,
      pledges,
      totalTarget,
      totalReceived,
      totalReceivable,
      achievementPct,
      unpaidList: pledges.filter((p) => p.status !== "LUNAS"),
      paidList: pledges.filter((p) => p.status === "LUNAS"),
    };
  }

  static _clearForTest(): void {
    programsStore.length = 0;
    pledgesStore.length = 0;
  }
}
