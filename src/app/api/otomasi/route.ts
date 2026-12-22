import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import {
  TelegramService,
  AutomationGovernanceService,
} from "@/modules/automation/automation-service";
import { SheetsWorkbookService } from "@/modules/integrations/sheets-workbook-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_FINANCIAL_REPORTS);
    const { searchParams } = new URL(req.url);
    const sheetParam = searchParams.get("downloadSheet");

    if (sheetParam) {
      const sheets = SheetsWorkbookService.buildWorkbook();
      const target = sheets.find((s) => s.sheetName === sheetParam);
      if (!target) {
        return NextResponse.json({ success: false, error: "Sheet tidak ditemukan." }, { status: 404 });
      }
      const xml = ReportingService.buildExcelXml(
        target.sheetName,
        target.columns,
        target.sampleRows
      );
      return new NextResponse(xml, {
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": `attachment; filename="${target.sheetName}.xls"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      telegramLogs: TelegramService.listLogs(),
      schedules: AutomationGovernanceService.listSchedules(),
      rules: AutomationGovernanceService.listRules(),
      sheets: SheetsWorkbookService.buildWorkbook(),
      syncLogs: SheetsWorkbookService.getSyncLogs(),
      botConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      googleSheetsConfigured: Boolean(process.env.GOOGLE_SPREADSHEET_ID),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data otomasi.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.VIEW_FINANCIAL_REPORTS);
    const body = await req.json();
    const action = body.action as string;

    if (action === "TELEGRAM_CMD") {
      const simulatedRole = (body.role as Role) || session.role;
      const log = TelegramService.executeCommand({
        command: body.command || "/ringkasan",
        telegramUserId: body.telegramUserId || `TG-${session.username}`,
        role: simulatedRole,
      });
      return NextResponse.json({ success: true, data: log });
    }

    if (action === "SYNC_SHEETS") {
      authorizeApiRequest(req, Permission.EXPORT_REPORTS);
      const syncLog = SheetsWorkbookService.triggerControlledSync(session.userId);
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "SHEETS_SYNC_EXPORT",
        targetTable: "sync_logs",
        targetId: syncLog.id,
        executionStatus: "SUCCESS",
        summary: syncLog.notes,
      });
      return NextResponse.json({ success: true, data: syncLog });
    }

    if (action === "TOGGLE_SCHEDULE") {
      authorizeApiRequest(req, Permission.MANAGE_SYSTEM);
      return NextResponse.json({
        success: true,
        data: AutomationGovernanceService.toggleSchedule(body.id),
      });
    }

    if (action === "RUN_SCHEDULE") {
      authorizeApiRequest(req, Permission.EXPORT_REPORTS);
      return NextResponse.json({
        success: true,
        data: AutomationGovernanceService.runScheduleNow(body.id),
      });
    }

    if (action === "TOGGLE_RULE") {
      authorizeApiRequest(req, Permission.MANAGE_SYSTEM);
      return NextResponse.json({
        success: true,
        data: AutomationGovernanceService.toggleRule(body.id),
      });
    }

    return NextResponse.json({ success: false, error: "Aksi otomasi tidak valid." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses otomasi.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
