import { NextRequest, NextResponse } from "next/server";
import { FundType } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { DashboardService, PeriodFilter } from "@/modules/dashboard/dashboard-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { MasterDataService } from "@/modules/finance/master-data";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    TransactionService.ensureDemoLedgerSeeded();

    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") as PeriodFilter) || "THIS_MONTH";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const fundId = searchParams.get("fundId") || "ALL";
    const cashBankId = searchParams.get("cashBankId") || "ALL";

    const rawTxs = TransactionService.getTransactions({}, 1, 999999).data;
    const mappedTxs = rawTxs.map((r) => ({
      id: r.id,
      txDate: r.txDate,
      txType: r.txType as
        | "INCOME"
        | "EXPENSE"
        | "TRANSFER"
        | "SAVINGS_DEPOSIT"
        | "SAVINGS_WITHDRAWAL",
      debitAccountCode: r.journal.lines[0]?.accountCode || "1101",
      creditAccountCode: r.journal.lines[1]?.accountCode || "4101",
      cashBankId: r.cashBankId,
      fundId: r.fundId,
      amount: r.amount,
      description: r.description,
      isReversed: r.isReversed,
      approvalStatus: r.approvalStatus,
      reversalTxId: r.reversalTxId,
      categoryId: r.categoryId,
    }));

    const funds = CashBankService.getAllFunds().map((f) => ({
      id: f.id,
      name: f.name,
      type: f.type as FundType,
      currentBalance: f.currentBalance,
    }));

    const cashBanks = CashBankService.getAllAccounts().map((a) => ({
      id: a.id,
      name: a.bankName,
      code: a.accountCode,
      accountNumber: a.accountNumber,
      accountHolder: a.accountHolder,
      currentBalance: a.currentBalance,
    }));

    const budgets = BudgetService.getAllBudgets().map((b) => ({
      id: b.id,
      period: b.period,
      categoryId: b.categoryId,
      categoryName: b.categoryName,
      fundId: b.fundId,
      plannedAmount: b.plannedAmount,
      approvedAmount: b.approvedAmount,
    }));

    const overview = DashboardService.getDashboardOverview(
      session.role,
      { period, startDate, endDate, fundId, cashBankId },
      {
        transactions: mappedTxs,
        funds,
        cashBanks,
        budgets,
        categoryMap: MasterDataService.getCategoryNameMap(),
      }
    );

    return NextResponse.json({
      success: true,
      overview,
      funds,
      cashBanks,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat dashboard.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
