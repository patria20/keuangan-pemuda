/**
 * Cash & Bank Service
 * Church Finance Intelligence Platform
 *
 * Mengelola saldo kas, rekening bank, pemisahan pos dana (bebas vs terikat),
 * rekonsiliasi bank, serta validasi likuiditas sebelum pengeluaran diposting.
 */

export interface CashBankAccountInfo {
  id: string;
  accountCode: string;
  bankName: string;
  accountNumber?: string;
  accountHolder?: string;
  openingBalance: number;
  currentBalance: number;
  lastReconDate?: string;
  isActive: boolean;
}

export interface FundAllocationInfo {
  id: string;
  name: string;
  type: "UNRESTRICTED" | "RESTRICTED_TEMPORARY" | "RESTRICTED_PERMANENT";
  openingBalance: number;
  currentBalance: number;
  allocatedAmount: number;
  targetAmount?: number;
  description?: string;
}

export interface BankReconciliationRecord {
  id: string;
  cashBankId: string;
  cashBankName: string;
  statementDate: string;
  bookBalance: number;
  statementBalance: number;
  difference: number;
  status: "MATCHED" | "DISCREPANCY";
  notes: string;
  reconciledBy: string;
  createdAt: string;
}

const globalCashBank = globalThis as unknown as {
  __cfCashBankAccounts?: Map<string, CashBankAccountInfo>;
  __cfFundsStore?: Map<string, FundAllocationInfo>;
  __cfReconStore?: BankReconciliationRecord[];
};

const initialCashBankAccounts: Map<string, CashBankAccountInfo> =
  globalCashBank.__cfCashBankAccounts ??
  new Map([
    [
      "CB-CASH-01",
      {
        id: "CB-CASH-01",
        accountCode: "1101",
        bankName: "Kas Kecil (Brankas Gereja)",
        accountNumber: "-",
        accountHolder: "Bendahara Kasir",
        openingBalance: 15450000,
        currentBalance: 15450000,
        lastReconDate: "2026-11-30",
        isActive: true,
      },
    ],
    [
      "CB-BANK-BCA",
      {
        id: "CB-BANK-BCA",
        accountCode: "1102",
        bankName: "Bank BCA — Rekening Operasional",
        accountNumber: "883-029-1122",
        accountHolder: "Gereja Jemaat Kristus Nusantara",
        openingBalance: 87500000,
        currentBalance: 87500000,
        lastReconDate: "2026-11-30",
        isActive: true,
      },
    ],
    [
      "CB-BANK-BNI",
      {
        id: "CB-BANK-BNI",
        accountCode: "1103",
        bankName: "Bank BNI — Rekening Pembangunan",
        accountNumber: "021-998-3341",
        accountHolder: "Panitia Pembangunan Gereja",
        openingBalance: 125000000,
        currentBalance: 125000000,
        lastReconDate: "2026-11-30",
        isActive: true,
      },
    ],
    [
      "CB-BANK-BRI",
      {
        id: "CB-BANK-BRI",
        accountCode: "1104",
        bankName: "Bank BRI — Rekening Dana Misi",
        accountNumber: "331-010-8876",
        accountHolder: "Komisi Misi & Diakonia",
        openingBalance: 24300000,
        currentBalance: 24300000,
        lastReconDate: "2026-11-30",
        isActive: true,
      },
    ],
    [
      "CB-EWALLET-01",
      {
        id: "CB-EWALLET-01",
        accountCode: "1105",
        bankName: "E-Wallet / QRIS Pemuda",
        accountNumber: "QRIS-PEMUDA-01",
        accountHolder: "Bendahara Pemuda",
        openingBalance: 4500000,
        currentBalance: 4500000,
        lastReconDate: "2026-11-30",
        isActive: true,
      },
    ],
  ]);

