import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    const { searchParams } = new URL(req.url);
    const programId = searchParams.get("programId") || undefined;
    return NextResponse.json({
      success: true,
      report: FundraisingService.getFundraisingReport(programId),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data pencarian dana.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.CREATE_INCOME);
    const body = await req.json();

    if (body.action === "CREATE_PROGRAM") {
      const program = FundraisingService.createProgram({
        name: body.name,
        targetAmount: Number(body.targetAmount || 0),
        dueDate: body.dueDate,
        description: body.description,
      });
      return NextResponse.json({ success: true, data: program }, { status: 201 });
    }

    if (body.action === "CREATE_PLEDGE") {
      const pledge = FundraisingService.createPledge({
        programId: body.programId,
        donorName: body.donorName,
        pledgedAmount: Number(body.pledgedAmount || 0),
        dueDate: body.dueDate,
        notes: body.notes,
      });
      return NextResponse.json({ success: true, data: pledge }, { status: 201 });
    }

    if (body.action === "RECORD_PAYMENT") {
      const result = FundraisingService.recordPayment({
        pledgeId: body.pledgeId,
        amount: Number(body.amount || 0),
        paymentDate: body.paymentDate || new Date().toISOString().slice(0, 10),
        cashBankId: body.cashBankId,
        receiptUrl: body.receiptUrl,
        notes: body.notes,
        actorUserId: session.userId,
      });
      return NextResponse.json({ success: true, data: result }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses pencarian dana.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
