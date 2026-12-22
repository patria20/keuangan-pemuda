import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { ProgramService } from "@/modules/programs/program-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    TransactionService.ensureDemoLedgerSeeded();

    return NextResponse.json({
      success: true,
      accounts: CashBankService.getAllAccounts(),
      funds: CashBankService.getAllFunds(),
      reconciliations: CashBankService.getReconciliations(),
      coa: MasterDataService.getCoa(),
      categories: MasterDataService.getCategories(),
      campaigns: ProgramService.listCampaigns(),
      offerings: TransactionService.getTransactions({ txType: "INCOME" as any }, 1, 200).data.filter(
        (t) => !t.isReversed && !t.reversalTxId
      ),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data keuangan gereja.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "RECONCILE_BANK") {
      const session = authorizeApiRequest(req, Permission.MANAGE_ACCOUNTS);
      const rec = CashBankService.recordReconciliation({
        cashBankId: body.cashBankId,
        statementDate: body.statementDate || new Date().toISOString().slice(0, 10),
        statementBalance: Number(body.statementBalance || 0),
        notes: body.notes || "Rekonsiliasi bank rutin",
        reconciledBy: session.fullName,
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "RECONCILE_BANK",
        targetTable: "cash_bank_accounts",
        targetId: rec.cashBankId,
        executionStatus: "SUCCESS",
        summary: `Rekonsiliasi ${rec.cashBankName}: selisih Rp ${rec.difference.toLocaleString("id-ID")} (${rec.status})`,
      });
      return NextResponse.json({ success: true, data: rec }, { status: 201 });
    }

    if (action === "CREATE_ACCOUNT") {
      const session = authorizeApiRequest(req, Permission.MANAGE_ACCOUNTS);
      const acc = CashBankService.createAccount({
        accountCode: body.accountCode || "1105",
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountHolder: body.accountHolder,
        openingBalance: Number(body.openingBalance || 0),
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_CASH_BANK",
        targetTable: "cash_bank_accounts",
        targetId: acc.id,
        executionStatus: "SUCCESS",
        summary: `Rekening baru ditambahkan: ${acc.bankName}`,
      });
      return NextResponse.json({ success: true, data: acc }, { status: 201 });
    }

    if (action === "CREATE_FUND") {
      const session = authorizeApiRequest(req, Permission.MANAGE_FUNDS);
      const fund = CashBankService.createFund({
        name: body.name,
        type: body.type || "RESTRICTED_TEMPORARY",
        openingBalance: Number(body.openingBalance || 0),
        targetAmount: body.targetAmount ? Number(body.targetAmount) : undefined,
        description: body.description,
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_FUND",
        targetTable: "funds",
        targetId: fund.id,
        executionStatus: "SUCCESS",
        summary: `Pos dana baru dibuat: ${fund.name} (${fund.type})`,
      });
      return NextResponse.json({ success: true, data: fund }, { status: 201 });
    }

    if (action === "CREATE_CAMPAIGN") {
      const session = authorizeApiRequest(req, Permission.MANAGE_FUNDS);
      const cmp = ProgramService.createCampaign({
        title: body.title,
        fundId: body.fundId || "FND-BLD",
        targetAmount: Number(body.targetAmount || 0),
        deadline: body.deadline || "2027-12-31",
        description: body.description || "",
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_CAMPAIGN",
        targetTable: "fundraising_campaigns",
        targetId: cmp.id,
        executionStatus: "SUCCESS",
        summary: `Kampanye pencarian dana dibuat: ${cmp.title}`,
      });
      return NextResponse.json({ success: true, data: cmp }, { status: 201 });
    }

    if (action === "UPSERT_COA") {
      const session = authorizeApiRequest(req, Permission.MANAGE_COA);
      const acc = MasterDataService.upsertAccount({
        code: body.code,
        name: body.name,
        category: body.category,
        normalBalance: body.normalBalance,
        description: body.description || "",
        isActive: body.isActive ?? true,
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "UPSERT_COA",
        targetTable: "accounts",
        targetId: acc.code,
        executionStatus: "SUCCESS",
        summary: `Bagan Akun diperbarui: ${acc.code} — ${acc.name}`,
      });
      return NextResponse.json({ success: true, data: acc }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses aksi keuangan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
