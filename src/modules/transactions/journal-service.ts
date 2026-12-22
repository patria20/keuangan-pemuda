export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
}

export interface BalancedJournalEntry {
  batchId: string;
  batchDate: string;
  description: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
}

/**
 * Journal Service
 * Builds and enforces double-entry balanced journal entries.
 */
export class JournalService {
  /**
   * Builds an Income Journal Entry:
   * Debit: Cash/Bank Asset (1101/1102)
   * Credit: Revenue Account (4101 Kolekte, 4102 Perpuluhan, dll.)
   */
  static buildIncomeJournal(params: {
    batchId: string;
    date: string;
    cashBankCode: string;
    cashBankName: string;
    revenueCode: string;
    revenueName: string;
    amount: number;
    description: string;
  }): BalancedJournalEntry {
    const lines: JournalLine[] = [
      {
        accountCode: params.cashBankCode,
        accountName: params.cashBankName,
        debit: params.amount,
        credit: 0,
        description: `Penerimaan kas: ${params.description}`,
      },
      {
        accountCode: params.revenueCode,
        accountName: params.revenueName,
        debit: 0,
        credit: params.amount,
        description: `Pengakuan pendapatan: ${params.description}`,
      },
    ];

    return this.createBalancedEntry(params.batchId, params.date, params.description, lines);
  }

  /**
   * Builds an Expense Journal Entry:
   * Debit: Expense Account (5101 Honor, 5201 Utilitas, dll.)
   * Credit: Cash/Bank Asset (1101/1102)
   */
  static buildExpenseJournal(params: {
    batchId: string;
    date: string;
    expenseCode: string;
    expenseName: string;
    cashBankCode: string;
    cashBankName: string;
    amount: number;
    description: string;
  }): BalancedJournalEntry {
    const lines: JournalLine[] = [
      {
        accountCode: params.expenseCode,
        accountName: params.expenseName,
        debit: params.amount,
        credit: 0,
        description: `Beban operasional: ${params.description}`,
      },
      {
        accountCode: params.cashBankCode,
        accountName: params.cashBankName,
        debit: 0,
        credit: params.amount,
        description: `Pengeluaran kas: ${params.description}`,
      },
    ];

    return this.createBalancedEntry(params.batchId, params.date, params.description, lines);
  }

  /**
   * Builds a Transfer Journal Entry:
   * Debit: Destination Cash/Bank Asset (1102 BCA)
   * Credit: Source Cash/Bank Asset (1101 Kas Kecil)
   * Net revenue & expense = 0!
   */
  static buildTransferJournal(params: {
    batchId: string;
    date: string;
    destinationCode: string;
    destinationName: string;
    sourceCode: string;
    sourceName: string;
    amount: number;
    adminFee?: number;
    description: string;
  }): BalancedJournalEntry {
    const lines: JournalLine[] = [
      {
        accountCode: params.destinationCode,
        accountName: params.destinationName,
        debit: params.amount,
        credit: 0,
        description: `Penerimaan transfer: ${params.description}`,
      },
      {
        accountCode: params.sourceCode,
        accountName: params.sourceName,
        debit: 0,
        credit: params.amount,
        description: `Pengeluaran transfer: ${params.description}`,
      },
    ];

    // If there is an admin fee (e.g. interbank fee Rp 6.500)
    if (params.adminFee && params.adminFee > 0) {
      lines.push(
        {
          accountCode: "5401", // Beban Administrasi Bank
          accountName: "Beban Administrasi Bank",
          debit: params.adminFee,
          credit: 0,
          description: `Biaya transfer admin: ${params.description}`,
        },
        {
          accountCode: params.sourceCode,
          accountName: params.sourceName,
          debit: 0,
          credit: params.adminFee,
          description: `Pembayaran biaya transfer: ${params.description}`,
        }
      );
    }

    return this.createBalancedEntry(params.batchId, params.date, params.description, lines);
  }

  /**
   * Builds a Reversal Journal Entry:
   * Strictly inverts the Debit and Credit lines of the original entry.
   */
  static buildReversalJournal(originalEntry: BalancedJournalEntry, reversalBatchId: string, reason: string): BalancedJournalEntry {
    const lines: JournalLine[] = originalEntry.lines.map((line) => ({
      accountCode: line.accountCode,
      accountName: line.accountName,
      debit: line.credit, // Invert
      credit: line.debit, // Invert
      description: `[REVERSAL] ${reason} (${line.description})`,
    }));

    return this.createBalancedEntry(
      reversalBatchId,
      new Date().toISOString().substring(0, 10),
      `[REVERSAL] Koreksi ${originalEntry.batchId}: ${reason}`,
      lines
    );
  }

  private static createBalancedEntry(
    batchId: string,
    batchDate: string,
    description: string,
    lines: JournalLine[]
  ): BalancedJournalEntry {
    const totalDebit = lines.reduce((sum, l) => sum + l.debit, 0);
    const totalCredit = lines.reduce((sum, l) => sum + l.credit, 0);
    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.001;

    if (!isBalanced) {
      throw new Error(`FATAL: Jurnal tidak seimbang. Total Debit (Rp ${totalDebit}) != Total Kredit (Rp ${totalCredit})`);
    }

    return {
      batchId,
      batchDate,
      description,
      lines,
      totalDebit,
      totalCredit,
      isBalanced,
    };
  }
}
