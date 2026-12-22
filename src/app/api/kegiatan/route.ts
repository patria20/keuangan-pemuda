import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { ProgramService } from "@/modules/programs/program-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    return NextResponse.json({
      success: true,
      programs: ProgramService.listPrograms(),
      campaigns: ProgramService.listCampaigns(),
      funds: CashBankService.getAllFunds(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data kegiatan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "CREATE_PROGRAM") {
      const session = authorizeApiRequest(req, Permission.MANAGE_BUDGET);
      const prg = ProgramService.createProgram({
        name: body.name,
        commission: body.commission || "UMUM",
        picName: body.picName || "Panitia Pelaksana",
        fundId: body.fundId || "FND-ACT",
        startDate: body.startDate || new Date().toISOString().slice(0, 10),
        endDate: body.endDate || new Date().toISOString().slice(0, 10),
        budgetPlanned: Number(body.budgetPlanned || 0),
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_PROGRAM",
        targetTable: "church_programs",
        targetId: prg.id,
        executionStatus: "SUCCESS",
        summary: `Kegiatan baru dibuat: ${prg.name} (Anggaran Rp ${prg.budgetPlanned.toLocaleString("id-ID")})`,
      });
      return NextResponse.json({ success: true, data: prg }, { status: 201 });
    }

    if (action === "SUBMIT_LPJ") {
      const session = authorizeApiRequest(req, Permission.CREATE_EXPENSE_DRAFT);
      const prg = ProgramService.submitLpj(
        body.programId,
        body.lpjSummary || "LPJ diserahkan oleh panitia pelaksana.",
        Number(body.actualSpent || 0)
      );
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "SUBMIT_LPJ",
        targetTable: "church_programs",
        targetId: prg.id,
        executionStatus: "SUCCESS",
        summary: `LPJ kegiatan ${prg.name} diajukan (Realisasi Rp ${prg.actualSpent.toLocaleString("id-ID")})`,
      });
      return NextResponse.json({ success: true, data: prg });
    }

    if (action === "VERIFY_LPJ") {
      const session = authorizeApiRequest(req, Permission.APPROVE_BUDGET);
      const prg = ProgramService.verifyLpj(body.programId);
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "VERIFY_LPJ",
        targetTable: "church_programs",
        targetId: prg.id,
        executionStatus: "SUCCESS",
        summary: `LPJ kegiatan ${prg.name} diverifikasi resmi.`,
      });
      return NextResponse.json({ success: true, data: prg });
    }

    return NextResponse.json({ success: false, error: "Aksi kegiatan tidak dikenali." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses data kegiatan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
