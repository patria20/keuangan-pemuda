/**
 * Enterprise Modules Integration & Verification Test Suite
 * Covers AuthService, ClosedPeriodProtection, MemberService, ProgramService,
 * BudgetService, SimulationEngine, AnalyticsEngine, ReportingService,
 * SheetsWorkbookService (24 sheets), TelegramService RBAC, and BackupService.
 */

import { describe, it, expect } from "vitest";
import { Role } from "@prisma/client";
import { AuthService } from "@/modules/auth/auth-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MemberService } from "@/modules/members/member-service";
import { ProgramService } from "@/modules/programs/program-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { SimulationEngine } from "@/modules/intelligence/simulation-engine";
import { AnalyticsEngine } from "@/modules/intelligence/analytics-engine";
import { ReportingService } from "@/modules/reports/reporting-service";
import { SheetsWorkbookService } from "@/modules/integrations/sheets-workbook-service";
import { TelegramService, BackupService } from "@/modules/automation/automation-service";

describe("Enterprise Platform Integration Tests", () => {
  describe("1. Authentication & Signed Session Management", () => {
    it("authenticates valid user with scrypt and returns verified HMAC session token", async () => {
      const res = await AuthService.authenticate({
        username: "bendahara",
        password: process.env.DEFAULT_SEED_PASSWORD || "GerejaAman2026!",
        clientIp: "127.0.0.10",
      });

      expect(res.success).toBe(true);
      expect(res.signedToken).toBeDefined();
      expect(res.user?.role).toBe(Role.TREASURER);

      const session = AuthService.getSessionFromSignedToken(res.signedToken!);
      expect(session?.userId).toBe(res.user?.id);
      expect(session?.role).toBe(Role.TREASURER);

      // Tampered token must fail verification
      const tampered = AuthService.getSessionFromSignedToken(`${res.signedToken}ff`);
      expect(tampered).toBeNull();
    });

    it("rejects invalid password", async () => {
      const res = await AuthService.authenticate({
        username: "gembala",
        password: "WrongPassword999!",
        clientIp: "127.0.0.11",
      });
      expect(res.success).toBe(false);
      expect(res.statusCode).toBe(401);
    });
  });

  describe("2. Closed-Period Protection", () => {
    it("blocks posting into closed accounting period (2025-12)", () => {
      expect(() =>
        TransactionService.recordIncome(
          {
            txDate: "2025-12-25",
            sourceName: "Jemaat Natal",
            categoryId: "CAT-KLK",
            fundId: "FND-GEN",
            cashBankId: "CB-CASH-01",
            amount: 500000,
            paymentMethod: "CASH",
            referenceNumber: "",
            description: "Uji periode tertutup",
            internalNotes: "",
            idempotencyKey: `CLOSED-TEST-${Date.now()}`,
          },
          "USR-TREASURER-01",
          "1101",
          "Kas Kecil",
          "4101",
          "Kolekte"
        )
      ).toThrow(/Closed-Period Protection/);
    });
  });

  describe("3. Member Custodial Savings (Account 2101 Liability)", () => {
    it("records deposit into Account 2101 and rejects excessive withdrawal", () => {
      const mut = MemberService.recordSavingsOrDuesMutation(
        {
          memberId: "MBR-002",
          kind: "SAVINGS_DEPOSIT",
          amount: 500000,
          cashBankId: "CB-CASH-01",
          txDate: "2026-12-06",
          description: "Setoran Tabungan Natal Uji",
        },
        "USR-TREASURER-01"
      );

      expect(mut.accountCode).toBe("2101");
      expect(mut.txId).toMatch(/^TX-/);

      expect(() =>
        MemberService.recordSavingsOrDuesMutation(
          {
            memberId: "MBR-004",
            kind: "SAVINGS_WITHDRAWAL",
            amount: 99999999,
            cashBankId: "CB-CASH-01",
            txDate: "2026-12-06",
            description: "Penarikan melebihi saldo",
          },
          "USR-TREASURER-01"
        )
      ).toThrow(/tidak mencukupi/);
    });
  });

  describe("4. Programs, LPJ & Budget Realization", () => {
    it("creates program and advances LPJ workflow", () => {
      const prg = ProgramService.createProgram({
        name: "Retret Pemuda Uji",
        commission: "PEMUDA",
        picName: "Andreas",
        fundId: "FND-ACT",
        startDate: "2026-12-10",
        endDate: "2026-12-12",
        budgetPlanned: 5000000,
      });

      const submitted = ProgramService.submitLpj(prg.id, "LPJ lengkap", 4800000);
      expect(submitted.lpjStatus).toBe("DIAJUKAN");

      const verified = ProgramService.verifyLpj(prg.id);
      expect(verified.lpjStatus).toBe("TERVERIFIKASI");
    });

    it("computes budget realization against approved plans", () => {
      const list = BudgetService.getBudgetsWithRealization();
      expect(list.length).toBeGreaterThanOrEqual(4);
      for (const b of list) {
        expect(b.remainingAmount).toBe(b.approvedAmount - b.actualAmount);
      }
    });
  });

  describe("5. Simulation & Financial Intelligence (Strictly Read-Only)", () => {
    it("runs What-If simulation without altering actual Cash & Bank balances", () => {
      const beforeCash = CashBankService.getAllAccounts().reduce(
        (s, a) => s + a.currentBalance,
        0
      );

      const sim = SimulationEngine.runSimulation(
        {
          name: "Uji Stres -20%",
          description: "Test",
          horizonMonths: 6,
          incomeChangePct: -20,
          expenseChangePct: 10,
          extraCapitalOutflow: 75000000,
          extraMonthlyMinistryCost: 0,
          reserveFundUsage: 0,
          budgetReductionPct: 0,
        },
        "USR-TREASURER-01",
        false
      );

      const afterCash = CashBankService.getAllAccounts().reduce(
        (s, a) => s + a.currentBalance,
        0
      );

      expect(afterCash).toBe(beforeCash);
      expect(sim.monthlyTimeline).toHaveLength(6);
      expect(sim.waterfallSteps.length).toBeGreaterThanOrEqual(4);
    });

    it("generates grounded forecast, health score, and read-only AI advisor response", async () => {
      const fc = AnalyticsEngine.generateForecast(12);
      expect(fc.points).toHaveLength(12);
      expect(fc.limitations.length).toBeGreaterThan(20);

      const health = AnalyticsEngine.computeHealthReport();
      expect(health.overallScore).toBeGreaterThanOrEqual(0);
      expect(health.overallScore).toBeLessThanOrEqual(100);

      const advice = await AnalyticsEngine.askAdvisor("Bagaimana anggaran?");
      expect(advice.supportingFigures.length).toBeGreaterThan(0);
      expect(advice.limitations).toContain("read-only");
    });
  });

  describe("6. Reporting, 24-Sheet Workbook, Telegram RBAC & Backup", () => {
    it("produces strictly balanced Trial Balance (Debit === Credit)", () => {
      const tb = ReportingService.getTrialBalance();
      expect(tb.isBalanced).toBe(true);
      expect(Math.abs(tb.totalDebit - tb.totalCredit)).toBeLessThan(0.01);
    });

    it("builds all 24 Indonesian Google Sheets integration tabs", () => {
      const wb = SheetsWorkbookService.buildWorkbook();
      expect(wb).toHaveLength(24);
      expect(wb[0].sheetName).toBe("01_PETUNJUK_PENGGUNAAN");
      expect(wb[23].sheetName).toBe("24_DATA_DICTIONARY");
    });

    it("enforces RBAC on Telegram Bot commands (TREASURER allowed, MEMBER denied)", () => {
      const ok = TelegramService.executeCommand({
        command: "/ringkasan",
        telegramUserId: "TG-01",
        role: Role.TREASURER,
      });
      expect(ok.authorized).toBe(true);

      const denied = TelegramService.executeCommand({
        command: "/saldo",
        telegramUserId: "TG-02",
        role: Role.MEMBER,
      });
      expect(denied.authorized).toBe(false);
      expect(denied.responsePreview).toContain("AKSES DITOLAK");
    });

    it("creates SHA-256 backup snapshot and runs restore dry-run test", () => {
      const snap = BackupService.createBackupSnapshot("MANUAL", "USR-SYSADMIN-01");
      expect(snap.sha256).toHaveLength(64);
      const tested = BackupService.runRestoreDryTest(snap.id);
      expect(tested.restoreTestResult).toContain("PASS");
    });
  });
});
