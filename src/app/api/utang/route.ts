import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { DebtService } from "@/modules/debt/debt-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    return NextResponse.json({
      success: true,
      summary: DebtService.getDebtSummary(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data utang.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.CREATE_EXPENSE_DRAFT);
    const body = await req.json();

    if (body.action === "PAY_INSTALLMENT") {
      const result = DebtService.payInstallment({
        debtId: body.debtId,
        amount: Number(body.amount || 0),
        paymentDate: body.paymentDate || new Date().toISOString().slice(0, 10),
        cashBankId: body.cashBankId,
        receiptUrl: body.receiptUrl,
        notes: body.notes,
        actorUserId: session.userId,
      });
      return NextResponse.json({ success: true, data: result }, { status: 201 });
    }

    const debt = DebtService.createDebt({
      creditorName: body.creditorName,
      reason: body.reason,
      totalAmount: Number(body.totalAmount || 0),
      debtDate: body.debtDate || new Date().toISOString().slice(0, 10),
      dueDate: body.dueDate,
      receiptUrl: body.receiptUrl,
    });
    return NextResponse.json({ success: true, data: debt }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses data utang.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
