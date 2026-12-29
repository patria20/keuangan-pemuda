import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { Prisma, PrismaClient, TransactionType, ApprovalStatus } from "@prisma/client";
import { resolveApiSession, authorizeOwnerRequest } from "@/lib/api-auth";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { TelegramAuthService } from "@/modules/telegram/telegram-auth";
import { POST as telegramWebhookPost } from "@/app/api/telegram/webhook/route";
import {
  TransactionRepository,
  FundraisingRepository,
  DebtRepository,
  OfferingRepository,
  TelegramRepository,
} from "@/repositories";

function createMockPrisma(initial?: {
  cashBalance?: Record<string, string>;
  fundBalance?: Record<string, string>;
}) {
  const balances = new Map<string, Prisma.Decimal>(
    Object.entries(initial?.cashBalance ?? { "CB-CASH-01": "1000000.00", "CB-BANK-BCA": "500000.00" }).map(
      ([k, v]) => [k, new Prisma.Decimal(v)]
    )
  );
  const fundBalances = new Map<string, Prisma.Decimal>(
    Object.entries(initial?.fundBalance ?? { "FND-GEN": "1500000.00" }).map(
      ([k, v]) => [k, new Prisma.Decimal(v)]
    )
  );
  const batches = new Map<string, any>();
  const transactions = new Map<string, any>();
  const receivables = new Map<string, any>();
  const activities = new Map<string, any>([
    ["ACT-1", { id: "ACT-1", actualRevenue: new Prisma.Decimal(0) }],
  ]);
  const internalDebts = new Map<string, any>();
  const offerings = new Map<string, any>();
  const telegramUpdates = new Set<string>();

  const txClient: any = {
    transactionBatch: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.idempotencyKey) {
          for (const b of batches.values()) {
            if (b.idempotencyKey === where.idempotencyKey) {
              return { ...b, transactions: Array.from(transactions.values()).filter((t) => t.batchId === b.id) };
            }
          }
          return null;
        }
        return batches.get(where.id) ?? null;
      }),
      create: vi.fn(async ({ data }: any) => {
        batches.set(data.id, data);
        return data;
      }),
    },
    transaction: {
      findUnique: vi.fn(async ({ where }: any) => transactions.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        transactions.set(data.id, data);
        return data;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const cur = transactions.get(where.id);
        const updated = { ...cur, ...data };
        transactions.set(where.id, updated);
        return updated;
      }),
    },
    cashBankAccount: {
      findUnique: vi.fn(async ({ where }: any) => {
        const bal = balances.get(where.id);
        if (!bal) return null;
        return { id: where.id, bankName: where.id, currentBalance: bal };
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const cur = balances.get(where.id) ?? new Prisma.Decimal(0);
        const next = data.currentBalance.increment
          ? cur.plus(data.currentBalance.increment)
          : cur.minus(data.currentBalance.decrement);
        balances.set(where.id, next);
        return { id: where.id, currentBalance: next };
      }),
    },
    fund: {
      update: vi.fn(async ({ where, data }: any) => {
        const cur = fundBalances.get(where.id) ?? new Prisma.Decimal(0);
        const next = data.currentBalance.increment
          ? cur.plus(data.currentBalance.increment)
          : cur.minus(data.currentBalance.decrement);
        fundBalances.set(where.id, next);
        return { id: where.id, currentBalance: next };
      }),
    },
    fundraisingItemReceivable: {
      findUnique: vi.fn(async ({ where }: any) => receivables.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const rec = { id: `REC-${receivables.size + 1}`, ...data };
        receivables.set(rec.id, rec);
        return rec;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const cur = receivables.get(where.id);
        const updated = { ...cur, ...data };
        receivables.set(where.id, updated);
        return updated;
      }),
    },
    fundraisingPayment: {
      create: vi.fn(async ({ data }: any) => ({ id: "PAY-1", ...data })),
    },
    fundraisingActivity: {
      update: vi.fn(async ({ where, data }: any) => {
        const act = activities.get(where.id);
        const updated = {
          ...act,
          actualRevenue: act.actualRevenue.plus(data.actualRevenue.increment),
        };
        activities.set(where.id, updated);
        return updated;
      }),
    },
    internalOwnerDebt: {
      findUnique: vi.fn(async ({ where }: any) => internalDebts.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const debt = { id: `INT-${internalDebts.size + 1}`, ...data };
        internalDebts.set(debt.id, debt);
        return debt;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const cur = internalDebts.get(where.id);
        const updated = { ...cur, ...data };
        internalDebts.set(where.id, updated);
        return updated;
      }),
    },
    internalOwnerDebtRepayment: {
      create: vi.fn(async ({ data }: any) => ({ id: "REP-1", ...data })),
    },
    worshipOffering: {
      create: vi.fn(async ({ data }: any) => {
        const rec = { id: `OFF-${offerings.size + 1}`, ...data };
        offerings.set(rec.id, rec);
        return rec;
      }),
    },
    telegramUpdate: {
      findUnique: vi.fn(async ({ where }: any) =>
        telegramUpdates.has(String(where.updateId)) ? { updateId: where.updateId } : null
      ),
      create: vi.fn(async ({ data }: any) => {
        telegramUpdates.add(String(data.updateId));
        return data;
      }),
    },
    $transaction: async (fn: (client: any) => Promise<any>) => fn(txClient),
  };

  return { db: txClient as unknown as PrismaClient, balances, fundBalances, activities };
}

