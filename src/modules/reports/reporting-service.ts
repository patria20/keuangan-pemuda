/**
 * Financial Reporting & Accounting Statements Engine (Group H)
 * Single Source of Truth derived from TransactionService, CashBankService, MemberService, and BudgetService.
 */

import { AccountCategory, ApprovalStatus, TransactionType } from "@prisma/client";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { MemberService } from "@/modules/members/member-service";
import { BudgetService } from "@/modules/budgets/budget-service";

export interface LedgerEntryRow {
  txDate: string;
  txId: string;
  batchId: string;
  accountCode: string;
  accountName: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  category: AccountCategory;
  totalDebit: number;
  totalCredit: number;
  endingBalance: number;
}

export interface AuditLogViewItem {
  id: string;
  timestamp: string;
  actorUserId: string;
  actionType: string;
  targetTable: string;
  targetId: string;
  executionStatus: "SUCCESS" | "FAILED" | "BLOCKED";
  summary: string;
}

const globalAuditMem = globalThis as unknown as {
  __cfAuditTrailView?: AuditLogViewItem[];
};

const auditMem: AuditLogViewItem[] =
  globalAuditMem.__cfAuditTrailView ?? [
    {
      id: "AUD-INIT-01",
      timestamp: "2026-12-01T08:00:00.000Z",
      actorUserId: "USR-SUPERADMIN-01",
      actionType: "SYSTEM_BOOT",
      targetTable: "system_configs",
      targetId: "SCHEMA_VERSION",
      executionStatus: "SUCCESS",
      summary: "Inisialisasi sistem akuntansi double-entry & RBAC 8 peran.",
    },
    {
      id: "AUD-INIT-02",
      timestamp: "2026-12-01T08:30:00.000Z",
      actorUserId: "USR-TREASURER-01",
      actionType: "RECONCILE_BANK",
      targetTable: "cash_bank_accounts",
      targetId: "CB-BANK-BCA",
      executionStatus: "SUCCESS",
      summary: "Rekonsiliasi akhir bulan Bank BCA cocok (selisih Rp 0).",
    },
  ];
globalAuditMem.__cfAuditTrailView = auditMem;

export class ReportingService {
  static recordAuditEvent(item: Omit<AuditLogViewItem, "id" | "timestamp">): void {
    auditMem.unshift({
      ...item,
      id: `AUD-${Date.now().toString(36).toUpperCase()}`,
      timestamp: new Date().toISOString(),
    });
    if (auditMem.length > 500) auditMem.pop();
  }

