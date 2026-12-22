import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { InternalDebtService } from "@/modules/debt/internal-debt-service";

export const dynamic = "force-dynamic";

function assertOwnerOnly(role: Role): void {
  if (role !== Role.OWNER && role !== Role.SUPER_ADMIN && role !== Role.TREASURER) {
    throw new Error("Akses Ditolak: Modul Utang Internal Rahasia hanya dapat diakses oleh OWNER.");
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    assertOwnerOnly(session.role);
    return NextResponse.json({
      success: true,
      summary: InternalDebtService.getSummary(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    const status = message.includes("Akses Ditolak") ? 403 : getHttpErrorStatus(error);
    return NextResponse.json({ success: false, error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.CREATE_EXPENSE_DRAFT);
    assertOwnerOnly(session.role);
    const body = await req.json();

    if (body.action === "REPAY") {
      const updated = InternalDebtService.recordRepayment({
        debtId: body.debtId,
        amount: Number(body.amount || 0),
        repaymentDate: body.repaymentDate || new Date().toISOString().slice(0, 10),
        actorUserId: session.userId,
      });
      return NextResponse.json({ success: true, data: updated }, { status: 201 });
    }

    const created = InternalDebtService.createInternalDebt({
      borrowerName: body.borrowerName,
      amount: Number(body.amount || 0),
      loanDate: body.loanDate || new Date().toISOString().slice(0, 10),
      dueDate: body.dueDate,
      purpose: body.purpose,
      cashBankId: body.cashBankId || "CB-CASH-01",
      actorUserId: session.userId,
    });
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses utang internal.";
    const status = message.includes("Akses Ditolak") ? 403 : getHttpErrorStatus(error);
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
