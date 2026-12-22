import { describe, it, expect } from "vitest";
import { FinancialIntegrityEngine } from "../src/modules/accounting/integrity-engine";

describe("Milestone 2: Financial Integrity & Invariant Tests", () => {
  describe("Invariant 1: Double-Entry Balance Check", () => {
    it("approves balanced transactions where Total Debit === Total Credit", () => {
      const entries = [
        { debitAccount: "1101", creditAccount: "4101", amount: 500000, fundId: "FND-GEN" },
        { debitAccount: "1102", creditAccount: "4102", amount: 1500000, fundId: "FND-GEN" },
      ];

      const res = FinancialIntegrityEngine.validateDoubleEntry(entries);
      expect(res.isValid).toBe(true);
      expect(res.errors).toHaveLength(0);
    });

    it("rejects non-positive amounts", () => {
      const entries = [
        { debitAccount: "1101", creditAccount: "4101", amount: 0, fundId: "FND-GEN" },
      ];

      const res = FinancialIntegrityEngine.validateDoubleEntry(entries);
      expect(res.isValid).toBe(false);
      expect(res.errors[0]).toContain("harus berupa angka positif");
    });
  });

  describe("Invariant 2: Inter-Account Transfer Neutrality", () => {
    it("approves valid transfer between asset accounts (1101 Cash to 1102 Bank)", () => {
      const entry = {
        debitAccount: "1102", // Bank BCA (Asset)
        creditAccount: "1101", // Kas Kecil (Asset)
        amount: 2000000,
        fundId: "FND-GEN",
        isTransfer: true,
      };

      const res = FinancialIntegrityEngine.validateTransferNeutrality(entry);
      expect(res.isValid).toBe(true);
    });

    it("rejects transfer using revenue or expense accounts", () => {
      const invalidEntry = {
        debitAccount: "1102",
        creditAccount: "4101", // Revenue! Not a transfer
        amount: 1000000,
        fundId: "FND-GEN",
        isTransfer: true,
      };

      const res = FinancialIntegrityEngine.validateTransferNeutrality(invalidEntry);
      expect(res.isValid).toBe(false);
      expect(res.errors.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Invariant 3: Member Savings Custodial Treatment (Liability)", () => {
    it("enforces account 2101 (Liabilities) for member savings deposits", () => {
      const validSavings = {
        debitAccount: "1101", // Cash
        creditAccount: "2101", // Titipan Tabungan Jemaat (Liability)
        amount: 300000,
        fundId: "FND-MBR",
        isMemberSavings: true,
      };

      const res = FinancialIntegrityEngine.validateMemberSavings(validSavings);
      expect(res.isValid).toBe(true);
    });

    it("strictly forbids classifying member savings as church revenue (4xxx)", () => {
      const illegalSavingsAsRevenue = {
        debitAccount: "1101",
        creditAccount: "4101", // Illegal revenue recognition
        amount: 300000,
        fundId: "FND-MBR",
        isMemberSavings: true,
      };

      const res = FinancialIntegrityEngine.validateMemberSavings(illegalSavingsAsRevenue);
      expect(res.isValid).toBe(false);
      expect(res.errors.some((e) => e.includes("dilarang keras diakui sebagai pendapatan"))).toBe(true);
    });
  });

  describe("Invariant 4: Restricted Fund Protection", () => {
    it("allows spending when restricted fund balance is sufficient", () => {
      const res = FinancialIntegrityEngine.validateRestrictedFundSpending("FND-BLD", true, 50000000, 15000000);
      expect(res.isValid).toBe(true);
    });

    it("blocks spending when restricted fund balance is insufficient", () => {
      const res = FinancialIntegrityEngine.validateRestrictedFundSpending("FND-BLD", true, 10000000, 15000000);
      expect(res.isValid).toBe(false);
      expect(res.errors[0]).toContain("Pelanggaran Dana Terikat");
    });
  });

  describe("Invariant 5: Reversal Integrity (Zero Hard Delete)", () => {
    it("generates correct counter-entry and marks original as reversed", () => {
      const originalTx = {
        id: "TX-998811",
        debitAccount: "5201", // Listrik
        creditAccount: "1102", // Bank
        amount: 450000,
        fundId: "FND-GEN",
        description: "Tagihan Listrik PLN Nov",
      };

      const reversalResult = FinancialIntegrityEngine.createReversalRecord(
        originalTx,
        "Salah input nominal tagihan",
        "usr-bendahara-1"
      );

      // Original update check
      expect(reversalResult.originalUpdate.isReversed).toBe(true);
      expect(reversalResult.originalUpdate.reversalReason).toBe("Salah input nominal tagihan");

      // Reversal counter-entry check (Debit and Credit inverted)
      expect(reversalResult.reversalTx.originalTxId).toBe("TX-998811");
      expect(reversalResult.reversalTx.debitAccount).toBe("1102");
      expect(reversalResult.reversalTx.creditAccount).toBe("5201");
      expect(reversalResult.reversalTx.amount).toBe(450000);
      expect(reversalResult.reversalTx.description).toContain("[REVERSAL]");
    });
  });
});