  static getAuditTrail(): AuditLogViewItem[] {
    TransactionService.ensureDemoLedgerSeeded();
    const txEvents = TransactionService.getTransactions({}, 1, 100).data.map((tx) => ({
      id: `AUD-TX-${tx.id}`,
      timestamp: tx.createdAt,
      actorUserId: tx.approvedBy || tx.createdBy,
      actionType: tx.isReversed
        ? "TRANSACTION_REVERSED"
        : tx.approvalStatus === "APPROVED"
        ? "TRANSACTION_APPROVED"
        : `CREATE_${tx.txType}`,
      targetTable: "transactions",
      targetId: tx.id,
      executionStatus: "SUCCESS" as const,
      summary: `${tx.description} — Rp ${tx.amount.toLocaleString("id-ID")} (${tx.approvalStatus})`,
    }));

    return [...auditMem, ...txEvents].sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp)
    );
  }

  static getPostedTransactions(startDate?: string, endDate?: string) {
    TransactionService.ensureDemoLedgerSeeded();
    return TransactionService.getTransactions({ startDate, endDate }, 1, 999999).data.filter(
      (t) =>
        t.approvalStatus === ApprovalStatus.APPROVED ||
        t.approvalStatus === ApprovalStatus.AUTO_APPROVED
    );
  }

  static getNetTransactions(startDate?: string, endDate?: string) {
    return this.getPostedTransactions(startDate, endDate).filter(
      (t) => !t.isReversed && !t.reversalTxId
    );
  }

  static getGeneralLedger(accountCodeFilter?: string): LedgerEntryRow[] {
    const posted = this.getPostedTransactions().sort((a, b) =>
      a.txDate.localeCompare(b.txDate)
    );
    const coa = MasterDataService.getCoa();
    const normalMap = new Map(coa.map((c) => [c.code, c.normalBalance]));
    const runningMap = new Map<string, number>();

    const rows: LedgerEntryRow[] = [];
    for (const tx of posted) {
      for (const line of tx.journal.lines) {
        if (accountCodeFilter && line.accountCode !== accountCodeFilter) continue;

        const isDebitNormal =
          (normalMap.get(line.accountCode) || "DEBIT") === "DEBIT";
        const prev = runningMap.get(line.accountCode) || 0;
        const next = isDebitNormal
          ? prev + line.debit - line.credit
          : prev + line.credit - line.debit;
        runningMap.set(line.accountCode, next);

        rows.push({
          txDate: tx.txDate,
          txId: tx.id,
          batchId: tx.batchId,
          accountCode: line.accountCode,
          accountName: line.accountName,
          description: line.description,
          debit: line.debit,
          credit: line.credit,
          runningBalance: next,
        });
      }
    }
    return rows;
  }

  static getTrialBalance(): {
    rows: TrialBalanceRow[];
    totalDebit: number;
    totalCredit: number;
    isBalanced: boolean;
  } {
    const posted = this.getPostedTransactions();
    const coa = MasterDataService.getCoa();
    const sums = new Map<string, { debit: number; credit: number }>();

    for (const tx of posted) {
      for (const l of tx.journal.lines) {
        const cur = sums.get(l.accountCode) || { debit: 0, credit: 0 };
        cur.debit += l.debit;
        cur.credit += l.credit;
        sums.set(l.accountCode, cur);
      }
    }

    const rows: TrialBalanceRow[] = [];
    let totalDebit = 0;
    let totalCredit = 0;

    for (const acc of coa) {
      const s = sums.get(acc.code) || { debit: 0, credit: 0 };
      if (s.debit === 0 && s.credit === 0) continue;

      const ending =
        acc.normalBalance === "DEBIT" ? s.debit - s.credit : s.credit - s.debit;
      totalDebit += s.debit;
      totalCredit += s.credit;

      rows.push({
        accountCode: acc.code,
        accountName: acc.name,
        category: acc.category,
        totalDebit: s.debit,
        totalCredit: s.credit,
        endingBalance: ending,
      });
    }

    return {
      rows,
      totalDebit,
      totalCredit,
      isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
    };
  }

  static getActivityAndBalanceReport() {
    const netTxs = this.getNetTransactions();
    const funds = CashBankService.getAllFunds();
    const accounts = CashBankService.getAllAccounts();
    const members = MemberService.listMembers();
    const catMap = MasterDataService.getCategoryNameMap();

    const incomeByCat = new Map<string, number>();
    const expenseByCat = new Map<string, number>();

    let unrestrictedIncome = 0;
    let restrictedIncome = 0;
    let unrestrictedExpense = 0;
    let restrictedExpense = 0;

    for (const tx of netTxs) {
      const fund = funds.find((f) => f.id === tx.fundId);
      const isRestricted = fund && fund.type !== "UNRESTRICTED";

      if (tx.txType === TransactionType.INCOME) {
        incomeByCat.set(tx.categoryId, (incomeByCat.get(tx.categoryId) || 0) + tx.amount);
        if (isRestricted) restrictedIncome += tx.amount;
        else unrestrictedIncome += tx.amount;
      } else if (tx.txType === TransactionType.EXPENSE) {
        expenseByCat.set(tx.categoryId, (expenseByCat.get(tx.categoryId) || 0) + tx.amount);
        if (isRestricted) restrictedExpense += tx.amount;
        else unrestrictedExpense += tx.amount;
      }
    }

    const totalCashAssets = accounts.reduce((s, a) => s + a.currentBalance, 0);
    const memberSavingsLiabilities = members.reduce(
      (s, m) => s + m.savingsBalance + m.duesBalance,
      0
    );
    const totalRestrictedNetAssets = funds
      .filter((f) => f.id !== "FND-MBR" && f.type !== "UNRESTRICTED")
      .reduce((s, f) => s + f.currentBalance, 0);
    const unrestrictedNetAssets = Math.max(
      0,
      totalCashAssets - memberSavingsLiabilities - totalRestrictedNetAssets
    );

    const cashFlows = {
      operatingInflow: netTxs
        .filter((t) => t.txType === TransactionType.INCOME)
        .reduce((s, t) => s + t.amount, 0),
      operatingOutflow: netTxs
        .filter((t) => t.txType === TransactionType.EXPENSE)
        .reduce((s, t) => s + t.amount, 0),
      custodialNetInflow:
        netTxs
          .filter((t) => t.txType === TransactionType.SAVINGS_DEPOSIT)
          .reduce((s, t) => s + t.amount, 0) -
        netTxs
          .filter((t) => t.txType === TransactionType.SAVINGS_WITHDRAWAL)
          .reduce((s, t) => s + t.amount, 0),
      internalTransfersVolume: netTxs
        .filter((t) => t.txType === TransactionType.TRANSFER)
        .reduce((s, t) => s + t.amount, 0),
    };

    return {
      generatedAt: new Date().toISOString(),
      policyNote: MasterDataService.getSettings().accountingPolicyNotes,
      isak35Activity: {
        unrestrictedIncome,
        restrictedIncome,
        totalIncome: unrestrictedIncome + restrictedIncome,
        unrestrictedExpense,
        restrictedExpense,
        totalExpense: unrestrictedExpense + restrictedExpense,
        netChangeUnrestricted: unrestrictedIncome - unrestrictedExpense,
        netChangeRestricted: restrictedIncome - restrictedExpense,
        totalNetChange:
          unrestrictedIncome + restrictedIncome - (unrestrictedExpense + restrictedExpense),
      },
      balanceSheet: {
        assets: accounts.map((a) => ({
          code: a.accountCode,
          name: a.bankName,
          amount: a.currentBalance,
        })),
        totalAssets: totalCashAssets,
        liabilities: [
          {
            code: "2101/2103",
            name: "Titipan Tabungan & Iuran Anggota (Kustodian)",
            amount: memberSavingsLiabilities,
          },
        ],
        totalLiabilities: memberSavingsLiabilities,
        netAssets: [
          { name: "Aset Neto Tanpa Pembatasan (Bebas)", amount: unrestrictedNetAssets },
          { name: "Aset Neto Dengan Pembatasan (Dana Terikat)", amount: totalRestrictedNetAssets },
        ],
        totalNetAssets: unrestrictedNetAssets + totalRestrictedNetAssets,
      },
      cashFlows,
      incomeDetails: Array.from(incomeByCat.entries()).map(([id, amount]) => ({
        categoryId: id,
        categoryName: catMap[id] || id,
        amount,
      })),
      expenseDetails: Array.from(expenseByCat.entries()).map(([id, amount]) => ({
        categoryId: id,
        categoryName: catMap[id] || id,
        amount,
      })),
      funds,
      members,
      budgets: BudgetService.getBudgetsWithRealization(),
      netTransactions: netTxs,
    };
  }

  /**
   * Generates a valid Excel 2003 SpreadsheetML (.xls) XML workbook directly downloadable without extra dependencies.
   */
  static buildExcelXml(sheetName: string, headers: string[], rows: Array<Array<string | number>>): string {
    const esc = (v: string | number) =>
      String(v)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const headerCells = headers
      .map(
        (h) =>
          `<Cell><Data ss:Type="String">${esc(h)}</Data></Cell>`
      )
      .join("");

    const bodyRows = rows
      .map(
        (r) =>
          `<Row>${r
            .map((cell) =>
              typeof cell === "number"
                ? `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`
                : `<Cell><Data ss:Type="String">${esc(cell)}</Data></Cell>`
            )
            .join("")}</Row>`
      )
      .join("\n");

    return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="${esc(sheetName.slice(0, 31))}">
  <Table>
   <Row>${headerCells}</Row>
   ${bodyRows}
  </Table>
 </Worksheet>
</Workbook>`;
  }
}
