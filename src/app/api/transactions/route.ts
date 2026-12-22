import { NextRequest, NextResponse } from "next/server";
import { ApprovalStatus } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { TransactionService, TransactionFilter } from "@/modules/transactions/transaction-service";
import { IncomeInputSchema, ExpenseInputSchema, TransferInputSchema } from "@/modules/transactions/validation";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { NotificationService } from "@/modules/automation/notification-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    TransactionService.ensureDemoLedgerSeeded();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "20", 10);

    const filter: TransactionFilter = {
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      txType: (searchParams.get("txType") as any) || undefined,
      categoryId: searchParams.get("categoryId") || undefined,
      fundId: searchParams.get("fundId") || undefined,
      cashBankId: searchParams.get("cashBankId") || undefined,
      approvalStatus: (searchParams.get("approvalStatus") as any) || undefined,
      searchText: searchParams.get("search") || undefined,
    };

    const paginated = TransactionService.getTransactions(filter, page, perPage);
    const summary = TransactionService.getTransactionSummary(filter);

    return NextResponse.json({
      success: true,
      data: paginated.data,
      pagination: {
        total: paginated.total,
        page: paginated.page,
        perPage: paginated.perPage,
        totalPages: paginated.totalPages,
      },
      summary,
      masterData: {
        funds: CashBankService.getAllFunds(),
        cashBanks: CashBankService.getAllAccounts(),
        categories: MasterDataService.getCategories(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil data transaksi.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    TransactionService.ensureDemoLedgerSeeded();
    const body = await req.json();
    const type = body.type;
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";

    if (type === "INCOME") {
      const session = authorizeApiRequest(req, Permission.CREATE_INCOME);
      const validated = IncomeInputSchema.parse(body);

      const cb = CashBankService.getAccountById(validated.cashBankId);
      const cat = MasterDataService.getCategoryById(validated.categoryId);
      const revAcc = cat ? MasterDataService.getAccountByCode(cat.accountCode) : undefined;

      const record = TransactionService.recordIncome(
        validated,
        session.userId,
        cb?.accountCode || body.cashBankCode || "1101",
        cb?.bankName || body.cashBankName || "Kas Kecil (Brankas Gereja)",
        cat?.accountCode || body.revenueCode || "4101",
        revAcc?.name || cat?.name || body.revenueName || "Kolekte Ibadah"
      );

      TransactionService.syncBalancesForPostedRecord(record);

      await AuditIntegrationService.logTransactionCreation(
        record.id,
        "INCOME",
        record.amount,
        { fundId: record.fundId, cashBankId: record.cashBankId, description: record.description },
        { actorUserId: session.userId, clientIp }
      );

      NotificationService.push({
        title: "Pemasukan Baru Dicatat",
        message: `${record.description} sebesar Rp ${record.amount.toLocaleString("id-ID")}`,
        severity: "LOW",
        category: "TRANSACTION",
        txId: record.id,
      });

      return NextResponse.json({ success: true, data: record }, { status: 201 });
    }

    if (type === "EXPENSE") {
      const session = authorizeApiRequest(req, Permission.CREATE_EXPENSE_DRAFT);
      const validated = ExpenseInputSchema.parse(body);

      const liquidity = CashBankService.validateExpenseLiquidity({
        cashBankId: validated.cashBankId,
        fundId: validated.fundId,
        amount: validated.amount,
      });
      if (!liquidity.isValid) {
        return NextResponse.json(
          { success: false, error: liquidity.reason },
          { status: 400 }
        );
      }

      const cb = CashBankService.getAccountById(validated.cashBankId);
      const cat = MasterDataService.getCategoryById(validated.categoryId);
      const expAcc = cat ? MasterDataService.getAccountByCode(cat.accountCode) : undefined;

      let finalRecord = TransactionService.recordExpense(
        validated,
        session.userId,
        cat?.accountCode || body.expenseCode || "5201",
        expAcc?.name || cat?.name || body.expenseName || "Beban Operasional",
        cb?.accountCode || body.cashBankCode || "1101",
        cb?.bankName || body.cashBankName || "Kas Kecil (Brankas Gereja)"
      );

      if (body.directPost === true && finalRecord.approvalStatus === ApprovalStatus.PENDING_APPROVAL) {
        authorizeApiRequest(
          req,
          finalRecord.amount > 5000000
            ? Permission.APPROVE_EXPENSE_TIER3
            : Permission.APPROVE_EXPENSE_TIER2
        );
        finalRecord = TransactionService.processApproval(
          {
            txId: finalRecord.id,
            action: "APPROVE",
            comments: "Posting langsung bendahara pemuda",
          },
          session.userId,
          session.role
        );
      }

      if (
        finalRecord.approvalStatus === ApprovalStatus.AUTO_APPROVED ||
        finalRecord.approvalStatus === ApprovalStatus.APPROVED
      ) {
        TransactionService.syncBalancesForPostedRecord(finalRecord);
      }

      const record = finalRecord;

      await AuditIntegrationService.logTransactionCreation(
        record.id,
        "EXPENSE",
        record.amount,
        {
          fundId: record.fundId,
          cashBankId: record.cashBankId,
          status: record.approvalStatus,
        },
        { actorUserId: session.userId, clientIp }
      );

      NotificationService.push({
        title:
          record.approvalStatus === ApprovalStatus.PENDING_APPROVAL
            ? "Pengeluaran Menunggu Persetujuan"
            : "Pengeluaran Tier 1 Diposting",
        message: `${record.description} (Rp ${record.amount.toLocaleString("id-ID")})`,
        severity:
          record.approvalStatus === ApprovalStatus.PENDING_APPROVAL ? "MEDIUM" : "LOW",
        category:
          record.approvalStatus === ApprovalStatus.PENDING_APPROVAL ? "APPROVAL" : "TRANSACTION",
        txId: record.id,
      });

      return NextResponse.json({ success: true, data: record }, { status: 201 });
    }

    if (type === "TRANSFER") {
      const session = authorizeApiRequest(req, Permission.TRANSFER_CASH_BANK);
      const validated = TransferInputSchema.parse(body);

      const src = CashBankService.getAccountById(validated.sourceCashBankId);
      const dst = CashBankService.getAccountById(validated.destinationCashBankId);

      if (!src || !dst) {
        return NextResponse.json(
          { success: false, error: "Rekening sumber atau tujuan tidak ditemukan." },
          { status: 404 }
        );
      }

      const totalNeed = validated.amount + (validated.adminFee || 0);
      if (src.currentBalance < totalNeed) {
        return NextResponse.json(
          {
            success: false,
            error: `Saldo '${src.bankName}' (Rp ${src.currentBalance.toLocaleString("id-ID")}) tidak mencukupi untuk transfer + biaya admin (Rp ${totalNeed.toLocaleString("id-ID")}).`,
          },
          { status: 400 }
        );
      }

      const record = TransactionService.recordTransfer(
        validated,
        session.userId,
        src.accountCode,
        src.bankName,
        dst.accountCode,
        dst.bankName
      );

      TransactionService.syncBalancesForPostedRecord(record);
      if (validated.adminFee && validated.adminFee > 0) {
        CashBankService.applyMutation({
          cashBankId: src.id,
          amount: validated.adminFee,
          direction: "CREDIT",
        });
      }

      await AuditIntegrationService.logTransactionCreation(
        record.id,
        "TRANSFER",
        record.amount,
        { from: src.id, to: dst.id, adminFee: validated.adminFee },
        { actorUserId: session.userId, clientIp }
      );

      return NextResponse.json({ success: true, data: record }, { status: 201 });
    }

    return NextResponse.json(
      { success: false, error: "Tipe transaksi tidak valid. Pilih INCOME, EXPENSE, atau TRANSFER." },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses transaksi.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