const initialFunds: Map<string, FundAllocationInfo> =
  globalCashBank.__cfFundsStore ??
  new Map([
    [
      "FND-GEN",
      {
        id: "FND-GEN",
        name: "Dana Umum / Operasional",
        type: "UNRESTRICTED",
        openingBalance: 65000000,
        currentBalance: 65000000,
        allocatedAmount: 40000000,
        description: "Dana bebas untuk ibadah, pelayanan rutin, dan operasional",
      },
    ],
    [
      "FND-BLD",
      {
        id: "FND-BLD",
        name: "Dana Pembangunan",
        type: "RESTRICTED_TEMPORARY",
        openingBalance: 125000000,
        currentBalance: 125000000,
        allocatedAmount: 85000000,
        targetAmount: 250000000,
        description: "Dana terikat perluasan dan renovasi gedung gereja",
      },
    ],
    [
      "FND-DIA",
      {
        id: "FND-DIA",
        name: "Dana Diakonia",
        type: "RESTRICTED_TEMPORARY",
        openingBalance: 18500000,
        currentBalance: 18500000,
        allocatedAmount: 10000000,
        description: "Dana terikat bantuan kasih jemaat sakit/berduka",
      },
    ],
    [
      "FND-MIS",
      {
        id: "FND-MIS",
        name: "Dana Misi",
        type: "RESTRICTED_TEMPORARY",
        openingBalance: 24300000,
        currentBalance: 24300000,
        allocatedAmount: 15000000,
        description: "Dana terikat dukungan pos penginjilan pelosok",
      },
    ],
    [
      "FND-OPS",
      {
        id: "FND-OPS",
        name: "Dana Operasional Khusus",
        type: "UNRESTRICTED",
        openingBalance: 19450000,
        currentBalance: 19450000,
        allocatedAmount: 12000000,
        description: "Dana operasional komisi dan perlengkapan multimedia",
      },
    ],
    [
      "FND-ACT",
      {
        id: "FND-ACT",
        name: "Dana Kegiatan & Program",
        type: "RESTRICTED_TEMPORARY",
        openingBalance: 12500000,
        currentBalance: 12500000,
        allocatedAmount: 8000000,
        description: "Dana kegiatan retret, natal, dan kepanitiaan tahunan",
      },
    ],
    [
      "FND-MBR",
      {
        id: "FND-MBR",
        name: "Dana Simpanan Anggota (Titipan Liabilitas)",
        type: "RESTRICTED_PERMANENT",
        openingBalance: 14500000,
        currentBalance: 14500000,
        allocatedAmount: 14500000,
        description: "Kewajiban titipan tabungan ziarah/natal jemaat (Akun 2101)",
      },
    ],
  ]);

const reconciliations: BankReconciliationRecord[] =
  globalCashBank.__cfReconStore ?? [
    {
      id: "REC-202611-01",
      cashBankId: "CB-BANK-BCA",
      cashBankName: "Bank BCA — Rekening Operasional",
      statementDate: "2026-11-30",
      bookBalance: 87500000,
      statementBalance: 87500000,
      difference: 0,
      status: "MATCHED",
      notes: "Rekonsiliasi akhir November 2026 cocok 100% dengan rekening koran BCA.",
      reconciledBy: "Bendahara Jemaat",
      createdAt: "2026-12-01T08:30:00.000Z",
    },
  ];

globalCashBank.__cfCashBankAccounts = initialCashBankAccounts;
globalCashBank.__cfFundsStore = initialFunds;
globalCashBank.__cfReconStore = reconciliations;

export class CashBankService {
  static getAllAccounts(): CashBankAccountInfo[] {
    return Array.from(initialCashBankAccounts.values());
  }

  static getAccountById(id: string): CashBankAccountInfo | undefined {
    return initialCashBankAccounts.get(id);
  }

  static createAccount(input: {
    accountCode: string;
    bankName: string;
    accountNumber?: string;
    accountHolder?: string;
    openingBalance: number;
  }): CashBankAccountInfo {
    const id = `CB-${Date.now().toString(36).toUpperCase()}`;
    const acc: CashBankAccountInfo = {
      id,
      accountCode: input.accountCode,
      bankName: input.bankName,
      accountNumber: input.accountNumber || "-",
      accountHolder: input.accountHolder || "Gereja Jemaat Kristus Nusantara",
      openingBalance: input.openingBalance,
      currentBalance: input.openingBalance,
      isActive: true,
    };
    initialCashBankAccounts.set(id, acc);
    return acc;
  }

  static getAllFunds(): FundAllocationInfo[] {
    return Array.from(initialFunds.values());
  }

  static getFundById(id: string): FundAllocationInfo | undefined {
    return initialFunds.get(id);
  }

