import { NextRequest, NextResponse } from "next/server";
import { ApprovalStatus } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { ApprovalActionSchema } from "@/modules/transactions/validation";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { NotificationService } from "@/modules/automation/notification-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    TransactionService.ensureDemoLedgerSeeded();

    const pending = TransactionService.getPendingApprovals();
    return NextResponse.json({ success: true, count: pending.length, data: pending });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal mengambil data antrean persetujuan.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    TransactionService.ensureDemoLedgerSeeded();

    const body = await req.json();
    const validated = ApprovalActionSchema.parse(body);

    const existing = TransactionService.getTransactions({}, 1, 999999).data.find(
      (t) => t.id === validated.txId
    );
    if (!existing) {
      return NextResponse.json(
        { success: false, error: `Transaksi '${validated.txId}' tidak ditemukan.` },
        { status: 404 }
      );
    }

    if (validated.action === "APPROVE") {
      const liquidity = CashBankService.validateExpenseLiquidity({
        cashBankId: existing.cashBankId,
        fundId: existing.fundId,
        amount: existing.amount,
      });
      if (!liquidity.isValid) {
        return NextResponse.json(
          { success: false, error: liquidity.reason },
          { status: 400 }
        );
      }
    }

    const updated = TransactionService.processApproval(
      validated,
      session.userId,
      session.role
    );

    if (updated.approvalStatus === ApprovalStatus.APPROVED) {
      TransactionService.syncBalancesForPostedRecord(updated);
    }

    await AuditIntegrationService.logApprovalAction(
      updated.id,
      validated.action,
      validated.action === "REJECT" ? validated.rejectionReason || "" : validated.comments || "",
      { status: "PENDING_APPROVAL" },
      { status: updated.approvalStatus },
      { actorUserId: session.userId, clientIp: req.headers.get("x-forwarded-for") || "127.0.0.1" }
    );

    NotificationService.push({
      title:
        validated.action === "APPROVE"
          ? `Transaksi Disetujui (${updated.id})`
          : `Transaksi Ditolak (${updated.id})`,
      message: `${updated.description} — Rp ${updated.amount.toLocaleString("id-ID")}`,
      severity: validated.action === "APPROVE" ? "LOW" : "MEDIUM",
      category: "APPROVAL",
      txId: updated.id,
    });

    return NextResponse.json({
      success: true,
      message:
        validated.action === "APPROVE"
          ? "Transaksi berhasil disetujui dan diposting ke buku besar."
          : "Transaksi berhasil ditolak.",
      data: updated,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses persetujuan transaksi.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
