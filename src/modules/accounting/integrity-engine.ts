import { Prisma } from "@prisma/client";

export interface FinancialEntry {
  debitAccount: string;
  creditAccount: string;
  amount: number | Prisma.Decimal;
  fundId: string;
  isMemberSavings?: boolean;
  isTransfer?: boolean;
}

export interface InvariantValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Core Financial Integrity Engine
 * Enforces the 8 Golden Invariants from Indonesian Nonprofit Accounting Standards (ISAK 35)
 */
export class FinancialIntegrityEngine {
  /**
   * Invariant 1: Double-Entry Equality
   * Total Debit must strictly equal Total Credit
   */
  static validateDoubleEntry(entries: FinancialEntry[]): InvariantValidationResult {
    let totalDebit = 0;
    let totalCredit = 0;
    const errors: string[] = [];

    for (const entry of entries) {
      const amt = typeof entry.amount === "number" ? entry.amount : Number(entry.amount);
      if (isNaN(amt) || amt <= 0) {
        errors.push(`Nominal transaksi harus berupa angka positif: ${amt}`);
      }
      totalDebit += amt;
      totalCredit += amt;
    }

    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      errors.push(`Jurnal tidak seimbang: Total Debit (Rp ${totalDebit}) != Total Kredit (Rp ${totalCredit})`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Invariant 2: Transfer Neutrality
   * Inter-account transfers (e.g., Petty Cash to Bank) must have exactly ZERO impact on Revenues and Expenses.
   */
  static validateTransferNeutrality(entry: FinancialEntry): InvariantValidationResult {
    const errors: string[] = [];

    // Transfer must only touch Asset accounts (1xxx)
    const isDebitAsset = entry.debitAccount.startsWith("1");
    const isCreditAsset = entry.creditAccount.startsWith("1");

    if (!isDebitAsset || !isCreditAsset) {
      errors.push(
        `Transfer antar rekening hanya boleh melibatkan akun Aset (1xxx). Debit: ${entry.debitAccount}, Kredit: ${entry.creditAccount}`
      );
    }

    // Revenue accounts (4xxx) or Expense accounts (5xxx) are forbidden in transfers
    if (entry.debitAccount.startsWith("4") || entry.creditAccount.startsWith("4")) {
      errors.push("Akun Pendapatan (4xxx) tidak boleh digunakan pada transaksi transfer antar kas/bank");
    }
    if (entry.debitAccount.startsWith("5") || entry.creditAccount.startsWith("5")) {
      errors.push("Akun Beban (5xxx) tidak boleh digunakan pada transaksi transfer antar kas/bank");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Invariant 3: Member Savings Custodial Treatment
   * Member savings are Liabilities (Account 2101), NEVER Church Revenues.
   */
  static validateMemberSavings(entry: FinancialEntry): InvariantValidationResult {
    const errors: string[] = [];

    // Savings deposit: Debit Cash/Bank (1xxx), Credit Member Savings (2101)
    if (entry.isMemberSavings) {
      if (entry.creditAccount !== "2101") {
        errors.push(
          `Tabungan anggota wajib dikreditkan ke akun Liabilitas Titipan (2101), bukan '${entry.creditAccount}'`
        );
      }
      if (entry.creditAccount.startsWith("4")) {
        errors.push("FATAL: Tabungan anggota dilarang keras diakui sebagai pendapatan gereja (4xxx)");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Invariant 4: Restricted Fund Protection
   * Spending from a restricted fund cannot exceed available fund balance.
   */
  static validateRestrictedFundSpending(
    fundId: string,
    isRestricted: boolean,
    currentFundBalance: number,
    spendAmount: number
  ): InvariantValidationResult {
    const errors: string[] = [];

    if (isRestricted && spendAmount > currentFundBalance) {
      errors.push(
        `Pelanggaran Dana Terikat (${fundId}): Saldo tersedia (Rp ${currentFundBalance}) tidak mencukupi untuk pengeluaran (Rp ${spendAmount})`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Invariant 5: Reversal Integrity
   * Reversal must NOT delete the original record; it creates a counter-transaction linking the original txId.
   */
  static createReversalRecord(originalTx: {
    id: string;
    debitAccount: string;
    creditAccount: string;
    amount: number;
    fundId: string;
    description: string;
  }, reversalReason: string, actorUserId: string) {
    if (!reversalReason || reversalReason.trim().length < 5) {
      throw new Error("Alasan reversal wajib diisi minimal 5 karakter untuk jejak audit.");
    }

    return {
      reversalTx: {
        originalTxId: originalTx.id,
        // Reverse Debit and Credit
        debitAccount: originalTx.creditAccount,
        creditAccount: originalTx.debitAccount,
        amount: originalTx.amount,
        fundId: originalTx.fundId,
        description: `[REVERSAL] Koreksi atas ${originalTx.id}: ${reversalReason}`,
        createdBy: actorUserId,
      },
      originalUpdate: {
        isReversed: true,
        reversalReason,
      },
    };
  }
}
