import { describe, it, expect } from "vitest";
import { Role, FundType } from "@prisma/client";
import {
  DashboardService,
  TransactionRecord,
  FundRecord,
  CashBankRecord,
  BudgetRecord,
} from "../src/modules/dashboard/dashboard-service";

describe("Milestone 4: Main Financial Dashboard & Calculation Engine Tests", () => {
  const sampleTransactions: TransactionRecord[] = [
    // Current Month Income
    { id: "TX-01", txDate: "2026-12-01", txType: "INCOME", debitAccountCode: "1101", creditAccountCode: "4101", cashBankId: "CB-CASH-01", fundId: "FND-GEN", amount: 15000000, description: "Kolekte Minggu", isReversed: false, categoryId: "CAT-INC-01" },
    { id: "TX-02", txDate: "2026-12-05", txType: "INCOME", debitAccountCode: "1102", creditAccountCode: "4102", cashBankId: "CB-BANK-BCA", fundId: "FND-GEN", amount: 25000000, description: "Persepuluhan", isReversed: false, categoryId: "CAT-INC-02" },

    // Current Month Expense
    { id: "TX-03", txDate: "2026-12-03", txType: "EXPENSE", debitAccountCode: "5101", creditAccountCode: "1101", cashBankId: "CB-CASH-01", fundId: "FND-GEN", amount: 10000000, description: "Honor Pembicara", isReversed: false, categoryId: "CAT-EXP-01" },
    { id: "TX-04", txDate: "2026-12-10", txType: "EXPENSE", debitAccountCode: "5201", creditAccountCode: "1102", cashBankId: "CB-BANK-BCA", fundId: "FND-GEN", amount: 8000000, description: "Listrik PLN", isReversed: false, categoryId: "CAT-EXP-02" },

    // Golden Rule 2: Inter-Account Transfer (Must be NEUTRAL)
    { id: "TX-TRF-01", txDate: "2026-12-04", txType: "TRANSFER", debitAccountCode: "1102", creditAccountCode: "1101", cashBankId: "CB-BANK-BCA", fundId: "FND-GEN", amount: 5000000, description: "Setor Kas ke Bank", isReversed: false, categoryId: null },

    // Golden Rule 1: Member Savings (Must NOT be income!)
    { id: "TX-MBR-01", txDate: "2026-12-06", txType: "SAVINGS_DEPOSIT", debitAccountCode: "1101", creditAccountCode: "2101", cashBankId: "CB-CASH-01", fundId: "FND-MBR", amount: 3000000, description: "Tabungan Natal", isReversed: false, categoryId: null },

    // Golden Rule 7: Reversal (Must NOT be counted!)
    { id: "TX-REV-01", txDate: "2026-12-07", txType: "INCOME", debitAccountCode: "1101", creditAccountCode: "4101", cashBankId: "CB-CASH-01", fundId: "FND-GEN", amount: 99000000, description: "Transaksi Salah Ketik", isReversed: true, categoryId: "CAT-INC-01" },

    // Previous Month (November 2026) for MoM comparison
    { id: "TX-PREV-01", txDate: "2026-11-10", txType: "INCOME", debitAccountCode: "1101", creditAccountCode: "4101", cashBankId: "CB-CASH-01", fundId: "FND-GEN", amount: 35000000, description: "Kolekte Nov", isReversed: false, categoryId: "CAT-INC-01" },
    { id: "TX-PREV-02", txDate: "2026-11-15", txType: "EXPENSE", debitAccountCode: "5101", creditAccountCode: "1101", cashBankId: "CB-CASH-01", fundId: "FND-GEN", amount: 20000000, description: "Beban Nov", isReversed: false, categoryId: "CAT-EXP-01" },
  ];

  const sampleFunds: FundRecord[] = [
    { id: "FND-GEN", name: "Dana Bebas", type: FundType.UNRESTRICTED, currentBalance: 50000000 },
    { id: "FND-BLD", name: "Dana Pembangunan", type: FundType.RESTRICTED_TEMPORARY, currentBalance: 30000000 },
    { id: "FND-MBR", name: "Dana Anggota (Titipan)", type: FundType.RESTRICTED_PERMANENT, currentBalance: 15000000 },
  ];

  const sampleCashBanks: CashBankRecord[] = [
    { id: "CB-CASH-01", name: "Kas Kecil Tunai", code: "1101", currentBalance: 15000000 },
    { id: "CB-BANK-BCA", name: "Bank BCA Operasional", code: "1102", currentBalance: 80000000 },
  ];

  const sampleBudgets: BudgetRecord[] = [
    { id: "BDG-01", period: "2026", categoryId: "CAT-EXP-01", categoryName: "Honor Pembicara", fundId: "FND-GEN", plannedAmount: 12000000, approvedAmount: 12000000 },
    { id: "BDG-02", period: "2026", categoryId: "CAT-EXP-02", categoryName: "Listrik PLN", fundId: "FND-GEN", plannedAmount: 8000000, approvedAmount: 8000000 },
  ];

  const categoryMap = {
    "CAT-INC-01": "Kolekte Ibadah",
    "CAT-INC-02": "Persepuluhan",
    "CAT-EXP-01": "Honor Pembicara",
    "CAT-EXP-02": "Listrik PLN",
  };

  describe("KPI Calculations & Accounting Invariants", () => {
    it("calculates Total Income correctly and excludes Transfers, Savings, and Reversals", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      // Expected Income: TX-01 (15jt) + TX-02 (25jt) = 40jt
      // TX-TRF-01 (5jt) is TRANSFER -> EXCLUDED
      // TX-MBR-01 (3jt) is SAVINGS_DEPOSIT -> EXCLUDED
      // TX-REV-01 (99jt) is isReversed: true -> EXCLUDED
      expect(overview.kpis.income.amount).toBe(40000000);
    });

    it("calculates Total Expense correctly and excludes Transfers", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      // Expected Expense: TX-03 (10jt) + TX-04 (8jt) = 18jt
      expect(overview.kpis.expense.amount).toBe(18000000);
    });

    it("calculates Surplus accurately as Income minus Expense", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      // 40jt - 18jt = 22jt
      expect(overview.kpis.surplus.amount).toBe(22000000);
      expect(overview.kpis.surplus.isPositiveChange).toBe(true);
    });

    it("aggregates Cash and Bank accounts correctly", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      // 15jt (Cash) + 80jt (BCA) = 95jt
      expect(overview.kpis.cashBank.amount).toBe(95000000);
    });
  });

  describe("Date and Fund Filter Precision", () => {
    it("slices data by LAST_MONTH correctly", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "LAST_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      expect(overview.kpis.income.amount).toBe(35000000);
      expect(overview.kpis.expense.amount).toBe(20000000);
      expect(overview.kpis.surplus.amount).toBe(15000000);
    });

    it("slices data by specific Fund ID", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH", fundId: "FND-GEN" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      expect(overview.kpis.income.amount).toBe(40000000);
      expect(overview.kpis.expense.amount).toBe(18000000);
    });
  });

  describe("Deterministic Financial Insights Engine", () => {
    it("detects budget threshold limit exceeded (100% on Listrik PLN)", () => {
      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: sampleFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      // Budget for Listrik PLN is 8jt, spent is 8jt (100%)
      const budgetWarning = overview.insights.find((i) => i.id.includes("INS-BUDGET-OVER-Listrik PLN"));
      expect(budgetWarning).toBeDefined();
      expect(budgetWarning?.priority).toBe("HIGH");
      expect(budgetWarning?.recommendedAction).toContain("Kunci pengajuan dana baru");
    });

    it("detects restricted fund negative balance guard", () => {
      const corruptedFunds: FundRecord[] = [
        { id: "FND-BLD", name: "Dana Pembangunan", type: FundType.RESTRICTED_TEMPORARY, currentBalance: -5000000 }, // Negative!
      ];

      const overview = DashboardService.getDashboardOverview(
        Role.TREASURER,
        { period: "THIS_MONTH" },
        {
          transactions: sampleTransactions,
          funds: corruptedFunds,
          cashBanks: sampleCashBanks,
          budgets: sampleBudgets,
          categoryMap,
        }
      );

      const restrictedAlert = overview.insights.find((i) => i.id.includes("INS-RESTRICTED-DEFICIT-FND-BLD"));
      expect(restrictedAlert).toBeDefined();
      expect(restrictedAlert?.priority).toBe("HIGH");
      expect(restrictedAlert?.title).toContain("Pelanggaran Integritas: Saldo Negatif Dana Terikat");
    });
  });

  describe("Server-Side RBAC Enforcement on Dashboard", () => {
    it("allows Treasurer, Pastor, Auditor, and Super Admin to access aggregate dashboard", () => {
      expect(() => {
        DashboardService.getDashboardOverview(Role.TREASURER, {}, { transactions: [], funds: [], cashBanks: [], budgets: [], categoryMap: {} });
      }).not.toThrow();

      expect(() => {
        DashboardService.getDashboardOverview(Role.PASTOR, {}, { transactions: [], funds: [], cashBanks: [], budgets: [], categoryMap: {} });
      }).not.toThrow();

      expect(() => {
        DashboardService.getDashboardOverview(Role.AUDITOR, {}, { transactions: [], funds: [], cashBanks: [], budgets: [], categoryMap: {} });
      }).not.toThrow();

      expect(() => {
        DashboardService.getDashboardOverview(Role.SUPER_ADMIN, {}, { transactions: [], funds: [], cashBanks: [], budgets: [], categoryMap: {} });
      }).not.toThrow();
    });

    it("forbids restricted Member from viewing church-wide aggregate transaction dashboard", () => {
      expect(() => {
        DashboardService.getDashboardOverview(Role.MEMBER, {}, { transactions: [], funds: [], cashBanks: [], budgets: [], categoryMap: {} });
      }).toThrow(/Akses Ditolak/);
    });
  });
});