describe("Phase 2 — Single-Owner Security, ANYONE_DRAFT Telegram & Prisma Repositories", () => {
  beforeEach(() => {
    TelegramBotService._clearDraftsForTest();
    TelegramAuthService._resetForTest();
  });

  describe("1. Header Spoofing & Zero Default Role Fallback", () => {
    it("rejects unauthenticated requests with no fallback to TREASURER", () => {
      const req = new NextRequest("http://localhost:3000/api/transactions");
      expect(() => resolveApiSession(req)).toThrow(/Sesi autentikasi tidak ditemukan/);
    });

    it("rejects forged x-user-role and x-user-id headers", () => {
      const req = new NextRequest("http://localhost:3000/api/utang-internal", {
        headers: {
          "x-user-role": "OWNER",
          "x-user-id": "USR-SUPERADMIN-01",
        },
      });
      expect(() => authorizeOwnerRequest(req)).toThrow(/Sesi autentikasi tidak ditemukan/);
    });
  });

  describe("2. Telegram ANYONE_DRAFT & Webhook Deduplication", () => {
    it("allows any sender to create a draft without granting confirm buttons or /saldo access", async () => {
      const saldoReply = await TelegramBotService.handleIncomingMessage({
        telegramUserId: "999999999",
        text: "/saldo",
      });
      expect(saldoReply.ok).toBe(false);
      expect(saldoReply.text).toMatch(/OWNER/);

      const draftReply = await TelegramBotService.handleIncomingMessage({
        telegramUserId: "999999999",
        senderName: "Anggota Jemaat",
        text: "Beli konsumsi rapat pemuda Rp 150.000 tanggal 2026-12-22 dari kas",
      });
      expect(draftReply.ok).toBe(true);
      expect(draftReply.draft).toBeDefined();
      expect(draftReply.inlineButtons).toBeUndefined();
      expect(draftReply.text).toMatch(/MENUNGGU KONFIRMASI OWNER/);

      const confirmAttempt = await TelegramBotService.handleAction({
        telegramUserId: "999999999",
        action: "CONFIRM",
        draftId: draftReply.draft!.id,
      });
      expect(confirmAttempt.ok).toBe(false);
    });

    it("deduplicates repeated Telegram update_id webhook payloads", async () => {
      const payload = {
        update_id: 77712345,
        message: {
          from: { id: 555111222, first_name: "Pengirim" },
          text: "Beli kue ibadah Rp 50.000 tanggal 2026-12-22 kas",
        },
      };

      const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (webhookSecret) headers["x-telegram-bot-api-secret-token"] = webhookSecret;

      const req1 = new NextRequest("http://localhost:3000/api/telegram/webhook", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const res1 = await telegramWebhookPost(req1);
      expect(res1.status).toBe(200);
      const json1 = await res1.json();
      expect(json1.ok).toBe(true);

      const req2 = new NextRequest("http://localhost:3000/api/telegram/webhook", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const res2 = await telegramWebhookPost(req2);
      const json2 = await res2.json();
      expect(json2.deduplicated).toBe(true);
    });
  });

  describe("3. Prisma TransactionRepository (Atomic Decimal & Idempotency)", () => {
    it("records income atomically and deduplicates identical idempotency keys", async () => {
      const { db, balances, fundBalances } = createMockPrisma();
      const repo = new TransactionRepository(db);

      const input = {
        txId: "TX-1",
        batchId: "BTCH-1",
        idempotencyKey: "IDEMP-INC-1",
        txDate: new Date("2026-12-22"),
        amount: "250000.50",
        debitAccountCode: "1101",
        creditAccountCode: "4101",
        cashBankId: "CB-CASH-01",
        fundId: "FND-GEN",
        description: "Iuran Anggota",
        createdBy: "USR-OWNER",
      };

      const first = await repo.recordIncome(input);
      expect(first.deduplicated).toBe(false);
      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("1250000.50");
      expect(fundBalances.get("FND-GEN")!.toFixed(2)).toBe("1750000.50");

      const second = await repo.recordIncome({ ...input, txId: "TX-2", batchId: "BTCH-2" });
      expect(second.deduplicated).toBe(true);
      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("1250000.50");
    });

    it("keeps total liquidity neutral during inter-account transfer", async () => {
      const { db, balances } = createMockPrisma();
      const repo = new TransactionRepository(db);

      await repo.recordTransfer({
        txId: "TX-TRF-1",
        batchId: "BTCH-TRF-1",
        idempotencyKey: "IDEMP-TRF-1",
        txDate: new Date("2026-12-22"),
        amount: "300000.00",
        sourceCashBankId: "CB-CASH-01",
        destinationCashBankId: "CB-BANK-BCA",
        sourceAccountCode: "1101",
        destinationAccountCode: "1102",
        fundId: "FND-GEN",
        description: "Setor kas ke BCA",
        createdBy: "USR-OWNER",
      });

      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("700000.00");
      expect(balances.get("CB-BANK-BCA")!.toFixed(2)).toBe("800000.00");
    });

    it("reverses posted expense and restores cash and fund balances", async () => {
      const { db, balances, fundBalances } = createMockPrisma();
      const repo = new TransactionRepository(db);

      await repo.recordExpense({
        txId: "TX-EXP-1",
        batchId: "BTCH-EXP-1",
        idempotencyKey: "IDEMP-EXP-1",
        txDate: new Date("2026-12-22"),
        amount: "200000.00",
        debitAccountCode: "5101",
        creditAccountCode: "1101",
        cashBankId: "CB-CASH-01",
        fundId: "FND-GEN",
        description: "Konsumsi rapat",
        createdBy: "USR-OWNER",
      });

      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("800000.00");

      await repo.reverseTransaction({
        originalTxId: "TX-EXP-1",
        reversalTxId: "TX-REV-1",
        reversalBatchId: "BTCH-REV-1",
        reason: "Salah nominal",
        actorUserId: "USR-OWNER",
      });

      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("1000000.00");
      expect(fundBalances.get("FND-GEN")!.toFixed(2)).toBe("1500000.00");
    });
  });

  describe("4. Fundraising, Internal Debt, Offerings & Telegram Repositories", () => {
    it("calculates itemized fundraising subtotal and partial payment accurately", async () => {
      const { db, activities } = createMockPrisma();
      const repo = new FundraisingRepository(db);

      const rec = await repo.createReceivable({
        activityId: "ACT-1",
        buyerName: "Rina",
        productName: "Pisang Goreng",
        quantity: 20,
        unitPrice: "5000",
        dueDate: new Date("2026-12-30"),
      });

      expect(rec.totalAmount.toFixed(2)).toBe("100000.00");
      expect(rec.remainingAmount.toFixed(2)).toBe("100000.00");
      expect(activities.get("ACT-1").actualRevenue.toFixed(2)).toBe("0.00");

      const part = await repo.recordReceivablePayment({
        receivableId: rec.id,
        amount: "40000",
        paymentDate: new Date("2026-12-23"),
        cashBankId: "CB-CASH-01",
      });

      expect(part.receivable.remainingAmount.toFixed(2)).toBe("60000.00");
      expect(part.receivable.status).toBe("CICILAN");
      expect(activities.get("ACT-1").actualRevenue.toFixed(2)).toBe("40000.00");
    });

    it("adjusts cash on confidential internal debt without mixing operational revenue", async () => {
      const { db, balances } = createMockPrisma();
      const repo = new DebtRepository(db);

      const debt = await repo.createInternalOwnerDebt({
        borrowerName: "Privat",
        amount: "250000",
        loanDate: new Date("2026-12-22"),
        dueDate: new Date("2026-12-29"),
        purpose: "Kebutuhan mendadak",
        cashBankId: "CB-CASH-01",
        createdBy: "USR-OWNER",
      });

      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("750000.00");

      const repaid = await repo.repayInternalOwnerDebt({
        debtId: debt.id,
        amount: "250000",
        repaymentDate: new Date("2026-12-25"),
        createdBy: "USR-OWNER",
      });

      expect(repaid.debt.status).toBe("LUNAS");
      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("1000000.00");
    });

    it("keeps worship offerings isolated from youth cash balances", async () => {
      const { db, balances } = createMockPrisma();
      const repo = new OfferingRepository(db);

      await repo.recordOffering({
        serviceDate: new Date("2026-12-21"),
        serviceName: "Ibadah Pemuda",
        location: "Rumah Kel. Rantung",
        amount: "320000",
        recordedBy: "OWNER",
      });

      expect(balances.get("CB-CASH-01")!.toFixed(2)).toBe("1000000.00");
    });

    it("deduplicates Telegram update_id in repository", async () => {
      const { db } = createMockPrisma();
      const repo = new TelegramRepository(db);

      expect(await repo.registerUpdateOnce(BigInt(1001), "123")).toBe(true);
      expect(await repo.registerUpdateOnce(BigInt(1001), "123")).toBe(false);
    });
  });
});