  static createFund(input: {
    id?: string;
    name: string;
    type: FundAllocationInfo["type"];
    openingBalance: number;
    targetAmount?: number;
    description?: string;
  }): FundAllocationInfo {
    const id = input.id || `FND-${Date.now().toString(36).toUpperCase()}`;
    const fund: FundAllocationInfo = {
      id,
      name: input.name,
      type: input.type,
      openingBalance: input.openingBalance,
      currentBalance: input.openingBalance,
      allocatedAmount: 0,
      targetAmount: input.targetAmount,
      description: input.description,
    };
    initialFunds.set(id, fund);
    return fund;
  }

  static validateExpenseLiquidity(params: {
    cashBankId: string;
    fundId: string;
    amount: number;
  }): { isValid: boolean; reason?: string } {
    const cb = initialCashBankAccounts.get(params.cashBankId);
    if (!cb) {
      return {
        isValid: false,
        reason: `Rekening kas/bank '${params.cashBankId}' tidak terdaftar.`,
      };
    }

    if (!cb.isActive) {
      return {
        isValid: false,
        reason: `Rekening '${cb.bankName}' berstatus tidak aktif.`,
      };
    }

    if (cb.currentBalance < params.amount) {
      return {
        isValid: false,
        reason: `Saldo rekening '${cb.bankName}' tidak mencukupi (Tersedia: Rp ${cb.currentBalance.toLocaleString("id-ID")}, Pengajuan: Rp ${params.amount.toLocaleString("id-ID")}).`,
      };
    }

    const fund = initialFunds.get(params.fundId);
    if (!fund) {
      return {
        isValid: false,
        reason: `Pos dana '${params.fundId}' tidak ditemukan.`,
      };
    }

    if (fund.currentBalance < params.amount) {
      return {
        isValid: false,
        reason: `Saldo pos dana '${fund.name}' tidak mencukupi (Tersedia: Rp ${fund.currentBalance.toLocaleString("id-ID")}).`,
      };
    }

    return { isValid: true };
  }

  static applyMutation(params: {
    cashBankId: string;
    amount: number;
    direction: "DEBIT" | "CREDIT";
  }): CashBankAccountInfo {
    const cb = initialCashBankAccounts.get(params.cashBankId);
    if (!cb) throw new Error(`Akun kas/bank ${params.cashBankId} tidak ditemukan.`);

    if (params.direction === "DEBIT") {
      cb.currentBalance += params.amount;
    } else {
      cb.currentBalance -= params.amount;
    }

    initialCashBankAccounts.set(cb.id, cb);
    return cb;
  }

  static applyFundMutation(params: {
    fundId: string;
    amount: number;
    direction: "INCREASE" | "DECREASE";
  }): FundAllocationInfo | undefined {
    const fund = initialFunds.get(params.fundId);
    if (!fund) return undefined;

    if (params.direction === "INCREASE") {
      fund.currentBalance += params.amount;
    } else {
      fund.currentBalance -= params.amount;
    }
    initialFunds.set(fund.id, fund);
    return fund;
  }

  static getReconciliations(): BankReconciliationRecord[] {
    return [...reconciliations].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  static recordReconciliation(input: {
    cashBankId: string;
    statementDate: string;
    statementBalance: number;
    notes: string;
    reconciledBy: string;
  }): BankReconciliationRecord {
    const acc = initialCashBankAccounts.get(input.cashBankId);
    if (!acc) {
      throw new Error(`Rekening kas/bank '${input.cashBankId}' tidak ditemukan.`);
    }

    const difference = input.statementBalance - acc.currentBalance;
    const record: BankReconciliationRecord = {
      id: `REC-${Date.now().toString(36).toUpperCase()}`,
      cashBankId: acc.id,
      cashBankName: acc.bankName,
      statementDate: input.statementDate,
      bookBalance: acc.currentBalance,
      statementBalance: input.statementBalance,
      difference,
      status: Math.abs(difference) === 0 ? "MATCHED" : "DISCREPANCY",
      notes: input.notes,
      reconciledBy: input.reconciledBy,
      createdAt: new Date().toISOString(),
    };

    acc.lastReconDate = input.statementDate;
    initialCashBankAccounts.set(acc.id, acc);
    reconciliations.unshift(record);
    return record;
  }
}
