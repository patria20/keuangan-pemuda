import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { Permission, ROLE_PERMISSIONS } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { AuthService } from "@/modules/auth/auth-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { BackupService } from "@/modules/automation/automation-service";
import { ReportingService } from "@/modules/reports/reporting-service";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_FINANCIAL_REPORTS);
    const { searchParams } = new URL(req.url);
    const section = searchParams.get("section") || "all";

    let dbOnline = false;
    let dbLatencyMs = 0;
    try {
      const start = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - start;
      dbOnline = true;
    } catch {
      dbOnline = false;
    }

    return NextResponse.json({
      success: true,
      section,
      users: AuthService.listUsers(),
      activeSessions: AuthService.listActiveSessions(),
      roleMatrix: ROLE_PERMISSIONS,
      allPermissions: Object.values(Permission),
      allRoles: Object.values(Role),
      settings: MasterDataService.getSettings(),
      backups: BackupService.listBackups(),
      databaseStatus: {
        provider: "PostgreSQL 16 (Prisma 6 ORM)",
        status: dbOnline ? "CONNECTED" : "OFFLINE_FALLBACK",
        latencyMs: dbLatencyMs,
        decimalPrecision: "Decimal(19, 2)",
        migrationReady: true,
      },
      monitoring: {
        uptimeSeconds: Math.floor(process.uptime()),
        nodeEnv: process.env.NODE_ENV || "development",
        memoryUsedMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        recentAuditCount: ReportingService.getAuditTrail().length,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat tata kelola sistem.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "CREATE_USER") {
      const session = authorizeApiRequest(req, Permission.MANAGE_USERS);
      const user = await AuthService.createUser(
        {
          username: body.username,
          email: body.email,
          fullName: body.fullName,
          role: body.role as Role,
          department: body.department || "KEUANGAN",
          password: body.password,
          phoneNumber: body.phoneNumber,
        },
        session.userId
      );
      return NextResponse.json({ success: true, data: user }, { status: 201 });
    }

    if (action === "UPDATE_USER") {
      const session = authorizeApiRequest(req, Permission.MANAGE_USERS);
      const user = await AuthService.updateUser(
        body.userId,
        {
          fullName: body.fullName,
          role: body.role as Role | undefined,
          department: body.department,
          isActive: body.isActive,
          newPassword: body.newPassword,
        },
        session.userId
      );
      return NextResponse.json({ success: true, data: user });
    }

    if (action === "UPDATE_SETTINGS") {
      const session = authorizeApiRequest(req, Permission.MANAGE_SYSTEM);
      const updated = MasterDataService.updateSettings({
        churchName: body.churchName,
        regionName: body.regionName,
        address: body.address,
        pastorName: body.pastorName,
        secretaryName: body.secretaryName,
        youthChairName: body.youthChairName,
        youthTreasurerName: body.youthTreasurerName,
        fiscalYear: body.fiscalYear ? Number(body.fiscalYear) : undefined,
        tier1AutoMax: body.tier1AutoMax ? Number(body.tier1AutoMax) : undefined,
        tier2TreasurerMax: body.tier2TreasurerMax ? Number(body.tier2TreasurerMax) : undefined,
        accountingPolicyNotes: body.accountingPolicyNotes,
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "UPDATE_SYSTEM_SETTINGS",
        targetTable: "system_configs",
        targetId: "CHURCH_PROFILE",
        executionStatus: "SUCCESS",
        summary: `Pengaturan gereja diperbarui (${updated.churchName})`,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "TOGGLE_CLOSED_PERIOD") {
      const session = authorizeApiRequest(req, Permission.MANAGE_SYSTEM);
      const list = MasterDataService.toggleClosedPeriod(body.periodYm, Boolean(body.close));
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: body.close ? "CLOSE_ACCOUNTING_PERIOD" : "REOPEN_ACCOUNTING_PERIOD",
        targetTable: "system_configs",
        targetId: body.periodYm,
        executionStatus: "SUCCESS",
        summary: `Periode ${body.periodYm} ${body.close ? "ditutup" : "dibuka kembali"}`,
      });
      return NextResponse.json({ success: true, closedPeriods: list });
    }

    if (action === "CREATE_BACKUP") {
      const session = authorizeApiRequest(req, Permission.MANAGE_BACKUP);
      const snap = BackupService.createBackupSnapshot(
        body.backupType || "MANUAL",
        session.userId
      );
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_BACKUP",
        targetTable: "backups",
        targetId: snap.id,
        executionStatus: "SUCCESS",
        summary: `Backup ${snap.fileName} dibuat (SHA-256: ${snap.sha256.slice(0, 12)}...)`,
      });
      return NextResponse.json({ success: true, data: snap }, { status: 201 });
    }

    if (action === "TEST_RESTORE") {
      const session = authorizeApiRequest(req, Permission.MANAGE_BACKUP);
      const res = BackupService.runRestoreDryTest(body.backupId);
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "RESTORE_DRY_RUN_TEST",
        targetTable: "backups",
        targetId: res.id,
        executionStatus: "SUCCESS",
        summary: res.restoreTestResult || "Uji pemulihan dijalankan",
      });
      return NextResponse.json({ success: true, data: res });
    }

    return NextResponse.json({ success: false, error: "Aksi sistem tidak valid." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses aksi sistem.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
