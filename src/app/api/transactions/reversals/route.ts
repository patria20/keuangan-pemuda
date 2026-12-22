import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { ReversalActionSchema } from "@/modules/transactions/validation";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { NotificationService } from "@/modules/automation/notification-service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.REVERSE_TRANSACTION);
    TransactionService.ensureDemoLedgerSeeded();

    const body = await req.json();
    const validated = ReversalActionSchema.parse(body);

    const result = TransactionService.reverseTransaction(validated, session.userId);
    TransactionService.applyReversalBalances(result.original);

    await AuditIntegrationService.logReversal(
      result.original.id,
      result.reversal.id,
      validated.reversalReason,
      result.original.amount,
      { actorUserId: session.userId, clientIp: req.headers.get("x-forwarded-for") || "127.0.0.1" }
    );

    NotificationService.push({
      title: `Reversal Transaksi (${result.original.id})`,
      message: `Counter-entry ${result.reversal.id} dibuat. Alasan: ${validated.reversalReason}`,
      severity: "HIGH",
      category: "TRANSACTION",
      txId: result.original.id,
    });

    return NextResponse.json({
      success: true,
      message: `Reversal transaksi ${validated.txId} berhasil dibuat dengan nomor pembalik ${result.reversal.id}.`,
      data: result,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal melakukan reversal transaksi.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
