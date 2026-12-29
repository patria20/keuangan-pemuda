import { NextRequest, NextResponse } from "next/server";
import { NotificationService } from "@/modules/automation/notification-service";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit") || 50);
    const list = NotificationService.list(limit);
    return NextResponse.json({
      success: true,
      unreadCount: list.filter((n) => !n.isRead).length,
      data: list,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    const body = await req.json();
    if (body.action === "MARK_ALL_READ") {
      const updated = NotificationService.markAllRead();
      return NextResponse.json({ success: true, updated });
    }
    if (body.action === "MARK_READ" && body.id) {
      const ok = NotificationService.markRead(body.id);
      return NextResponse.json({ success: ok });
    }
    return NextResponse.json(
      { success: false, error: "Aksi notifikasi tidak valid." },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
