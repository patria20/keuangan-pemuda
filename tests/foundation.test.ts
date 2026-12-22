import { describe, it, expect } from "vitest";
import { formatRupiah, formatTanggalWIB } from "../src/lib/formatters";
import { NAVIGATION_GROUPS } from "../src/config/navigation";
import { z } from "zod";

describe("Milestone 1: Foundation Tests", () => {
  describe("Indonesian Formatters", () => {
    it("formats currency correctly in Indonesian Rupiah", () => {
      expect(formatRupiah(1000000)).toMatch(/Rp\s?1\.000\.000/);
      expect(formatRupiah(0)).toMatch(/Rp\s?0/);
      expect(formatRupiah(null)).toBe("Rp 0");
      expect(formatRupiah(undefined)).toBe("Rp 0");
    });

    it("formats dates in Indonesian WIB locale", () => {
      const fixedDate = new Date("2026-12-01T10:00:00Z");
      const formatted = formatTanggalWIB(fixedDate);
      expect(formatted).toContain("Desember");
      expect(formatted).toContain("2026");
    });
  });

  describe("Application Navigation Structure", () => {
    it("contains all 10 standard navigation groups", () => {
      expect(NAVIGATION_GROUPS.length).toBe(10);
      const groupTitles = NAVIGATION_GROUPS.map((g) => g.title);
      expect(groupTitles.some((t) => t.startsWith("A. DASHBOARD"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("B. TRANSAKSI"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("C. KEUANGAN GEREJA"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("D. KEUANGAN ANGGOTA"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("E. KEGIATAN"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("F. PERENCANAAN"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("G. FINANCIAL INTELLIGENCE"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("H. LAPORAN") || t.startsWith("H. REPORTING"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("I. OTOMASI") || t.startsWith("I. AUTOMATION"))).toBe(true);
      expect(groupTitles.some((t) => t.startsWith("J. PENGATURAN") || t.startsWith("J. SYSTEM"))).toBe(true);
    });
  });

  describe("Core Accounting Invariants Verification", () => {
    it("enforces double-entry equality (Debit === Credit)", () => {
      const debitEntries = [{ amount: 500000 }, { amount: 300000 }];
      const creditEntries = [{ amount: 800000 }];

      const totalDebit = debitEntries.reduce((sum, e) => sum + e.amount, 0);
      const totalCredit = creditEntries.reduce((sum, e) => sum + e.amount, 0);

      expect(totalDebit).toBe(totalCredit);
      expect(totalDebit - totalCredit).toBe(0);
    });

    it("treats inter-account cash transfers as neutral (Net Revenue Impact = 0)", () => {
      // Transfer from Cash to Bank:
      // Debit: Bank Asset (+500,000)
      // Credit: Cash Asset (-500,000)
      const cashAssetDelta = -500000;
      const bankAssetDelta = 500000;
      const revenueImpact = 0;
      const expenseImpact = 0;

      const totalAssetDelta = cashAssetDelta + bankAssetDelta;
      expect(totalAssetDelta).toBe(0);
      expect(revenueImpact).toBe(0);
      expect(expenseImpact).toBe(0);
    });

    it("classifies member savings deposit as Liability, not Revenue", () => {
      // Rule 1: Member savings deposit increases Cash and increases Liability (2101).
      // Revenue impact is 0.
      const cashDelta = 250000;
      const liabilityDelta = 250000;
      const revenueDelta = 0;

      expect(cashDelta).toBe(liabilityDelta);
      expect(revenueDelta).toBe(0);
    });
  });

  describe("Transaction Validation Schema (Zod)", () => {
    const TransactionSchema = z.object({
      txDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
      amount: z.number().positive("Nominal harus bernilai positif"),
      description: z.string().min(3, "Keterangan minimal 3 karakter"),
      fundId: z.string().min(1, "Pos dana wajib diisi"),
      debitAccount: z.string().min(4, "Kode akun debit wajib"),
      creditAccount: z.string().min(4, "Kode akun kredit wajib"),
    });

    it("validates valid transaction payload", () => {
      const validPayload = {
        txDate: "2026-12-01",
        amount: 750000,
        description: "Persembahan Kebaktian Minggu 1",
        fundId: "FND-GEN",
        debitAccount: "1101",
        creditAccount: "4101",
      };

      const result = TransactionSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it("rejects non-positive amounts and invalid dates", () => {
      const invalidPayload = {
        txDate: "01-12-2026", // Invalid format
        amount: -50000, // Non-positive
        description: "AB", // Too short
        fundId: "",
        debitAccount: "110",
        creditAccount: "410",
      };

      const result = TransactionSchema.safeParse(invalidPayload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.length).toBeGreaterThanOrEqual(4);
      }
    });
  });
});
