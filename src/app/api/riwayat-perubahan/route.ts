import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { ChangeHistoryService } from "@/modules/transactions/change-history-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_AUDIT_LOGS);
    return NextResponse.json({
      success: true,
      changes: ChangeHistoryService.listChanges(100),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat riwayat perubahan.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
